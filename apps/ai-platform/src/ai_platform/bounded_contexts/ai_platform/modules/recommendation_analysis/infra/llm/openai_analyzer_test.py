import json
from typing import Any

import httpx2
import pytest
from langchain_core.exceptions import OutputParserException
from openai import APIConnectionError, APIStatusError
from pydantic import SecretStr
from support.builders import EVENT_SOURCE, SCHEMA_ROOT, a_context

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
    TemporaryAnalysisFailureError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    FindingCategory,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_errors import (
    InvalidRecommendationAnalysisError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.llm.openai_analyzer import (
    OpenAIAnalyzer,
    to_analysis,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.shared.infra.messaging.cloudevents import CloudEventCodec

# The OpenAI SDK raises errors built on its own HTTP client, httpx2.
REQUEST = httpx2.Request("POST", "https://api.openai.test/v1/chat/completions")
OUTPUT = {
    "summary": "Saves 12 km.",
    "confidence": 70,
    "findings": [
        {"category": "ASSUMPTION", "title": "Traffic", "description": "Free."}
    ],
}


class StubModel:
    def __init__(self, result: object) -> None:
        self.result = result
        self.messages: list[Any] = []

    async def ainvoke(self, messages: list[Any]) -> object:
        self.messages.append(messages)
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


def an_analyzer(model: StubModel) -> OpenAIAnalyzer:
    contracts = RecommendationAnalysisContracts(
        CloudEventCodec(SCHEMA_ROOT, EVENT_SOURCE)
    )
    analyzer = OpenAIAnalyzer(
        "gpt-test",
        SecretStr("sk-test"),
        contracts.completed.schema["properties"]["analysis"],
    )
    analyzer._model = model  # type: ignore[assignment]
    return analyzer


async def test_maps_structured_output_into_the_domain() -> None:
    model = StubModel(OUTPUT)

    analysis = await an_analyzer(model).analyze(a_context())

    assert analysis.confidence == 70
    assert analysis.findings[0].category is FindingCategory.ASSUMPTION


async def test_gives_the_model_the_context_in_the_modules_own_terms() -> None:
    model = StubModel(OUTPUT)

    await an_analyzer(model).analyze(a_context())

    prompt = json.loads(model.messages[0][1][1])
    assert prompt["recommendation"]["metrics"] == [
        {
            "metric": "TOTAL_DISTANCE",
            "unit": "KILOMETERS",
            "current": 120,
            "recommended": 90,
            "improvement_percent": 25,
        }
    ]
    assert prompt["route"]["stops"][0]["operation"] == "DELIVERY"
    assert prompt["route"]["stops"][0]["planned_visit"] == {
        "start": "2026-01-05T10:00:00+00:00",
        "end": "2026-01-05T10:15:00+00:00",
    }


@pytest.mark.parametrize(
    "error",
    [
        APIConnectionError(request=REQUEST),
        APIStatusError(
            "busy", response=httpx2.Response(429, request=REQUEST), body=None
        ),
        APIStatusError(
            "down", response=httpx2.Response(503, request=REQUEST), body=None
        ),
    ],
)
async def test_classifies_unavailable_models_as_temporary(error: Exception) -> None:
    with pytest.raises(TemporaryAnalysisFailureError):
        await an_analyzer(StubModel(error)).analyze(a_context())


@pytest.mark.parametrize(
    "error",
    [
        APIStatusError(
            "bad", response=httpx2.Response(400, request=REQUEST), body=None
        ),
        OutputParserException("not json"),
    ],
)
async def test_classifies_rejected_requests_as_invalid(error: Exception) -> None:
    with pytest.raises(InvalidAnalysisRequestError):
        await an_analyzer(StubModel(error)).analyze(a_context())


@pytest.mark.parametrize(
    "output",
    [
        "plain text",
        {
            **OUTPUT,
            "findings": [{"category": "OPINION", "title": "t", "description": "d"}],
        },
        {key: value for key, value in OUTPUT.items() if key != "summary"},
    ],
)
def test_rejects_output_that_does_not_map(output: object) -> None:
    with pytest.raises(InvalidAnalysisRequestError):
        to_analysis(output)


def test_lets_the_domain_reject_invalid_analyses() -> None:
    with pytest.raises(InvalidRecommendationAnalysisError):
        to_analysis({**OUTPUT, "confidence": 101})
