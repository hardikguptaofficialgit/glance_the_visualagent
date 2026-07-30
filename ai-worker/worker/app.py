"""Celery application and inference tasks."""

from __future__ import annotations

import asyncio
from typing import Any

from celery import Celery

from worker.pipeline.factory import build_pipeline
from worker.pipeline.ports import ObservationInput
from worker.settings import get_settings

settings = get_settings()

celery = Celery(
    "visual_agent_ai_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)
celery.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
)


@celery.task(name="ai.infer_observation")  # type: ignore[untyped-decorator]
def infer_observation(payload: dict[str, Any]) -> dict[str, Any]:
    """Celery entrypoint: run the multimodal pipeline for one observation batch."""

    raw_shot = payload.get("screenshot_b64")
    observation = ObservationInput(
        frame_ids=list(payload.get("frame_ids") or []),
        page_url=str(payload.get("page_url") or ""),
        page_title=str(payload.get("page_title") or ""),
        page_origin=str(payload.get("page_origin") or ""),
        signals=list(payload.get("signals") or []),
        local_hints=dict(payload.get("local_hints") or {}),
        screenshot_b64=raw_shot if isinstance(raw_shot, str) else None,
    )
    pipeline = build_pipeline()
    result = asyncio.run(pipeline.run(observation))
    return {
        "event_id": result.event_id,
        "activity_type": result.vision.activity_type,
        "title": result.vision.title,
        "confidence": result.vision.confidence,
        "provider": result.vision.provider,
        "model": result.vision.model,
    }
