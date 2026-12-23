# Review triage: would this customer recommend the purchase?

Capstone 1 of the [Machine Learning Zoomcamp 2026](https://github.com/DataTalksClub/machine-learning-zoomcamp) (DataTalks.Club).

A text-classification service, with a human-friendly bilingual web page (Portuguese and English) and a JSON API, that reads a Portuguese product review (title and text) and estimates the probability that its author **would not recommend** the purchase. It is meant to help customer-experience teams (UX research, customer support) read the most critical reviews first.

> **Resumo em português.** Serviço que lê uma avaliação de produto em português e estima a probabilidade de o cliente **não recomendar** a compra, para que equipes de experiência do cliente leiam primeiro as avaliações mais críticas. A v0.2.0 adiciona uma página amigável em português e inglês (http://localhost:9696/), com um botão no canto superior direito para trocar de idioma, exemplos reais, porcentagem interpretada em quatro faixas, régua com o limiar de 44,85%, explicação dos termos que mais pesaram e gráficos dos termos mais associados a cada resposta. Os textos da interface são traduzidos; as avaliações e os exemplos permanecem em português. Dados: B2W-Reviews01 (cerca de 130 mil avaliações do Americanas.com). Modelo: TF-IDF + regressão logística, avaliado em produtos nunca vistos no treino (ROC-AUC 0,967; PR-AUC 0,934; F1 0,882). Há API (FastAPI), Docker e deploy em Kubernetes local (kind). O notebook é bilíngue (inglês e português).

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

**Cleaning** (`common.py`): the title and the body are joined into one text; reviews with fewer than 3 characters are removed (90 rows); repeated texts are removed (2,742 rows), because short reviews such as "Ótimo produto" appear many times and copies in both training and test would inflate the scores. This leaves 129,541 reviews, 26.6% of them from customers who would not recommend. The title counts in the web page dropdown are the number of these cleaned reviews with that exact title. The example labelled "most repeated comment" shows the comment body that appears most often in the raw corpus (57 reviews, before duplicate texts are removed); it is shown for illustration only and never used to inflate training or test scores.

**Split.** 60% train, 20% validation, 20% test, **by product**: every product falls in exactly one part, so the model is tested on products it never saw. All choices (features, hyperparameters, threshold) use the validation part only; the test part is scored once.

## 3. Repository

| File | What it is |
|---|---|
| `notebook.ipynb` | Bilingual (English/Portuguese) notebook: cleaning, EDA, models, tuning, selection, feature importance, error analysis |
| `train.py` | Trains the final model and writes `model.bin` and `model_metadata.json` |
| `predict.py` | Original FastAPI JSON service that loads the model (unchanged since v0.1.0) |
| `app.py` | Adds the v0.2.0 bilingual web page, explanation endpoint, examples and insights to the same FastAPI app |
| `static/` | Page (HTML, CSS, JavaScript, Portuguese/English dictionary `i18n.js`) and the curated real examples (`examples.json`) |
| `common.py` | Download with checksum, cleaning, split and TF-IDF settings shared by the notebook and the scripts |
| `pyproject.toml`, `uv.lock`, `.python-version` | Dependencies (locked) and Python version |
| `Dockerfile` | Container image of the service |
| `k8s/deployment.yaml`, `k8s/service.yaml` | Kubernetes manifests (tested with kind) |
| `scripts/test_service.py` | Sends example reviews to the running API (`/health`, `/predict`) |
| `scripts/test_ui.py` | Checks the web page, the examples, the insights and `/explain` |
| `scripts/run_kind.sh` | Builds the image, creates a kind cluster, deploys and runs both test scripts |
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
uv run uvicorn app:app --host 0.0.0.0 --port 9696
```

Open <http://localhost:9696/> for the web page and <http://localhost:9696/docs> for the interactive API documentation. The page is served by the same FastAPI app as the original API; `/health` and `/predict` keep working as before. If you only need the JSON API, `uv run uvicorn predict:app --host 0.0.0.0 --port 9696` still works.

#### Web page (v0.2.0)

- **Languages:** the page opens in Portuguese. The button at the top right switches the whole interface to English and back; the choice is remembered in the browser and the English page can also be linked directly as <http://localhost:9696/?lang=en>. Instructions, labels, results, bands, messages and chart captions are translated. Review titles and comments come from the dataset and stay in Portuguese, and the example dropdown labels are translated.
- Write a title and/or a comment, or pick an example from the two dropdowns: 20 frequent titles in two groups (10 critical and 10 praising, with counts after cleaning) and 11 short real reviews covering all four bands. The fields stay editable after choosing an example.
- The result card shows the estimated probability, a plain-language band, a gauge with the 44.85% threshold, and whether the review enters the priority reading queue. The gauge and flag use the same raw threshold as `/predict`.
- **Bands:** Baixa (below 20.00%), Moderada (20.00% to 44.84%), Alta (44.85% to 79.99%) and Muito alta (80.00% or more). The percentage is rounded to two decimals and kept inside its band, so the four bands have no gaps.
- **Why this result?** lists the terms in that review with the largest weights: `+` pushes toward "would not recommend", `−` pushes toward "would recommend". Values are model weights, not percentages or causes.
- **Panorama:** the ten single words or word pairs with the largest positive and negative weights in the trained model, with the same caveat: association, not causation.

> The number is an **estimated probability**, not a frequency of a "reason" and not a verdict. The model reads words and word pairs; it does not understand intent, irony or product context. Use the result to order reading, not to decide alone.

The original JSON API is unchanged:

```bash
curl -X POST http://localhost:9696/predict \
  -H "Content-Type: application/json" \
  -d '{"title": "Não recomendo", "text": "Chegou quebrado e o suporte não respondeu."}'
```

Example answer:

```json
{"would_not_recommend": true, "probability": 0.9974, "threshold": 0.4485, "model": "tfidf + logistic regression"}
```

Endpoints in v0.2.0:

| Endpoint | Purpose |
|---|---|
| `GET /` | Web page in Portuguese, with an English version toggled by the top-right button (`?lang=en` opens it directly) |
| `POST /explain` | Same input as `/predict`, plus the percentage, band and terms for that review |
| `GET /ui/examples` | Frequent titles and short real examples used by the dropdowns |
| `GET /ui/insights` | Global terms with the largest weights for each answer, plus test metrics |
| `GET /health` | Health check (unchanged) |
| `POST /predict` | Original prediction endpoint (unchanged) |
| `GET /docs` | Interactive OpenAPI documentation |

`title` and `text` are both optional in `/predict` and `/explain`, but together they need at least 3 characters; longer than 300 and 5000 characters respectively is rejected with 422. `predict.py` refuses to load `model.bin` if its SHA-256 differs from `model_metadata.json`, because loading a pickle file runs code.

To run the checks against a running service:

```bash
python scripts/test_service.py            # http://localhost:9696 by default
python scripts/test_ui.py                 # web page, examples, insights and /explain
python scripts/test_ui.py http://localhost:8080
```

## 5. Docker

Run `uv run python train.py` first: the image copies `model.bin` and `model_metadata.json`.

```bash
docker build -t review-triage:v0.2.0 .
docker run --rm -p 9696:9696 review-triage:v0.2.0
```

Then open <http://localhost:9696/> for the web page (use the top-right button for English; the API docs stay at `/docs`) and run `python scripts/test_service.py` and `python scripts/test_ui.py` as above. The image uses `python:3.13-slim-bookworm`, installs only the serving dependencies from `uv.lock` (`uv sync --locked --no-dev`) and starts `uvicorn` on port 9696 with `app:app` (page + API).

## 6. Deployment to Kubernetes (local, with kind)

One command does everything below (Linux, macOS, WSL or Git Bash):

```bash
bash scripts/run_kind.sh
```

Step by step:

```bash
docker build -t review-triage:v0.2.0 .
kind create cluster --name review-triage-v02
kind load docker-image review-triage:v0.2.0 --name review-triage-v02
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
kubectl rollout status deployment/review-triage
kubectl get pods,svc -l app=review-triage

kubectl port-forward svc/review-triage 8080:80
# in another terminal
python scripts/test_service.py http://localhost:8080
python scripts/test_ui.py http://localhost:8080
```

The Deployment runs 2 replicas with resource requests and limits and readiness and liveness probes on `/health`; the Service exposes port 80 inside the cluster and forwards to port 9696 of the pods. Delete the cluster with `kind delete cluster --name review-triage-v02`.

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
- The model returns an estimated probability, not a frequency or a cause. The term weights show associations learned from the training data; they do not prove that a word or expression caused the customer's answer.
- The priority flag uses the validation threshold 0.4485 (44.85%). The four bands are a reading aid built around that threshold, not four separately calibrated models; if a team changes the threshold, the band boundaries and flag should be reviewed together.
- The group check (gender, state) is descriptive, on one test split, and says nothing about intersections of groups.
- Docker and kind were run on my machine (see the screenshots in `images/`); they were not run in the environment where the code was written.

## 9. Credits

Data: B2W Digital, [B2W-Reviews01](https://github.com/americanas-tech/b2w-reviews01), CC BY-NC-SA 4.0. The frequent titles, counts and short review examples shown in the web page are derived from this dataset; the complete CSV is not redistributed, the examples preserve the original wording (including typos) and are used non-commercially under the same license. Libraries: scikit-learn, XGBoost, pandas, FastAPI, uvicorn, seaborn, wordcloud. Course: [DataTalks.Club Machine Learning Zoomcamp](https://github.com/DataTalksClub/machine-learning-zoomcamp).
