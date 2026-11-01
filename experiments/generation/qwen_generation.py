import csv
import json
import re
import time
from pathlib import Path

import ollama


# 1. KONFIGURASI


MODEL_NAME = "qwen2.5:3b"

KNOWLEDGE_PATH = Path("../retrieval/ejaan_retrieval.jsonl")
RETRIEVAL_PATH = Path("../evaluation/retrieval_results.json")
QUESTIONS_PATH = Path("questions.json")

OUTPUT_PATH = Path("hasil_rag_60_soal_ejaan.csv")
FLAGGED_PATH = Path("feedback_perlu_review.csv")

TEMPERATURE = 0.2
TOP_P = 0.9

# True: proses semua hasil retrieval.
# False: hanya proses sejumlah soal sesuai MAX_QUESTIONS.
PROCESS_ALL = True
MAX_QUESTIONS = 5  # hanya digunakan jika PROCESS_ALL = False

# Bila True, program tidak memproses soal yang tidak memiliki knowledge hasil retrieval.
SKIP_IF_NO_CONTEXT = False

# Kolom ID yang mungkin digunakan dalam questions.json.
QUESTION_ID_KEYS = ("question_id", "query_id", "id")



# 2. MEMUAT DATA


def load_json(path):
    """Memuat file JSON dan memberikan pesan error yang mudah dipahami."""
    if not path.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {path.resolve()}\n"
            "Periksa lokasi file pada bagian konfigurasi."
        )

    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_knowledge(path):
    """Memuat knowledge.jsonl menjadi dictionary berdasarkan ID chunk."""
    if not path.exists():
        raise FileNotFoundError(
            f"File knowledge tidak ditemukan: {path.resolve()}"
        )

    knowledge = {}
    with path.open("r", encoding="utf-8") as f:
        for line_number, line in enumerate(f, start=1):
            if not line.strip():
                continue
            try:
                doc = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(
                    f"JSON tidak valid pada {path}, baris {line_number}: {exc}"
                ) from exc

            if "id" not in doc:
                raise ValueError(
                    f"Knowledge pada baris {line_number} tidak memiliki field 'id'."
                )
            knowledge[str(doc["id"])] = doc

    if not knowledge:
        raise ValueError(f"Tidak ada knowledge yang berhasil dimuat dari {path}.")

    return knowledge


def get_question_id(question):
    for key in QUESTION_ID_KEYS:
        if question.get(key) is not None:
            return str(question[key])
    raise KeyError(
        "Data soal tidak memiliki ID. Field yang dicari: "
        + ", ".join(QUESTION_ID_KEYS)
    )


def index_questions(questions_data):
    """Menerima JSON berbentuk list atau objek yang berisi list soal."""
    if isinstance(questions_data, list):
        questions = questions_data
    elif isinstance(questions_data, dict):
        # Mendukung format {"questions": [...]}.
        questions = questions_data.get("questions")
        if not isinstance(questions, list):
            raise ValueError(
                "questions.json berbentuk objek, tetapi tidak ditemukan list "
                "pada key 'questions'. Sesuaikan index_questions() dengan format file."
            )
    else:
        raise ValueError("Format questions.json harus berupa list atau objek berisi list.")

    indexed = {}
    for item in questions:
        qid = get_question_id(item)
        if qid in indexed:
            raise ValueError(f"ID soal duplikat pada questions.json: {qid}")
        indexed[qid] = item

    if not indexed:
        raise ValueError("Tidak ada soal di questions.json.")

    return indexed



# 3. PEMROSESAN DATA DAN BKT

def normalize_answer(value):
    """
    Normalisasi minimal untuk membandingkan jawaban.
    Tidak menghapus perbedaan ejaan karena perbedaan itu dapat menjadi
    bagian yang diuji dalam soal EYD.
    """
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip().casefold()


def determine_correctness(question_item, user_answer, correct_answer):
    """
    Gunakan is_correct dari data sumber jika tersedia.
    Jika tidak, bandingkan jawaban secara literal setelah normalisasi minimal.
    Untuk pilihan ganda dengan kode opsi, sebaiknya simpan kode opsi kanonis.
    """
    if question_item.get("is_correct") is not None:
        value = question_item["is_correct"]
        if isinstance(value, bool):
            return value
        normalized = str(value).strip().casefold()
        if normalized in {"true", "1", "benar", "correct"}:
            return True
        if normalized in {"false", "0", "salah", "incorrect"}:
            return False
        raise ValueError(f"Nilai is_correct tidak dikenali: {value!r}")

    return normalize_answer(user_answer) == normalize_answer(correct_answer)


