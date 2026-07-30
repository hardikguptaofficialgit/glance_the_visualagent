#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> Checking toolchain"
command -v node >/dev/null
command -v pnpm >/dev/null
command -v python >/dev/null || command -v python3 >/dev/null

echo "==> Installing JS dependencies"
pnpm install

echo "==> Typecheck + lint"
pnpm typecheck
pnpm lint

echo "==> Done. See docs/guides/developer-onboarding.md for next steps."
