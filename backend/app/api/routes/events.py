"""Semantic event query routes."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import AuthContext, get_current_user
from app.api.schemas import EventListResponse, SemanticEventResponse
from app.db.models import SemanticEvent
from app.db.session import get_db_session

router = APIRouter(prefix="/v1/events", tags=["events"])


@router.get("", response_model=EventListResponse)
async def list_events(
    session: AsyncSession = Depends(get_db_session),
    auth: AuthContext = Depends(get_current_user),
    limit: int = Query(default=50, ge=1, le=200),
    cursor: str | None = Query(default=None),
    event_type: str | None = Query(default=None, alias="type"),
) -> EventListResponse:
    """List semantic events for the authenticated user, newest first."""

    stmt = (
        select(SemanticEvent)
        .where(SemanticEvent.user_id == auth.user_id)
        .order_by(SemanticEvent.started_at.desc())
        .limit(limit + 1)
    )
    if event_type:
        stmt = stmt.where(SemanticEvent.event_type == event_type)
    if cursor:
        try:
            cursor_dt = datetime.fromisoformat(cursor)
            stmt = stmt.where(SemanticEvent.started_at < cursor_dt)
        except ValueError:
            pass

    result = await session.execute(stmt)
    rows = list(result.scalars().all())
    next_cursor = None
    if len(rows) > limit:
        last = rows[limit - 1]
        next_cursor = last.started_at.isoformat()
        rows = rows[:limit]

    items = [
        SemanticEventResponse(
            id=row.id,
            externalId=row.external_id,
            type=row.event_type,
            title=row.title,
            summary=row.summary,
            startedAt=row.started_at,
            endedAt=row.ended_at,
            confidence=row.confidence,
            pageUrl=row.page_url,
            providerName=row.provider_name,
            providerModel=row.provider_model,
        )
        for row in rows
    ]
    return EventListResponse(items=items, nextCursor=next_cursor)


@router.get("/{event_id}", response_model=SemanticEventResponse)
async def get_event(
    event_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    auth: AuthContext = Depends(get_current_user),
) -> SemanticEventResponse:
    """Fetch a single semantic event owned by the caller."""

    result = await session.execute(
        select(SemanticEvent).where(
            SemanticEvent.id == event_id,
            SemanticEvent.user_id == auth.user_id,
        )
    )
    row = result.scalar_one_or_none()
    if row is None:
        from fastapi import HTTPException, status

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="NOT_FOUND")

    return SemanticEventResponse(
        id=row.id,
        externalId=row.external_id,
        type=row.event_type,
        title=row.title,
        summary=row.summary,
        startedAt=row.started_at,
        endedAt=row.ended_at,
        confidence=row.confidence,
        pageUrl=row.page_url,
        providerName=row.provider_name,
        providerModel=row.provider_model,
    )
