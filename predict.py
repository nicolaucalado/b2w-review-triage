"""Web service that flags reviews from customers who would not recommend the purchase.

Run locally:
    uv run uvicorn predict:app --host 0.0.0.0 --port 9696
"""

from __future__ import annotations

import hashlib
import json
import os
import pickle
from pathlib import Path

from fastapi import FastAPI
from pydantic import BaseModel, Field, model_validator

from common import make_text

MODEL_DIR = Path(os.environ.get("MODEL_DIR", Path(__file__).resolve().parent))
MODEL_PATH = MODEL_DIR / "model.bin"
METADATA_PATH = MODEL_DIR / "model_metadata.json"


def load_model():
    """Load the pipeline after checking that the file is the one train.py wrote."""
    metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    content = MODEL_PATH.read_bytes()
    if hashlib.sha256(content).hexdigest() != metadata["model_sha256"]:
        raise RuntimeError("model.bin does not match model_metadata.json. Run train.py again.")
    return pickle.loads(content), metadata


pipeline, metadata = load_model()
THRESHOLD = float(metadata["threshold"])

app = FastAPI(
    title="B2W review triage",
    description="Probability that the author of a Portuguese product review would not recommend the purchase.",
    version="0.1.0",
)


class Review(BaseModel):
    title: str | None = Field(default=None, max_length=300, examples=["Não recomendo"])
    text: str | None = Field(default=None, max_length=5000, examples=["Chegou quebrado e o suporte não respondeu."])

    @model_validator(mode="after")
    def needs_some_text(self) -> "Review":
        if len(make_text(self.title, self.text)) < 3:
            raise ValueError("Send a title or a text with at least 3 characters.")
        return self


class Prediction(BaseModel):
    would_not_recommend: bool
    probability: float
    threshold: float
    model: str


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "model": metadata["model"]}


@app.post("/predict", response_model=Prediction)
def predict(review: Review) -> Prediction:
    probability = float(pipeline.predict_proba([make_text(review.title, review.text)])[0, 1])
    return Prediction(
        would_not_recommend=probability >= THRESHOLD,
        probability=round(probability, 4),
        threshold=THRESHOLD,
        model=metadata["model"],
    )
