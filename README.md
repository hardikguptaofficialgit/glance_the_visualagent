# Glance

See what you were doing in the browser — a privacy-first Visual AI agent that turns browsing into a clean semantic timeline.

Glance watches page activity (with consent), sends compact observations to a local API, classifies them with **Groq**, and shows events like *Reviewing Pull Request* or *Searching Stack Overflow* on a dark timeline dashboard.

## What you get

- **Chrome extension** — Manifest V3 observer with offline queue
- **FastAPI backend** — ingest, auth bootstrap, event API
- **AI worker** — Celery + Groq (heuristic fallback without a key)
- **Dashboard** — live timeline at `http://localhost:3001`

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 22 |
| pnpm | ≥ 10 |
| Python | ≥ 3.12 + [uv](https://github.com/astral-sh/uv) |
| Docker Desktop | running |

## Quick start (local)

### 1. Install & env

```bash
pnpm install
cp .env.example .env
# Put GROQ_API_KEY in ai-worker/.env (and optionally root/.env)
```

Copy env into service folders as needed:

- `backend/.env` — `APP_ENV=local`, `DATABASE_URL` on `127.0.0.1:5434`, CORS for localhost/127.0.0.1
- `ai-worker/.env` — same DB URL + `GROQ_API_KEY`
- `dashboard/.env` — `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000`

### 2. Infrastructure

```bash
docker compose -f docker/docker-compose.yml up -d
cd backend
uv sync
uv run alembic upgrade head
```

Postgres is mapped to host port **5434** (avoids clashes with other local Postgres). Prefer `127.0.0.1` over `localhost` on Windows.

### 3. Run the three app processes

```bash
# API
cd backend
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# AI worker (Windows: use solo pool)
cd ai-worker
uv run celery -A worker.app.celery worker -l INFO -P solo -n groq@%COMPUTERNAME%

# Dashboard
cd dashboard
pnpm exec next dev --port 3001
```

### 4. Load the extension

```bash
pnpm --filter @visual-agent/chrome-extension build
```

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → `chrome-extension/dist`
4. Open the Glance popup → enable **Consent**
5. Browse any https site (or open the dashboard and click **Test now**)

Timeline: **http://localhost:3001**

## How the pipeline works

```
Browse → Extension (queue) → POST /v1/events/ingest
      → Celery ai.infer_observation → Groq classify
      → semantic_events → Dashboard timeline
```

## Repository layout

```
visual-agent/
├── chrome-extension/   # Glance MV3 extension
├── backend/            # FastAPI + Postgres + Redis client
├── ai-worker/          # Celery inference (Groq default)
├── dashboard/          # Next.js timeline
├── packages/           # Shared TS libs
├── docker/             # Postgres + Redis compose
└── docs/               # Architecture & guides
```

## Design principles

- Semantic events over raw click logs
- Consent-first monitoring; password/OTP/payment masking
- Local-first stack; you bring your own Groq key
- Dark-only UI for extension + dashboard

## License

MIT — see [LICENSE](LICENSE).
