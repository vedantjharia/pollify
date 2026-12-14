#!/usr/bin/env bash
set -euo pipefail

echo "Removing Pollify Kubernetes namespace and all resources..."
kubectl delete namespace pollify --ignore-not-found=true
echo "Done."
