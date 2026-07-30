"""Ports (interfaces) for swappable AI pipeline stages."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class ObservationInput:
    """Normalized observation handed to the pipeline."""

    frame_ids: list[str]
    page_url: str
    page_title: str
    page_origin: str
    signals: list[dict[str, Any]]
    local_hints: dict[str, Any] = field(default_factory=dict)
    screenshot_b64: str | None = None


@dataclass(frozen=True)
class PreprocessResult:
    text_excerpt: str
    image_b64: str | None


@dataclass(frozen=True)
class OcrResult:
    text: str
    confidence: float


@dataclass(frozen=True)
class EmbeddingResult:
    vector: list[float]
    model: str


@dataclass(frozen=True)
class VisionResult:
    activity_type: str
    title: str
    summary: str
    confidence: float
    entities: list[dict[str, Any]]
    provider: str
    model: str


class PreprocessStage(ABC):
    @abstractmethod
    async def run(self, observation: ObservationInput) -> PreprocessResult:
        raise NotImplementedError


class OcrProvider(ABC):
    @abstractmethod
    async def extract(self, image_b64: str | None, fallback_text: str) -> OcrResult:
        raise NotImplementedError


class EmbeddingProvider(ABC):
    @abstractmethod
    async def embed(self, text: str) -> EmbeddingResult:
        raise NotImplementedError


class VisionProvider(ABC):
    @abstractmethod
    async def infer(self, observation: ObservationInput, ocr: OcrResult) -> VisionResult:
        raise NotImplementedError


class MemoryWriter(ABC):
    @abstractmethod
    async def write_event(self, observation: ObservationInput, vision: VisionResult) -> str:
        """Persist semantic event; returns external event id."""

        raise NotImplementedError
