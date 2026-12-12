import json
import os
import re
import threading
import urllib.request
import faiss
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from sentence_transformers import SentenceTransformer

RETRIEVAL_LOCK = threading.Lock()

# 1. Konfigurasi Path File Eksperimen Kamu
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

FAISS_FILE = os.path.join(BASE_DIR, "embeddings", "vector_db", "knowledge.faiss")
METADATA_FILE = os.path.join(BASE_DIR, "embeddings", "embeddings_results", "knowledge_metadata.json")
KNOWLEDGE_PATH = os.path.join(BASE_DIR, "retrieval", "ejaan_retrieval.jsonl")
DATASET_PATH = os.path.join(BASE_DIR, "dataset_soal_ejaan60.json")
REFINED_V2_PATH = os.path.join(BASE_DIR, "evaluation", "retrieval_results_version2.json")

SIMILARITY_THRESHOLD = 0.835
MODEL_NAME = "intfloat/multilingual-e5-base"
OLLAMA_URL = "http://localhost:11434/v1/chat/completions"

print("=" * 60)
print("MEMULAI JAGOEYD RAG FEEDBACK SERVICE...")
print("=" * 60)

# 2. Muat Knowledge Base
print("1. Memuat Knowledge Base...")
knowledge_docs = {}
with open(KNOWLEDGE_PATH, "r", encoding="utf-8") as f:
    for line in f:
        doc = json.loads(line)
        knowledge_docs[doc["id"]] = doc

with open(METADATA_FILE, "r", encoding="utf-8") as f:
    metadata = json.load(f)

