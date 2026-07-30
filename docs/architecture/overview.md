# System Architecture

## Purpose

Visual Agent observes browser activity, fuses multi-modal signals, and produces **semantic events** that describe user intent and activity — not raw click/keystroke dumps.

## High-level topology

```
┌─────────────────────┐     HTTPS / WSS      ┌──────────────────────┐
│  Chrome Extension   │◄────────────────────►│  Backend (FastAPI)   │
│  MV3 Service Worker │                      │  Auth · API · WS     │
│  Content Scripts    │                      └──────────┬───────────┘
│  Observation Engine │                                 │
│  Capture Engine     │                      ┌──────────▼───────────┐
│  Local Queues/IDB   │                      │  PostgreSQL + pgvector│
└──────────┬──────────┘                      │  Redis                │
           │ offline-first                   └──────────┬───────────┘
           │                                 ┌──────────▼───────────┐
           │                                 │  AI Worker (Celery)  │
           │                                 │  OCR · Vision · Mem  │
           │                                 └──────────────────────┘
           │
┌──────────▼──────────┐
│  Dashboard (Next.js)│◄──── same Backend API / WebSocket
└─────────────────────┘
```

## Runtime packages

| Package | Runtime | Role |
|---------|---------|------|
| `chrome-extension` | Browser | Signal capture, privacy masking, adaptive screenshots, offline queue, sync |
| `backend` | Python / FastAPI | Auth, RBAC, event ingestion, query API, WebSockets, orchestration |
| `ai-worker` | Python / Celery | OCR, embeddings, vision inference, memory compression, event enrichment |
| `dashboard` | Next.js | Timeline, search, analytics, settings (dark-only design system) |
| `packages/*` | TypeScript | Shared typed clients, UI tokens, utilities |
| `shared` | JSON Schema / TS | Canonical event & protocol contracts across runtimes |

## Data flow (happy path)

1. **Observe** — Content scripts and the service worker emit raw *signals* (mouse, keyboard, DOM mutation, navigation, visibility, …).
2. **Fuse** — Observation engine reduces signals into *observation frames* with privacy masking applied.
3. **Capture** — Screen capture engine decides whether a screenshot is warranted (URL change, large DOM delta, click, idle, confidence drop, …). Perceptual hash + diff skip duplicates.
4. **Enqueue** — Frames and captures land in IndexedDB offline queues with retry/backoff.
5. **Sync** — Background worker uploads batches to the backend when online and consented.
6. **Infer** — AI worker runs: preprocess → OCR → embeddings → vision/LLM (default **Groq**) → context/memory → structured semantic event.
7. **Persist** — Events, entities, embeddings, and timeline entries are stored (Neon PostgreSQL + pgvector).
8. **Present** — Dashboard and extension consume realtime updates via WebSocket + TanStack Query.

## Core subsystems

### Observation engine

Multiple independent signal sources register with a central **Event Bus**. A **Signal Fusion** stage produces observation frames. Sources are plugins; adding a source must not require changing fusion internals beyond registration.

### Screen capture engine

Adaptive scheduler gated by meaningfulness heuristics + perceptual hashing. Captures are compressed, quality-adapted, and batch-uploaded. Never continuous high-FPS recording by default.

### AI pipeline (modular stages)

```
Capture → Preprocess → OCR → Visual Embedding → Vision Model
        → Context Engine → Memory → Timeline → Semantic Event
```

Every stage is a Strategy behind a stable interface so providers (Groq, OpenAI, Claude, Ollama, …) and OCR backends (Tesseract, PaddleOCR, EasyOCR, cloud vision) are swappable.

### Memory

Layered memory: current activity, current task, session, page, entity, long-term, summaries. Hybrid retrieval (vector + lexical). Compression jobs keep working sets bounded.

### Event engine

Maps fused context to a closed-but-extensible taxonomy of semantic event types (`StartedCoding`, `ReviewingPullRequest`, …). Raw signals are retained only when needed for audit/debug and are subject to retention policy.

## Cross-cutting concerns

- **Security** — JWT + OAuth, CSP, CSRF for cookie sessions, signed upload requests, RBAC, secret rotation hooks, input validation at every boundary.
- **Privacy** — Password/OTP/payment field masking, incognito opt-in, per-site exclusions, consent gates, pause monitoring, local-first preference.
- **Reliability** — Offline queue, crash recovery, idempotent ingestion (event IDs + dedupe keys), health checks, OpenTelemetry traces/metrics.
- **Performance** — Adaptive scheduling, batching, virtualization in UI, workers/OffscreenCanvas in extension, connection pooling in backend.

## Design system (dashboard)

- Background: `#000000`
- Typography: white / gray hierarchy only
- No gradients, glass, neumorphism, or colorful accents
- Minimal motion; enterprise density inspired by Linear / Vercel / Stripe quality bar (not visual clones)

## Related documents

- [Component boundaries](./component-boundaries.md)
- [Sequence diagrams](./sequences.md)
- [Security model](./security.md)
- [Privacy model](./privacy.md)
- [ADRs](../adr/)
