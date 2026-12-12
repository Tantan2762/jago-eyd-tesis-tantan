import json
import os
import re
import threading
import urllib.request
import faiss
import torch
import gradio as gr
import uvicorn
from fastapi import FastAPI, Body
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

FAISS_FILE = os.path.join(BASE_DIR, "knowledge.faiss")
METADATA_FILE = os.path.join(BASE_DIR, "knowledge_metadata.json")
KNOWLEDGE_PATH = os.path.join(BASE_DIR, "ejaan_retrieval.jsonl")

SIMILARITY_THRESHOLD = 0.835
EMBED_MODEL_NAME = "intfloat/multilingual-e5-base"
PORT = int(os.environ.get("PORT", "7860"))

# Mode LLM otomatis:
# - Opsional Cepat (1-2 detik): Jika Secret `LLM_API_KEY` diisi di Settings Space
#   (bisa pakai OpenRouter / Groq gratis tanpa kartu kredit!)
# - Default (0 konfigurasi): Jalankan `Qwen/Qwen2.5-3B-Instruct` langsung di CPU Space!
LLM_API_KEY = os.environ.get("LLM_API_KEY", "").strip()
LLM_API_URL = os.environ.get(
    "LLM_API_URL", "https://api.groq.com/openai/v1/chat/completions"
).strip()
LLM_API_MODEL = os.environ.get("LLM_MODEL", "qwen/qwen3-32b").strip()
LOCAL_MODEL_ID = os.environ.get("LOCAL_MODEL_ID", "Qwen/Qwen2.5-3B-Instruct").strip()

RETRIEVAL_LOCK = threading.Lock()
LLM_LOCK = threading.Lock()

print("=" * 60)
print("MEMULAI JAGOEYD RAG FEEDBACK SERVICE (HF SPACES GRADIO FREE)...")
print("=" * 60)

# 1. Muat Knowledge Base
print("1. Memuat Knowledge Base...")
knowledge_docs = {}
with open(KNOWLEDGE_PATH, "r", encoding="utf-8") as f:
    for line in f:
        if line.strip():
            doc = json.loads(line)
            knowledge_docs[doc["id"]] = doc

with open(METADATA_FILE, "r", encoding="utf-8") as f:
    metadata = json.load(f)

# 2. Muat FAISS Index
print("2. Memuat FAISS Index...")
index = faiss.read_index(FAISS_FILE)
print(f"   FAISS siap dengan {index.ntotal} vektor kaidah.")

# 3. Muat Embedding Model
print(f"3. Memuat Embedding Model ({EMBED_MODEL_NAME})...")
embed_model = SentenceTransformer(EMBED_MODEL_NAME)
print("   Model embedding siap.")

# 4. Muat LLM (Cloud API jika LLM_API_KEY ada, atau Qwen2.5-3B lokal via Transformers)
tokenizer = None
local_model = None
if LLM_API_KEY:
    print(f"4. Mode LLM: Cloud API ({LLM_API_MODEL} via {LLM_API_URL})")
else:
    print(f"4. Mode LLM: Mandiri Lokal ({LOCAL_MODEL_ID})")
    from transformers import AutoModelForCausalLM, AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(LOCAL_MODEL_ID)
    local_model = AutoModelForCausalLM.from_pretrained(
        LOCAL_MODEL_ID,
        torch_dtype=torch.bfloat16,
        low_cpu_mem_usage=True,
    )
    local_model.eval()
    print("   Qwen2.5-3B lokal siap melayani inferensi.")

few_shot_examples = """CONTOH 1
Soal : Benar atau salah pemakaian huruf kapital berikut? Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Status Jawaban : BENAR
Nilai BKT : P(known) : 0.85 (High Mastery) | P(slip) : 0.10 | P(guess) : 0.05
Feedback : Jawaban Anda sudah benar. Frasa biologi kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital karena bukan nama diri geografi atau instansi resmi.

CONTOH 2
Soal : Penulisan kata mana yang benar? dimanapun / di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.54 (Medium Mastery) | P(slip) : 0.18 | P(guess) : 0.12
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'di mana pun'. Kata depan 'di' harus dipisah karena menyatakan tempat, dan partikel 'pun' yang bukan kata hubung juga harus ditulis terpisah.

CONTOH 3
Soal : Bedakan penulisan yang benar! Manakah bentuk kata serapan baku penunjuk agenda kegiatan?
Jawaban Siswa : jadual
Kunci Jawaban : jadwal
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.21 (Low Mastery) | P(slip) : 0.15 | P(guess) : 0.20
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'jadwal'. Menurut kaidah EYD V dan KBBI, penulisan kata serapan yang baku adalah 'jadwal' dengan huruf 'w', sedangkan 'jadual' merupakan bentuk tidak baku. Cermati kembali penulisan kata serapan baku agar pemahaman Anda semakin kuat.
"""


