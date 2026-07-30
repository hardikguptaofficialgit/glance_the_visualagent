"""Vision / LLM provider adapters. Groq is the default production provider."""

from __future__ import annotations

import json
import logging
import re
from typing import Any
from urllib.parse import urlparse

import httpx

from worker.pipeline.ports import ObservationInput, OcrResult, VisionProvider, VisionResult
from worker.settings import WorkerSettings

logger = logging.getLogger(__name__)

ACTIVITY_TYPES = {
    "started_coding",
    "opened_repository",
    "watching_tutorial",
    "reading_docs",
    "writing_report",
    "shopping",
    "debugging",
    "researching",
    "meeting_started",
    "meeting_ended",
    "searching_stack_overflow",
    "reviewing_pull_request",
    "reading_email",
    "writing_email",
    "using_chat_assistant",
    "designing_in_figma",
    "browsing_linkedin",
    "solving_leetcode",
    "filling_form",
    "navigating",
    "idle",
    "unknown_activity",
}


class HeuristicVisionProvider(VisionProvider):
    """Rule-based classifier used when no API key is configured or as a fallback."""

    async def infer(self, observation: ObservationInput, ocr: OcrResult) -> VisionResult:
        host = urlparse(observation.page_url).hostname or ""
        blob = " ".join(
            [
                observation.page_url.lower(),
                observation.page_title.lower(),
                ocr.text.lower(),
                str(observation.local_hints.get("likelyActivity", "")).lower(),
            ]
        )

        def result(activity: str, title: str, summary: str, confidence: float) -> VisionResult:
            return VisionResult(
                activity_type=activity,
                title=title,
                summary=summary,
                confidence=confidence,
                entities=[],
                provider="heuristic",
                model="rules-v1",
            )

        if "github.com" in host and "/pull/" in observation.page_url:
            return result(
                "reviewing_pull_request",
                "Reviewing Pull Request",
                f"Reviewing a pull request on {host}.",
                0.82,
            )
        if "stackoverflow.com" in host:
            return result(
                "searching_stack_overflow",
                "Searching Stack Overflow",
                "Reading or searching Stack Overflow.",
                0.8,
            )
        if "leetcode.com" in host:
            return result(
                "solving_leetcode",
                "Solving LeetCode",
                "Working on a LeetCode problem.",
                0.8,
            )
        if "figma.com" in host:
            return result(
                "designing_in_figma",
                "Designing in Figma",
                "Editing or viewing a Figma file.",
                0.78,
            )
        if "mail.google.com" in host or "outlook." in host:
            return result(
                "reading_email",
                "Reading Email",
                "Working inside an email client.",
                0.75,
            )
        if "chatgpt.com" in host or "claude.ai" in host:
            return result(
                "using_chat_assistant",
                "Using Chat Assistant",
                "Interacting with an AI chat assistant.",
                0.8,
            )
        if "docs.google.com" in host:
            return result(
                "writing_report",
                "Writing Report",
                "Editing a Google Docs document.",
                0.7,
            )
        if "linkedin.com" in host:
            return result(
                "browsing_linkedin",
                "Browsing LinkedIn",
                "Browsing LinkedIn.",
                0.75,
            )
        if any(token in blob for token in ("debug", "stack trace", "exception")):
            return result(
                "debugging",
                "Debugging",
                "Likely debugging based on page content.",
                0.6,
            )
        if "youtube.com" in host or "tutorial" in blob:
            return result(
                "watching_tutorial",
                "Watching Tutorial",
                "Watching instructional media.",
                0.55,
            )
        if observation.local_hints.get("likelyActivity") in ACTIVITY_TYPES:
            activity = str(observation.local_hints["likelyActivity"])
            return result(
                activity,
                activity.replace("_", " ").title(),
                "Local hint classification.",
                0.5,
            )
        return result("navigating", "Navigating", f"Browsing {host or 'the web'}.", 0.4)


class GroqVisionProvider(VisionProvider):
    """OpenAI-compatible chat completions against Groq."""

    def __init__(self, settings: WorkerSettings, fallback: VisionProvider) -> None:
        self._settings = settings
        self._fallback = fallback

    async def infer(self, observation: ObservationInput, ocr: OcrResult) -> VisionResult:
        if not self._settings.groq_api_key:
            logger.warning("groq_api_key_missing_using_fallback")
            return await self._fallback.infer(observation, ocr)

        # Current ingest is text-heavy; use the text model for reliable JSON classification.
        model = self._settings.groq_text_model
        system = (
            "You classify browser activity into a single semantic event. "
            "Respond with ONLY compact JSON keys: "
            "activity_type, title, summary, confidence, entities. "
            f"activity_type must be one of: {sorted(ACTIVITY_TYPES)}. "
            "Write a specific title and a one-sentence summary grounded in the page."
        )
        user = {
            "page_url": observation.page_url,
            "page_title": observation.page_title,
            "ocr_text": ocr.text[:3000],
            "local_hints": observation.local_hints,
            "signal_kinds": [s.get("kind") for s in observation.signals][:40],
        }
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(
                    f"{self._settings.groq_base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self._settings.groq_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": model,
                        "temperature": 0.1,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system},
                            {"role": "user", "content": json.dumps(user)},
                        ],
                    },
                )
                if response.status_code >= 400:
                    logger.error(
                        "groq_http_error status=%s body=%s",
                        response.status_code,
                        response.text[:500],
                    )
                    response.raise_for_status()
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                parsed = _parse_json_object(content)
                activity = str(parsed.get("activity_type", "unknown_activity"))
                if activity not in ACTIVITY_TYPES:
                    activity = "unknown_activity"
                return VisionResult(
                    activity_type=activity,
                    title=str(parsed.get("title", "Activity"))[:256],
                    summary=str(parsed.get("summary", ""))[:4000],
                    confidence=float(parsed.get("confidence", 0.5)),
                    entities=list(parsed.get("entities") or []),
                    provider="groq",
                    model=model,
                )
        except (httpx.HTTPError, KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
            logger.exception("groq_inference_failed falling_back_to_heuristic: %s", exc)
            return await self._fallback.infer(observation, ocr)


def _parse_json_object(content: str) -> dict[str, Any]:
    try:
        value = json.loads(content)
        if isinstance(value, dict):
            return value
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", content, flags=re.DOTALL)
        if match:
            value = json.loads(match.group(0))
            if isinstance(value, dict):
                return value
    raise ValueError("invalid_json")
