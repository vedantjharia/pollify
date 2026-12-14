# Pollify — Microservices Polling Platform with Complete DevOps Automation

Pollify is a production-inspired, locally runnable polling platform demonstrating end-to-end software delivery: React + TypeScript + Tailwind frontend, four independently structured Node.js/Express/TypeScript microservices, isolated PostgreSQL databases, Nginx API Gateway, multi-stage non-root Docker builds, GitHub Actions CI/CD, Trivy & Hadolint DevSecOps, Kubernetes manifests, and Prometheus + Grafana observability.

## Architecture

```mermaid
flowchart LR
  Client["Browser"] --> GW["Nginx API Gateway (:8080)"]
  GW -->|"/"| FE["React SPA"]
  GW -->|"/api/users"| US["User Service (:4001)"]
  GW -->|"/api/polls"| PS["Poll Service (:4002)"]
  GW -->|"/api/votes"| VS["Voting Service (:4003)"]
  GW -->|"/api/results"| RS["Results Service (:4004)"]
  US --> DB1[("pollify_users")]
  PS --> DB2[("pollify_polls")]
  VS --> DB3[("pollify_votes")]
  RS --> DB4[("pollify_results")]
  Prom["Prometheus (:9090)"] -->|"/metrics"| US & PS & VS & RS
  Grafana["Grafana (:3001)"] --> Prom
```

## Quick Start (Docker Compose)

```bash
cd pollify
cp .env.example .env
docker compose up --build
```

- **Application (via Nginx Gateway):** `http://localhost:8080`
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3001` (`admin` / `admin`)

## CI/CD Workflows (`.github/workflows/`)

- `ci.yml` — ESLint, Jest/Vitest unit & integration tests, TypeScript builds, and test report artifacts.
- `docker-build.yml` — Builds all 6 images, scans with Trivy (`CRITICAL,HIGH`), uploads SARIF, and pushes to GHCR.
- `cd.yml` — Deploys via Docker Compose or Kubernetes (supports self-hosted runners & rollback via `workflow_dispatch`).
- `pr-check.yml` — Runs Hadolint Dockerfile linting and `npm audit --audit-level=high`.

## Kubernetes Deployment (Minikube / Kind)

```bash
./scripts/k8s-deploy.sh
# Teardown:
./scripts/k8s-teardown.sh
```

See [docs/architecture.md](docs/architecture.md) for full architecture, CI/CD diagrams, security, and troubleshooting details.
