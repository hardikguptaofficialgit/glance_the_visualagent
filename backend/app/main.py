"""FastAPI application entrypoint."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app import __version__
from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import configure_logging, get_logger


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    configure_logging(settings.log_level)
    log = get_logger("app.main")
    log.info("api_starting", env=settings.app_env, version=__version__)
    yield
    log.info("api_stopped")


def create_app() -> FastAPI:
    """Application factory."""

    settings = get_settings()
    application = FastAPI(
        title="Glance API",
        version=__version__,
        lifespan=lifespan,
    )
    application.add_middleware(GZipMiddleware, minimum_size=1024)
    cors_kwargs: dict[str, object] = {
        "allow_origins": settings.cors_origins,
        "allow_credentials": True,
        "allow_methods": ["*"],
        "allow_headers": ["*"],
    }
    # Local dashboards often mix localhost and 127.0.0.1; accept both in local env.
    if settings.app_env == "local":
        cors_kwargs["allow_origin_regex"] = r"http://(localhost|127\.0\.0\.1):\d+"
    application.add_middleware(CORSMiddleware, **cors_kwargs)
    application.include_router(api_router)
    return application


app = create_app()
