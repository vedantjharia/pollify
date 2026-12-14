#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
K8S_DIR="${SCRIPT_DIR}/../kubernetes"

echo "Applying Pollify namespace..."
kubectl apply -f "${K8S_DIR}/namespace.yaml"

if ! kubectl get secret pollify-secrets -n pollify > /dev/null 2>&1; then
  echo "Creating default local pollify-secrets (override for production)..."
  kubectl create secret generic pollify-secrets -n pollify \
    --from-literal=POSTGRES_USER=pollify \
    --from-literal=POSTGRES_PASSWORD=pollify_k8s_password \
    --from-literal=JWT_SECRET=k8s_local_jwt_secret_minimum_32_characters_long \
    --from-literal=USER_DB_URL=postgresql://pollify:pollify_k8s_password@postgres:5432/pollify_users \
    --from-literal=POLL_DB_URL=postgresql://pollify:pollify_k8s_password@postgres:5432/pollify_polls \
    --from-literal=VOTES_DB_URL=postgresql://pollify:pollify_k8s_password@postgres:5432/pollify_votes \
    --from-literal=RESULTS_DB_URL=postgresql://pollify:pollify_k8s_password@postgres:5432/pollify_results
fi

kubectl apply -f "${K8S_DIR}/configmap.yaml"
kubectl apply -f "${K8S_DIR}/postgres.yaml"
kubectl rollout status deployment/postgres -n pollify --timeout=120s

kubectl apply -f "${K8S_DIR}/services.yaml"
kubectl apply -f "${K8S_DIR}/hpa.yaml"
kubectl apply -f "${K8S_DIR}/ingress.yaml"

echo "Pollify deployed to Kubernetes namespace 'pollify'. Check status with: kubectl get pods -n pollify"
