"""API integration tests using in-memory SQLite."""

from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.session import Base, get_db_session
from app.main import create_app


@pytest.fixture
async def client():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    session_factory = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    app = create_app()

    async def override_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db_session] = override_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

    await engine.dispose()


@pytest.mark.asyncio
async def test_health(client: AsyncClient) -> None:
    response = await client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] in {"ok", "degraded"}
    assert body["database"] == "ok"


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient) -> None:
    register = await client.post(
        "/v1/auth/register",
        json={"email": "user@example.com", "password": "correct-horse", "displayName": "User"},
    )
    assert register.status_code == 201
    assert "accessToken" in register.json()

    login = await client.post(
        "/v1/auth/login",
        json={"email": "user@example.com", "password": "correct-horse"},
    )
    assert login.status_code == 200
    assert login.json()["accessToken"]


@pytest.mark.asyncio
async def test_ingest_idempotent(client: AsyncClient) -> None:
    payload = {
        "protocolVersion": "1.0.0",
        "messageId": "msg_1",
        "idempotencyKey": "idem_1",
        "producedAt": "2026-07-30T12:00:00.000Z",
        "deviceId": "dev_1",
        "sessionId": "ses_1",
        "payload": {
            "frames": [
                {
                    "id": "obs_1",
                    "observedAt": "2026-07-30T12:00:00.000Z",
                    "tabId": 1,
                    "page": {
                        "url": "https://example.com/",
                        "title": "Example",
                        "origin": "https://example.com",
                    },
                    "signals": [],
                }
            ]
        },
    }

    first = await client.post("/v1/events/ingest", json=payload)
    assert first.status_code == 202
    assert first.json()["acceptedIds"] == ["obs_1"]

    second = await client.post("/v1/events/ingest", json=payload)
    assert second.status_code == 202
    assert second.json()["duplicateIds"] == ["obs_1"]
