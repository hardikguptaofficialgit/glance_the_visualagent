#!/usr/bin/env python3
"""Rewrite commit messages and strip Cursor co-author trailers. Used by git filter-branch."""

from __future__ import annotations

import re
import sys

# Map old subject -> full new message (subject + body). Keep 1 commit = 1 commit.
MESSAGES: dict[str, str] = {
    "chore(repo): initialize monorepo foundation": """\
Initialize monorepo workspace and shared tooling.

Set up the pnpm/Turborepo workspace, TypeScript base configuration, environment template, and contribution guidelines for the Glance packages.
""",
    "docs(architecture): add system design and ADRs": """\
Document system architecture and key design decisions.

Add architecture overview and ADRs covering observation flow, privacy boundaries, and the AI inference approach.
""",
    "feat(shared): add protocol and event schema contracts": """\
Add shared protocol envelopes and event schemas.

Introduce TypeScript protocol contracts and Zod event models for observations and semantic events, with JSON Schema parity for backend use.
""",
    "feat(extension): implement MV3 foundation and core services": """\
Implement Chrome MV3 extension foundation and core services.

Add the service worker shell, configuration/session management, offline queue, privacy masking, health monitoring, and ingest client.
""",
    "feat(extension): add observation fusion and adaptive capture": """\
Add observation fusion and adaptive tab capture.

Fuse browser signals into observation frames and capture screenshots only on meaningful activity changes.
""",
    "feat(backend): add FastAPI ingest API and Postgres schema": """\
Add FastAPI ingest API with Postgres persistence.

Introduce authentication bootstrap, observation ingest endpoints, Alembic migrations, and Redis-backed job wiring for local development.
""",
    "feat(ai): add hexagonal inference pipeline with Groq default": """\
Add AI worker inference pipeline with Groq as default provider.

Implement the Celery worker hexagonal pipeline, OCR/vision adapters, heuristic fallback, and unit coverage for classification.
""",
    "feat(dashboard): add dark-only Next.js timeline shell": """\
Add dark-only Next.js dashboard timeline.

Create the Glance dashboard shell and live semantic event timeline for reviewing inferred browsing activity.
""",
    "chore(ci): add GitHub Actions and deployment guide": """\
Add CI workflows and deployment documentation.

Configure GitHub Actions for typecheck/tests and document local Docker and production deployment steps.
""",
    "fix(docker): map Postgres to host port 5434": """\
Map Docker Postgres to host port 5434.

Avoid conflicts with an existing local Postgres instance on 5432 and document 127.0.0.1 connection settings.
""",
    "feat(pipeline): wire ingest through AI worker to live timeline": """\
Wire observation ingest through AI inference to the live timeline.

Enqueue Celery jobs on ingest, persist semantic events to Postgres, and connect the dashboard to authenticated event polling.
""",
    "Rebrand to Glance and harden the local browse-to-timeline loop.": """\
Ship Glance branding and harden the local end-to-end pipeline.

Rename the product surfaces to Glance, fix content-script bundling for Chrome pages, improve local CORS and Groq wiring, and document setup in the README.
""",
    "Refine Glance extension UI with a shared minimal design system.": """\
Polish the Chrome extension UI with a shared design system.

Introduce reusable tokens for spacing, surfaces, and controls, and restyle popup and settings for a minimal production look without glow or gradient effects.
""",
}


def strip_cursor_trailers(text: str) -> str:
    lines = []
    for line in text.splitlines():
        if re.search(r"Co-authored-by:\s*Cursor\s*<cursoragent@cursor\.com>", line, re.I):
            continue
        if re.search(r"Co-authored-by:\s*Cursor Agent\b", line, re.I):
            continue
        lines.append(line)
    while lines and lines[-1].strip() == "":
        lines.pop()
    return "\n".join(lines).rstrip() + "\n"


def main() -> None:
    original = sys.stdin.read()
    subject = original.splitlines()[0].strip() if original.strip() else ""
    rewritten = MESSAGES.get(subject, original)
    sys.stdout.write(strip_cursor_trailers(rewritten))


if __name__ == "__main__":
    main()