def get_bkt_values(question_item):
    """Validasi nilai BKT dan kembalikan tiga probabilitas."""
    values = {}
    for key in ("p_known", "p_slip", "p_guess"):
        if key not in question_item:
            raise KeyError(
                f"Soal {get_question_id(question_item)} tidak memiliki '{key}'."
            )
        try:
            value = float(question_item[key])
        except (TypeError, ValueError) as exc:
            raise ValueError(
                f"Nilai {key} pada soal {get_question_id(question_item)} bukan angka."
            ) from exc

        if not 0.0 <= value <= 1.0:
            raise ValueError(
                f"Nilai {key} pada soal {get_question_id(question_item)} "
                "harus berada di antara 0 dan 1."
            )
        values[key] = value

    return values["p_known"], values["p_slip"], values["p_guess"]


def get_mastery_level(p_known, p_slip=None, p_guess=None):
    """
    Kategori penguasaan berdasarkan p_known saja.
    p_slip dan p_guess tetap dicatat sebagai parameter BKT.
    """
    if p_known >= 0.7:
        return "tinggi"
    if p_known >= 0.4:
        return "sedang"
    return "rendah"



# 4. FEW-SHOT EXAMPLES


# Contoh disederhanakan agar status dan feedback konsisten.
# Pastikan semua contoh telah diverifikasi dengan sumber EYD V yang digunakan.
FEW_SHOT_EXAMPLES = """
CONTOH 1
Soal : 
Benar atau salah pemakaian huruf kapital berikut?
Ahli Biologi Kelautan dari National Institute of Water and Atmospheric Research mengatakan, ubur-ubur surai singa mulai muncul di waktu yang tak biasa.
Jawaban Siswa :  salah
Kunci Jawaban :  salah
Status Jawaban :  benar
Penjelasan : Biologi Kelautan pada kalimat tersebut tidak ditulis dengan huruf kapital.
Tingkat Penguasaan : Tinggi
Feedback : Jawaban Anda sudah benar.
 
 
CONTOH 2
Soal : 
Penulisan kata mana yang benar?
dimanapun
di mana pun
Jawaban Siswa : dimana pun
Kunci Jawaban :  di mana pun
Status Jawaban :  salah
Penjelasan : kata depan ditulis terpisah
Tingkat Penguasaan : Sedang
Feedback : Jawaban anda kurang tepat. Penulisan "dimana" seharusnya dipisah menjadi "di mana" karena "di" berfungsi sebagai kata depan yang menunjukkan tempat.
 
CONTOH 3
Soal : 
Benar atau salah pemakaian tanda baca berikut?
Peneliti dari Indonesia sedang mengujicobakan vaksin corona pada tikus, kelinci dan amfibi
Jawaban Siswa : benar
Kunci Jawaban :  salah
Status Jawaban :  salah
Penjelasan : Unsur perincian sebelum dan/atau harus ada tanda koma.
Nilai BKT
Tingkat Penguasaan : Rendah
Feedback : Jawaban Anda belum tepat. Kalimat pada soal tersebut memiliki unsur perincian tikus, kelinci, dan amfibi yang seharusnya dipisahkan dengan tanda koma sebelum kata dan, sehingga penulisannya masih belum sesuai dengan PUEBI. Oleh karena itu, jawaban paling tepat adalah salah karena masih terdapat kesalahan dalam penggunaan tanda baca pada unsur perincian.
 
CONTOH 4
Soal : 
Benar atau salah pemakaian huruf kapital berikut?
Keluarga asal Selandia Baru sedang berjalan-jalan di pinggir pantai Auckland Utara ketika menemukan gumpalan besar yang mirip Gunung Berapi.
Jawaban Siswa : benar
Kunci Jawaban :  salah
Status Jawaban :  salah
Penjelasan : Unsur geografi yang tidak diikuti nama ditulis dengan huruf kecil. Contohnya adalah sebagai berikut. Unsur geografi yang menggunakan nama diri (huruf kapital) yaitu Gunung Merapi, Selat Sunda, Teluk Jakarta, Danau Toba. Sedangkan unsur geografi tanpa nama diri (huruf kecil) yaitu mendaki gunung, menyeberangi selat, berlayar ke teluk, berenang di danau.
Nilai BKT
Tingkat Penguasaan : Rendah
Feedback : Jawaban Anda kurang tepat. Pada kalimat tersebut, frasa gunung berapi tidak diikuti nama diri sehingga unsur geografi tersebut seharusnya ditulis dengan huruf kecil, bukan Gunung Berapi. Sebetulnya anda sudah memahami materi ini dengan baik, ayo perdalam materi ini kembali.
 
CONTOH 5
Soal : 
Benar atau salah pemakaian tanda baca berikut?
Surat-surat ini harap dialamatkan kepada KK Literasi Budaya dan Visual, ITB, Jalan Ganesa 10, Bandung.
 
Jawaban Siswa : salah
Kunci Jawaban :  salah
Status Jawaban :  benar
Penjelasan : Tanda koma digunakan di antara (a) nama dan alamat, (b) bagian-bagian alamat, (c) tempat dan tanggal, serta (d) nama tempat dan wilayah yang ditulis berurutan.
Tingkat Penguasaan : Tinggi
Feedback : Jawaban Anda sudah tepat. Terus perdalam konsep penggunaan tanda baca.

"""



