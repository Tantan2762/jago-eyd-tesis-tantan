import faiss


FAISS_FILE = "../embeddings/vector_db/knowledge.faiss"


# Memuat FAISS
index = faiss.read_index(
    FAISS_FILE
)


print("FAISS berhasil dibaca.")

print(
    "Jumlah vector:",
    index.ntotal
)

print(
    "Dimensi vector:",
    index.d
)

print(
    "Tipe index:",
    type(index).__name__
)