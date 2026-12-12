import json
import os
import re
import csv
import time
import requests

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

KNOWLEDGE_PATH = os.path.join(BASE_DIR, "..", "retrieval", "ejaan_retrieval.jsonl")
RETRIEVAL_RESULTS_PATH = os.path.join(BASE_DIR, "..", "evaluation", "retrieval_results_version2.json")
QUESTIONS_PATH = os.path.join(BASE_DIR, "questions.json")
OUTPUT_CSV = os.path.join(BASE_DIR, "new_cb_re3_hasil_rag_v2_bkt_60_soal_ejaan.csv")

# Threshold similarity inner product e5
SIMILARITY_THRESHOLD = 0.835

def load_knowledge(path):
    knowledge = {}
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            doc = json.loads(line)
            knowledge[doc["id"]] = doc
    return knowledge

def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def get_retrieved_docs(top_ids, knowledge):
    docs = []
    for cid in top_ids:
        if cid in knowledge:
            docs.append(knowledge[cid])
    return docs

def format_context(retrieved_docs):
    context = []
    for i, doc in enumerate(retrieved_docs, start=1):
        context.append(f"""[Kaidah {i}] ({doc['metadata'].get('topic', '')})
{doc['retrieval_text']}""")
    return "\n\n".join(context)

def get_mastery_level(p_known, p_slip=None, p_guess=None):
    if p_known >= 0.7:
        return "High Mastery"
    elif p_known >= 0.4:
        return "Medium Mastery"
    else:
        return "Low Mastery"

# Few-shot examples yang mendemonstrasikan variasi personalisasi BKT secara nyata
few_shot_examples = """
CONTOH 1 (High Mastery - Singkat & Langsung ke Inti)
Soal : Benar atau salah pemakaian huruf kapital berikut? Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Status Jawaban : BENAR
Nilai BKT : P(known) : 0.85 (High Mastery)
Feedback : Jawaban Anda sudah benar. Frasa biologi kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital karena bukan nama diri geografi atau instansi resmi.
CONTOH 2 (Medium Mastery - Proporsional, Fokus pada Kekeliruan Konsep)
Soal : Penulisan kata mana yang benar? dimanapun / di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.54 (Medium Mastery)
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'di mana pun'. Kata depan 'di' harus dipisah karena menyatakan tempat, dan partikel 'pun' yang bukan kata hubung juga harus ditulis terpisah.
CONTOH 3 (Low Mastery - Elaboratif, Menjelaskan Kaidah Dasar & Bimbingan)
Soal : Bedakan penulisan yang benar! Manakah bentuk kata serapan baku penunjuk agenda kegiatan?
Jawaban Siswa : jadual
Kunci Jawaban : jadwal
Status Jawaban : SALAH
Nilai BKT : P(known) : 0.21 (Low Mastery) 
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'jadwal'. Menurut kaidah EYD V dan KBBI, penulisan kata serapan yang baku adalah 'jadwal' dengan huruf 'w', sedangkan 'jadual' merupakan bentuk tidak baku. Cermati kembali penulisan kata serapan baku agar pemahaman Anda semakin kuat.
"""

def build_prompt(context, question, user_answer, correct_answer, is_correct, p_known, p_slip, p_guess, mastery_level, is_rag=True):
    status_str = "BENAR" if is_correct else "SALAH"

    context_section = ""
    if is_rag and context:
        context_section = f"""=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===
{context}
=== AKHIR KUMPULAN KAIDAH EYD ==="""
    else:
        context_section = "Kaidah EYD V resmi."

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
- P(known) : {p_known} ({mastery_level})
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
    return prompt

