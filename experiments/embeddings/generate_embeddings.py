import json
import os

import numpy as np
from sentence_transformers import SentenceTransformer

# Configuration

INPUT_FILE = "../retrieval/ejaan_retrieval.jsonl"

OUTPUT_DIR = "embeddings_results"

EMBEDDING_FILE = os.path.join(
    OUTPUT_DIR,
    "knowledge_embeddings.npy"
)

METADATA_FILE = os.path.join(
    OUTPUT_DIR,
    "knowledge_metadata.json"
)

MODEL_NAME = "intfloat/multilingual-e5-base"

# Create Output Directory
os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)

# Load Model
print("Loading model:")
print(MODEL_NAME)

model = SentenceTransformer(MODEL_NAME)

print("Model sukses termuat")


#Load JSON
records = []

with open(
    INPUT_FILE,
    "r",
    encoding="utf-8"
) as f:

    for line in f:

        line = line.strip()

        if not line:
            continue

        record = json.loads(line)

        records.append(record)

print(
    f"Jumlah knowledge chunk: {len(records)}"
)

# Persiapan Text
texts = []

for record in records:

    retrieval_text = record["retrieval_text"]

    text = "passage: " + retrieval_text

    texts.append(text)

# Generate Embeddings

print("Generating embeddings...")

embeddings = model.encode(
    texts,
    batch_size=32,
    show_progress_bar=True,
    convert_to_numpy=True
)


print("Embedding selesai.")

print(
    "Shape:",
    embeddings.shape
)

# Normalisasi
print("Normalizing embeddings...")

norms = np.linalg.norm(
    embeddings,
    axis=1,
    keepdims=True
)

embeddings = embeddings / norms

print("Normalization selesai.")

#Simpan Embedding
np.save(
    EMBEDDING_FILE,
    embeddings
)

print(
    f"Embedding disimpan: {EMBEDDING_FILE}"
)


# Buat Metadata
metadata = []

for index, record in enumerate(records):

    #dictionary bawaannya dr jsonl
    meta_data = record.get("metadata", {})

    metadata.append({
        "index": index,
        "id": record["id"],
        "domain": meta_data.get("domain"),
        "subdomain": meta_data.get("subdomain"),
        "topic": meta_data.get("topic")
    })


#Simpan Metadata
with open(
    METADATA_FILE,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        metadata,
        f,
        ensure_ascii=False,
        indent=2
    )


print(
    f"Metadata disimpan: {METADATA_FILE}"
)

print()
print("================================")
print("GENERATE EMBEDDING SELESAI")
print("================================")

