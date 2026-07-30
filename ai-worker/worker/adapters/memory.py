"""Memory / event persistence adapters."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from uuid import UUID

import asyncpg

from worker.pipeline.ports import MemoryWriter, ObservationInput, VisionResult
from worker.settings import get_settings


def _asyncpg_dsn(database_url: str) -> str:
    """Convert SQLAlchemy async URL to an asyncpg DSN."""

    return database_url.replace("postgresql+asyncpg://", "postgresql://", 1)


class InMemoryEventWriter(MemoryWriter):
    """Stores events in-process for unit tests."""

    def __init__(self) -> None:
        self.events: list[dict[str, object]] = []

    async def write_event(self, observation: ObservationInput, vision: VisionResult) -> str:
        event_id = f"evt_{uuid.uuid4()}"
        self.events.append(
            {
                "id": event_id,
                "type": vision.activity_type,
                "title": vision.title,
                "summary": vision.summary,
                "confidence": vision.confidence,
                "page_url": observation.page_url,
                "source_observation_ids": observation.frame_ids,
                "provider": vision.provider,
                "model": vision.model,
                "started_at": datetime.now(UTC).isoformat(),
            }
        )
        return event_id


class PostgresEventWriter(MemoryWriter):
    """Persists semantic events into PostgreSQL for the dashboard timeline."""

    def __init__(self, *, user_id: UUID, job_id: UUID | None = None) -> None:
        self._user_id = user_id
        self._job_id = job_id
        self._dsn = _asyncpg_dsn(get_settings().database_url)

    async def write_event(self, observation: ObservationInput, vision: VisionResult) -> str:
        event_id = f"evt_{uuid.uuid4()}"
        started_at = datetime.now(UTC)
        conn = await asyncpg.connect(self._dsn)
        try:
            await conn.execute(
                """
                INSERT INTO semantic_events (
                    id, external_id, user_id, event_type, title, summary,
                    started_at, ended_at, confidence, page_url,
                    provider_name, provider_model, entities, source_observation_ids, metadata
                ) VALUES (
                    $1, $2, $3, $4, $5, $6,
                    $7, NULL, $8, $9,
                    $10, $11, $12::jsonb, $13::jsonb, NULL
                )
                """,
                uuid.uuid4(),
                event_id,
                self._user_id,
                vision.activity_type,
                vision.title[:256],
                vision.summary[:4000],
                started_at,
                float(vision.confidence),
                observation.page_url or None,
                vision.provider,
                vision.model,
                _json(vision.entities),
                _json(observation.frame_ids),
            )
            if self._job_id is not None:
                await conn.execute(
                    """
                    UPDATE inference_jobs
                    SET status = 'completed', attempts = attempts + 1, updated_at = NOW()
                    WHERE id = $1
                    """,
                    self._job_id,
                )
        finally:
            await conn.close()
        return event_id


def _json(value: object) -> str:
    import json

    return json.dumps(value)
