from pathlib import Path
from typing import Tuple

import joblib
import numpy as np
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

MODEL_DIR = Path("model_artifacts")
MODEL_PATH = MODEL_DIR / "xgboost_preictal_model.joblib"


def load_dataset(npz_path: str) -> Tuple[np.ndarray, np.ndarray, list[str]]:
    """Load pre-computed windowed EEG features from an .npz file.

    Expected keys: X (n_samples, n_features), y (n_samples,), feature_names (list[str]).
    """

    data = np.load(npz_path, allow_pickle=True)
    X = data["X"]
    y = data["y"]
    feature_names = data["feature_names"].tolist()
    return X, y, feature_names


def train(npz_path: str) -> None:
    X, y, feature_names = load_dataset(npz_path)
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = XGBClassifier(
        n_estimators=300,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="binary:logistic",
        eval_metric="logloss",
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    val_probs = model.predict_proba(X_val)[:, 1]
    auc = roc_auc_score(y_val, val_probs)
    print(f"Validation ROC-AUC: {auc:.4f}")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "feature_names": feature_names}, MODEL_PATH)
    print(f"Saved model to {MODEL_PATH}")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Train pre-ictal seizure prediction model")
    parser.add_argument("--dataset", required=True, help="Path to .npz dataset with features")
    args = parser.parse_args()

    train(args.dataset)
