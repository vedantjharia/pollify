# Voting Service

Handles authenticated vote submission, poll/option validation against Poll Service, and database-enforced duplicate vote prevention (`UNIQUE(poll_id, user_id)`).

- **Port:** `4003`
- **Database:** `pollify_votes`
- **Endpoints:** `GET /health`, `GET /metrics`, `POST /api/votes`, `GET /api/votes/status/:pollId`, `GET /api/votes/tallies/:pollId`
