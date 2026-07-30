"""Observation ingest service with idempotent persistence."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.schemas import IngestAckResponse, IngestRejected, ProtocolEnvelope
from app.db.models import InferenceJob, ObservationFrame, User


class IngestService:
    """Persists observation frames and enqueues inference jobs."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def ingest(
        self,
        envelope: ProtocolEnvelope,
        *,
        user_id: UUID | None,
    ) -> IngestAckResponse:
        frames = envelope.payload.get("frames")
        if not isinstance(frames, list) or not frames:
            return IngestAckResponse(
                acceptedIds=[],
                duplicateIds=[],
                rejected=[
                    IngestRejected(
                        id=envelope.message_id,
                        code="VALIDATION_FAILED",
                        message="payload.frames must be a non-empty array",
                    )
                ],
            )

        resolved_user_id = user_id or await self._ensure_local_user()
        accepted: list[str] = []
        duplicates: list[str] = []
        rejected: list[IngestRejected] = []
        new_frame_ids: list[str] = []

        for raw in frames:
            if not isinstance(raw, dict):
                rejected.append(
                    IngestRejected(
                        id="unknown",
                        code="VALIDATION_FAILED",
                        message="frame must be an object",
                    )
                )
                continue

            frame_id = str(raw.get("id", ""))
            if not frame_id:
                rejected.append(
                    IngestRejected(
                        id="unknown", code="VALIDATION_FAILED", message="frame.id required"
                    )
                )
                continue

            page = raw.get("page")
            if not isinstance(page, dict):
                rejected.append(
                    IngestRejected(
                        id=frame_id, code="VALIDATION_FAILED", message="frame.page required"
                    )
                )
                continue

            idempotency_key = f"{envelope.idempotency_key}:{frame_id}"
            existing = await self._session.execute(
                select(ObservationFrame.id).where(
                    ObservationFrame.idempotency_key == idempotency_key
                )
            )
            if existing.scalar_one_or_none() is not None:
                duplicates.append(frame_id)
                continue

            observed_at = _parse_dt(raw.get("observedAt"))
            if observed_at is None:
                rejected.append(
                    IngestRejected(
                        id=frame_id,
                        code="VALIDATION_FAILED",
                        message="frame.observedAt must be ISO-8601",
                    )
                )
                continue

            row = ObservationFrame(
                external_id=frame_id,
                idempotency_key=idempotency_key,
                user_id=resolved_user_id,
                device_id=envelope.device_id,
                session_id=envelope.session_id,
                observed_at=observed_at,
                page_url=str(page.get("url", "")),
                page_title=str(page.get("title", "")),
                page_origin=str(page.get("origin", "")),
                payload=raw,
            )
            try:
                async with self._session.begin_nested():
                    self._session.add(row)
                    await self._session.flush()
            except IntegrityError:
                duplicates.append(frame_id)
                continue

            accepted.append(frame_id)
            new_frame_ids.append(frame_id)

        if new_frame_ids:
            self._session.add(
                InferenceJob(
                    user_id=resolved_user_id,
                    status="queued",
                    observation_frame_ids=new_frame_ids,
                )
            )

        await self._session.commit()
        return IngestAckResponse(
            acceptedIds=accepted,
            duplicateIds=duplicates,
            rejected=rejected,
        )

    async def _ensure_local_user(self) -> UUID:
        result = await self._session.execute(
            select(User).where(User.email == "local@visual-agent.dev")
        )
        user = result.scalar_one_or_none()
        if user:
            return user.id
        user = User(
            email="local@visual-agent.dev",
            display_name="Local Dev",
            role="owner",
            password_hash=None,
        )
        self._session.add(user)
        await self._session.flush()
        return user.id


def _parse_dt(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