# 5. RAG CONTEXT DAN PROMPT


def get_retrieved_docs(top_ids, knowledge):
    docs = []
    for chunk_id in top_ids or []:
        chunk_id = str(chunk_id)
        if chunk_id in knowledge:
            docs.append(knowledge[chunk_id])
        else:
            print(f"  [PERINGATAN] Chunk {chunk_id!r} tidak ditemukan di knowledge.")
    return docs


def format_context(retrieved_docs):
    blocks = []
    for i, doc in enumerate(retrieved_docs, start=1):
        content = doc.get("retrieval_text") or doc.get("text") or doc.get("rule") or ""
        blocks.append(f"[Knowledge {i}]\nID: {doc['id']}\nContent:\n{content}")
    return "\n\n".join(blocks)


def build_prompt(
    context,
    few_shot_examples,
    question,
    user_answer,
    correct_answer,
    is_correct,
    mastery_level,
):
    status = "BENAR" if is_correct else "SALAH"

    return f"""
Anda adalah tutor Bahasa Indonesia untuk aplikasi JagoEYD.
Berikan feedback pembelajaran yang akurat, singkat, formal, dan suportif.

=== RETRIEVED KNOWLEDGE ===
{context if context.strip() else "[Tidak ada knowledge yang berhasil diambil.]"}
=== END RETRIEVED KNOWLEDGE ===

=== CONTOH GAYA FEEDBACK ===
{few_shot_examples}
=== END CONTOH ===

=== SOAL ===
{question}

=== JAWABAN PENGGUNA ===
{user_answer}

=== KUNCI JAWABAN ===
{correct_answer}

=== STATUS JAWABAN DARI SISTEM ===
{status}

=== TINGKAT PENYESUAIAN FEEDBACK ===
{mastery_level.upper()}

=== INSTRUKSI UNTUK STATUS ===
Status di atas adalah keputusan sistem berbasis pyhthon, bukan keputusan Anda.
Jika status Benar, maka :
- Nyatakan bahwa pengguna sudah benar dalam menjawab pertanyaan
- Jangan menyatakan jawaban salah dan jangan mengganti kunci jawaban
Jika status Salah, maka :
- Nyatakan bahwa jawaban pengguna masih belum tepat.
- Sebutkan kunci jawaban yang benar sesuai dengan kunci jawaban di atas jangan diubah
- Jangan pernah menyebut opsi/kata lain sebagai jawaban benar selain KUNCI JAWABAN.
- Jangan pernah menyatakan atau menyiratkan bahwa jawaban pengguna sebenarnya benar.

=== INSTRUKSI PERSONALISASI BERDASARKAN BKT ===

TINGKAT RENDAH:
- Buat 2-3 kalimat.
- Jika jawaban SALAH:
  1. Nyatakan bahwa jawaban belum tepat dan sebutkan kunci jawaban.
  2. Jelaskan aturan EYD yang relevan dan kaitannya dengan kesalahan siswa.
  3. Jika diperlukan, berikan arahan singkat agar siswa memahami aturan tersebut.
- Jika jawaban BENAR:
  1. Konfirmasikan bahwa jawaban sudah benar.
  2. Jelaskan aturan EYD yang mendasari jawaban tersebut.
- Jangan sekadar menyatakan benar atau salah tanpa penjelasan,
  kecuali knowledge yang tersedia memang tidak cukup untuk menjelaskan.

TINGKAT SEDANG:
- Buat 2 kalimat.
- Jika jawaban SALAH, sebutkan kunci jawaban dan jelaskan
  aturan EYD yang relevan.
- Jika jawaban BENAR, konfirmasikan jawaban dan berikan
  penguatan singkat terhadap aturan yang diuji.

TINGKAT TINGGI:
- Buat 1-2 kalimat.
- Jika jawaban SALAH, tetap jelaskan kesalahan dan aturan EYD
  yang relevan. Jangan hanya memberikan kunci jawaban.
- Jika jawaban BENAR, berikan konfirmasi singkat dan penguatan
  konsep jika diperlukan.

ATURAN UMUM:
- Kategori BKT menentukan kedalaman penjelasan, bukan benar
  atau salahnya jawaban.
- Status jawaban dari sistem tetap menjadi penentu benar atau salah.
- Jangan mengarang aturan yang tidak didukung knowledge.
- Jika knowledge tidak cukup, jangan mengarang penjelasan.

=== ATURAN GROUNDING ===
1. RETRIEVED KNOWLEDGE adalah satu-satunya sumber fakta dan aturan bahasa.
2. FEW-SHOT EXAMPLES hanya boleh dipakai untuk meniru gaya penulisan dan nada,
   BUKAN sebagai sumber fakta atau aturan bahasa.
3. Jangan menggunakan pengetahuan dari luar RETRIEVED KNOWLEDGE.
4. Jangan membuat atau menyimpulkan aturan Bahasa Indonesia yang tidak
   secara eksplisit ada di RETRIEVED KNOWLEDGE.
5. Jika RETRIEVED KNOWLEDGE tidak cukup untuk menjelaskan alasan,
   berikan feedback singkat tanpa menambahkan fakta baru atau contoh karangan sendiri.
6. Jangan membahas knowledge yang tidak relevan dengan soal ini.

=== ATURAN OUTPUT (PALING PENTING, IKUTI PERSIS) ===
- Tulis HANYA 1-3 kalimat feedback dalam Bahasa Indonesia formal.
- JANGAN gunakan heading, label, atau kata seperti "Feedback:", "Alasan:", "Catatan:".
- JANGAN gunakan bullet point, penomoran, atau menuliskan angka P(Known)/P(Slip)/P(Guess).
- JANGAN memberikan contoh tambahan di luar soal ini.
- JANGAN mengulang teks soal secara lengkap.
- Sebutkan kunci jawaban maksimal satu kali.
- Langsung tulis kalimat feedback, tanpa kalimat pembuka seperti "Berikut feedback untuk Anda:".

Tulis feedback-nya sekarang:
""".strip()