def clean_html(raw_html):
    if not raw_html:
        return ""
    cleanr = re.compile(r"<.*?>")
    cleantext = re.sub(cleanr, "", str(raw_html))
    return cleantext.replace("&nbsp;", " ").replace("&quot;", '"').strip()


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
        q_encoded = embed_model.encode(
            ["query: " + query_clean], convert_to_numpy=True
        ).astype("float32")
        faiss.normalize_L2(q_encoded)
        scores, indices = index.search(q_encoded, 3)

    top_score = float(scores[0][0])
    top_chunks = [metadata[i]["id"] for i in indices[0]]
    docs = [
        knowledge_docs[cid]["retrieval_text"]
        for cid in top_chunks
        if cid in knowledge_docs
    ]
    return "\n\n".join(docs), top_score, top_chunks


def call_llm(prompt):
    if LLM_API_KEY:
        payload = json.dumps(
            {
                "model": LLM_API_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.1,
                "top_p": 0.8,
                "max_tokens": 160,
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            LLM_API_URL,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {LLM_API_KEY}",
                "User-Agent": "JagoEYD-RAG/1.0",
            },
        )
        with urllib.request.urlopen(req, timeout=40) as resp:
            res_data = json.loads(resp.read().decode("utf-8"))
            return res_data["choices"][0]["message"]["content"].strip()

    with LLM_LOCK:
        messages = [{"role": "user", "content": prompt}]
        text = tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True
        )
        inputs = tokenizer([text], return_tensors="pt")
        with torch.no_grad():
            generated_ids = local_model.generate(
                **inputs,
                max_new_tokens=130,
                do_sample=True,
                temperature=0.1,
                top_p=0.8,
                pad_token_id=tokenizer.eos_token_id,
            )
        new_tokens = generated_ids[0][inputs.input_ids.shape[1] :]
        return tokenizer.decode(new_tokens, skip_special_tokens=True).strip()


BKT_LEAK = re.compile(r"P\s*\(?\s*(known|slip|guess)\s*\)?\s*:?.*", re.IGNORECASE)
FEEDBACK_PREFIX = re.compile(r"^(\**\s*Feedback\s*\**\s*:\s*)+", re.IGNORECASE)
THINK_TAG = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


def clean_feedback(text):
    cleaned = THINK_TAG.sub("", text).strip()
    cleaned = FEEDBACK_PREFIX.sub("", cleaned).strip()
    lines = [
        l.strip() for l in cleaned.split("\n") if not BKT_LEAK.search(l) and l.strip()
    ]
    return " ".join(lines)


def generate_rag_response(
    question, user_answer, correct_answer, is_correct, p_known, p_slip, p_guess
):
    question = clean_html(question)
    user_answer = clean_html(user_answer)
    correct_answer = clean_html(correct_answer)
    mastery = get_mastery_level(p_known)

    print(
        f"\n[MASUK] Soal: {question[:45]}... | Jawaban: {user_answer} | Kunci: {correct_answer} | BKT: {mastery} (P={p_known})"
    )

    search_parts = []
    if correct_answer and correct_answer != "-":
        search_parts.append(correct_answer)
    if user_answer and user_answer != "-":
        search_parts.append(user_answer)
    if question and question != "-":
        search_parts.append(question)

    search_query = (
        " ".join(search_parts) if search_parts else "kaidah ejaan bahasa indonesia"
    )
    context, top_score, _ = retrieve_knowledge(search_query)

    if top_score >= SIMILARITY_THRESHOLD:
        mode = "RAG"
        context_section = f"=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===\n{context}\n=== AKHIR KUMPULAN KAIDAH EYD ==="
    else:
        mode = "FALLBACK"
        context_section = "Kaidah EYD V resmi."

    status_str = "BENAR" if is_correct else "SALAH"
    prompt = f"""Anda adalah tutor evaluasi Bahasa Indonesia untuk aplikasi JagoEYD.
Tuliskan feedback pembelajaran yang akurat dan terpersonalisasi untuk siswa berdasarkan informasi soal, kaidah ejaan, dan nilai BKT berikut.

{context_section}

=== CONTOH FORMAT (IKUTI STRUKTURNYA) ===
{few_shot_examples}
=== AKHIR CONTOH ===

INFORMASI SOAL:
Soal:
{question}

Jawaban Siswa:
{user_answer}

Kunci Jawaban:
{correct_answer}

Status Jawaban:
{status_str}

NILAI BKT SISWA:
- P(known) : {p_known} ({mastery})
- P(slip)  : {p_slip}
- P(guess) : {p_guess}

RUBRIK PERSONALISASI BERDASARKAN BKT:
1. Low Mastery (P(known) <= 0.39):
   - Buat feedback dengan penjelasan kaidah yang lebih rinci dan elaboratif (2-3 kalimat) agar siswa memahami konsep dasarnya.
   - Gunakan bahasa yang memotivasi dan berikan arahan untuk memperkuat pemahaman.
2. Medium Mastery (0.40 <= P(known) <= 0.69):
   - Buat feedback dengan penjelasan secukupnya (2 kalimat).
   - Fokus langsung pada bagian konsep atau kata yang masih keliru.
3. High Mastery (P(known) >= 0.70):
   - Buat feedback berupa penjelasan singkat dan padat (1-2 kalimat).
   - Langsung ke inti aturan tanpa perlu mengulang penjelasan dasar dari awal.

ATURAN UMUM PENULISAN FEEDBACK (WAJIB DIIKUTI PERSIS):
1. Format kalimat:
   - Jika Status BENAR: Awali dengan "Jawaban Anda sudah benar." atau "Jawaban Anda sudah tepat." lalu jelaskan alasan kaidahnya sesuai rubrik BKT.
   - Jika Status SALAH: Awali dengan "Jawaban Anda belum tepat. Jawaban yang benar adalah '{correct_answer}'." lalu jelaskan alasan kaidahnya sesuai rubrik BKT.
2. Penjelasan kaidah HARUS konsisten dan sejalan dengan Kunci Jawaban '{correct_answer}', jangan pernah membuat penjelasan yang bertentangan dengan kunci jawaban tersebut.
3. JANGAN menggunakan label pembuka/penutup seperti "Feedback:", "Catatan:", "P(known):", atau format bullet points pada teks umpan balik.
4. JANGAN menyalin contoh kata/kalimat di luar soal yang ada di Few-Shot.

Tulis feedback:"""

    raw_fb = call_llm(prompt)
    feedback = clean_feedback(raw_fb)
    print(f"[BERHASIL] Mode: {mode} (Score: {top_score:.4f}) -> {feedback}")
    return {
        "status": "success",
        "mode": mode,
        "top_score": round(top_score, 4),
        "feedback": feedback,
    }


