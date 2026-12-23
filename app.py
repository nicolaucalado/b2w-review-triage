"""User-friendly web interface for the review triage service (v0.2.0).

The existing API from ``predict.py`` stays untouched. This module reuses the same
model, review validation and threshold, and adds:

- ``GET /``            the human-friendly page (Portuguese and English)
- ``POST /explain``    prediction plus a plain-language band and term weights
- ``GET /ui/examples`` frequent titles and short real review examples
- ``GET /ui/insights`` global terms with the largest weights for each answer

Run locally:
    uv run uvicorn app:app --host 0.0.0.0 --port 9696
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from common import make_text
from predict import THRESHOLD, Review, app, metadata, pipeline

APP_VERSION = "0.2.0"
BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

TFIDF = pipeline.named_steps["tfidf"]
CLASSIFIER = pipeline.named_steps["clf"]
FEATURE_NAMES = TFIDF.get_feature_names_out()
COEF = CLASSIFIER.coef_[0].astype(float)
POSITIVE_ORDER = np.argsort(COEF)[::-1]
NEGATIVE_ORDER = np.argsort(COEF)

# Display-only accents for the words the model stores without accents. The model
# itself is not changed: these substitutions only make the interface easier to read.
DISPLAY_WORDS = {
    "nao": "não",
    "pessimo": "péssimo",
    "pessima": "péssima",
    "horrivel": "horrível",
    "decepcao": "decepção",
    "otimo": "ótimo",
    "otima": "ótima",
    "so": "só",
    "ja": "já",
    "rapida": "rápida",
    "rapido": "rápido",
    "pratico": "prático",
    "pratica": "prática",
    "facil": "fácil",
    "util": "útil",
    "uteis": "úteis",
    "possivel": "possível",
    "disponivel": "disponível",
    "proprio": "próprio",
    "propria": "própria",
    "porem": "porém",
    "duvida": "dúvida",
    "duvidas": "dúvidas",
    "preco": "preço",
    "servico": "serviço",
    "devolucao": "devolução",
    "descricao": "descrição",
    "avaliacao": "avaliação",
    "informacao": "informação",
    "informacoes": "informações",
    "atencao": "atenção",
    "opiniao": "opinião",
    "satisfacao": "satisfação",
    "solucao": "solução",
    "variacao": "variação",
    "especificacoes": "especificações",
    "caracteristicas": "características",
    "enganacao": "enganação",
    "qualidade": "qualidade",
    "excelente": "excelente",
    "perfeito": "perfeito",
    "perfeita": "perfeita",
    "maravilhoso": "maravilhoso",
    "maravilhosa": "maravilhosa",
    "adorei": "adorei",
    "gostei": "gostei",
    "recomendo": "recomendo",
    "bom": "bom",
    "boa": "boa",
    "ruim": "ruim",
    "defeito": "defeito",
    "quebrado": "quebrado",
    "quebrada": "quebrada",
    "funciona": "funciona",
    "funcionou": "funcionou",
    "lento": "lento",
    "lenta": "lenta",
    "porcaria": "porcaria",
    "pior": "pior",
    "decepcionado": "decepcionado",
    "decepcionada": "decepcionada",
    "falsificado": "falsificado",
    "falso": "falso",
    "falsa": "falsa",
    "fraco": "fraco",
    "fraca": "fraca",
    "dinheiro": "dinheiro",
    "vale": "vale",
    "atraso": "atraso",
    "atrasou": "atrasou",
    "entrega": "entrega",
    "produto": "produto",
    "atendimento": "atendimento",
}

# Words that are useful inside the model but are not informative labels on their own.
STOPWORDS = set(
    """
    a o e de da do das dos em no na nos nas um uma uns umas para por com sem sob sobre entre ate apos
    antes depois que qual quais quando onde como porque pois se mas mais muito menos bem mal ja nao sim
    so tambem apenas cada algum alguma alguns algumas nenhum nenhuma todo toda todos todas outro outra
    outros outras mesmo mesma mesmos mesmas este esta estes estas esse essa esses essas isso isto aquele
    aquela aquilo eu tu ele ela nos vos eles elas me te se lhe os as ao aos sua seu suas seus minha meu
    minhas meus nosso nossa nossos nossas foi foram sera serao era eram tem tinham teve ter ha havia esta
    estao estava estavam sao sendo sido pela pelo pelas pelos num numa nuns numas
    """.split()
)


def display_term(term: str) -> str:
    """Restore accents on a few common words for display only."""
    return " ".join(DISPLAY_WORDS.get(word, word) for word in term.split())


def is_meaningful(term: str) -> bool:
    """Keep multi-word expressions and informative single words for the global chart."""
    if " " in term:
        return True
    if len(term) < 3 or term.isdigit():
        return False
    return term not in STOPWORDS


def percent_for(probability: float, band_id: str) -> float:
    """Percentage rounded to 2 decimals, clamped so it never crosses its band boundary.

    Rounding keeps the displayed percentage consistent with the returned probability
    (e.g. 0.9974 -> 99.74%). In the rare case where rounding would land exactly on the
    next band's boundary while the raw probability is still below it (e.g. 0.44849 ->
    44.85%), the value is pulled back 0.01 so the number, band and flag agree.
    """
    percent = round(probability * 100, 2)
    if band_id == "baixa" and percent >= 20.0:
        return 19.99
    if band_id == "moderada" and percent >= 44.85:
        return 44.84
    if band_id == "alta" and percent >= 80.0:
        return 79.99
    return percent


def band_for(probability: float) -> dict[str, str]:
    """Translate a probability into one of four gapless plain-language bands."""
    if probability < 0.20:
        return {
            "id": "baixa",
            "label": "Baixa",
            "range": "abaixo de 20%",
            "summary": "O texto tem poucos sinais associados a uma avaliação negativa.",
        }
    if probability < THRESHOLD:
        return {
            "id": "moderada",
            "label": "Moderada",
            "range": "20% a 44,84%",
            "summary": "Há alguns sinais de insatisfação, mas ainda abaixo do limiar de priorização.",
        }
    if probability < 0.80:
        return {
            "id": "alta",
            "label": "Alta",
            "range": "44,85% a 79,99%",
            "summary": "Há sinais suficientes para colocar esta avaliação na fila de leitura prioritária.",
        }
    return {
        "id": "muito_alta",
        "label": "Muito alta",
        "range": "80% ou mais",
        "summary": "O texto tem sinais fortes de insatisfação; vale ler esta avaliação primeiro.",
    }


def _term_payload(index: int, weight: float, digits: int) -> dict[str, Any]:
    term = str(FEATURE_NAMES[index])
    return {
        "term": term,
        "display": display_term(term),
        "weight": round(float(weight), digits),
    }


@app.post("/explain")
def explain(review: Review) -> dict[str, Any]:
    """Return the prediction plus the bands and terms that explain it."""
    text = make_text(review.title, review.text)
    vector = TFIDF.transform([text])
    probability = float(CLASSIFIER.predict_proba(vector)[0, 1])
    threshold = float(THRESHOLD)
    band = band_for(probability)

    contributions = vector.multiply(COEF).tocoo()
    positives = sorted(
        ((int(i), float(w)) for i, w in zip(contributions.col, contributions.data) if w > 0),
        key=lambda item: item[1],
        reverse=True,
    )[:6]
    negatives = sorted(
        ((int(i), float(w)) for i, w in zip(contributions.col, contributions.data) if w < 0),
        key=lambda item: item[1],
    )[:6]

    return {
        "version": APP_VERSION,
        "model": metadata["model"],
        "would_not_recommend": bool(probability >= threshold),
        "probability": round(probability, 4),
        "percent": percent_for(probability, band["id"]),
        "threshold": threshold,
        "threshold_percent": round(threshold * 100, 2),
        "band": band,
        "positive_terms": [_term_payload(i, w, 4) for i, w in positives],
        "negative_terms": [_term_payload(i, w, 4) for i, w in negatives],
    }


def _global_terms(order: np.ndarray, limit: int = 10) -> list[dict[str, Any]]:
    terms: list[dict[str, Any]] = []
    for index in order:
        term = str(FEATURE_NAMES[index])
        if not is_meaningful(term):
            continue
        terms.append(_term_payload(int(index), float(COEF[index]), 2))
        if len(terms) == limit:
            break
    return terms


@app.get("/ui/examples")
def ui_examples() -> dict[str, Any]:
    """Frequent titles and short real review examples."""
    return json.loads((STATIC_DIR / "examples.json").read_text(encoding="utf-8"))


@app.get("/ui/insights")
def ui_insights() -> dict[str, Any]:
    """Global terms with the largest weights for each answer."""
    return {
        "version": APP_VERSION,
        "model": metadata["model"],
        "threshold": float(THRESHOLD),
        "threshold_percent": round(float(THRESHOLD) * 100, 2),
        "rows": metadata.get("rows", {}),
        "test_metrics": metadata.get("test_metrics", {}),
        "positive_terms": _global_terms(POSITIVE_ORDER),
        "negative_terms": _global_terms(NEGATIVE_ORDER),
        "note": (
            "Peso aprendido nos dados de treino. O tamanho da barra é relativo ao maior peso de cada "
            "lista; o peso não é uma porcentagem. Associação não é causa; o modelo lê o texto, não a "
            "intenção de quem escreveu."
        ),
        "note_en": (
            "Weight learned from the training data. Bar length is relative to the largest weight in "
            "each list; the weight is not a percentage. Association is not causation; the model reads "
            "the text, not the writer's intent."
        ),
    }


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.version = APP_VERSION
