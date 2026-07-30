# Developer Onboarding

## 1. Clone and enter

```bash
git clone <repo-url> visual-agent
cd visual-agent
```

## 2. Toolchain

- Node 22+ (`nvm use` reads `.nvmrc`)
- pnpm 10+ (Corepack: `corepack enable`)
- Python 3.12+ and [uv](https://github.com/astral-sh/uv)
- Docker Desktop (Postgres, Redis)

## 3. Environment

```bash
cp .env.example .env
# Set GROQ_API_KEY and DATABASE_URL (local or Neon)
```

## 4. Install

```bash
# Windows
./scripts/bootstrap.ps1

# macOS/Linux
./scripts/bootstrap.sh
```

Or manually: `pnpm install`.

## 5. Run data plane

```bash
docker compose -f docker/docker-compose.yml up -d postgres redis
```

## 6. Backend

```bash
cd backend
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

## 7. AI worker

```bash
cd ai-worker
uv sync
uv run celery -A worker.app.celery worker -l INFO
```

## 8. Dashboard

```bash
pnpm --filter @visual-agent/dashboard dev
```

## 9. Extension

```bash
pnpm --filter @visual-agent/chrome-extension dev
```

Load `chrome-extension/dist` as an unpacked extension in `chrome://extensions`.

## Architecture reading order

1. [System overview](../architecture/overview.md)
2. [Component boundaries](../architecture/component-boundaries.md)
3. [ADR index](../adr/README.md)
4. [Security](../architecture/security.md) & [Privacy](../architecture/privacy.md)

## Definition of done (feature work)

Plan → implement → tests → lint/typecheck → docs/ADR if needed → meaningful commit.
