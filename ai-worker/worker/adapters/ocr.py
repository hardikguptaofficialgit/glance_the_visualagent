"""OCR providers. Default falls back to preprocessed text when no image OCR is configured."""

from __future__ import annotations

from worker.pipeline.ports import OcrProvider, OcrResult


class PassthroughOcrProvider(OcrProvider):
    """Uses fused textual signals when a full OCR engine is not configured."""

    async def extract(self, image_b64: str | None, fallback_text: str) -> OcrResult:
        del image_b64
        text = fallback_text.strip()
        return OcrResult(text=text, confidence=0.55 if text else 0.0)
