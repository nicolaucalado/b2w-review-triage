"""Check the v0.2.0 web interface (Portuguese and English), examples, insights and /explain.

Usage:
    python scripts/test_ui.py                        # http://localhost:9696
    python scripts/test_ui.py http://localhost:8080  # another address

Only the standard library is used, so it runs outside the project environment too.
"""

import json
import sys
import urllib.error
import urllib.request

BASE_URL = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:9696").rstrip("/")


def request(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        BASE_URL + path,
        data=data,
        headers={"Content-Type": "application/json"},
        method="GET" if data is None else "POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return response.status, response.headers.get("Content-Type", ""), response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get("Content-Type", ""), error.read()


def get_json(path):
    status, _, body = request(path)
    return status, json.loads(body.decode("utf-8"))


def post_json(path, payload):
    status, _, body = request(path, payload)
    return status, json.loads(body.decode("utf-8"))


status, content_type, body = request("/")
html = body.decode("utf-8")
print(f"GET / -> {status} {content_type}")
assert status == 200 and "text/html" in content_type
assert 'lang="pt-BR"' in html
assert "Triagem de avaliações" in html and 'id="review-form"' in html
assert "20% a 44,84%" in html and "44,85% a 79,99%" in html
assert 'id="lang-toggle"' in html and "English" in html
assert "/static/i18n.js" in html and "/static/app.js" in html

for asset in ("/static/styles.css", "/static/i18n.js", "/static/app.js"):
    status, content_type, body = request(asset)
    print(f"GET {asset} -> {status} {content_type}")
    assert status == 200 and body

_, _, i18n_body = request("/static/i18n.js")
i18n_text = i18n_body.decode("utf-8")
assert "window.REVIEW_I18N" in i18n_text
assert "Review triage" in i18n_text and "How to read the result" in i18n_text
assert "Português" in i18n_text and "Switch to Portuguese" in i18n_text

_, _, app_body = request("/static/app.js")
app_text = app_body.decode("utf-8")
assert 'lang-toggle' in app_text and 'initialLanguage' in app_text

status, content_type, body = request("/?lang=en")
english_html = body.decode("utf-8")
print(f"GET /?lang=en -> {status} {content_type}")
assert status == 200 and "text/html" in content_type
assert 'id="lang-toggle"' in english_html and "/static/i18n.js" in english_html

status, examples = get_json("/ui/examples")
print(f"GET /ui/examples -> {status} | title groups={len(examples['title_groups'])} | comments={len(examples['comment_examples'])}")
assert status == 200
assert len(examples["title_groups"]) == 2
assert sum(len(group["items"]) for group in examples["title_groups"]) == 20
assert len(examples["comment_examples"]) == 11
assert "B2W" in examples["attribution"] and "B2W" in examples["attribution_en"]
assert examples["counts_note"] and examples["counts_note_en"]
assert all(group.get("label_en") for group in examples["title_groups"])
for group in examples["title_groups"]:
    counts = [item["count"] for item in group["items"]]
    assert all(count > 0 for count in counts)
    assert counts == sorted(counts, reverse=True)
assert all(item.get("label_en") and item["title"] and item["text"] for item in examples["comment_examples"])
assert all(item["label"] and item["label"] != item["label_en"] for item in examples["comment_examples"])

status, insights = get_json("/ui/insights")
print(f"GET /ui/insights -> {status} | positive={len(insights['positive_terms'])} | negative={len(insights['negative_terms'])}")
assert status == 200
assert len(insights["positive_terms"]) == 10 and len(insights["negative_terms"]) == 10
assert insights["note"] and insights["note_en"]
assert "not a percentage" in insights["note_en"] and "not causation" in insights["note_en"]
assert all(item["weight"] > 0 and item["display"] for item in insights["positive_terms"])
assert all(item["weight"] < 0 and item["display"] for item in insights["negative_terms"])
assert [item["weight"] for item in insights["positive_terms"]] == sorted(
    (item["weight"] for item in insights["positive_terms"]), reverse=True
)
assert [item["weight"] for item in insights["negative_terms"]] == sorted(
    item["weight"] for item in insights["negative_terms"]
)

cases = [
    (
        "muito_alta",
        {"title": "Não recomendo", "text": "Chegou quebrado e o suporte não respondeu."},
        True,
        0.9974,
    ),
    (
        "baixa",
        {"title": "Ótimo produto", "text": "Entrega rápida, funciona perfeitamente. Recomendo!"},
        False,
        0.0005,
    ),
    (
        "moderada",
        {"text": "Custo de tonner inviável. Custo do tonner a torna inviável para quem imprime muito."},
        False,
        0.2528,
    ),
    (
        "alta",
        {"text": "Impressão irregular. a impressora funciona, mas a impressão não fica boa. há variação de tinta no texto impresso."},
        True,
        0.5005,
    ),
]

expected_ranges = {
    "baixa": "abaixo de 20%",
    "moderada": "20% a 44,84%",
    "alta": "44,85% a 79,99%",
    "muito_alta": "80% ou mais",
}

for band_id, payload, expected_flag, expected_probability in cases:
    status, result = post_json("/explain", payload)
    print(
        f"POST /explain -> {status} | band={result.get('band', {}).get('id')} | "
        f"percent={result.get('percent')} | probability={result.get('probability')} | "
        f"would_not_recommend={result.get('would_not_recommend')}"
    )
    assert status == 200
    assert result["band"]["id"] == band_id
    assert result["band"]["range"] == expected_ranges[band_id]
    assert result["threshold"] == 0.4485 and result["threshold_percent"] == 44.85
    assert result["would_not_recommend"] is expected_flag
    assert abs(result["probability"] - expected_probability) <= 0.0002
    assert abs(result["percent"] - result["probability"] * 100) <= 0.011
    assert result["positive_terms"] or result["negative_terms"]
    assert all(item["display"] and "weight" in item for item in result["positive_terms"] + result["negative_terms"])
    assert all(item["weight"] > 0 for item in result["positive_terms"])
    assert all(item["weight"] < 0 for item in result["negative_terms"])

    status, prediction = post_json("/predict", payload)
    assert status == 200
    assert prediction["would_not_recommend"] is result["would_not_recommend"]
    assert abs(prediction["probability"] - result["probability"]) < 1e-9

seen_bands = set()
for example in examples["comment_examples"]:
    status, result = post_json("/explain", {"title": example["title"], "text": example["text"]})
    assert status == 200, example["label"]
    seen_bands.add(result["band"]["id"])
print(f"GET /ui/examples -> /explain bands covered: {sorted(seen_bands)}")
assert seen_bands == set(expected_ranges)

status, body = post_json("/explain", {})
print(f"POST /explain (empty review) -> {status}")
assert status == 422

status, prediction = post_json("/predict", {"title": "Não recomendo", "text": "Chegou quebrado e o suporte não respondeu."})
print(f"POST /predict (legacy endpoint) -> {status} {prediction}")
assert status == 200 and prediction["would_not_recommend"] is True
assert abs(prediction["probability"] - 0.9974) <= 0.0002

status, content_type, body = request("/docs")
print(f"GET /docs -> {status} {content_type}")
assert status == 200 and "text/html" in content_type

status, openapi = get_json("/openapi.json")
paths = openapi.get("paths", {})
print(f"GET /openapi.json -> version={openapi.get('info', {}).get('version')} | paths={sorted(paths)}")
assert status == 200
assert openapi["info"]["version"] == "0.2.0"
for path in ("/health", "/predict", "/explain", "/ui/examples", "/ui/insights"):
    assert path in paths

print("All UI checks passed.")
