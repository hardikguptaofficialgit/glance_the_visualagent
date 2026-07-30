# ADR 0007: Dark-only monochrome design system

## Status

Accepted

## Context

The dashboard must feel handcrafted and enterprise-grade. Supporting multiple themes early dilutes consistency. Brand direction is pure black / white / gray.

## Decision

- **Dark mode only** — background `#000000`, white text, gray hierarchy.
- No gradients, glassmorphism, neumorphism, or colorful accents.
- Minimal motion; sharp typography; consistent spacing tokens in `packages/design-tokens`.
- shadcn/ui primitives restyled to tokens; no default colorful shadcn theme.

## Consequences

- Pros: Cohesive product identity; fewer visual regressions.
- Cons: Light-mode accessibility preferences deferred; high-contrast gray scale must be tested carefully.
