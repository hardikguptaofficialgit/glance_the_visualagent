# ADR 0006: Hexagonal AI pipeline stages

## Status

Accepted

## Context

OCR, embedding, vision, and memory backends will change frequently. A monolithic inference function becomes untestable and locks us to one vendor.

## Decision

Implement the AI path as a **pipeline of stages** behind ports (interfaces), with adapters per provider (Strategy + Factory). Orchestrator wires stages via dependency injection. Each stage is independently unit-testable with fakes.

Stages: Preprocess → OCR → Visual Embedding → Vision/LLM → Context → Memory → Timeline → Semantic Event emit.

## Consequences

- Pros: Swap Groq/OpenAI/Ollama without rewriting orchestration; clear performance boundaries for benchmarking.
- Cons: Slightly more structural code than a single script — accepted for longevity.
