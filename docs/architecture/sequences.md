# Sequence Diagrams

## Observation → semantic event

```mermaid
sequenceDiagram
  autonumber
  participant Page as Content Script
  participant SW as Service Worker
  participant IDB as IndexedDB Queue
  participant API as Backend API
  participant Q as Redis/Celery
  participant AI as AI Worker
  participant DB as PostgreSQL

  Page->>SW: Signal (click, nav, mutation, …)
  SW->>SW: Fuse + privacy mask
  SW->>SW: Capture decision (hash/diff)
  SW->>IDB: Enqueue ObservationBatch
  SW->>API: POST /v1/events/ingest (batch)
  API->>DB: Persist raw observation (idempotent)
  API->>Q: Enqueue inference job
  API-->>SW: 202 Accepted + ack ids
  Q->>AI: Process job
  AI->>AI: OCR → embed → vision (Groq) → memory
  AI->>DB: Write SemanticEvent + embeddings
  AI->>API: Publish realtime notification
  API-->>Page: (via Dashboard WS) event.created
```

## Offline sync with retry

```mermaid
sequenceDiagram
  participant SW as Service Worker
  participant IDB as Offline Queue
  participant API as Backend

  SW->>IDB: Enqueue when offline / 5xx
  loop Backoff
    SW->>API: Flush next batch
    alt Success
      API-->>SW: ack
      SW->>IDB: Mark delivered / delete
    else Retryable failure
      API-->>SW: 429 / 5xx
      SW->>IDB: Increment attempt, schedule retry
    else Permanent failure
      API-->>SW: 400 validation
      SW->>IDB: Dead-letter locally + telemetry
    end
  end
```

## Auth (JWT access + refresh)

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant IdP as OAuth Provider

  Client->>API: POST /v1/auth/oauth/callback
  API->>IdP: Exchange code
  IdP-->>API: Profile
  API-->>Client: access + refresh tokens
  Client->>API: API call (Bearer access)
  alt Access expired
    API-->>Client: 401
    Client->>API: POST /v1/auth/refresh
    API-->>Client: New access token
  end
```
