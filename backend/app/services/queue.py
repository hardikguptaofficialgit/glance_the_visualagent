"""Celery client used by the API to enqueue inference work."""

from __future__ import annotations

from functools import lru_cache
from typing import Any

from celery import Celery

from app.core.config import get_settings


@lru_cache
def get_celery() -> Celery:
    """Return a lightweight Celery app used only for producing tasks."""

    settings = get_settings()
    app = Celery("visual_agent_api", broker=settings.celery_broker_url)
    app.conf.update(
        task_serializer="json",
        accept_content=["json"],
        timezone="UTC",
        enable_utc=True,
    )
    return app


def enqueue_inference(payload: dict[str, Any]) -> str | None:
    """
    Dispatch an observation to the AI worker.
    Returns the Celery task id, or None if the broker is unreachable.
    """

    try:
        result = get_celery().send_task("ai.infer_observation", args=[payload])
        return str(result.id)
    except Exception:  # noqa: BLE001
        return None
