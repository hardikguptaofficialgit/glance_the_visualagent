# ADR 0001: Monorepo with pnpm + Turborepo

## Status

Accepted

## Context

Visual Agent spans a Chrome extension, Next.js dashboard, shared TypeScript libraries, and Python services. We need coordinated versioning of event contracts, atomic cross-package refactors, and efficient CI caching without forcing a single runtime.

## Decision

Use a **pnpm workspace** for all JavaScript/TypeScript packages (`chrome-extension`, `dashboard`, `packages/*`, `shared`) orchestrated by **Turborepo**. Python services (`backend`, `ai-worker`) live in the same Git repository with their own dependency managers (`uv`) and are not part of the pnpm graph.

## Consequences

- Pros: Single PR can update schema + consumers; shared lint/type baselines; turbo caching.
- Cons: Repo size grows; contributors must understand package boundaries (documented in architecture docs).
- Python CI jobs remain separate workflows/steps.
