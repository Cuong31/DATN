import numpy as np


def kmeans(data, k=8, iters=20, seed=42):
    if len(data) == 0:
        return np.array([]), np.array([])
    rng = np.random.default_rng(seed)
    indices = rng.choice(len(data), size=min(k, len(data)), replace=False)
    centroids = data[indices]
    for _ in range(iters):
        distances = np.linalg.norm(data[:, None, :] - centroids[None, :, :], axis=-1)
        labels = distances.argmin(axis=1)
        new_centroids = []
        for i in range(len(centroids)):
            members = data[labels == i]
            if len(members) == 0:
                new_centroids.append(centroids[i])
            else:
                new_centroids.append(members.mean(axis=0))
        centroids = np.array(new_centroids)
    return centroids, labels

