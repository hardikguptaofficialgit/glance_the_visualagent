# Contributing to Visual Agent

## Principles

1. Prefer deleting code over adding unnecessary code.
2. Every public function is documented.
3. No TODOs, placeholders, or temporary implementations in merged commits.
4. Strict typing (TypeScript + Python). Never suppress compiler or type errors.
5. Search for existing abstractions before introducing new ones.
6. Keep files focused; avoid god classes and deep nesting.

## Workflow

1. Create a feature branch from `main`.
2. Make small, reviewable commits with conventional messages:
   - `feat(scope): …`
   - `fix(scope): …`
   - `refactor(scope): …`
   - `perf(scope): …`
   - `docs(scope): …`
   - `test(scope): …`
   - `chore(scope): …`
3. Run `pnpm lint`, `pnpm typecheck`, and `pnpm test` for TypeScript changes.
4. Run `uv run ruff check`, `uv run mypy`, and `uv run pytest` for Python changes.
5. Update docs/ADRs when architecture changes.
6. Open a PR. Do not squash-merge; preserve commit history.

## Package boundaries

| Package | Responsibility |
|---------|----------------|
| `shared` | Cross-runtime JSON schemas & protocol constants |
| `packages/*` | Typed libraries consumed by extension & dashboard |
| `chrome-extension` | Browser observation & local pipeline |
| `backend` | API, auth, persistence, realtime |
| `ai-worker` | Multimodal inference jobs |
| `dashboard` | Operator UI |

Do not import application packages into shared libraries.

## Code review bar

A senior engineer should be able to approve without caveats about shortcuts, duplication, or missing tests for the change surface.
