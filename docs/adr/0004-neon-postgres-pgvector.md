# ADR 0004: Neon PostgreSQL + pgvector

## Status

Accepted

## Context

We need relational integrity for users/sessions/events, strong indexing, migrations, and vector similarity for memory retrieval. Managed Postgres reduces ops burden.

## Decision

Use **PostgreSQL** (locally via Docker; hosted via **Neon**) with the **pgvector** extension for embeddings. Schema is normalized with explicit FKs; large append-only tables (observations, events) are designed for range partitioning by time. Migrations via Alembic. Redis remains the broker/cache — not the system of record.

## Consequences

- Pros: One primary store for structured + vector data; Neon branching aids preview envs.
- Cons: Must validate pgvector availability on Neon plans used; partition management is operational work.
