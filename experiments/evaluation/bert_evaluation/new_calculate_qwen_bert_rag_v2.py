import pandas as pd
from pathlib import Path
from bert_score import score

# KONFIGURASI

INPUT_CSV = Path("../../generation/new_cb_re3_hasil_rag_v2_bkt_60_soal_ejaan.csv")
OUTPUT_CSV = Path("new_cb_re3_hasil_evaluasi_rag_bert_v2.csv")
SUMMARY_CSV = Path("new_cb_re3_ringkasan_rag_bertscore_v2_bkt.csv")

CANDIDATE_COL = "rag_feedback"

REFERENCE_COL = "ground_truth_ref"

BKT_COL = "bkt_mastery"

MODEL_TYPE = "bert-base-multilingual-cased"



# Hitung BERTScore
def hitung_bert(valid_df, candidates, references):
    print("Menghitung BERTScore...")
    P, R, F1 =  score(
        candidates,
        references,
        model_type = MODEL_TYPE,
        verbose=True,
        rescale_with_baseline=False,
    )


    # Konversi nilai jadi float untuk CSV
    valid_df["bertscore_precision"] = P.tolist()
    valid_df["bertscore_recall"] = R.tolist()
    valid_df["bertscore_f1"] = F1.tolist()

    return valid_df


def hasil(valid_df):
    # Simpan hasil tiap soal
    valid_df.to_csv(
        OUTPUT_CSV,
        index=False,
        encoding="utf-8-sig",
    )

    # Ringkasan keseluruhan

    overall =  pd.DataFrame([{
        "jumlah_soal": len(valid_df),
        "mean_precision": valid_df[
            "bertscore_precision"
        ].mean(),
        "mean_recall": valid_df[
            "bertscore_recall"
        ].mean(),
        "mean_f1": valid_df[
            "bertscore_f1"
        ].mean(),
    }])


    # Ringkasan per kategori BKT
    by_bkt = (
        valid_df
        .groupby(BKT_COL, dropna=False)
        .agg(
            jumlah_soal=("bertscore_f1", "count"),
            mean_precision=("bertscore_precision", "mean"),
            mean_recall=("bertscore_recall", "mean"),
            mean_f1=("bertscore_f1", "mean"),
        )
        .reset_index()
        .rename(columns={BKT_COL: "kategori"})
    )

    summary = pd.concat(
        [overall, by_bkt],
        ignore_index=True,
    )

    summary.to_csv(
        SUMMARY_CSV,
        index=False,
        encoding="utf-8-sig",
    )

    return summary

def main():
    # Memuat CSV

    if not INPUT_CSV.exists():
        raise FileNotFoundError(
            f"File tidak ditemukan: {INPUT_CSV.resolve()}"

        )
    df = pd.read_csv(INPUT_CSV)

    required_columns = [
        CANDIDATE_COL,
        REFERENCE_COL,
        BKT_COL,
    ]

    missing = [
        col for col in required_columns
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Kolom tidak ditemukan: {missing}"
        )

    # Hilangkan baris yang tidak memiliki candidate/reference.
    # Simpan hanya baris yang bisa dievaluasi.
    valid_mask = (
        df[CANDIDATE_COL].notna()
        & df[REFERENCE_COL].notna()
        & df[CANDIDATE_COL].astype(str).str.strip().ne("")
        & df[REFERENCE_COL].astype(str).str.strip().ne("")
    )

    excluded_count = int((~valid_mask).sum())
    valid_df = df.loc[valid_mask].copy()

    if valid_df.empty:
        raise ValueError(
            "Tidak ada pasangan candidate dan reference yang valid."
        )

    candidates = valid_df[CANDIDATE_COL].astype(str).tolist()
    references = valid_df[REFERENCE_COL].astype(str).tolist()

    print(f"Jumlah data CSV        : {len(df)}")
    print(f"Pasangan yang dievaluasi: {len(valid_df)}")
    print(f"Baris yang dilewati    : {excluded_count}")
    print(f"Model                  : {MODEL_TYPE}")


    valid_df = hitung_bert(
        valid_df,
        candidates,
        references,
    )
    summary = hasil(valid_df)

    # Tampilkan Hasil
    print("\n=== RATA-RATA BERTSCORE ===")
    print(
        summary.round(4).to_string(index=False)
    )

    print(f"\nHasil per soal : {OUTPUT_CSV.resolve()}")
    print(f"Ringkasan BKT  : {SUMMARY_CSV.resolve()}")

if __name__ == "__main__":
    main()