# =========================================================
# 6. GENERASI DAN VALIDASI
# =========================================================

BKT_LEAK_PATTERN = re.compile(
    r"\b(?:p[\s_-]*known|p[\s_-]*slip|p[\s_-]*guess|"
    r"p\s*\(\s*(?:known|slip|guess)\s*\))\b",
    re.IGNORECASE,
)


def generate_feedback(prompt):
    response = ollama.chat(
        model=MODEL_NAME,
        messages=[{"role": "user", "content": prompt}],
        options={"temperature": TEMPERATURE, "top_p": TOP_P},
    )
    message = response.get("message", {}).get("content", "")
    if not message.strip():
        raise RuntimeError("Model mengembalikan feedback kosong.")
    return message.strip()


def strip_bkt_leak(text):
    """Hapus baris yang secara eksplisit membocorkan parameter BKT."""
    lines = text.splitlines()
    cleaned = [line for line in lines if not BKT_LEAK_PATTERN.search(line)]
    return "\n".join(cleaned).strip()


def check_status_consistency(feedback_text, is_correct):
    """
    Pemeriksaan heuristik untuk menandai output yang perlu diaudit.
    Bukan validator semantik yang sempurna.
    """
    text_lower = feedback_text.casefold()

    wrong_markers = (
        "belum tepat",
        "kurang tepat",
        "jawaban anda salah",
        "jawaban Anda salah".casefold(),
        "tidak tepat",
    )
    right_markers = (
        "jawaban anda sudah benar",
        "jawaban anda sudah tepat",
        "jawaban anda benar",
        "jawaban anda tepat",
        "sudah benar",
        "sudah tepat",
    )

    if is_correct and any(marker in text_lower for marker in wrong_markers):
        return False, "Status BENAR tetapi feedback mengandung penanda jawaban salah."
    if not is_correct and any(marker in text_lower for marker in right_markers):
        return False, "Status SALAH tetapi feedback mengandung penanda jawaban benar."
    if not feedback_text.strip():
        return False, "Feedback kosong setelah post-processing."
    if BKT_LEAK_PATTERN.search(feedback_text):
        return False, "Feedback masih mengandung istilah parameter BKT."
    return True, ""



