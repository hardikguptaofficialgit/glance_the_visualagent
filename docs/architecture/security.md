# Security Model

## Goals

Protect user data in transit and at rest, isolate privileges, and prevent extension/backend abuse without blocking legitimate observation of consented activity.

## Authentication & authorization

- Short-lived JWT access tokens; rotating refresh tokens stored hashed server-side.
- OAuth 2.1 / OIDC for social login (Google first).
- RBAC roles: `owner`, `admin`, `member`, `readonly`. Extension sync uses a device-scoped credential with least privilege (`events:write`, `events:read`).

## Transport & browser

- HTTPS only in non-local environments.
- Extension CSP: deny `unsafe-eval`; restrict `connect-src` to configured API origins.
- Dashboard CSP + CSRF protection for cookie-based sessions (if used). Prefer Bearer tokens for API.

## Ingestion integrity

- Idempotency keys on every batch.
- Optional request signing (HMAC over body + timestamp) for extension→API to mitigate replay; reject skewed timestamps.
- Rate limiting per user/device; payload size limits; schema validation before persistence.

## Secrets

- Secrets only via environment / secret manager — never in repo.
- Support rotation without downtime (dual-key accept window).
- Provider API keys (Groq, etc.) live only on backend/ai-worker — never in the extension.

## Data protection

- Encrypt sensitive columns at application level where required (tokens, PII fields).
- TLS to Neon/Postgres; Redis AUTH in non-local envs.
- Audit log for auth and permission changes.

## Threat notes

| Threat | Mitigation |
|--------|------------|
| Stolen extension token | Device revoke, short TTL, refresh rotation |
| XSS in dashboard | CSP, React escaping, no `dangerouslySetInnerHTML` without sanitizer |
| Prompt injection via page text | Treat page OCR/DOM as untrusted input; structured output schemas; no tool execution from page text |
| Malicious batch flood | Auth + rate limits + max batch size |
