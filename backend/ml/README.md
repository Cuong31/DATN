# Add-on DNN Training

## Requirements
- Python with `torch` installed.

## Train
From backend folder:

```
python manage.py train_addon_dnn --epochs 20 --batch-size 32 --k-values 4,5,6
```

Artifacts are saved in `backend/ml/artifacts/`:
- `addon_encoder.pth`
- `centroids.npy`
- `top_addons_by_cluster_room.json`
- `feature_meta.json`
- `user_pref.json`
- `model_version.txt`

If artifacts are missing, the API falls back to baseline recommendations.

