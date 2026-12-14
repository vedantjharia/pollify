# Results Service

Aggregates poll metadata and vote tallies into percentages, and provides the real-time `/api/results/devops/status` endpoint probing all microservices, Prometheus, and optional GitHub Actions.

- **Port:** `4004`
- **Database:** `pollify_results`
- **Endpoints:** `GET /health`, `GET /metrics`, `GET /api/results/:pollId`, `GET /api/results/devops/status`