# 7. PENYIMPANAN CSV


FIELDNAMES = [
    "question_id",
    "module",
    "bloom_level",
    "question",
    "student_answer",
    "correct_answer",
    "ground_truth_ref",
    "status_jawaban",
    "bkt_pKnown",
    "bkt_pSlip",
    "bkt_pGuess",
    "bkt_mastery",
    "retrieved_chunk_ids",
    "rag_feedback",
    "latency_seconds",
    "generation_status",
    "error_message",
    "needs_manual_review",
    "review_reason",
]


def save_csv(path, rows, fieldnames=FIELDNAMES):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


# =========================================================
# 8. PIPELINE UTAMA
# =========================================================

def main():
    print("=" * 64)
    print("PIPELINE GENERATION FEEDBACK JAGOEYD")
    print("=" * 64)

    knowledge = load_knowledge(KNOWLEDGE_PATH)
    retrieval_results = load_json(RETRIEVAL_PATH)
    question_data = index_questions(load_json(QUESTIONS_PATH))

    if not isinstance(retrieval_results, list):
        raise ValueError("retrieval_results.json harus berupa list.")

    # Validasi ID sebelum memulai pemanggilan model.
    missing_ids = [
        str(item.get("query_id"))
        for item in retrieval_results
        if str(item.get("query_id")) not in question_data
    ]
    if missing_ids:
        raise ValueError(
            "ID retrieval tidak ditemukan di questions.json: "
            + ", ".join(missing_ids)
        )

    jobs = retrieval_results if PROCESS_ALL else retrieval_results[:MAX_QUESTIONS]
    print(f"Jumlah knowledge : {len(knowledge)}")
    print(f"Jumlah data soal : {len(question_data)}")
    print(f"Jumlah retrieval : {len(retrieval_results)}")
    print(f"Soal yang diproses: {len(jobs)}")
    print(f"Model: {MODEL_NAME}\n")

    results = []
    flagged_results = []

    for index, retrieval_item in enumerate(jobs, start=1):
        question_id = str(retrieval_item["query_id"])
        item = question_data[question_id]

        question = str(item.get("question", ""))
        user_answer = str(item.get("user_answer", ""))
        correct_answer = str(item.get("correct_answer", ""))
        ground_truth_ref = item.get(
            "ground_truth_ref",
            item.get("explanation", item.get("penjelasan", "")),
        )
        module = item.get("module_name", item.get("module", ""))
        bloom_value = item.get("bloom_level", "")
        bloom_level = f"C{bloom_value}" if bloom_value != "" else ""

        is_correct = determine_correctness(item, user_answer, correct_answer)
        p_known, p_slip, p_guess = get_bkt_values(item)
        mastery_level = get_mastery_level(p_known, p_slip, p_guess)

        top_ids = retrieval_item.get(
            "top_5",
            retrieval_item.get("top_5_ids", retrieval_item.get("top_k", [])),
        )
        retrieved_docs = get_retrieved_docs(top_ids, knowledge)
        context = format_context(retrieved_docs)

        result_row = {
            "question_id": question_id,
            "module": module,
            "bloom_level": bloom_level,
            "question": question,
            "student_answer": user_answer,
            "correct_answer": correct_answer,
            "ground_truth_ref": ground_truth_ref,
            "status_jawaban": "BENAR" if is_correct else "SALAH",
            "bkt_pKnown": p_known,
            "bkt_pSlip": p_slip,
            "bkt_pGuess": p_guess,
            "bkt_mastery": mastery_level,
            "retrieved_chunk_ids": "|".join(str(x) for x in (top_ids or [])),
            "rag_feedback": "",
            "latency_seconds": "",
            "generation_status": "",
            "error_message": "",
            "needs_manual_review": False,
            "review_reason": "",
        }

        print(f"[{index}/{len(jobs)}] Memproses {question_id} ...")
        print(f"  Status sistem: {result_row['status_jawaban']}")
        print(f"  BKT mastery: {mastery_level}")
        print(f"  Retrieved: {result_row['retrieved_chunk_ids']}")

        if not context.strip() and SKIP_IF_NO_CONTEXT:
            result_row["generation_status"] = "SKIPPED_NO_CONTEXT"
            result_row["needs_manual_review"] = True
            result_row["review_reason"] = "Tidak ada konteks retrieval."
            result_row["error_message"] = "Generation dilewati karena konteks kosong."
            flagged_results.append(result_row.copy())
            results.append(result_row)
            save_csv(OUTPUT_PATH, results)
            print("  Dilewati: konteks retrieval kosong.\n")
            continue

        prompt = build_prompt(
            context=context,
            few_shot_examples=FEW_SHOT_EXAMPLES,
            question=question,
            user_answer=user_answer,
            correct_answer=correct_answer,
            is_correct=is_correct,
            mastery_level=mastery_level,
        )

        start_time = time.perf_counter()
        try:
            raw_feedback = generate_feedback(prompt)
            elapsed = time.perf_counter() - start_time
            feedback = strip_bkt_leak(raw_feedback)

            is_consistent, reason = check_status_consistency(feedback, is_correct)
            result_row["rag_feedback"] = feedback
            result_row["latency_seconds"] = round(elapsed, 3)
            result_row["generation_status"] = "SUCCESS"

            if not is_consistent:
                result_row["needs_manual_review"] = True
                result_row["review_reason"] = reason
                flagged_results.append(result_row.copy())

            print(f"  Feedback: {feedback}")
            print(f"  Latency: {elapsed:.2f} detik")
            if not is_consistent:
                print(f"  [REVIEW] {reason}")

        except Exception as exc:
            elapsed = time.perf_counter() - start_time
            result_row["latency_seconds"] = round(elapsed, 3)
            result_row["generation_status"] = "ERROR"
            result_row["error_message"] = f"{type(exc).__name__}: {exc}"
            result_row["needs_manual_review"] = True
            result_row["review_reason"] = "Generasi gagal; periksa error_message."
            flagged_results.append(result_row.copy())
            print(f"  [ERROR] {type(exc).__name__}: {exc}")

        # Simpan setiap iterasi agar hasil yang sudah ada tidak hilang.
        results.append(result_row)
        save_csv(OUTPUT_PATH, results)
        print()

    save_csv(OUTPUT_PATH, results)

    if flagged_results:
        save_csv(
            FLAGGED_PATH,
            flagged_results,
            fieldnames=FIELDNAMES,
        )

    success_count = sum(r["generation_status"] == "SUCCESS" for r in results)
    error_count = sum(r["generation_status"] == "ERROR" for r in results)
    review_count = sum(bool(r["needs_manual_review"]) for r in results)

    print("=" * 64)
    print("RINGKASAN")
    print("=" * 64)
    print(f"Total diproses : {len(results)}")
    print(f"Berhasil       : {success_count}")
    print(f"Gagal          : {error_count}")
    print(f"Perlu review   : {review_count}")
    print(f"CSV hasil      : {OUTPUT_PATH.resolve()}")
    if flagged_results:
        print(f"CSV review     : {FLAGGED_PATH.resolve()}")


if __name__ == "__main__":
    main()
