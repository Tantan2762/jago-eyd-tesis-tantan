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
OUTPUT_CSV = os.path.join(BASE_DIR, "re3_hasil_rag_v2_60_soal_ejaan.csv")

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

def get_mastery_level(p_known, p_slip, p_guess):
    if p_known >= 0.7:
        return "tinggi"
    elif p_known >= 0.4:
        return "sedang"
    else:
        return "rendah"

# Few-shot examples yang bersih, padat, dan mencerminkan pola ground truth
few_shot_examples = """CONTOH 1
Soal : Benar atau salah pemakaian huruf kapital berikut? Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa : salah
Kunci Jawaban : salah
Status Jawaban : BENAR
Feedback : Jawaban Anda sudah benar. Frasa biologi kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital karena bukan nama diri geografi atau instansi resmi.

CONTOH 2
Soal : Penulisan kata mana yang benar? dimanapun / di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban : di mana pun
Status Jawaban : SALAH
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'di mana pun' karena kata 'mana' menyatakan tempat sehingga kata depan 'di' harus dipisah, dan partikel 'pun' yang bukan kata hubung juga harus ditulis terpisah.

CONTOH 3
Soal : Bedakan penulisan yang benar! Manakah bentuk kata serapan baku penunjuk agenda kegiatan?
Jawaban Siswa : jadual
Kunci Jawaban : jadwal
Status Jawaban : SALAH
Feedback : Jawaban Anda belum tepat. Jawaban yang benar adalah 'jadwal'. Menurut EYD V dan KBBI, penulisan kata serapan yang baku adalah 'jadwal', sedangkan 'jadual' merupakan bentuk tidak baku.
"""

def build_prompt(context, question, user_answer, correct_answer, is_correct, mastery_level, is_rag=True):
    status_str = "BENAR" if is_correct else "SALAH"

    context_section = ""
    if is_rag and context:
        context_section = f"""=== KUMPULAN KAIDAH EYD (RETRIEVED KNOWLEDGE) ===
{context}
=== AKHIR KUMPULAN KAIDAH EYD ==="""
    else:
        context_section = "Kaidah EYD V resmi."

    prompt = f"""Anda adalah tutor evaluasi Bahasa Indonesia untuk aplikasi JagoEYD.
Tuliskan feedback ringkas dan akurat untuk siswa berdasarkan informasi berikut.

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

ATURAN PENULISAN FEEDBACK (WAJIB DIIKUTI PERSIS):
1. Tulis HANYA 1 sampai 2 kalimat saja. Langsung ke inti penjelasan tanpa basa-basi.
2. Format kalimat:
   - Jika Status BENAR: Awali dengan "Jawaban Anda sudah benar." atau "Jawaban Anda sudah tepat." lalu jelaskan alasan kaidahnya secara ringkas.
   - Jika Status SALAH: Awali dengan "Jawaban Anda belum tepat. Jawaban yang benar adalah '{correct_answer}'." lalu jelaskan alasan kaidahnya secara ringkas berdasarkan aturan ejaan.
3. JANGAN menambahkan kalimat motivasi atau penyemangat seperti "Tetap semangat belajar", "Terus perdalam materi", dsb.
4. JANGAN menggunakan label pembuka seperti "Feedback:", "Catatan:", atau bullet point.
5. JANGAN menyalin contoh kata/kalimat di luar soal yang ada di Few-Shot.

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
    print(f"Menjalankan Qwen Generation V2 (Optimasi Ground Truth Match) untuk {len(retrieval_results)} soal...\n")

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
            mastery_level=mastery_level,
            is_rag=(mode == "RAG")
        )

        t0 = time.time()
        raw_feedback = generate_feedback_ollama(prompt)
        elapsed = time.time() - t0

        feedback = clean_feedback(raw_feedback)

        print(f"[{idx}/{len(retrieval_results)}] {qid} | Mode: {mode} (Score: {top_score:.4f}) | Selesai {elapsed:.2f}s")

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
    print("PROSES GENERASI RAG V2 SELESAI!")
    print(f"Total Mode RAG      : {rag_count} soal")
    print(f"Total Mode FALLBACK : {fallback_count} soal")
    print(f"Hasil tersimpan di  : {OUTPUT_CSV}")
    print("=" * 50)

if __name__ == "__main__":
    main()
