

import glob  # library untuk mencari file berdasarkan pola
import json
import os


def convert_json_to_jsonl(input_json_data):
    jsonl_lines = []
    for item in input_json_data:
        # Format teks contoh
        examples_str_list = []
        for ex in item.get("examples", []):
            examples_str_list.append(
                f"Benar: {ex.get('correct', '')}\nSalah: {ex.get('incorrect', '')}"
            )
        examples_str = "\n\n".join(examples_str_list)

        # Susun atribut ke dalam retrieval_text
        retrieval_text = (
            f"Domain: {item.get('domain', '')}\n"
            f"Subdomain: {item.get('subdomain', '')}\n"
            f"Topik: {item.get('topic', '')}\n\n"
            f"Aturan:\n{item.get('rule', '')}\n\n"
            f"Penjelasan:\n{item.get('explanation', '')}\n\n"
            f"Contoh benar dan salah:\n{examples_str}"
        )

        # Buat objek JSON per baris
        jsonl_obj = {
            "id": item.get("id"),
            "retrieval_text": retrieval_text,
            "metadata": {
                "domain": item.get("domain", ""),
                "subdomain": item.get("subdomain", ""),
                "topic": item.get("topic", ""),
                "source_title": item.get("source", {}).get("title", ""),
                "source_section": item.get("source", {}).get("section", ""),
            },
        }

        jsonl_lines.append(json.dumps(jsonl_obj, ensure_ascii=False))

    return jsonl_lines


# Path foldernya, path awal, sampe path outputnya
base_dir = os.path.dirname(__file__)
ejaan_dir = os.path.join(base_dir, "knowledge_base", "ejaan")
output_file = os.path.join(base_dir, "retrieval", "ejaan_retrieval.jsonl")

# Buat folder hasil retrieval jika belum ada
os.makedirs(os.path.dirname(output_file), exist_ok=True)

# Ambil semua file json yang ada pada folder ejaan
json_files = sorted(glob.glob(os.path.join(ejaan_dir, "*.json")))

all_jsonl_lines = []

for file_path in json_files:
    print(f"Memproses: {file_path}")
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)
        # Jika isi file json berupa list/array, jalankan fungsi
        if isinstance(data, list):
            lines = convert_json_to_jsonl(data)
            all_jsonl_lines.extend(lines)
        elif isinstance(data, dict):
            lines = convert_json_to_jsonl([data])
            all_jsonl_lines.extend(lines)

# Simpan semua baris ke file ejaan_retrieval.jsonl
with open(output_file, "w", encoding="utf-8") as f:
    f.write("\n".join(all_jsonl_lines))

print(
    f"\nSelesai! {len(all_jsonl_lines)} data berhasil digabung ke '{output_file}'"
)