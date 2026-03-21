import json
import os

import numpy as np

try:
    import torch
except Exception:
    torch = None

from .model import AddonAutoencoder
from .features import build_numeric_vector


def load_artifacts(artifact_dir):
    model_path = os.path.join(artifact_dir, "addon_encoder.pth")
    centroids_path = os.path.join(artifact_dir, "centroids.npy")
    top_path = os.path.join(artifact_dir, "top_addons_by_cluster_room.json")
    meta_path = os.path.join(artifact_dir, "feature_meta.json")
    user_pref_path = os.path.join(artifact_dir, "user_pref.json")
    version_path = os.path.join(artifact_dir, "model_version.txt")
    cluster_stats_path = os.path.join(artifact_dir, "cluster_stats.json")

    if not (
        os.path.exists(model_path)
        and os.path.exists(centroids_path)
        and os.path.exists(top_path)
        and os.path.exists(meta_path)
    ):
        return None
    if torch is None:
        return None

    payload = torch.load(model_path, map_location="cpu")
    model = AddonAutoencoder(
        input_dim=payload["input_dim"],
        addon_dim=payload["addon_dim"],
        hidden_dim=payload["hidden_dim"],
        z_dim=payload["z_dim"],
    )
    model.load_state_dict(payload["encoder_state"])
    centroids = np.load(centroids_path)
    with open(top_path, "r", encoding="utf-8") as f:
        top_map = json.load(f)
    with open(meta_path, "r", encoding="utf-8") as f:
        feature_meta = json.load(f)
    user_pref = {}
    if os.path.exists(user_pref_path):
        with open(user_pref_path, "r", encoding="utf-8") as f:
            user_pref = json.load(f)
    cluster_stats = {}
    if os.path.exists(cluster_stats_path):
        with open(cluster_stats_path, "r", encoding="utf-8") as f:
            cluster_stats = json.load(f)
    version = "dnn-v1"
    if os.path.exists(version_path):
        with open(version_path, "r", encoding="utf-8") as f:
            version = f.read().strip() or version
    return {
        "model": model,
        "feature_meta": feature_meta,
        "centroids": centroids,
        "top_map": top_map,
        "user_pref": user_pref,
        "cluster_stats": cluster_stats,
        "version": version,
    }


def build_feature_vectors(selected_addons, feature_meta, room_type_id=None, guests_bucket=0, price_band=None, behavior_stats=None):
    addon_vocab = feature_meta.get("addon_vocab", {})
    room_vocab = feature_meta.get("room_type_vocab", {})
    if addon_vocab and isinstance(next(iter(addon_vocab.keys())), str):
        addon_vocab = {int(k): v for k, v in addon_vocab.items()}
    if room_vocab and isinstance(next(iter(room_vocab.keys())), str):
        room_vocab = {int(k): v for k, v in room_vocab.items()}
    addon_dim = int(feature_meta.get("addon_dim", len(addon_vocab)))
    context_dim = int(feature_meta.get("context_dim", 0))
    numeric_dim = int(feature_meta.get("numeric_dim", 0))
    guest_buckets = int(feature_meta.get("guest_buckets", 4))
    price_bands = int(feature_meta.get("price_bands", 3))
    numeric_scaler = feature_meta.get("numeric_scaler") or {}

    x_addon = np.zeros(addon_dim, dtype=np.float32)
    for addon_id in selected_addons or []:
        idx = addon_vocab.get(int(addon_id)) if addon_id is not None else None
        if idx is not None and idx < addon_dim:
            x_addon[idx] = 1.0

    guest_vec = np.zeros(guest_buckets, dtype=np.float32)
    guest_vec[int(guests_bucket)] = 1.0
    room_vec = np.zeros(len(room_vocab), dtype=np.float32)
    if room_type_id is not None:
        idx = room_vocab.get(int(room_type_id))
        if idx is not None:
            room_vec[idx] = 1.0
    price_vec = np.zeros(price_bands, dtype=np.float32)
    if price_band is not None:
        price_vec[int(price_band)] = 1.0
    x_context = np.concatenate([guest_vec, room_vec, price_vec], axis=0)
    if context_dim and len(x_context) != context_dim:
        x_context = x_context[:context_dim] if len(x_context) > context_dim else np.pad(x_context, (0, context_dim - len(x_context)))
    x_numeric = build_numeric_vector(behavior_stats, numeric_scaler)
    if numeric_dim and len(x_numeric) != numeric_dim:
        x_numeric = x_numeric[:numeric_dim] if len(x_numeric) > numeric_dim else np.pad(x_numeric, (0, numeric_dim - len(x_numeric)))
    return x_addon, x_context, x_numeric


def embed_session(model, x_addon, x_context, x_numeric=None):
    if torch is None:
        return None
    x_numeric = x_numeric if x_numeric is not None else np.zeros(0, dtype=np.float32)
    x = np.concatenate([x_addon, x_context, x_numeric], axis=0)
    x_tensor = torch.tensor(np.array([x], dtype=np.float32), dtype=torch.float32)
    emb = model.encode(x_tensor)
    return emb.cpu().numpy()[0]


def assign_cluster(centroids, emb):
    if centroids is None or len(centroids) == 0:
        return None
    distances = np.linalg.norm(centroids - emb, axis=1)
    return int(distances.argmin())

