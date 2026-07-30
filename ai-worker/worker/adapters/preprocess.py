"""Default preprocess stage — extracts textual cues from signals and page metadata."""

from __future__ import annotations

from worker.pipeline.ports import ObservationInput, PreprocessResult, PreprocessStage


class DefaultPreprocessStage(PreprocessStage):
    async def run(self, observation: ObservationInput) -> PreprocessResult:
        parts: list[str] = [
            observation.page_title,
            observation.page_url,
            observation.page_origin,
        ]
        for signal in observation.signals:
            kind = str(signal.get("kind", ""))
            data = signal.get("data")
            if isinstance(data, dict):
                preview = data.get("preview")
                if isinstance(preview, str) and preview:
                    parts.append(preview)
                parts.append(kind)
        hint = observation.local_hints.get("likelyActivity")
        if isinstance(hint, str):
            parts.append(hint)
        text = " | ".join(part for part in parts if part)
        return PreprocessResult(text_excerpt=text[:4000], image_b64=observation.screenshot_b64)
