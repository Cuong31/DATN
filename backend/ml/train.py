import json
import os
from datetime import datetime
from collections import Counter

import numpy as np

try:
    import torch
    from torch import nn
    from torch.utils.data import DataLoader, TensorDataset
except Exception:
    torch = None
    nn = None
    DataLoader = None
    TensorDataset = None

from django.db.models import Count

from api.models import BookingAddon, Booking
from .dataset import (
    collect_training_records,
    build_addon_vocab,
    build_room_type_vocab,
    vectorize_records,
    build_feature_meta,
)
from .features import COMPLETED_BOOKING_STATUSES
from .model import AddonAutoencoder
from .clustering import kmeans


def _ensure_torch():
    if torch is None:
        raise RuntimeError("PyTorch is required for training. Please install torch.")


def _silhouette_score(embeddings, labels, max_samples=400):
    if len(embeddings) < 3 or len(set(labels.tolist() if hasattr(labels, "tolist") else labels)) < 2:
        return -1.0

    sample_size = min(len(embeddings), max_samples)
    if sample_size < len(embeddings):
        rng = np.random.default_rng(42)
        sample_idx = rng.choice(len(embeddings), size=sample_size, replace=False)
        sample_emb = embeddings[sample_idx]
        sample_labels = labels[sample_idx]
    else:
        sample_emb = embeddings
        sample_labels = labels

    distances = np.linalg.norm(sample_emb[:, None, :] - sample_emb[None, :, :], axis=-1)
    scores = []
    unique_labels = np.unique(sample_labels)
    for idx, cluster_id in enumerate(sample_labels):
        same_cluster = sample_labels == cluster_id
        same_cluster[idx] = False
        if same_cluster.any():
            a = distances[idx][same_cluster].mean()
        else:
            a = 0.0

        b = None
        for other_cluster in unique_labels:
            if other_cluster == cluster_id:
                continue
            other_mask = sample_labels == other_cluster
            if not other_mask.any():
                continue
            mean_distance = distances[idx][other_mask].mean()
            if b is None or mean_distance < b:
                b = mean_distance

        if b is None:
            continue
        denom = max(a, b, 1e-6)
        scores.append((b - a) / denom)

    if not scores:
        return -1.0
    return float(np.mean(scores))


