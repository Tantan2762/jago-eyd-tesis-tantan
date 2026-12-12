import json
import faiss

from sentence_transformers import SentenceTransformer

#Konfigurasi
FAISS_FILE = "../embeddings/vector_db/knowledge.faiss"

METADATA_FILE = "../embeddings/embeddings_results/knowledge_metadata.json"

EVALUATION_FILE = "retrieval_evaluation_version2.json"

MODEL_NAME = "intfloat/multilingual-e5-base"

#Memuat Model
print("Loading embedding model...")

model = SentenceTransformer(
    MODEL_NAME
)

print("Model loaded.")


#Memuat FAISS
print("Loading FAISS...")

index = faiss.read_index(
    FAISS_FILE
)

print(
    "FAISS vectors:",
    index.ntotal
)

#Memuat Metadata
with open(
    METADATA_FILE,
    "r",
    encoding="utf-8"
) as f:

    metadata = json.load(f)

#Memuat Dataset Evaluasi
with open(
    EVALUATION_FILE,
    "r",
    encoding="utf-8"
) as f:

    evaluation_data = json.load(f)

#Retrieval
results = []


for item in evaluation_data:

    query_id = item["query_id"]

    query = item["query"]

    refined_query = item["refined_query"]

    relevant_chunks = item["relevant_chunks"]


    #membuat E5 query
    query_text = "query: " + refined_query


    #menggenerate query embedding
    query_embedding = model.encode(
        [query_text],
        convert_to_numpy=True
    )



    # Convert float32
    query_embedding = query_embedding.astype(
        "float32"
    )

    # Normalisasi
    faiss.normalize_L2(
        query_embedding
    )

    # Mencari Top-5
    scores, indices = index.search(
        query_embedding,
        5
    )

    # Convert FAISS index ke Knowledge ID

    retrieved_ids = []

    for idx in indices[0]:

        knowledge_id = metadata[idx]["id"]

        retrieved_ids.append(
            knowledge_id
        )

    # simpan hasil
    result = {

        "query_id": query_id,

        "query": query,

        "refined_query": refined_query,


        "relevant_chunks": relevant_chunks,

        "top_1": retrieved_ids[:1],

        "top_3": retrieved_ids[:3],

        "top_5": retrieved_ids[:5],

        "scores": scores[0].tolist()
    }


    results.append(
        result
    )


#simpan hasil retrieval ke file json retrieval result

OUTPUT_FILE = (
    "retrieval_results_version2.json"
)


with open(
    OUTPUT_FILE,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        results,
        f,
        ensure_ascii=False,
        indent=2
    )


print()

print("Retrieval Selesai")


print(
    "Jumlah query:",
    len(results)
)

print(
    "Output:",
    OUTPUT_FILE
)