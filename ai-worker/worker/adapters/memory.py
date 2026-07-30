"""Memory / event persistence adapters."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from worker.pipeline.ports import MemoryWriter, ObservationInput, VisionResult


class InMemoryEventWriter(MemoryWriter):
    """Stores events in-process for unit tests and local dry-runs."""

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
