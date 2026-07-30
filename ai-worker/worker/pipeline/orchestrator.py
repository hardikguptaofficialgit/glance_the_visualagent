"""Pipeline orchestrator wiring hexagonal stages."""

from __future__ import annotations

from dataclasses import dataclass

from worker.pipeline.ports import (
    EmbeddingProvider,
    MemoryWriter,
    ObservationInput,
    OcrProvider,
    PreprocessStage,
    VisionProvider,
    VisionResult,
)


@dataclass(frozen=True)
class PipelineResult:
    event_id: str
    vision: VisionResult


class InferencePipeline:
    """Runs stages in order. Each stage is independently replaceable."""

    def __init__(
        self,
        *,
        preprocess: PreprocessStage,
        ocr: OcrProvider,
        embeddings: EmbeddingProvider,
        vision: VisionProvider,
        memory: MemoryWriter,
    ) -> None:
        self._preprocess = preprocess
        self._ocr = ocr
        self._embeddings = embeddings
        self._vision = vision
        self._memory = memory

    async def run(self, observation: ObservationInput) -> PipelineResult:
        prepared = await self._preprocess.run(observation)
        ocr = await self._ocr.extract(prepared.image_b64, prepared.text_excerpt)
        # Embeddings retained for hybrid retrieval; unused until memory store lands.
        await self._embeddings.embed(ocr.text or prepared.text_excerpt)
        vision = await self._vision.infer(observation, ocr)
        event_id = await self._memory.write_event(observation, vision)
        return PipelineResult(event_id=event_id, vision=vision)
