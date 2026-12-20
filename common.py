"""Shared helpers for the notebook, train.py and predict.py.

Keeping the cleaning, the text construction and the split in one place guarantees that the notebook,
the training script and the web service treat a review in exactly the same way.
"""

from __future__ import annotations

import hashlib
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import GroupShuffleSplit

PROJECT_DIR = Path(__file__).resolve().parent
DATA_PATH = PROJECT_DIR / "data" / "B2W-Reviews01.csv"

# B2W-Reviews01, B2W Digital, CC BY-NC-SA 4.0. The file lives in the repository below
# (the corpus README still names the former organization, b2wdigital).
DATA_URL = "https://raw.githubusercontent.com/americanas-tech/b2w-reviews01/master/B2W-Reviews01.csv"
DATA_SHA256 = "821fb0bf9f7230b0fba4e4f9fadd75a66d1a9ff0b1657810791d33007eb2ab38"

SEED = 42
TARGET_NAME = "would_not_recommend"
MIN_TEXT_CHARS = 3


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def download_data(path: Path = DATA_PATH) -> Path:
    """Download the corpus if it is missing and check its SHA-256 either way."""
    path = Path(path)
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {DATA_URL}")
        urllib.request.urlretrieve(DATA_URL, path)
    found = sha256_of(path)
    if found != DATA_SHA256:
        raise ValueError(
            f"{path} has SHA-256 {found}, expected {DATA_SHA256}. Delete the file and run again."
        )
    return path


def make_text(title: object, body: object) -> str:
    """Join the review title and body into the single string that the model reads."""
    title = title.strip() if isinstance(title, str) else ""
    body = body.strip() if isinstance(body, str) else ""
    if title and body:
        return f"{title}. {body}"
    return title or body


def load_clean(path: Path = DATA_PATH) -> tuple[pd.DataFrame, dict]:
    """Read the corpus, build the text and the target, drop empty and repeated reviews.

    Returns the clean table and a dictionary with the number of rows after each step.
    """
    raw = pd.read_csv(download_data(path), low_memory=False)
    counts = {"raw_rows": len(raw)}

    raw["text"] = [make_text(t, b) for t, b in zip(raw["review_title"], raw["review_text"])]
    df = raw[raw["text"].str.len() >= MIN_TEXT_CHARS]
    counts["after_removing_empty_text"] = len(df)

    df = df.drop_duplicates(subset="text", keep="first")
    counts["after_removing_repeated_text"] = len(df)

    df = df.assign(y=(df["recommend_to_a_friend"] == "No").astype(int)).reset_index(drop=True)
    df = df.rename(
        columns={
            "site_category_lv1": "category",
            "overall_rating": "rating",
            "reviewer_gender": "gender",
            "reviewer_state": "state",
        }
    )
    keep = ["product_id", "category", "rating", "gender", "state", "text", "y"]
    return df[keep], counts


def split_by_product(df: pd.DataFrame, seed: int = SEED) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """60/20/20 split in which every product falls in exactly one part.

    Reviews of one product share vocabulary (model names, defects), so a random split by review would
    let the model see the same product while training and while being tested.
    """
    groups = df["product_id"].to_numpy()
    outer = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=seed)
    train_val, test = next(outer.split(df, df["y"], groups))
    inner = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=seed)
    tr, va = next(inner.split(df.iloc[train_val], df["y"].iloc[train_val], groups[train_val]))
    return train_val[tr], train_val[va], test


def make_tfidf(
    ngram_range: tuple[int, int] = (1, 2), max_features: int = 200_000, min_df: int = 3
) -> TfidfVectorizer:
    return TfidfVectorizer(
        ngram_range=ngram_range,
        min_df=min_df,
        max_features=max_features,
        sublinear_tf=True,
        strip_accents="unicode",
    )
