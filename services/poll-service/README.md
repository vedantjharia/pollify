# Poll Service

Handles poll creation, retrieval (by UUID or share code), updates, and deletion with owner/admin authorization.

- **Port:** `4002`
- **Database:** `pollify_polls`
- **Endpoints:** `GET /health`, `GET /metrics`, `GET /api/polls`, `GET /api/polls/mine`, `GET /api/polls/:id`, `POST /api/polls`, `PATCH /api/polls/:id`, `DELETE /api/polls/:id`
