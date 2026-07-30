# Visual Agent

Production-grade Visual AI Browser Agent that observes browser activity across multiple signal sources, infers user intent, and emits semantic events — not raw interaction logs.

## What it does

A Chrome Extension (Manifest V3) continuously fuses mouse, keyboard, DOM, navigation, media, and adaptive screenshot signals. An AI pipeline (OCR → vision → context → memory) turns those observations into structured semantic events such as *Started Coding*, *Reviewing Pull Request*, or *Watching Tutorial*.

A FastAPI backend persists events, memory, and embeddings. A Next.js dashboard presents timeline, search, and productivity insights.

**Default vision/LLM provider:** [Groq](https://groq.com).

## Repository layout

```
visual-agent/
├── chrome-extension/   # Manifest V3 TypeScript extension
├── backend/            # FastAPI + PostgreSQL + Redis + Celery
├── dashboard/          # Next.js app (dark-only design system)
├── ai-worker/          # Async multimodal inference pipeline
├── packages/           # Shared TypeScript libraries
├── shared/             # Cross-runtime contracts & schemas
├── infrastructure/     # Kubernetes, Terraform, observability
├── docker/             # Compose stacks & images
├── docs/               # Architecture, ADRs, runbooks
├── scripts/            # Developer & ops scripts
└── .github/            # CI/CD workflows
```

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 22 |
| pnpm | ≥ 10 |
| Python | ≥ 3.12 |
| Docker | ≥ 24 |
| Git | ≥ 2.40 |

## Quick start

```bash
pnpm install
cp .env.example .env

# TypeScript packages + extension + dashboard
pnpm build

# Backend (separate Python environment)
cd backend && uv sync && uv run uvicorn app.main:app --reload
```

Full setup instructions: [docs/guides/developer-onboarding.md](docs/guides/developer-onboarding.md).

## Design principles

- Semantic events over raw logs
- Local-first processing; minimize uploaded data
- Privacy by default (password/OTP/payment masking, site exclusions, consent)
- Pluggable AI / OCR providers (Groq default)
- Strict TypeScript and Python typing; no ignored errors
- Independently buildable packages

## License

MIT — see [LICENSE](LICENSE).
