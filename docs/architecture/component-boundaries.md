# Component Boundaries

## Rule

Dependencies point **inward** toward contracts (`shared` / `packages/protocol`). Application packages never import each other sideways except through published APIs (HTTP/WS or shared types).

```
chrome-extension ──uses──► packages/* ──uses──► shared
dashboard         ──uses──► packages/* ──uses──► shared
backend           ──validates──► shared schemas (JSON Schema / OpenAPI)
ai-worker         ──validates──► shared schemas
```

## chrome-extension

**Owns:** browser permissions, content-script isolation, service worker lifecycle, IndexedDB queues, local feature flags, capture scheduling, privacy masking in-page.

**Does not own:** durable user accounts, long-term memory, multi-device sync logic (delegates to backend).

**Public surface:** none (browser extension). Talks to backend via typed client in `packages/api-client`.

## backend

**Owns:** authentication, authorization, tenancy, event ingestion idempotency, query/search APIs, WebSocket fan-out, job enqueue to Celery, schema migrations.

**Does not own:** heavy OCR/vision inference (delegates to `ai-worker`).

## ai-worker

**Owns:** provider adapters, stage pipeline orchestration, embedding generation, memory compression jobs, semantic event enrichment.

**Does not own:** HTTP API surface for clients (except internal health if needed).

## dashboard

**Owns:** presentation, client-side cache, realtime subscription UX, export UI.

**Does not own:** business rules for event classification (displays backend results).

## packages/

| Package | Purpose |
|---------|---------|
| `protocol` | Message envelopes, versioning, error codes |
| `event-schema` | Semantic event types & Zod/JSON Schema |
| `api-client` | Typed fetch/WS client for extension + dashboard |
| `design-tokens` | CSS variables & token constants for dashboard |
| `tsconfig` | Shared TSConfig presets |

## shared/

Canonical JSON Schema documents and protocol constants consumed by both TypeScript (codegen/validation) and Python (validation). Single source of truth for event payload shape.
