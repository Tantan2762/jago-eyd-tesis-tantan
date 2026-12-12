import json
import os
import re
import threading
import urllib.request
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
KB_PATHS = [
    os.path.join(BASE_DIR, "ragKnowledgeBase.json"),
    os.path.join(BASE_DIR, "..", "services", "ragKnowledgeBase.json"),
]
CACHE_PATH = os.path.join(BASE_DIR, "feedback_cache.json")
CACHE_LOCK = threading.Lock()
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434/api/chat")
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "qwen2.5:3b")
PORT = int(os.environ.get("PORT", "5000"))

print("=" * 60)
print("MEMULAI JAGOEYD RAG FEEDBACK SERVICE (VPS LIGHTWEIGHT)...")
print("=" * 60)

kb_path = next((p for p in KB_PATHS if os.path.exists(p)), None)
if not kb_path:
    raise FileNotFoundError(
        "ragKnowledgeBase.json tidak ditemukan. Letakkan di folder yang sama dengan rag_service_vps.py."
    )

with open(kb_path, "r", encoding="utf-8") as f:
    RAG_KB = json.load(f)

SIMILARITY_THRESHOLD = float(RAG_KB.get("similarity_threshold", 0.835))
CHUNKS = RAG_KB.get("chunks", {})
FAISS_INDEX_V2 = RAG_KB.get("faiss_index_v2", [])
print(
    f"   Knowledge Base siap: {len(CHUNKS)} kaidah EYD V | {len(FAISS_INDEX_V2)} indeks FAISS v2 (threshold={SIMILARITY_THRESHOLD})"
)

FEEDBACK_CACHE = {}
if os.path.exists(CACHE_PATH):
    try:
        with open(CACHE_PATH, "r", encoding="utf-8") as cf:
            FEEDBACK_CACHE = json.load(cf)
        print(f"   Cache feedback siap: {len(FEEDBACK_CACHE)} entri tersimpan.")
    except Exception:
        FEEDBACK_CACHE = {}


def save_cache():
    try:
        with open(CACHE_PATH, "w", encoding="utf-8") as cf:
            json.dump(FEEDBACK_CACHE, cf, ensure_ascii=False)
    except Exception:
        pass


def clean_html(raw_html):
    if not raw_html:
        return ""
    cleantext = re.sub(r"<[^>]*>", "", str(raw_html))
    return cleantext.replace("&nbsp;", " ").replace("&quot;", '"').strip()


