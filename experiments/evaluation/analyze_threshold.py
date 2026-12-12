import json
import os

# Path ke file hasil retrieval V2
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RETRIEVAL_FILE = os.path.join(BASE_DIR, "retrieval_results_version2.json")

def main():
    if not os.path.exists(RETRIEVAL_FILE):
        print(f"File tidak ditemukan: {RETRIEVAL_FILE}")
        return

    with open(RETRIEVAL_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)

    hits_top5 = []
    miss_top5 = []

    hits_top1 = []
    miss_top1 = []

    for item in data:
        qid = item["query_id"]
        relevant = set(item["relevant_chunks"])
        top_1 = set(item["top_1"])
        top_5 = set(item["top_5"])
        score_1 = item["scores"][0]  # Skor similarity tertinggi (dokumen peringkat 1)

        # Evaluasi Top-1
        if len(top_1.intersection(relevant)) > 0:
            hits_top1.append((qid, score_1))
        else:
            miss_top1.append((qid, score_1))

        # Evaluasi Top-5
        if len(top_5.intersection(relevant)) > 0:
            hits_top5.append((qid, score_1))
        else:
            miss_top5.append((qid, score_1))

    total = len(data)

    print("=" * 60)
    print("ANALISIS SIMILARITY SCORE UNTUK THRESHOLD FALLBACK")
    print("=" * 60)
    print(f"Total Pertanyaan (Query): {total}")
    print(f"- Masuk Top-5 (Hit) : {len(hits_top5)} soal ({len(hits_top5)/total*100:.1f}%)")
    print(f"- Gagal Top-5 (Miss): {len(miss_top5)} soal ({len(miss_top5)/total*100:.1f}%)")

    # Statistik Skor untuk Top-5
    hit_scores = [sc for _, sc in hits_top5]
    miss_scores = [sc for _, sc in miss_top5]

    print("\n--- STATISTIK SKOR TOP-1 ---")
    if hit_scores:
        print(f"HIT  (Dokumen Relevan Ditemukan):")
        print(f"  Rata-rata Skor : {sum(hit_scores)/len(hit_scores):.4f}")
        print(f"  Skor Minimum   : {min(hit_scores):.4f}")
        print(f"  Skor Maksimum  : {max(hit_scores):.4f}")

    if miss_scores:
        print(f"\nMISS (Dokumen Relevan Gagal Ditemukan):")
        print(f"  Rata-rata Skor : {sum(miss_scores)/len(miss_scores):.4f}")
        print(f"  Skor Minimum   : {min(miss_scores):.4f}")
        print(f"  Skor Maksimum  : {max(miss_scores):.4f}")

        print("\nDetail Soal yang Miss di Top-5:")
        for qid, sc in miss_top5:
            print(f"  - {qid:<10} | score_1 = {sc:.4f}")

    # Rekomendasi Threshold
    print("\n" + "=" * 60)
    print("REKOMENDASI THRESHOLD FALLBACK")
    print("=" * 60)
    if miss_scores and hit_scores:
        max_miss = max(miss_scores)
        min_hit = min(hit_scores)
        
        # Titik pisah aman
        threshold_candidate = round((max_miss + min_hit) / 2, 3)
        print(f"Skor Maksimum yang Miss : {max_miss:.4f}")
        print(f"Skor Minimum yang Hit  : {min_hit:.4f}")
        print(f"-> Ambang Batas Ideal (Threshold): {max_miss:.4f} (atau ~0.835)")
        print("\nAturan Fallback:")
        print(f"  IF top_score >= {max_miss:.4f} -> Mode RAG (Suntikkan Knowledge)")
        print(f"  IF top_score <  {max_miss:.4f} -> Mode Fallback (Tanpa Knowledge / Baseline)")
    print("=" * 60)

if __name__ == "__main__":
    main()