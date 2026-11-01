import json

file_path = "../retrieval/ejaan_retrieval.jsonl"

records = []

with open(file_path, "r", encoding="utf-8") as f:

    for line in f:
        if line.strip():
            records.append(json.loads(line))


print("Jumlah knowledge:", len(records))

ids = [record["id"] for record in records]

print("Jumlah ID unik:", len(set(ids)))

if len(ids) == len(set(ids)):
    print("Tidak ada ID duplikat.")
else:
    print("Terdapat ID duplikat")