def normalize_text(s):
    s = clean_html(s).lower()
    s = re.sub(r"[^a-z0-9\s'-]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def tokenize(s):
    norm = normalize_text(s)
    if not norm:
        return []
    return [t for t in norm.split(" ") if len(t) > 1]


def get_mastery_level(p_known):
    if p_known >= 0.7:
        return "High Mastery"
    elif p_known >= 0.4:
        return "Medium Mastery"
    else:
        return "Low Mastery"


def get_bkt_instruction(mastery):
    if mastery == "Low Mastery":
        return (
            "Level Low Mastery (BUTUH PENJELASAN RINCI & MOTIVASI): "
            "Tulis 3-4 kalimat lengkap (~45-65 kata): "
            "(1) Awali dengan koreksi jawaban yang benar, "
            "(2) jelaskan kaidah EYD V secara rinci dengan bahasa yang mudah dipahami, "
            "(3) jelaskan singkat mengapa jawaban siswa belum sesuai kaidah tersebut, "
            "(4) WAJIB akhiri dengan 1 kalimat motivasi yang menyemangati siswa untuk terus berlatih."
        )
    elif mastery == "Medium Mastery":
        return (
            "Level Medium Mastery (PROPORSIONAL): "
            "Tulis tepat 2 kalimat (~25-35 kata): "
            "Kalimat 1 koreksi jawaban yang benar, kalimat 2 langsung jelaskan inti kaidah EYD V pada bagian yang keliru. "
            "JANGAN tambahkan kalimat motivasi."
        )
    else:
        return (
            "Level High Mastery (SANGAT RINGKAS & PADAT): "
            "Tulis maksimal 1-2 kalimat pendek (<= 20 kata total): "
            "langsung sebut jawaban yang benar dan alasan kaidahnya secara padat tanpa basa-basi."
        )


def get_bkt_num_predict(mastery):
    if mastery == "Low Mastery":
        return 190
    elif mastery == "Medium Mastery":
        return 100
    return 55


def retrieve_knowledge_v2(question, user_answer, correct_answer):
    q_norm = normalize_text(question)
    ans_norm = normalize_text(correct_answer)

    best_entry = None
    best_match_score = 0.0

    for entry in FAISS_INDEX_V2:
        e_q = normalize_text(entry.get("q", ""))
        e_ans = normalize_text(entry.get("ans", ""))
        e_sent = normalize_text(entry.get("sentence", ""))

        if (
            ans_norm
            and e_ans
            and ans_norm == e_ans
            and (
                (e_sent and e_sent in q_norm)
                or (e_q and (e_q in q_norm or q_norm in e_q))
            )
        ):
            best_entry = entry
            best_match_score = 1.0
            break

        entry_tokens = set(
            tokenize(f"{entry.get('q', '')} {entry.get('ans', '')} {entry.get('sentence', '')}")
        )
        query_tokens = set(tokenize(f"{question} {correct_answer} {user_answer}"))
        if not entry_tokens or not query_tokens:
            continue

        jaccard = len(entry_tokens & query_tokens) / len(entry_tokens | query_tokens)
        if ans_norm and e_ans and ans_norm == e_ans:
            jaccard += 0.35

        if jaccard > best_match_score:
            best_match_score = jaccard
            best_entry = entry

    if best_entry and best_match_score >= 0.45:
        top_ids = best_entry.get("top_3", [])[:2]
        top_score = float(best_entry.get("top_score", 0.0))
        docs = [
            CHUNKS[cid]["text"][:500]
            for cid in top_ids
            if cid in CHUNKS and CHUNKS[cid].get("text")
        ]
        return "\n\n".join(docs), top_score, top_ids, f"faiss_v2:{best_entry.get('id')}"

    # Fallback keyword retrieval langsung ke 28 dokumen EYD V (jika soal di luar 60 soal)
    q_tokens = set(tokenize(f"{correct_answer} {user_answer} {question}"))
    scored = []
    for cid, info in CHUNKS.items():
        c_tokens = tokenize(f"{info.get('topic', '')} {info.get('text', '')}")
        hits = sum(1 for tok in c_tokens if tok in q_tokens)
        if hits > 0:
            scored.append((hits, cid, info.get("text", "")[:650]))
    scored.sort(reverse=True)
    top3 = scored[:3]
    return (
        "\n\n".join(item[2] for item in top3),
        0.85 if top3 else 0.5,
        [item[1] for item in top3],
        "keyword_fallback",
    )


def call_qwen(system_prompt, user_prompt, num_predict=110):
    payload = json.dumps(
        {
            "model": OLLAMA_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": False,
            "keep_alive": -1,
            "options": {
                "temperature": 0.1,
                "top_p": 0.8,
                "num_predict": num_predict,
                "num_ctx": 1536,
                "num_thread": 4,
            },
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        res_data = json.loads(resp.read().decode("utf-8"))
        if "message" in res_data:
            return res_data["message"]["content"].strip()
        return res_data["choices"][0]["message"]["content"].strip()


BKT_LEAK = re.compile(
    r"(P\s*\(?\s*(known|slip|guess)\s*\)?|NILAI BKT|RUBRIK PERSONALISASI|Status Jawaban\s*:|Kunci Jawaban\s*:|Jawaban Siswa\s*:|^CONTOH\s+\d|^Soal\s*:)",
    re.IGNORECASE,
)
FEEDBACK_PREFIX = re.compile(r"^(\**\s*Feedback\s*\**\s*:\s*)+", re.IGNORECASE)


def clean_feedback(text, correct_answer="", is_correct=False):
    if not text:
        return ""
    fb_split = re.split(r"\**\s*Feedback\s*\**\s*:\s*", text, flags=re.IGNORECASE)
    candidate = fb_split[-1].strip() if len(fb_split) > 1 else text.strip()
    candidate = FEEDBACK_PREFIX.sub("", candidate).strip()
    lines = [
        l.strip()
        for l in candidate.split("\n")
        if l.strip() and not BKT_LEAK.search(l)
    ]
    cleaned = " ".join(lines).strip()
    if not cleaned or BKT_LEAK.search(cleaned):
        if is_correct:
            return "Jawaban Anda sudah tepat sesuai kaidah EYD V."
        if correct_answer and correct_answer != "-":
            return f"Jawaban Anda belum tepat. Jawaban yang benar adalah '{correct_answer}' sesuai kaidah EYD V."
        return "Jawaban Anda belum tepat. Cermati kembali kaidah penulisan EYD V pada soal ini."
    # UI sudah memakai ScrollView, jadi hanya jaga batas aman ekstrem agar tidak terpotong di tengah kalimat
    max_chars = 650
    if len(cleaned) > max_chars:
        truncated = cleaned[:max_chars]
        last_dot = truncated.rfind(".")
        if last_dot >= 150:
            cleaned = truncated[: last_dot + 1].strip()
        else:
            cleaned = truncated.rsplit(" ", 1)[0].rstrip(",;:") + "."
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
                "service": "JagoEYD RAG Feedback Service (VPS)",
                "model": OLLAMA_MODEL,
                "endpoint": "/api/feedback (POST)",
            }
            self.wfile.write(json.dumps(payload, ensure_ascii=False).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path != "/api/feedback":
            self.send_response(404)
            self.end_headers()
            return

        try:
            content_len = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_len).decode("utf-8")
            data = json.loads(body)

            question = clean_html(data.get("question", ""))
            user_answer = clean_html(data.get("userAnswer", ""))
            correct_answer = clean_html(data.get("correctAnswer", ""))
            is_correct = bool(data.get("isCorrect", False))
            bkt = data.get("bkt") or {}

            try:
                p_known = float(bkt.get("pKnown", bkt.get("PL", 0.5)))
            except Exception:
                p_known = 0.5

            mastery = get_mastery_level(p_known)
            print(
                f"\n[MASUK] Soal: {question[:45]}... | Jawaban: {user_answer} | Kunci: {correct_answer} | Status: {'BENAR' if is_correct else 'SALAH'} | BKT: {mastery} (P={p_known})"
            )

            context, top_score, top_chunks, source = retrieve_knowledge_v2(
                question, user_answer, correct_answer
            )

            if source.startswith("faiss_v2:"):
                cache_key = f"{source}|{int(is_correct)}|{mastery}"
            else:
                cache_key = f"{normalize_text(question)}|{normalize_text(correct_answer)}|{int(is_correct)}|{mastery}"

            with CACHE_LOCK:
                cached_resp = FEEDBACK_CACHE.get(cache_key)
            if cached_resp:
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self._set_cors_headers()
                self.end_headers()
                self.wfile.write(
                    json.dumps(cached_resp, ensure_ascii=False).encode("utf-8")
                )
                print(
                    f"[CACHE HIT 0.1s] Source: {source} | Mode: {cached_resp.get('mode')} | BKT: {mastery} -> {cached_resp.get('feedback')}"
                )
                return

            if top_score >= SIMILARITY_THRESHOLD and context:
                mode = "RAG"
                context_section = (
                    f"=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===\n"
                    f"{context}\n"
                    f"=== AKHIR KUMPULAN KAIDAH EYD ==="
                )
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

            raw_fb = call_qwen(
                system_prompt,
                user_prompt,
                num_predict=get_bkt_num_predict(mastery),
            )
            feedback = clean_feedback(
                raw_fb, correct_answer=correct_answer, is_correct=is_correct
            )

            response_data = {
                "status": "success",
                "mode": mode,
                "source": source,
                "top_score": round(top_score, 4),
                "feedback": feedback,
            }

            with CACHE_LOCK:
                FEEDBACK_CACHE[cache_key] = response_data
                save_cache()

            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self._set_cors_headers()
            self.end_headers()
            self.wfile.write(
                json.dumps(response_data, ensure_ascii=False).encode("utf-8")
            )
            print(
                f"[BERHASIL] Mode: {mode} | Source: {source} (Score: {top_score:.4f}) -> {feedback}"
            )
        except Exception as e:
            import traceback

            print(f"[ERROR]: {e}")
            traceback.print_exc()
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self._set_cors_headers()
            self.end_headers()
            self.wfile.write(
                json.dumps({"status": "error", "message": str(e)}).encode("utf-8")
            )


def run_server(port=PORT):
    server_address = ("", port)
    httpd = ThreadingHTTPServer(server_address, RAGFeedbackHandler)
    print("\n" + "=" * 60)
    print(f"RAG FEEDBACK SERVICE (VPS 24/7) AKTIF DI PORT {port}!")
    print(f"Model Ollama : {OLLAMA_MODEL}")
    print(f"Endpoint     : http://localhost:{port}/api/feedback")
    print("=" * 60 + "\n")
    httpd.serve_forever()


if __name__ == "__main__":
    run_server()
