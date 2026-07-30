"""Factory wiring for the inference pipeline."""

from __future__ import annotations

from worker.adapters.embeddings import HashingEmbeddingProvider
from worker.adapters.memory import InMemoryEventWriter
from worker.adapters.ocr import PassthroughOcrProvider
from worker.adapters.preprocess import DefaultPreprocessStage
from worker.adapters.vision import GroqVisionProvider, HeuristicVisionProvider
from worker.pipeline.orchestrator import InferencePipeline
from worker.settings import WorkerSettings, get_settings


def build_pipeline(settings: WorkerSettings | None = None) -> InferencePipeline:
    """Compose the default pipeline with Groq as the preferred vision provider."""

    cfg = settings or get_settings()
    heuristic = HeuristicVisionProvider()
    vision = GroqVisionProvider(cfg, fallback=heuristic)
    return InferencePipeline(
        preprocess=DefaultPreprocessStage(),
        ocr=PassthroughOcrProvider(),
        embeddings=HashingEmbeddingProvider(),
        vision=vision,
        memory=InMemoryEventWriter(),
    )