# 2b. Muat Peta Query Reformulasi V2 (MRR 0.6900 -> 53 RAG / 7 Fallback)
def _norm_match(s):
    if not s:
        return ""
    s = re.sub(r"<.*?>", "", str(s)).lower()
    s = re.sub(r"[^a-z0-9\s-]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

refined_query_entries = []
if os.path.exists(DATASET_PATH) and os.path.exists(REFINED_V2_PATH):
    with open(REFINED_V2_PATH, "r", encoding="utf-8") as f:
        rr_v2_map = {r["query_id"]: r for r in json.load(f)}
    with open(DATASET_PATH, "r", encoding="utf-8") as f:
        soal_list = json.load(f).get("soal", [])
    for s in soal_list:
        sid = s.get("id")
        r = rr_v2_map.get(sid)
        if not r or not r.get("refined_query"):
            continue
        c = s.get("content", {})
        ans = c.get("correct") or c.get("error_word") or ""
        tokens = c.get("tokens") or []
        sent = " ".join(tokens) if isinstance(tokens, list) and tokens else (c.get("sentence") or "")
        refined_query_entries.append({
            "id": sid,
            "q": _norm_match(c.get("question", "")),
            "ans": _norm_match(ans),
            "sent": _norm_match(sent),
            "refined_query": r["refined_query"],
        })
    print(f"   Peta Query Reformulasi V2 siap ({len(refined_query_entries)} soal).")

def find_refined_query_v2(question, correct_answer):
    qn = _norm_match(question)
    an = _norm_match(correct_answer)
    if not qn and not an:
        return None, None
    # 1. Kecocokan tepat pada kunci jawaban + teks soal/kalimat
    for entry in refined_query_entries:
        eq, ea, es = entry["q"], entry["ans"], entry["sent"]
        if an and ea and an == ea and ((es and es in qn) or (eq and (eq in qn or qn in eq))):
            return entry["refined_query"], entry["id"]
    # 2. Fallback token overlap terbaik
    q_tokens = set(t for t in f"{qn} {an}".split() if len(t) > 1)
    best_entry, best_score = None, 0.0
    for entry in refined_query_entries:
        e_tokens = set(t for t in f"{entry['q']} {entry['ans']} {entry['sent']}".split() if len(t) > 1)
        if not e_tokens or not q_tokens:
            continue
        jaccard = len(q_tokens & e_tokens) / len(q_tokens | e_tokens)
        if an and entry["ans"] and an == entry["ans"]:
            jaccard += 0.35
        if jaccard > best_score:
            best_score = jaccard
            best_entry = entry
    if best_entry and best_score >= 0.45:
        return best_entry["refined_query"], best_entry["id"]
    return None, None

# 3. Muat FAISS Index
print("2. Memuat FAISS Index...")
index = faiss.read_index(FAISS_FILE)
print(f"   FAISS siap dengan {index.ntotal} vektor kaidah.")

# 4. Muat Embedding Model
print("3. Memuat Embedding Model (multilingual-e5-base)...")
embed_model = SentenceTransformer(MODEL_NAME)
print("   Model embedding siap.")

few_shot_examples = """CONTOH 1
Soal : Benar atau salah pemakaian huruf kapital berikut? Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Status Jawaban : BENAR
Nilai BKT : P(known) : 0.85 (High Mastery)
Feedback : Jawaban Anda sudah benar. Frasa biologi kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital karena bukan nama diri geografi atau instansi resmi.

CONTOH 2
Soal : Penulisan kata mana yang benar? dimanapun / di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.54 (Medium Mastery)
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'di mana pun'. Kata depan 'di' harus dipisah karena menyatakan tempat, dan partikel 'pun' yang bukan kata hubung juga harus ditulis terpisah.

CONTOH 3
Soal : Bedakan penulisan yang benar! Manakah bentuk kata serapan baku penunjuk agenda kegiatan?
Jawaban Siswa : jadual
Kunci Jawaban : jadwal
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.21 (Low Mastery)
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'jadwal'. Menurut kaidah EYD V dan KBBI, penulisan kata serapan yang baku adalah 'jadwal' dengan huruf 'w', sedangkan 'jadual' merupakan bentuk tidak baku. Cermati kembali penulisan kata serapan baku agar pemahaman Anda semakin kuat.
"""

def clean_html(raw_html):
    if not raw_html:
        return ""
    cleanr = re.compile(r'<.*?>')
    cleantext = re.sub(cleanr, '', str(raw_html))
    return cleantext.replace('&nbsp;', ' ').replace('&quot;', '"').strip()

def get_mastery_level(p_known):
    if p_known >= 0.7:
        return "High Mastery"
    elif p_known >= 0.4:
        return "Medium Mastery"
    else:
        return "Low Mastery"

def retrieve_knowledge(query_text):
    query_clean = clean_html(query_text)
    if not query_clean:
        query_clean = "kaidah ejaan bahasa indonesia"

    with RETRIEVAL_LOCK:
        q_encoded = embed_model.encode(["query: " + query_clean], convert_to_numpy=True).astype("float32")
        faiss.normalize_L2(q_encoded)
        scores, indices = index.search(q_encoded, 3)
    
    top_score = float(scores[0][0])
    top_chunks = [metadata[i]["id"] for i in indices[0]]
    
    docs = [
        knowledge_docs[cid]["retrieval_text"][:650]
        for cid in top_chunks
        if cid in knowledge_docs
    ]
    context_str = "\n\n".join(docs)
    return context_str, top_score, top_chunks

def get_bkt_instruction(mastery):
    if mastery == "Low Mastery":
        return "Tulis 2-3 kalimat elaboratif: jelaskan kaidah dasar EYD V secara rinci lalu tutup dengan 1 arahan singkat yang memotivasi."
    elif mastery == "Medium Mastery":
        return "Tulis 2 kalimat proporsional: fokus langsung menjelaskan bagian konsep atau ejaan yang keliru."
    else:
        return "Tulis 1-2 kalimat singkat dan padat: langsung ke inti kaidah EYD V tanpa basa-basi."

def call_qwen(system_prompt, user_prompt):
    payload = json.dumps({
        "model": "qwen2.5:3b",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": 0.1,
        "top_p": 0.8,
        "max_tokens": 180
    }).encode("utf-8")
    
    req = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        return res_data["choices"][0]["message"]["content"].strip()

BKT_LEAK = re.compile(
    r"(P\s*\(?\s*(known|slip|guess)\s*\)?|NILAI BKT|RUBRIK PERSONALISASI|Status Jawaban\s*:|Kunci Jawaban\s*:|Jawaban Siswa\s*:|^CONTOH\s+\d|^Soal\s*:)",
    re.IGNORECASE,
)
FEEDBACK_PREFIX = re.compile(r"^(\**\s*Feedback\s*\**\s*:\s*)+", re.IGNORECASE)

def clean_feedback(text, correct_answer="", is_correct=False):
    if not text:
        return ""
    # Jika model sempat mengulang template lalu menulis "Feedback: ...", ambil bagian setelah "Feedback:" terakhir
    fb_split = re.split(r"\**\s*Feedback\s*\**\s*:\s*", text, flags=re.IGNORECASE)
    candidate = fb_split[-1].strip() if len(fb_split) > 1 else text.strip()
    candidate = FEEDBACK_PREFIX.sub("", candidate).strip()
    lines = [
        l.strip()
        for l in candidate.split("\n")
        if l.strip() and not BKT_LEAK.search(l)
    ]
    cleaned = " ".join(lines).strip()
    # Guardrail akhir: jika masih kosong atau bocor prompt, kembalikan kalimat koreksi bersih
    if not cleaned or BKT_LEAK.search(cleaned):
        if is_correct:
            return "Jawaban Anda sudah tepat sesuai kaidah EYD V."
        if correct_answer and correct_answer != "-":
            return f"Jawaban Anda belum tepat. Jawaban yang benar adalah '{correct_answer}' sesuai kaidah EYD V."
        return "Jawaban Anda belum tepat. Cermati kembali kaidah penulisan EYD V pada soal ini."
    return cleaned

class RAGFeedbackHandler(BaseHTTPRequestHandler):
    def _set_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()

    def do_GET(self):
        if self.path in ("/", "/health", "/api/feedback"):
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self._set_cors_headers()
            self.end_headers()
            payload = {
                "status": "ok",
                "service": "JagoEYD RAG Feedback Service",
                "endpoint": "/api/feedback (POST)"
            }
            self.wfile.write(json.dumps(payload, ensure_ascii=False).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path == "/api/feedback":
            try:
                content_len = int(self.headers.get("Content-Length", 0))
                body = self.rfile.read(content_len).decode("utf-8")
                data = json.loads(body)
                
                question = clean_html(data.get("question", ""))
                user_answer = clean_html(data.get("userAnswer", ""))
                correct_answer = clean_html(data.get("correctAnswer", ""))
                is_correct = bool(data.get("isCorrect", False))
                bkt = data.get("bkt", {})
                
                try:
                    p_known = float(bkt.get("pKnown", bkt.get("PL", 0.5)))
                except:
                    p_known = 0.5
                try:
                    p_slip = float(bkt.get("pSlip", bkt.get("PS", 0.2)))
                except:
                    p_slip = 0.2
                try:
                    p_guess = float(bkt.get("pGuess", bkt.get("PG", 0.2)))
                except:
                    p_guess = 0.2
                mastery = get_mastery_level(p_known)
                
                print(f"\n[MASUK] Soal: {question[:45]}... | Jawaban: {user_answer} | Kunci: {correct_answer} | Status: {'BENAR' if is_correct else 'SALAH'} | BKT: {mastery} (P={p_known})")
                
                # Jalankan Retrieval: utamakan Query Reformulasi V2 (MRR 0.6900 -> 53 RAG / 7 Fallback)
                refined_q, matched_qid = find_refined_query_v2(question, correct_answer)
                if refined_q:
                    search_query = refined_q
                    print(f"[QUERY V2] Cocok soal {matched_qid} -> pakai refined_query v2")
                else:
                    search_parts = []
                    if correct_answer and correct_answer != "-":
                        search_parts.append(correct_answer)
                    if user_answer and user_answer != "-":
                        search_parts.append(user_answer)
                    if question and question != "-":
                        search_parts.append(question)
                    search_query = " ".join(search_parts) if search_parts else "kaidah ejaan bahasa indonesia"

                context, top_score, top_chunks = retrieve_knowledge(search_query)
                
                if top_score >= SIMILARITY_THRESHOLD:
                    mode = "RAG"
                    context_section = f"=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===\n{context}\n=== AKHIR KUMPULAN KAIDAH EYD ==="
                else:
                    mode = "FALLBACK"
                    context_section = "Kaidah EYD V resmi."

                status_str = "BENAR" if is_correct else "SALAH"
                bkt_guideline = get_bkt_instruction(mastery)
                opening_rule = (
                    'Awali dengan "Jawaban Anda sudah tepat."'
                    if is_correct
                    else f'Awali dengan "Jawaban Anda belum tepat. Jawaban yang benar adalah \'{correct_answer}\'."'
                )

                system_prompt = f"""Anda adalah tutor Bahasa Indonesia untuk aplikasi JagoEYD.
Tugas Anda HANYA menulis teks umpan balik langsung untuk siswa (tanpa mengulang soal, tanpa label "Soal:", "Jawaban Siswa:", "Feedback:", atau "Nilai BKT").

ATURAN WAJIB:
1. {opening_rule} lalu jelaskan alasan kaidah EYD V yang konsisten dengan kunci jawaban '{correct_answer}'.
2. Gaya personalisasi ({mastery}): {bkt_guideline}
3. JANGAN pernah menulis ulang teks soal, kunci jawaban berlabel, atau rubrik BKT. Langsung tulis kalimat umpan baliknya saja."""

                user_prompt = f"""{context_section}

Data pengerjaan siswa:
- Pertanyaan: {question}
- Jawaban siswa: {user_answer}
- Kunci jawaban: {correct_answer}
- Status: {status_str}

Tulis umpan balik langsung untuk siswa:"""

                raw_fb = call_qwen(system_prompt, user_prompt)
                feedback = clean_feedback(raw_fb, correct_answer=correct_answer, is_correct=is_correct)
                
                response_data = {
                    "status": "success",
                    "mode": mode,
                    "top_score": round(top_score, 4),
                    "feedback": feedback
                }
                
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps(response_data, ensure_ascii=False).encode("utf-8"))
                print(f"[BERHASIL] Mode: {mode} (Score: {top_score:.4f}) -> {feedback}")
            except Exception as e:
                import traceback
                print(f"[ERROR]: {e}")
                traceback.print_exc()
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": str(e)}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

def run_server(port=5000):
    server_address = ("", port)
    httpd = ThreadingHTTPServer(server_address, RAGFeedbackHandler)
    print("\n" + "=" * 60)
    print(f"RAG FEEDBACK SERVICE (MULTI-USER) AKTIF DI PORT {port}!")
    print(f"Endpoint: http://localhost:{port}/api/feedback")
    print("Tekan Ctrl+C untuk menghentikan server.")
    print("=" * 60 + "\n")
    httpd.serve_forever()

if __name__ == "__main__":
    run_server()
