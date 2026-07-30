# Shared contracts

Canonical **JSON Schema** documents for observation batches and semantic events.
TypeScript packages in `packages/event-schema` provide Zod validators that must remain compatible with these documents.

Python services load schemas from `schemas/` at validation boundaries.

Contract drift is a release blocker — see CI schema validation.
