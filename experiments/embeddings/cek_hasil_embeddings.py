import numpy as np
import json

embeddings = np.load(
    "../embeddings/embeddings_results/knowledge_embeddings.npy"
)

with open(
    "../embeddings/embeddings_results/knowledge_metadata.json",
    "r",
    encoding="utf-8"
) as f:

    metadata = json.load(f)


print("Embedding shape:", embeddings.shape)

print("Jumlah metadata:", len(metadata))

print()
print("Contoh:")
print("FAISS index:", metadata[0]["index"])
print("Knowledge ID:", metadata[0]["id"])
print("Domain:", metadata[0]["domain"])
print("Vector:", embeddings[0][:10])

norms = np.linalg.norm(
    embeddings,
    axis=1
)

print("Norm minimum     :", norms.min())
print("Norm maksimum     :", norms.max())