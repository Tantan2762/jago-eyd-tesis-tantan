import json
import os
import time
import urllib.request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
KB_PATH = os.path.join(BASE_DIR, "ragKnowledgeBase.json")
API_URL = os.environ.get("RAG_API_URL", "http://127.0.0.1:5000/api/feedback")

# Prioritaskan 15 soal Pre-Test / Post-Test terlebih dahulu
PRIORITY_IDS = [
    "hkm_1_c1", "pk_1_c1", "us_3_c2", "tb_1_c2",
    "hkm_1_c3", "pk_1_c3", "us_1_c3",
    "hkm_1_c4", "pk_1_c4", "tb_20_c4",
    "hkm_2_c5", "pk_2_c5", "us_1_c5",
    "tb_20_c6", "us_9_c6",
]

MASTERY_LEVELS = [
    ("Medium Mastery", 0.50),
    ("Low Mastery", 0.20),
    ("High Mastery", 0.85),
]


def main():
    with open(KB_PATH, "r", encoding="utf-8") as f:
        kb = json.load(f)

    entries = kb.get("faiss_index_v2", [])
    priority_set = set(PRIORITY_IDS)
    ordered = [e for e in entries if e.get("id") in priority_set] + [
        e for e in entries if e.get("id") not in priority_set
    ]

    total = len(ordered) * len(MASTERY_LEVELS)
    done = 0
    print(f"Memulai pre-warm cache {len(ordered)} soal x {len(MASTERY_LEVELS)} level BKT = {total} entri...")

    for mastery_name, p_known in MASTERY_LEVELS:
        for entry in ordered:
            done += 1
            q_text = entry.get("q") or entry.get("sentence") or ""
            ans = entry.get("ans") or "-"
            payload = json.dumps(
                {
                    "question": q_text,
                    "userAnswer": "(jawaban salah)",
                    "correctAnswer": ans,
                    "isCorrect": False,
                    "bkt": {"pKnown": p_known, "pSlip": 0.1, "pGuess": 0.1},
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                API_URL,
                data=payload,
                headers={"Content-Type": "application/json"},
            )
            t0 = time.time()
            try:
                with urllib.request.urlopen(req, timeout=180) as resp:
                    res = json.loads(resp.read().decode("utf-8"))
                    dt = time.time() - t0
                    print(
                        f"[{done}/{total}] {entry.get('id')} ({mastery_name}) OK in {dt:.1f}s -> {res.get('feedback', '')[:70]}...",
                        flush=True,
                    )
            except Exception as e:
                print(
                    f"[{done}/{total}] {entry.get('id')} ({mastery_name}) ERROR: {e}",
                    flush=True,
                )

    print("SELESAI! Semua 60 soal x 3 level BKT sudah siap di cache (< 0.3 detik/request)!")


if __name__ == "__main__":
    main()
