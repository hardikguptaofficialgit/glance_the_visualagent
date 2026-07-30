# Privacy Model

## Principles

1. **Consent first** — monitoring starts only after explicit opt-in.
2. **Local-first** — mask and filter before upload; prefer on-device reduction.
3. **Minimize** — upload semantic-ready frames, not continuous video or keystroke logs of secrets.
4. **User control** — pause, per-site exclude, wipe, and export.

## Masking (extension, before capture/upload)

| Field class | Detection | Action |
|-------------|-----------|--------|
| Password | `input[type=password]`, autocomplete hints | Redact value; block from screenshots via overlay/CSS when possible |
| OTP | autocomplete `one-time-code`, short numeric patterns in labeled fields | Redact |
| Payment | autocomplete `cc-*`, known payment iframes | Redact / skip capture of frame |
| Hidden secrets | `autocomplete=current-password` etc. | Redact |

DOM text used for fusion is scrubbed with the same classifiers.

## Modes

- **Incognito** — disabled unless user enables “Allow in incognito” *and* in-product consent.
- **Paused** — no signals, no captures, no uploads.
- **Excluded sites** — match by hostname pattern; hard skip.
- **Sensitive SPA zones** — optional CSS selectors / path patterns per site pack.

## Retention

- Raw observations: short TTL (configurable; default days, not years).
- Semantic events & summaries: longer retention under user policy.
- User-initiated wipe deletes events, embeddings, and object-storage blobs for that account.

## Compliance posture

Design for GDPR/CCPA-style access/export/delete. Legal review is required before production claims; engineering exposes the controls those regimes expect.
