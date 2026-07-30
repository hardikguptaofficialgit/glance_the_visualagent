# ADR 0003: Default AI provider is Groq

## Status

Accepted

## Context

The vision/LLM stage must work out of the box for development and default production configuration. Multiple providers are required long-term (OpenAI, Gemini, Claude, local/Ollama, OpenAI-compatible, etc.).

## Decision

- **Default provider:** Groq (OpenAI-compatible API).
- All providers implement a common `VisionProvider` / `TextProvider` interface in `ai-worker`.
- Selection is configuration-driven (`AI_PROVIDER_DEFAULT`), overridable per workspace.
- Extension never holds provider API keys.

## Consequences

- Pros: Fast iteration, simple OpenAI-compatible client path, clear default in `.env.example`.
- Cons: Product quality depends on Groq model availability; fallbacks must be configured for resilience.
