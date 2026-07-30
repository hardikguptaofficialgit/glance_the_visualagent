"""Pipeline unit tests."""

from __future__ import annotations

import pytest

from worker.adapters.memory import InMemoryEventWriter
from worker.adapters.vision import HeuristicVisionProvider
from worker.pipeline.factory import build_pipeline
from worker.pipeline.ports import ObservationInput, OcrResult
from worker.settings import WorkerSettings


@pytest.mark.asyncio
async def test_heuristic_classifies_github_pr() -> None:
    provider = HeuristicVisionProvider()
    observation = ObservationInput(
        frame_ids=["obs_1"],
        page_url="https://github.com/acme/repo/pull/42",
        page_title="PR #42",
        page_origin="https://github.com",
        signals=[],
    )
    result = await provider.infer(observation, OcrResult(text="", confidence=0.0))
    assert result.activity_type == "reviewing_pull_request"
    assert result.provider == "heuristic"


@pytest.mark.asyncio
async def test_pipeline_end_to_end_without_groq_key() -> None:
    settings = WorkerSettings(GROQ_API_KEY="")
    pipeline = build_pipeline(settings)
    memory = InMemoryEventWriter()
    pipeline._memory = memory

    observation = ObservationInput(
        frame_ids=["obs_2"],
        page_url="https://stackoverflow.com/questions/1",
        page_title="How to X",
        page_origin="https://stackoverflow.com",
        signals=[{"kind": "navigation", "data": {}}],
    )
    result = await pipeline.run(observation)
    assert result.vision.activity_type == "searching_stack_overflow"
    assert len(memory.events) == 1
