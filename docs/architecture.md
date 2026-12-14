# Pollify Architecture, CI/CD, Kubernetes & Troubleshooting Guide

## System Architecture

```mermaid
flowchart LR
  User["Browser / Client"] --> Gateway["Nginx API Gateway (:8080)"]
  Gateway -->|"/"| Frontend["React + Tailwind SPA"]
  Gateway -->|"/api/users"| UserSvc["User Service (:4001)"]
  Gateway -->|"/api/polls"| PollSvc["Poll Service (:4002)"]
  Gateway -->|"/api/votes"| VotingSvc["Voting Service (:4003)"]
  Gateway -->|"/api/results"| ResultsSvc["Results Service (:4004)"]

  VotingSvc -->|"Validate poll & option"| PollSvc
  ResultsSvc -->|"Fetch poll metadata"| PollSvc
  ResultsSvc -->|"Fetch vote tallies"| VotingSvc
  ResultsSvc -->|"Probe /health"| UserSvc

  UserSvc --> DB1[("pollify_users")]
  PollSvc --> DB2[("pollify_polls")]
  VotingSvc --> DB3[("pollify_votes")]
  ResultsSvc --> DB4[("pollify_results")]

  Prom["Prometheus (:9090)"] -->|"/metrics"| UserSvc
  Prom -->|"/metrics"| PollSvc
  Prom -->|"/metrics"| VotingSvc
  Prom -->|"/metrics"| ResultsSvc
  Grafana["Grafana (:3001)"] --> Prom
```

## CI/CD Pipeline Architecture

```mermaid
flowchart TD
  Push["Push / Pull Request"] --> CI["CI Workflow: ESLint + Jest/Vitest + TSC Build"]
  Push --> PR["PR Gate: Hadolint + npm audit"]
  CI -->|"On main push"| Docker["Docker Build Workflow"]
  Docker --> Trivy["Trivy Vulnerability Scan (CRITICAL/HIGH)"]
  Trivy -->|"Pass"| GHCR["Push to ghcr.io"]
  GHCR -->|"workflow_run"| CD["CD Workflow (Compose / K8s)"]
  CD --> Smoke["Health Checks & Smoke Tests"]
```

## Troubleshooting

1. **Docker Compose database connection errors on first boot**
   - Ensure `postgres` is healthy before services start (`depends_on: condition: service_healthy`).
   - If you changed `POSTGRES_PASSWORD` after creating the volume, reset with `docker compose down -v && docker compose up --build`.
2. **Duplicate vote returns 409**
   - This is expected behavior: `votes` enforces `UNIQUE (poll_id, user_id)` to prevent duplicate voting.
3. **Admin DevOps Overview shows GitHub Actions as not configured**
   - Set `GITHUB_REPO=owner/repo` (and `GITHUB_TOKEN` for private repos) in `.env` and restart `results-service`.
4. **Minikube / Kind image pull**
   - For local Kind clusters, build images locally and load them with `kind load docker-image pollify/user-service:1.0.0`, or update `kubernetes/services.yaml` to point to your published GHCR images.
