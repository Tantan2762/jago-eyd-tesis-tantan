import os
import numpy as np
import faiss

#Konfigurasi
EMBEDDING_FILE = "../embeddings/embeddings_results/knowledge_embeddings.npy"

OUTPUT_DIR = "vector_db"

FAISS_FILE = os.path.join(
    OUTPUT_DIR,
    "knowledge.faiss"
)

#Membuat output directory
os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)

#Memuat embeddings
print("Loading embeddings...")

embeddings = np.load(
    EMBEDDING_FILE
)

print(
    "Embedding shape:",
    embeddings.shape
)

#konversi ke float32
embeddings = embeddings.astype(
    np.float32
)

#Membuat FAISS index
dimension = embeddings.shape[1]

print(
    "Vector dimension:",
    dimension
)

index = faiss.IndexFlatIP(
    dimension
)

#Menambahkan embeddings
index.add(
    embeddings
)


print(
    "Jumlah vector dalam FAISS:",
    index.ntotal
)

#Menyimpan index FAISS
faiss.write_index(
    index,
    FAISS_FILE
)


print()
print("===================================")
print("FAISS INDEX BERHASIL DIBUAT")
print("===================================")

print(
    "File:",
    FAISS_FILE
)

print(
    "Jumlah vector:",
    index.ntotal
)

print(
    "Dimensi:",
    dimension
)