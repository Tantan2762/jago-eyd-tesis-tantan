import re
import pandas as pd
from pathlib import Path

from Sastrawi.Stemmer.StemmerFactory import StemmerFactory

# KONFIGURASI

INPUT_CSV = Path("../../generation/new_cb_re3_hasil_rag_v2_bkt_60_soal_ejaan.csv")
OUTPUT_CSV = Path("new_cb_re3_hasil_evaluasi_meteor_v2.csv")

CANDIDATE_COL = "rag_feedback"

REFERENCE_COL = "ground_truth_ref" # hasil buatan dan validasi manusia/ahli

GAMMA = 0.5
BETA = 3

# Bobot Precision Weight
PRECISION_WEIGHT = 0.9

stemmer = StemmerFactory().create_stemmer()


# TOKENISASI DAN STEMMING

def tokenize(text):
    """"Ubah Teks jadi daftar kata"""
    if pd.isna(text):
        return[]

    return re.findall(r"[^\W_]+", str(text).casefold(), flags=re.UNICODE)

def stem_word(word):
    """"hasilkan kata dasar bahasa indonesia"""
    return stemmer.stem(word)


# WORD ALIGNMENT
def align_words(candidate_tokens, reference_tokens):
    """""
    cocokkan kata secara greedy yaitu exact match dulu lalu stemming match
    selanjutnya kembalikan pasangan indeks antara indeks pada kandidat dan pada referensi
    """

    used_candidate = set()
    used_reference = set()
    matches = []

    # 1. Tahap Exat Match
    for i, word in enumerate(candidate_tokens):
        for j, ref_word in enumerate(reference_tokens):
            if j in used_reference:
                continue

            if word == ref_word:
                matches.append((i,j))
                used_candidate.add(i)
                used_reference.add(i)
                break

    # 2. Tahap Stemming Match
    candidate_stems = [
        stem_word(w) for w in candidate_tokens
    ]
    reference_stems = [
        stem_word(w) for w in reference_tokens
    ]

    for i, stem in enumerate(candidate_stems):
        if i in used_candidate:
            continue

        for j, ref_stem in enumerate(reference_tokens):
            if j in used_reference:
                continue

            if stem == ref_stem:
                matches.append((i,j))
                used_candidate.add(i)
                used_reference.add(j)
                break

    # Urut berdasar posisi kata di kandidat
    matches.sort(key=lambda pair: pair[0])

    return matches        


# 4. Tahap Menghitung Chunks
def count_chunks(matches):
    """"
    satu chunk teridir dari pasangan kata beserta posisi yang berurutan pada kandidat dan referensi

    """

    if not matches:
        return 0

    chunks = 1

    for k in range(1, len(matches)):
        previous_candidate, previous_reference = matches[k-1]
        current_candidate, current_reference = matches[k]


        consecutive_candidate = (
            current_candidate == previous_candidate + 1
        )
        consecutive_reference = (
            current_reference == previous_reference + 1
        )

        if not (
            consecutive_candidate and consecutive_reference
        ):
            chunks += 1

    return chunks


# 5. Tahap Perhitungan Meteor
def calculate_meteor(candidate_text, reference_text):
    candidate = tokenize(candidate_text)
    reference = tokenize(reference_text)

    candidate_count = len(candidate)
    reference_count =  len(reference)

    if candidate_count == 0 or reference_count == 0:
        return {
            "matches": 0,
            "candidate_words": candidate_count,
            "reference_words": reference_count,
            "chunks": 0,
            "precision": 0.0,
            "recall": 0.0,
            "f_score": 0.0,
            "penalty": 0.0,
            "meteor_score": 0.0,
        }
    matches = align_words(candidate, reference)
    match_count = len(matches)

    if match_count == 0:
        precision = 0.0
        recall = 0.0
        f_score = 0.0
        chunks = 0
        penalty = 0.0
        meteor = 0.0
    else:

        precision = match_count / candidate_count
        recall = match_count / reference_count
        chunks = count_chunks(matches)

        # Weighted harmonic mean.
        # Gunakan hanya jika sesuai dengan persamaan
        # yang dipilih dalam metodologi penelitian.
        pw = PRECISION_WEIGHT
        rw = 1.0 - pw

        denominator = pw * recall + rw * precision

        f_score = (
            (precision * recall / denominator)
            if denominator > 0 else 0.0
        )

        penalty = GAMMA * (chunks / match_count) ** BETA
        meteor = f_score * (1.0 - penalty)

    return {
        "matches": match_count,
        "candidate_words": candidate_count,
        "reference_words": reference_count,
        "chunks": chunks,
        "precision": precision,
        "recall": recall,
        "f_score": f_score,
        "penalty": penalty,
        "meteor_score": meteor,
    }

# 6. Tahap Pemrosesan CSV
def main():
    if not INPUT_CSV.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {INPUT_CSV.resolve()}"
        )

    df = pd.read_csv(INPUT_CSV)

    required = [CANDIDATE_COL, REFERENCE_COL]
    missing = [col for col in required if col not in df.columns]

    if missing:
        raise ValueError(
            f"Kolom tidak ditemukan dalam CSV: {missing}"
        )

    scores = []

    for _, row in df.iterrows():
        result = calculate_meteor(
            row[CANDIDATE_COL],
            row[REFERENCE_COL],
        )
        scores.append(result)

    score_df = pd.DataFrame(scores)

    output = pd.concat(
        [df.reset_index(drop=True), score_df],
        axis=1,
    )

    output.to_csv(
        OUTPUT_CSV,
        index=False,
        encoding="utf-8-sig",
    )

    print("Evaluasi METEOR selesai.")
    print(f"Jumlah pasangan teks: {len(output)}")
    print(
        "Rata-rata METEOR:",
        round(output["meteor_score"].mean(), 4),
    )
    print(f"Hasil tersimpan di: {OUTPUT_CSV.resolve()}")


if __name__ == "__main__":
    main()