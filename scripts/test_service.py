"""Send a few example reviews to the running service and print the answers.

Usage:
    python scripts/test_service.py                       # http://localhost:9696
    python scripts/test_service.py http://localhost:8080 # another address (e.g. a kubectl port-forward)

Only the standard library is used, so it runs outside the project environment too.
"""

import json
import sys
import urllib.error
import urllib.request

BASE_URL = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:9696").rstrip("/")

EXAMPLES = [
    {"title": "Não recomendo", "text": "Chegou quebrado e o suporte não respondeu."},
    {"title": "Ótimo produto", "text": "Entrega rápida, funciona perfeitamente. Recomendo!"},
    {"text": "O produto veio com defeito e a loja não trocou."},
]
INVALID = {"title": "", "text": ""}


def call(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        BASE_URL + path, data=data, headers={"Content-Type": "application/json"}, method="GET" if data is None else "POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read())


status, body = call("/health")
print(f"GET /health -> {status} {body}")
assert status == 200

for review in EXAMPLES:
    status, body = call("/predict", review)
    print(f"POST /predict -> {status} {body} | {review}")
    assert status == 200

status, body = call("/predict", INVALID)
print(f"POST /predict (empty review) -> {status}")
assert status == 422
print("All checks passed.")
