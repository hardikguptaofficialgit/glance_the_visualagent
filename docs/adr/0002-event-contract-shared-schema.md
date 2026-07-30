# ADR 0002: Canonical event contracts in `shared`

## Status

Accepted

## Context

Semantic events are produced by the AI worker, ingested/stored by the backend, and rendered by the dashboard and extension. Divergent ad-hoc types cause silent breakage.

## Decision

Keep **JSON Schema** documents (and mirrored TypeScript Zod schemas) in `shared/` as the source of truth for:

- Observation batch envelopes
- Semantic event payloads
- Protocol error codes and version headers

TypeScript packages import generated/hand-maintained validators. Python validates with the same JSON Schema files at API and worker boundaries. Envelope version field (`protocolVersion`) enables additive evolution.

## Consequences

- Pros: Cross-runtime compatibility; explicit versioning; reviewable contract diffs.
- Cons: Dual maintenance of Zod ↔ JSON Schema must stay disciplined (CI contract tests).