# ============================================================
# FastAPI App + Endpoint /api/feedback untuk APK JagoEYD
# ============================================================
app = FastAPI(title="JagoEYD RAG Feedback Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "JagoEYD RAG Feedback Service",
        "llm_backend": f"cloud_api ({LLM_API_MODEL})"
        if LLM_API_KEY
        else f"local_transformers ({LOCAL_MODEL_ID})",
        "chunks": int(index.ntotal),
        "endpoint": "/api/feedback (POST)",
    }


@app.post("/api/feedback")
def api_feedback(data: dict = Body(...)):
    try:
        bkt = data.get("bkt", {}) or {}
        try:
            p_known = float(bkt.get("pKnown", bkt.get("PL", 0.5)))
        except Exception:
            p_known = 0.5
        try:
            p_slip = float(bkt.get("pSlip", bkt.get("PS", 0.2)))
        except Exception:
            p_slip = 0.2
        try:
            p_guess = float(bkt.get("pGuess", bkt.get("PG", 0.2)))
        except Exception:
            p_guess = 0.2

        return generate_rag_response(
            question=data.get("question", ""),
            user_answer=data.get("userAnswer", ""),
            correct_answer=data.get("correctAnswer", ""),
            is_correct=bool(data.get("isCorrect", False)),
            p_known=p_known,
            p_slip=p_slip,
            p_guess=p_guess,
        )
    except Exception as e:
        import traceback

        traceback.print_exc()
        return {"status": "error", "message": str(e)}


# ============================================================
# Antarmuka Gradio (untuk tes cepat di browser + syarat Gradio SDK)
# ============================================================
def ui_test(question, user_answer, correct_answer, p_known):
    res = generate_rag_response(
        question=question,
        user_answer=user_answer,
        correct_answer=correct_answer,
        is_correct=(user_answer.strip().lower() == correct_answer.strip().lower()),
        p_known=float(p_known),
        p_slip=0.15,
        p_guess=0.15,
    )
    return f"[{res['mode']} | Score: {res['top_score']}]\n\n{res['feedback']}"


demo = gr.Interface(
    fn=ui_test,
    inputs=[
        gr.Textbox(
            label="Soal",
            value="Penulisan kata yang tepat terdapat pada kalimat?",
        ),
        gr.Textbox(
            label="Jawaban Siswa",
            value="Indonesia berupaya mencapai swa-sembada pangan pada tahun ini.",
        ),
        gr.Textbox(
            label="Kunci Jawaban",
            value="Indonesia berupaya mencapai swasembada pangan pada tahun ini.",
        ),
        gr.Slider(0.0, 1.0, value=0.25, step=0.05, label="Nilai BKT P(known)"),
    ],
    outputs=gr.Textbox(label="Hasil Feedback RAG + BKT"),
    title="JagoEYD RAG + BKT Feedback Service",
    description="Backend API aktif di endpoint POST /api/feedback (dan cek status di GET /health).",
)

# Mount Gradio UI di root "/" — rute FastAPI /api/feedback dan /health tetap diprioritaskan
app = gr.mount_gradio_app(app, demo, path="/")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=PORT)
