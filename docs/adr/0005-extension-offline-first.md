# ADR 0005: Extension offline-first queues

## Status

Accepted

## Context

Browsers disconnect, laptops sleep, and APIs fail. Dropping observations silently destroys product value; blocking the UI on network is unacceptable.

## Decision

All outbound observation/capture payloads go through an **IndexedDB-backed queue** in the service worker with:

- Durable enqueue before network attempt
- Exponential backoff + jitter
- Idempotency keys
- Dead-letter path for permanent failures
- Crash recovery on service worker startup (replay pending)

## Consequences

- Pros: Reliability and correct sync semantics.
- Cons: Storage quotas; must implement retention/compaction for the local queue.
