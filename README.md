# Review triage: would this customer recommend the purchase?

Capstone 1 of the [Machine Learning Zoomcamp 2026](https://github.com/DataTalksClub/machine-learning-zoomcamp) (DataTalks.Club).

A text-classification service that reads a Portuguese product review (title and text) and estimates the probability that its author **would not recommend** the purchase. It is meant to help customer-experience teams (UX research, customer support) read the most critical reviews first.

> **Resumo em português.** Serviço que lê uma avaliação de produto em português e estima a probabilidade de o cliente **não recomendar** a compra, para que equipes de experiência do cliente leiam primeiro as avaliações mais críticas. Dados: B2W-Reviews01 (cerca de 130 mil avaliações do Americanas.com). Modelo: TF-IDF + regressão logística, avaliado em produtos nunca vistos no treino (ROC-AUC 0,967; PR-AUC 0,934; F1 0,882). Há API (FastAPI), Docker e deploy em Kubernetes local (kind). O notebook é bilíngue (inglês e português).

## 1. Problem

Online shops receive far more free-text reviews than anyone can read. The reviews that matter most to a UX or support team are those of unhappy customers: they describe defects, missing deliveries and confusing experiences. The star rating helps, but it is a number without the reason, and many customers do not rate at all when they write.

The dataset has a yes/no question, "would you recommend this product to a friend?". This project predicts the answer **"No"** from the review text alone.

**How the solution is used.** The service receives a review and returns a probability and a yes/no flag. A team can score all new reviews, sort them by probability and read the top of the list first. The decision threshold is a business choice: a lower threshold finds more unhappy customers and costs more reading; a higher one does the opposite. The model orders reviews for a person to read. It does not replace reading them.

**What the model does not see.** The 1-5 star rating is deliberately **not** an input: 97% of 1-star reviews answer "No" and about 98% of 4-5 star reviews answer "Yes", so the rating would almost give away the target. Reviewer gender and state are not inputs either; the notebook only uses them afterwards to check whether the model works much worse for some groups.

## 2. Data

[B2W-Reviews01](https://github.com/americanas-tech/b2w-reviews01): about 132 thousand customer reviews collected from Americanas.com between January and May 2018, published by B2W Digital under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) license. This project credits B2W Digital as the license requires, uses the data for non-commercial study, and does not redistribute the file.

The CSV (about 49 MB) is **not committed**. The code downloads it on first use into `data/B2W-Reviews01.csv` and checks its SHA-256 (`821fb0bf9f7230b0fba4e4f9fadd75a66d1a9ff0b1657810791d33007eb2ab38`), so a corrupted or changed file stops the run. To download it by hand:

```bash
mkdir -p data
curl -L -o data/B2W-Reviews01.csv https://raw.githubusercontent.com/americanas-tech/b2w-reviews01/master/B2W-Reviews01.csv
```

Note: the dataset's own README says the file uses `;` as the delimiter, but the file in the repository is comma-separated. The code reads it with commas.

**Cleaning** (`common.py`): the title and the body are joined into one text; reviews with fewer than 3 characters are removed (90 rows); repeated texts are removed (2,742 rows), because short reviews such as "Ótimo produto" appear many times and copies in both training and test would inflate the scores. This leaves 129,541 reviews, 26.6% of them from customers who would not recommend.

**Split.** 60% train, 20% validation, 20% test, **by product**: every product falls in exactly one part, so the model is tested on products it never saw. All choices (features, hyperparameters, threshold) use the validation part only; the test part is scored once.

## 3. Repository

| File | What it is |
|---|---|
| `notebook.ipynb` | Bilingual (English/Portuguese) notebook: cleaning, EDA, models, tuning, selection, feature importance, error analysis |
| `train.py` | Trains the final model and writes `model.bin` and `model_metadata.json` |
| `predict.py` | FastAPI web service that loads the model |
| `common.py` | Download with checksum, cleaning, split and TF-IDF settings shared by the notebook and the scripts |
| `pyproject.toml`, `uv.lock`, `.python-version` | Dependencies (locked) and Python version |
| `Dockerfile` | Container image of the service |
| `k8s/deployment.yaml`, `k8s/service.yaml` | Kubernetes manifests (tested with kind) |
| `scripts/test_service.py` | Sends example reviews to a running service |
| `scripts/run_kind.sh` | Builds the image, creates a kind cluster, deploys and tests |
| `images/` | Screenshots of the service running in Docker and in Kubernetes |

## 4. How to run

Requirements: Python 3.13 and [uv](https://docs.astral.sh/uv/). Docker is needed for section 5 and Docker, [kind](https://kind.sigs.k8s.io/) and kubectl for section 6.

### Environment

`uv sync` creates the virtual environment `.venv` and installs the exact versions in `uv.lock` (including the notebook tools).

```bash
uv sync
# activate it (optional: `uv run ...` works without activating)
source .venv/bin/activate        # Linux / macOS / Git Bash: source .venv/Scripts/activate
.venv\Scripts\activate           # Windows PowerShell / cmd
```

### Notebook

```bash
uv run jupyter lab notebook.ipynb
```

The notebook downloads the data if needed. Running all cells takes roughly 15 minutes on a 2-CPU machine, most of it in the XGBoost search.

### Train the final model

```bash
uv run python train.py
```

Takes about 30 seconds. It prints the validation and test metrics and writes `model.bin` and `model_metadata.json` (threshold, parameters, metrics, library versions and the SHA-256 of both the data and the model).

### Serve locally

```bash
uv run uvicorn predict:app --host 0.0.0.0 --port 9696
```

Interactive documentation: <http://localhost:9696/docs>. In another terminal:

```bash
curl -X POST http://localhost:9696/predict \
  -H "Content-Type: application/json" \
  -d '{"title": "Não recomendo", "text": "Chegou quebrado e o suporte não respondeu."}'
```

Example answer:

```json
{"would_not_recommend": true, "probability": 0.9974, "threshold": 0.4485, "model": "tfidf + logistic regression"}
```

Endpoints: `GET /health` and `POST /predict` (`title` and `text` are both optional, but together they need at least 3 characters; longer than 300 and 5000 characters respectively is rejected with 422). `predict.py` refuses to load `model.bin` if its SHA-256 differs from `model_metadata.json`, because loading a pickle file runs code.

To run a set of example calls and checks:

```bash
python scripts/test_service.py            # http://localhost:9696 by default
```

## 5. Docker

Run `uv run python train.py` first: the image copies `model.bin` and `model_metadata.json`.

```bash
docker build -t review-triage:v1 .
docker run --rm -p 9696:9696 review-triage:v1
```

Then call the service as above (or `python scripts/test_service.py`). The image uses `python:3.13-slim-bookworm`, installs only the serving dependencies from `uv.lock` (`uv sync --locked --no-dev`) and starts `uvicorn` on port 9696.

## 6. Deployment to Kubernetes (local, with kind)

One command does everything below (Linux, macOS, WSL or Git Bash):

```bash
bash scripts/run_kind.sh
```

Step by step:

```bash
docker build -t review-triage:v1 .
kind create cluster --name review-triage
kind load docker-image review-triage:v1 --name review-triage
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
kubectl rollout status deployment/review-triage
kubectl get pods,svc -l app=review-triage

kubectl port-forward svc/review-triage 8080:80
# in another terminal
python scripts/test_service.py http://localhost:8080
```

The Deployment runs 2 replicas with resource requests and limits and readiness and liveness probes on `/health`; the Service exposes port 80 inside the cluster and forwards to port 9696 of the pods. Delete the cluster with `kind delete cluster --name review-triage`.

**Evidence of the deployment** (screenshots taken on my machine):

![Pods and service in the kind cluster](images/kind-pods-service.png)
![Test client against the service in the cluster](images/kind-test-service.png)

## 7. Models and results

Everything below is in `notebook.ipynb`. Features are TF-IDF vectors of words and word pairs (accents stripped; the Portuguese word "não" is kept on purpose). Model selection uses the validation **PR-AUC**, because the target is imbalanced (about 27% positives); accuracy would be misleading, since always answering "would recommend" is right about 73% of the time.

| Model | Tuned parameters | Validation ROC-AUC | Validation PR-AUC | Validation F1 |
|---|---|---|---|---|
| Prior (ignores the text) | none | 0.500 | 0.271 | 0.000 |
| Keyword rule "não recomendo" | none | 0.543 | 0.330 | 0.161 |
| Complement Naive Bayes (linear) | `alpha` | 0.957 | 0.889 | 0.852 |
| **Logistic regression (linear), final** | word range, class weight, regularization `alpha` (24 combinations) | 0.966 | **0.924** | 0.878 |
| XGBoost (trees) | `max_depth`, `min_child_weight`, number of trees by early stopping (6 combinations) | 0.963 | 0.921 | 0.870 |

(F1 is measured at the threshold that maximizes F1 on the validation part for each model.)

A paired bootstrap on the validation reviews gives a PR-AUC difference (logistic regression minus XGBoost) of +0.003 with a 95% interval of [-0.0003, +0.006]: the two are statistically tied, so the simpler, smaller and more interpretable logistic regression is the final model.

**Final model, on the test products** (fit on train + validation, threshold 0.4485 chosen on validation, scored once): ROC-AUC **0.967**, PR-AUC **0.934**, F1 **0.882** (precision 0.881, recall 0.884).

Other analyses in the notebook: the words that push towards each class, the dependence on explicit "recomend..." wording (small), an error analysis (some customers answer the question against the tone of their review, which caps what any text model can reach) and a descriptive check by reviewer gender and state.

## 8. Limitations

- All reviews come from one Brazilian shop between January and May 2018. Vocabulary, products and habits change, so the model should be checked on recent data before real use.
- The target is a yes/no answer that sometimes contradicts the text of the review, so the achievable score is below 1.
- The group check (gender, state) is descriptive, on one test split, and says nothing about intersections of groups.
- Docker and kind could not be run in the environment where the code was written; they were run on my own machine (see the screenshots in `images/`).

## 9. Credits

Data: B2W Digital, [B2W-Reviews01](https://github.com/americanas-tech/b2w-reviews01), CC BY-NC-SA 4.0. Libraries: scikit-learn, XGBoost, pandas, FastAPI, uvicorn, seaborn, wordcloud. Course: [DataTalks.Club Machine Learning Zoomcamp](https://github.com/DataTalksClub/machine-learning-zoomcamp).