def generate_feedback_ollama(prompt):
    url = "http://localhost:11434/v1/chat/completions"
    payload = {
        "model": "qwen2.5:3b",
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.15,
        "top_p": 0.85
    }
    resp = requests.post(url, json=payload, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    return data["choices"][0]["message"]["content"].strip()

BKT_LEAK_PATTERN = re.compile(r"P\s*\(?\s*(known|slip|guess)\s*\)?\s*:?.*", re.IGNORECASE)
FEEDBACK_PREFIX_PATTERN = re.compile(r"^(Feedback\s*:\s*)+", re.IGNORECASE)

def clean_feedback(text):
    cleaned = FEEDBACK_PREFIX_PATTERN.sub("", text).strip()
    lines = cleaned.split("\n")
    lines = [l for l in lines if not BKT_LEAK_PATTERN.search(l)]
    return " ".join([l.strip() for l in lines if l.strip()])

def main():
    print("Memuat dataset dan knowledge base...")
    knowledge = load_knowledge(KNOWLEDGE_PATH)
    retrieval_results = load_json(RETRIEVAL_RESULTS_PATH)
    questions = load_json(QUESTIONS_PATH)

    question_map = {q["question_id"]: q for q in questions}

    results = []
    print(f"Menjalankan New Qwen RAG Generation V2 (dengan Rubrik Personalisasi BKT) untuk {len(retrieval_results)} soal...\n")

    rag_count = 0
    fallback_count = 0

    for idx, res in enumerate(retrieval_results, start=1):
        qid = res["query_id"]
        q_item = question_map[qid]

        question = q_item["question"]
        user_answer = q_item["user_answer"]
        correct_answer = q_item["correct_answer"]
        explanation = q_item.get("explanation", "")

        is_correct = (user_answer.strip().lower() == correct_answer.strip().lower())
        p_known = q_item["p_known"]
        p_slip = q_item["p_slip"]
        p_guess = q_item["p_guess"]
        mastery_level = get_mastery_level(p_known, p_slip, p_guess)

        top_ids = res["top_5"]
        top_score = res["scores"][0]

        # Tentukan Mode: RAG vs FALLBACK
        if top_score >= SIMILARITY_THRESHOLD:
            mode = "RAG"
            retrieved_docs = get_retrieved_docs(top_ids, knowledge)
            context = format_context(retrieved_docs)
            rag_count += 1
        else:
            mode = "FALLBACK"
            context = ""
            fallback_count += 1

        prompt = build_prompt(
            context=context,
            question=question,
            user_answer=user_answer,
            correct_answer=correct_answer,
            is_correct=is_correct,
            p_known=p_known,
            p_slip=p_slip,
            p_guess=p_guess,
            mastery_level=mastery_level,
            is_rag=(mode == "RAG")
        )

        t0 = time.time()
        raw_feedback = generate_feedback_ollama(prompt)
        elapsed = time.time() - t0

        feedback = clean_feedback(raw_feedback)

        print(f"[{idx}/{len(retrieval_results)}] {qid} | Mode: {mode} (Score: {top_score:.4f}) | {mastery_level} | Selesai {elapsed:.2f}s")

        results.append({
            "question_id": qid,
            "mode": mode,
            "top_score": round(top_score, 4),
            "question": question,
            "student_answer": user_answer,
            "correct_answer": correct_answer,
            "ground_truth_ref": explanation,
            "status_jawaban": "BENAR" if is_correct else "SALAH",
            "bkt_pKnown": p_known,
            "bkt_pSlip": p_slip,
            "bkt_pGuess": p_guess,
            "bkt_mastery": mastery_level,
            "top_5_retrieved": ", ".join(top_ids),
            "rag_feedback": feedback,
            "latency": round(elapsed, 2)
        })

    # Simpan hasil CSV
    fieldnames = list(results[0].keys())
    with open(OUTPUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(results)

    print("\n" + "=" * 50)
    print("PROSES GENERASI RAG V2 (DENGAN BKT) SELESAI!")
    print(f"Total Mode RAG      : {rag_count} soal")
    print(f"Total Mode FALLBACK : {fallback_count} soal")
    print(f"Hasil tersimpan di  : {OUTPUT_CSV}")
    print("=" * 50)

if __name__ == "__main__":
    main()
