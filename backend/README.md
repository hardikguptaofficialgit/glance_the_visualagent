# Visual Agent Backend

FastAPI service for authentication, observation ingest, semantic event query, and WebSocket fan-out.

## Run locally

```bash
uv sync --extra dev
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

## Tests

```bash
uv run pytest
uv run ruff check .
uv run mypy
```
