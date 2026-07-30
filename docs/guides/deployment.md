# Deployment Guide

## Local stack

```bash
docker compose -f docker/docker-compose.yml up -d
cp .env.example .env

# Backend
cd backend && uv sync && uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000

# AI worker
cd ai-worker && uv sync
uv run celery -A worker.app.celery worker -l INFO

# Dashboard
pnpm --filter @visual-agent/dashboard dev

# Extension
pnpm --filter @visual-agent/chrome-extension build
# Load chrome-extension/dist as unpacked extension
```

## Neon

Set `DATABASE_URL` to a Neon connection string using the `asyncpg` driver:

```
postgresql+asyncpg://USER:PASSWORD@HOST/DB?sslmode=require
```

Ensure the `vector` extension is enabled when embedding persistence lands:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

## Production notes

- Terminate TLS at the edge.
- Rotate `JWT_SECRET` with dual-key accept windows.
- Keep Groq (and other provider) keys only on backend/ai-worker.
- Run Alembic migrations as a release step before cutting traffic.
