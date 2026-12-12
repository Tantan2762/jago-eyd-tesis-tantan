import json
import os
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RETRIEVAL_EVALUATION_FILE = os.path.join(BASE_DIR, "evaluation","retrieval_evaluation.json")
QUESTION_FILE = os.path.join(BASE_DIR, "generation","questions.json")
OUTPUT_FILE = os.path.join(BASE_DIR, "evaluation","retrieval_evaluation_version2.json")

def clean_explanation_text(text):
    if not text:
        return ""
    #Bersihkan kalimat pembuka dari explanation agar query lebih fokus pada inti pertanyaan
    patterns_to_remove = [
        r"^Jawaban yang benar adalah\s+['\"“].*?['\"”]\.\s*",
        r"^Penulisan yang tepat adalah\s+['\"“].*?['\"”]\.\s*",
        r"^Penulisan yang benar adalah\s+['\"“].*?['\"”]\.\s*",
        r"^Penulisan yang baku adalah\s+['\"“].*?['\"”]\.\s*",
        r"^Penulisan yang salah adalah\s+['\"“].*?['\"”]\.\s*",
        r"^Versi kalimat yang tepat adalah\s+['\"“].*?['\"”]\.\s*",
    ]
    cleaned_text = text.strip()
    for pattern in patterns_to_remove:
        cleaned_text = re.sub(pattern, "", cleaned_text) # jika bagian awalnya ada yang cocok, maka dihapus aja
    return cleaned_text.strip()

def main():
    print("Loading retrieval evaluation data dari file :", RETRIEVAL_EVALUATION_FILE)
    with open(RETRIEVAL_EVALUATION_FILE, "r", encoding="utf-8") as f:
        retrieval_evaluation_data = json.load(f)
    print("Retrieval evaluation data loaded successfully.")

    print("Loading question data dari file :", QUESTION_FILE)
    with open(QUESTION_FILE, "r", encoding="utf-8") as f:
        question_data = json.load(f)
    print("Question data berhasil dimuat.")

    # Membuat dictionary untuk mapping query_id ke explanation
    question_map = {q["question_id"]: q for q in question_data}

    v2_data = []
    for item in retrieval_evaluation_data:
        # Menggunakan .get() dan mendukung pencarian 'query_id' atau 'question_id' secara fleksibel
        query_id = item.get("query_id") or item.get("question_id")
        
        if not query_id:
            continue

        source_query = item.get("source", "") 
        domain = item.get("domain", "Ejaan")
        orig_query = item.get("query")
        relevant_chunks = item.get("relevant_chunks", [])

        matched_q = question_map.get(query_id,{})
        explanation = matched_q.get("explanation", "")
        cleaned_explanation = clean_explanation_text(explanation)

        #membuat refined query yang merupakan gabungan dari source ditambah inti aturan dari explanation
        if cleaned_explanation:
            refined_query = f"{source_query}. {cleaned_explanation}"
        else:
            refined_query = f"{source_query}. {orig_query}" 


        v2_item = {
            "query_id": query_id,
            "domain": domain,
            "source": source_query,
            "query": orig_query,
            "refined_query": refined_query,
            "relevant_chunks": relevant_chunks
        }
        v2_data.append(v2_item)
    # Menyimpan data hasil ke file JSON
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(v2_data, f)
    print("Reformulated queries disimpan ke :", OUTPUT_FILE)

if __name__ == "__main__":
    main()