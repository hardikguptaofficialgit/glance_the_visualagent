"""Pydantic request/response schemas for the public API."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class ProtocolEnvelope(BaseModel):
    """Extension ingest envelope."""

    protocol_version: str = Field(alias="protocolVersion")
    message_id: str = Field(alias="messageId")
    idempotency_key: str = Field(alias="idempotencyKey")
    produced_at: datetime = Field(alias="producedAt")
    device_id: str = Field(alias="deviceId")
    session_id: str = Field(alias="sessionId")
    payload: dict[str, Any]

    model_config = {"populate_by_name": True}


class IngestRejected(BaseModel):
    id: str
    code: str
    message: str


class IngestAckResponse(BaseModel):
    accepted_ids: list[str] = Field(alias="acceptedIds")
    duplicate_ids: list[str] = Field(alias="duplicateIds")
    rejected: list[IngestRejected]

    model_config = {"populate_by_name": True}


class HealthResponse(BaseModel):
    status: str
    version: str
    database: str
    redis: str


class SemanticEventResponse(BaseModel):
    id: UUID
    external_id: str = Field(alias="externalId")
    type: str
    title: str
    summary: str
    started_at: datetime = Field(alias="startedAt")
    ended_at: datetime | None = Field(default=None, alias="endedAt")
    confidence: float
    page_url: str | None = Field(default=None, alias="pageUrl")
    provider_name: str = Field(alias="providerName")
    provider_model: str = Field(alias="providerModel")

    model_config = {"populate_by_name": True, "from_attributes": True}


class EventListResponse(BaseModel):
    items: list[SemanticEventResponse]
    next_cursor: str | None = Field(default=None, alias="nextCursor")

    model_config = {"populate_by_name": True}


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=10)
    display_name: str = Field(default="", alias="displayName")

    model_config = {"populate_by_name": True}


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str = Field(alias="accessToken")
    token_type: str = Field(default="bearer", alias="tokenType")

    model_config = {"populate_by_name": True}
