"""Factory wiring for the inference pipeline."""

from __future__ import annotations

from uuid import UUID

from worker.adapters.embeddings import HashingEmbeddingProvider
from worker.adapters.memory import InMemoryEventWriter, PostgresEventWriter
from worker.adapters.ocr import PassthroughOcrProvider
from worker.adapters.preprocess import DefaultPreprocessStage
from worker.adapters.vision import GroqVisionProvider, HeuristicVisionProvider
from worker.pipeline.orchestrator import InferencePipeline
from worker.pipeline.ports import MemoryWriter
from worker.settings import WorkerSettings, get_settings


def build_pipeline(
    settings: WorkerSettings | None = None,
    *,
    memory: MemoryWriter | None = None,
    user_id: UUID | None = None,
    job_id: UUID | None = None,
) -> InferencePipeline:
    """Compose the default pipeline with Groq as the preferred vision provider."""

    cfg = settings or get_settings()
    heuristic = HeuristicVisionProvider()
    vision = GroqVisionProvider(cfg, fallback=heuristic)

    if memory is not None:
        writer: MemoryWriter = memory
    elif user_id is not None:
        writer = PostgresEventWriter(user_id=user_id, job_id=job_id)
    else:
        writer = InMemoryEventWriter()

    return InferencePipeline(
        preprocess=DefaultPreprocessStage(),
        ocr=PassthroughOcrProvider(),
        embeddings=HashingEmbeddingProvider(),
        vision=vision,
        memory=writer,
    )
