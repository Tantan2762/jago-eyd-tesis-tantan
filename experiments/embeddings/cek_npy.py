import numpy as np
import pandas as pd

data = np.load("../embeddings/embeddings_results/knowledge_embeddings.npy")

print("Shape:", data.shape)
print("Dtype:", data.dtype)
print("Isi:")
print(data)