def train_and_export(
    output_dir,
    epochs=20,
    batch_size=32,
    hidden_dim=64,
    z_dim=12,
    k_values=(4, 5, 6),
    records_limit=2000,
):
    _ensure_torch()
    os.makedirs(output_dir, exist_ok=True)

    records = collect_training_records(limit=records_limit)
    if len(records) == 0:
        raise RuntimeError("Not enough session data to train.")
    addon_vocab = build_addon_vocab(records)
    room_type_vocab = build_room_type_vocab(records)
    x_addon, x_context, x_numeric, meta, scaler_meta = vectorize_records(records, addon_vocab, room_type_vocab)
    feature_meta = build_feature_meta(addon_vocab, room_type_vocab, scaler_meta=scaler_meta)

    x = np.concatenate([x_addon, x_context, x_numeric], axis=1)
    if len(x) < 8:
        raise RuntimeError("Not enough training records after filtering.")

    # Train/val split
    idx = np.arange(len(x))
    np.random.shuffle(idx)
    split = int(len(idx) * 0.8)
    train_idx, val_idx = idx[:split], idx[split:]
    x_train = torch.tensor(x[train_idx], dtype=torch.float32)
    y_train = torch.tensor(x_addon[train_idx], dtype=torch.float32)
    x_val = torch.tensor(x[val_idx], dtype=torch.float32)
    y_val = torch.tensor(x_addon[val_idx], dtype=torch.float32)

    model = AddonAutoencoder(
        input_dim=x.shape[1],
        addon_dim=x_addon.shape[1],
        hidden_dim=hidden_dim,
        z_dim=z_dim,
    )
    opt = torch.optim.Adam(model.parameters(), lr=1e-3, weight_decay=1e-5)
    loss_fn = nn.BCEWithLogitsLoss()

    train_loader = DataLoader(TensorDataset(x_train, y_train), batch_size=batch_size, shuffle=True)
    best_val = None
    patience = 3
    patience_left = patience

    for _ in range(epochs):
        model.train()
        for xb, yb in train_loader:
            opt.zero_grad()
            _, logits = model(xb)
            loss = loss_fn(logits, yb)
            loss.backward()
            opt.step()
        model.eval()
        with torch.no_grad():
            _, val_logits = model(x_val)
            val_loss = loss_fn(val_logits, y_val).item()
        if best_val is None or val_loss < best_val:
            best_val = val_loss
            patience_left = patience
        else:
            patience_left -= 1
            if patience_left <= 0:
                break

    # Generate embeddings
    model.eval()
    with torch.no_grad():
        embeddings = model.encode(torch.tensor(x, dtype=torch.float32)).cpu().numpy()

    # Clustering selection
    best_k = None
    best_centroids = None
    best_labels = None
    best_score = None
    min_cluster_target = max(2, int(len(embeddings) * 0.05))
    for k in k_values:
        centroids, labels = kmeans(embeddings, k=k)
        if len(labels) == 0:
            continue
        counts = np.bincount(labels, minlength=len(centroids))
        if counts.min() < min_cluster_target:
            continue
        score = _silhouette_score(embeddings, labels)
        if best_score is None or score > best_score:
            best_k = k
            best_centroids = centroids
            best_labels = labels
            best_score = score
    if best_centroids is None:
        best_centroids, best_labels = kmeans(embeddings, k=k_values[0])
        best_k = k_values[0]
        best_score = _silhouette_score(embeddings, best_labels)

    # Build top addons per cluster/room_type with lift and recency.
    cluster_room_counts = {}
    cluster_room_support = Counter()
    room_counts = {}
    room_support = Counter()
    cluster_stats = {}
    latest_created_at = max(
        [rec.get("session_created_at") for rec in meta if rec.get("session_created_at")],
        default=None,
    )
    for idx, rec in enumerate(meta):
        cluster_id = int(best_labels[idx])
        room_type_id = rec["room_type_id"] or 0
        key = f"{cluster_id}:{room_type_id}"
        cluster_room_counts.setdefault(key, Counter())
        room_counts.setdefault(room_type_id, Counter())
        cluster_room_support[key] += 1
        room_support[room_type_id] += 1
        recency_weight = 1.0
        created_at = rec.get("session_created_at")
        if created_at and latest_created_at:
            days_gap = max((latest_created_at - created_at).days, 0)
            recency_weight = 1.0 / (1.0 + (days_gap / 30.0))
        for aid in rec["addons_final"]:
            cluster_room_counts[key][aid] += recency_weight
            room_counts[room_type_id][aid] += 1
        cluster_stats.setdefault(str(cluster_id), {
            "support": 0,
            "room_type_counts": {},
        })
        cluster_stats[str(cluster_id)]["support"] += 1
        cluster_stats[str(cluster_id)]["room_type_counts"][str(room_type_id)] = (
            cluster_stats[str(cluster_id)]["room_type_counts"].get(str(room_type_id), 0) + 1
        )

    top_export = {}
    for key, counts in cluster_room_counts.items():
        cluster_id, room_type_id = key.split(":")
        room_type_id = int(room_type_id)
        ranked = []
        cluster_support = max(cluster_room_support.get(key, 0), 1)
        room_level_support = max(room_support.get(room_type_id, 0), 1)
        for aid, weighted_cnt in counts.items():
            room_count = room_counts.get(room_type_id, {}).get(aid, 0)
            if room_count <= 0:
                continue
            adoption_rate = weighted_cnt / cluster_support
            baseline_rate = room_count / room_level_support
            lift = adoption_rate / max(baseline_rate, 1e-6)
            support_weight = min(cluster_support / 5.0, 1.0)
            score = (adoption_rate * 0.55) + (lift * 0.30) + (support_weight * 0.15)
            ranked.append((aid, score, adoption_rate, lift))
        ranked.sort(key=lambda item: item[1], reverse=True)
        top_export[key] = [aid for aid, _, _, _ in ranked[:10]]
        cluster_stats.setdefault(str(cluster_id), {})
        cluster_stats[str(cluster_id)].setdefault("top_addons", {})
        cluster_stats[str(cluster_id)]["top_addons"][str(room_type_id)] = [
            {
                "addon_id": aid,
                "score": round(score, 6),
                "adoption_rate": round(adoption_rate, 6),
                "lift": round(lift, 6),
                "support": cluster_room_support.get(key, 0),
            }
            for aid, score, adoption_rate, lift in ranked[:5]
        ]

    # User preference table
    user_pref = {}
    prefs = (
        BookingAddon.objects
        .filter(booking__status__in=COMPLETED_BOOKING_STATUSES)
        .values("booking__user_id", "addon_id")
        .annotate(total=Count("id"))
    )
    for row in prefs:
        user_id = row["booking__user_id"]
        if not user_id:
            continue
        user_pref.setdefault(str(user_id), {})
        user_pref[str(user_id)][str(row["addon_id"])] = int(row["total"] or 0)
    for user_id, counts in user_pref.items():
        total = sum(counts.values())
        if total <= 0:
            continue
        for aid in list(counts.keys()):
            counts[aid] = counts[aid] / total

    model_version = datetime.utcnow().strftime("%Y%m%d%H%M%S")
    torch.save(
        {
            "encoder_state": model.state_dict(),
            "input_dim": x.shape[1],
            "addon_dim": x_addon.shape[1],
            "hidden_dim": hidden_dim,
            "z_dim": z_dim,
        },
        os.path.join(output_dir, "addon_encoder.pth"),
    )
    np.save(os.path.join(output_dir, "centroids.npy"), best_centroids)
    with open(os.path.join(output_dir, "feature_meta.json"), "w", encoding="utf-8") as f:
        json.dump(feature_meta, f, ensure_ascii=False, indent=2)
    with open(os.path.join(output_dir, "top_addons_by_cluster_room.json"), "w", encoding="utf-8") as f:
        json.dump(top_export, f, ensure_ascii=False, indent=2)
    with open(os.path.join(output_dir, "user_pref.json"), "w", encoding="utf-8") as f:
        json.dump(user_pref, f, ensure_ascii=False, indent=2)
    with open(os.path.join(output_dir, "cluster_stats.json"), "w", encoding="utf-8") as f:
        json.dump(cluster_stats, f, ensure_ascii=False, indent=2)
    with open(os.path.join(output_dir, "model_version.txt"), "w", encoding="utf-8") as f:
        f.write(model_version)

    return {
        "records": len(records),
        "clusters": best_k,
        "silhouette": round(best_score or -1.0, 6),
        "output_dir": output_dir,
    }

