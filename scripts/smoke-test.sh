#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:8080}"

echo "Waiting for API Gateway at ${BASE_URL}/health..."
for i in $(seq 1 30); do
  if curl -sf "${BASE_URL}/health" > /dev/null; then
    echo "Gateway is healthy!"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "Gateway failed to become healthy in time"
    exit 1
  fi
  sleep 2
done

echo "Checking DevOps status endpoint..."
curl -sf "${BASE_URL}/api/results/devops/status" | grep -q '"services"'
echo "Smoke test passed!"
