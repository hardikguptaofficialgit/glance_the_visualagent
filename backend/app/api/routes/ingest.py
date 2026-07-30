"""Observation ingest routes."""

from fastapi import APIRouter, Depends, Header, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import AuthContext, get_optional_user
from app.api.schemas import IngestAckResponse, ProtocolEnvelope
from app.db.session import get_db_session
from app.services.ingest import IngestService

router = APIRouter(prefix="/v1/events", tags=["events"])


@router.post(
    "/ingest",
    response_model=IngestAckResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def ingest_events(
    envelope: ProtocolEnvelope,
    response: Response,
    session: AsyncSession = Depends(get_db_session),
    auth: AuthContext | None = Depends(get_optional_user),
    x_idempotency_key: str | None = Header(default=None, alias="X-Idempotency-Key"),
) -> IngestAckResponse:
    """Accept a batch of observation frames from the extension."""

    if x_idempotency_key and x_idempotency_key != envelope.idempotency_key:
        response.status_code = status.HTTP_400_BAD_REQUEST
        return IngestAckResponse(
            acceptedIds=[],
            duplicateIds=[],
            rejected=[],
        )

    service = IngestService(session)
    return await service.ingest(envelope, user_id=auth.user_id if auth else None)
