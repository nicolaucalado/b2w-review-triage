"""Train the final review-triage model and save it together with its metadata.

Usage:
    uv run python train.py

The script downloads the corpus if needed (SHA-256 checked), cleans it, splits it by product, picks the
decision threshold on the validation part, refits on train + validation and reports the test metrics once.
It writes model.bin (a scikit-learn pipeline) and model_metadata.json next to this file.
"""

from __future__ import annotations

import argparse
import json
import pickle
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import scipy
import sklearn
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline

import common

# Chosen in notebook.ipynb (sections 6 and 8) on the validation part only.
TFIDF_PARAMS = {"ngram_range": (1, 2), "max_features": 200_000, "min_df": 3}
LOGREG_PARAMS = {"alpha": 0.3, "class_weight": None, "solver": "lbfgs", "max_iter": 1000}
MODEL_NAME = "tfidf + logistic regression"


def build_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("tfidf", common.make_tfidf(**TFIDF_PARAMS)),
            ("clf", LogisticRegression(random_state=common.SEED, **LOGREG_PARAMS)),
        ]
    )


def best_f1_threshold(y_true: np.ndarray, scores: np.ndarray) -> float:
    precision, recall, thresholds = precision_recall_curve(y_true, scores)
    f1 = 2 * precision[:-1] * recall[:-1] / np.clip(precision[:-1] + recall[:-1], 1e-12, None)
    return float(thresholds[int(np.argmax(f1))])


def metrics_at(y_true: np.ndarray, scores: np.ndarray, threshold: float) -> dict:
    predicted = (scores >= threshold).astype(int)
    return {
        "roc_auc": round(float(roc_auc_score(y_true, scores)), 4),
        "pr_auc": round(float(average_precision_score(y_true, scores)), 4),
        "f1": round(float(f1_score(y_true, predicted)), 4),
        "precision": round(float(precision_score(y_true, predicted, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, predicted)), 4),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--data", type=Path, default=common.DATA_PATH, help="Path of B2W-Reviews01.csv")
    parser.add_argument("--out-dir", type=Path, default=common.PROJECT_DIR, help="Where to write the model files")
    args = parser.parse_args()

    df, counts = common.load_clean(args.data)
    train_idx, val_idx, test_idx = common.split_by_product(df)
    texts, y = df["text"], df["y"].to_numpy()

    # 1) fit on the training part and choose the threshold on the validation part
    pipeline = build_pipeline().fit(texts.iloc[train_idx], y[train_idx])
    val_scores = pipeline.predict_proba(texts.iloc[val_idx])[:, 1]
    threshold = best_f1_threshold(y[val_idx], val_scores)
    validation = metrics_at(y[val_idx], val_scores, threshold)

    # 2) refit on train + validation, then touch the test part once
    fit_idx = np.concatenate([train_idx, val_idx])
    final = build_pipeline().fit(texts.iloc[fit_idx], y[fit_idx])
    test_scores = final.predict_proba(texts.iloc[test_idx])[:, 1]
    test = metrics_at(y[test_idx], test_scores, threshold)

    args.out_dir.mkdir(parents=True, exist_ok=True)
    model_path = args.out_dir / "model.bin"
    with model_path.open("wb") as handle:
        pickle.dump(final, handle)

    metadata = {
        "model": MODEL_NAME,
        "target": common.TARGET_NAME,
        "threshold": round(threshold, 4),
        "tfidf_params": {**TFIDF_PARAMS, "ngram_range": list(TFIDF_PARAMS["ngram_range"])},
        "logreg_params": LOGREG_PARAMS,
        "rows": {**counts, "train": len(train_idx), "validation": len(val_idx), "test": len(test_idx)},
        "validation_metrics_train_only_model": validation,
        "test_metrics": test,
        "model_sha256": common.sha256_of(model_path),
        "data_sha256": common.DATA_SHA256,
        "versions": {
            "python": sys.version.split()[0],
            "scikit-learn": sklearn.__version__,
            "numpy": np.__version__,
            "pandas": pd.__version__,
            "scipy": scipy.__version__,
        },
    }
    (args.out_dir / "model_metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")

    print(json.dumps({k: metadata[k] for k in ("model", "threshold", "rows", "validation_metrics_train_only_model", "test_metrics")}, indent=2))
    print(f"Saved {model_path} and model_metadata.json")


if __name__ == "__main__":
    main()
