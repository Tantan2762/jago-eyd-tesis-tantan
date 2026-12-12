import json


#memuat hasil retrievak=l

INPUT_FILE = "../evaluation/retrieval_results_version2.json"

with open(
    INPUT_FILE,
    "r",
    encoding="utf-8"
) as f:

    results = json.load(f)



# fungsi untuk menghitung recal sesuai dgn top k
def recall_at_k(relevant, retrieved, k):

    relevant = set(relevant)

    retrieved_k = set(retrieved[:k])

    if len(relevant) == 0:
        return 0.0

    return len(
        relevant.intersection(retrieved_k)
    ) / len(relevant)


def reciprocal_rank(relevant, retrieved):

    relevant = set(relevant)

    for rank, knowledge_id in enumerate(
        retrieved,
        start=1
    ):

        if knowledge_id in relevant:

            return 1.0 / rank

    return 0.0


# mengkalkulasi tiap query

evaluation = []

for result in results:

    query_id = result["query_id"]

    relevant = result["relevant_chunks"]

    retrieved = result["top_5"]


    r1 = recall_at_k(
        relevant,
        retrieved,
        1
    )

    r3 = recall_at_k(
        relevant,
        retrieved,
        3
    )

    r5 = recall_at_k(
        relevant,
        retrieved,
        5
    )

    rr = reciprocal_rank(
        relevant,
        retrieved
    )


    evaluation.append({

        "query_id": query_id,

        "recall@1": r1,

        "recall@3": r3,

        "recall@5": r5,

        "reciprocal_rank": rr
    })


# merata rata hasil kalkulasi

num_queries = len(evaluation)

mean_recall_1 = sum(
    x["recall@1"]
    for x in evaluation
) / num_queries


mean_recall_3 = sum(
    x["recall@3"]
    for x in evaluation
) / num_queries


mean_recall_5 = sum(
    x["recall@5"]
    for x in evaluation
) / num_queries


mrr = sum(
    x["reciprocal_rank"]
    for x in evaluation
) / num_queries


#menampilkan hasil retrieval evaluation dan ranking respirokal

print()

print("Recall dan Ranking Respirokal Retrieval Evaluation")

print(
    f"Recall@1 : {mean_recall_1:.4f}"
)

print(
    f"Recall@3 : {mean_recall_3:.4f}"
)

print(
    f"Recall@5 : {mean_recall_5:.4f}"
)

print(
    f"MRR      : {mrr:.4f}"
)


#menampilkan hasil retrieval evaluation dan ranking respirokal secara detail per query

print()

print("Recall dan Ranking Respirokal Retrieval Evaluation")


for x in evaluation:

    print(
        f"{x['query_id']} | "
        f"R@1={x['recall@1']:.2f} | "
        f"R@3={x['recall@3']:.2f} | "
        f"R@5={x['recall@5']:.2f} | "
        f"RR={x['reciprocal_rank']:.2f}"
    )


#menyimpan file ke file json retrieval metriks

OUTPUT_FILE = (
    "../evaluation/retrieval_metrics_version2.json"
)

output = {

    "num_queries": num_queries,

    "Recall@1": mean_recall_1,

    "Recall@3": mean_recall_3,

    "Recall@5": mean_recall_5,

    "MRR": mrr,

    "per_query": evaluation
}


with open(
    OUTPUT_FILE,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        output,
        f,
        ensure_ascii=False,
        indent=2
    )


print()
print(
    f"Hasil disimpan ke: {OUTPUT_FILE}"
)