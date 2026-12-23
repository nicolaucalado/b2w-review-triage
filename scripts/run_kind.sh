#!/usr/bin/env bash
# Build the image, create a local Kubernetes cluster with kind, deploy the service and test it.
# Requires: docker, kind, kubectl, and the model files (run `uv run python train.py` first).
# On Windows run it from Git Bash or WSL.
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=review-triage:v0.2.0
CLUSTER=review-triage-v02

docker build -t "$IMAGE" .

if ! kind get clusters | grep -qx "$CLUSTER"; then
  kind create cluster --name "$CLUSTER"
fi
kind load docker-image "$IMAGE" --name "$CLUSTER"

kubectl config use-context "kind-$CLUSTER"
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
kubectl rollout status deployment/review-triage --timeout=180s
kubectl get pods,svc -l app=review-triage

echo "Testing through a port-forward on http://localhost:8080 ..."
kubectl port-forward svc/review-triage 8080:80 > /dev/null &
PF_PID=$!
trap 'kill $PF_PID 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do
  curl -fs http://localhost:8080/health > /dev/null && break
  sleep 1
done
python scripts/test_service.py http://localhost:8080
python scripts/test_ui.py http://localhost:8080
