"""Embedding providers."""

from __future__ import annotations

import hashlib
import math

from worker.pipeline.ports import EmbeddingProvider, EmbeddingResult


class HashingEmbeddingProvider(EmbeddingProvider):
    """
    Deterministic local embedding for development and tests.
    Replace with a real embedding model adapter in production.
    """

    def __init__(self, dimensions: int = 64) -> None:
        self._dimensions = dimensions

    async def embed(self, text: str) -> EmbeddingResult:
        digest = hashlib.sha256(text.encode("utf-8")).digest()
        values: list[float] = []
        while len(values) < self._dimensions:
            for byte in digest:
                values.append((byte / 255.0) * 2.0 - 1.0)
                if len(values) >= self._dimensions:
                    break
            digest = hashlib.sha256(digest).digest()
        norm = math.sqrt(sum(v * v for v in values)) or 1.0
        return EmbeddingResult(vector=[v / norm for v in values], model="hashing-embed-v1")
