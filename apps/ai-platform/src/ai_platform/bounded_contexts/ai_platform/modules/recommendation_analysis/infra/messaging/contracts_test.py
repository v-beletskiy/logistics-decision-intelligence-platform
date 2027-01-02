import json
from typing import Any

import pytest
from support.builders import (
    EVENT_SOURCE,
    RECOMMENDATION_ID,
    REQUEST_EVENT_ID,
    ROUTE_ID,
    SCHEMA_ROOT,
    TENANT_ID,
    a_finding,
    a_request,
    an_analysis,
)

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisCompleted,
    RecommendationAnalysisFailed,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.shared.app.messaging import IntegrationEvent
from ai_platform.shared.infra.messaging.cloudevents import (
    CONTENT_TYPE,
    CloudEventCodec,
    InvalidIntegrationEventError,
)


@pytest.fixture(scope="module")
def contracts() -> RecommendationAnalysisContracts:
    return RecommendationAnalysisContracts(CloudEventCodec(SCHEMA_ROOT, EVENT_SOURCE))


def requested_event(
    contracts: RecommendationAnalysisContracts, **overrides: Any
) -> dict[str, Any]:
    return {
        "specversion": "1.0",
        "id": REQUEST_EVENT_ID,
        "source": "urn:logistics-decision-intelligence:core-platform",
        "type": contracts.requested.event_type,
        "subject": f"recommendation/{RECOMMENDATION_ID}",
        "time": "2026-12-18T10:00:00+00:00",
        "dataschema": contracts.requested.schema_id,
        "tenantid": TENANT_ID,
        "data": {"recommendationId": RECOMMENDATION_ID, "routeId": ROUTE_ID},
        **overrides,
    }


def completed(**overrides: Any) -> RecommendationAnalysisCompleted:
    values: dict[str, Any] = {
        "tenant_id": TENANT_ID,
        "request_event_id": REQUEST_EVENT_ID,
        "recommendation_id": RECOMMENDATION_ID,
        "analysis": an_analysis(findings=(a_finding(),)),
        **overrides,
    }
    return RecommendationAnalysisCompleted(**values)


def test_decodes_a_request_into_a_command(
    contracts: RecommendationAnalysisContracts,
) -> None:
    body = json.dumps(requested_event(contracts)).encode()

    assert contracts.decode_requested(body, CONTENT_TYPE) == a_request()


@pytest.mark.parametrize(
    "overrides",
    [
        {"data": {}},
        {"type": "decision-intelligence.recommendation-analysis-requested.v2"},
        {"dataschema": "urn:unknown"},
        {"tenantid": "not-a-uuid"},
    ],
)
def test_rejects_requests_that_break_the_contract(
    contracts: RecommendationAnalysisContracts, overrides: dict[str, Any]
) -> None:
    body = json.dumps(requested_event(contracts, **overrides)).encode()

    with pytest.raises(InvalidIntegrationEventError):
        contracts.decode_requested(body, CONTENT_TYPE)


@pytest.mark.parametrize(
    ("body", "content_type"),
    [(b"{", CONTENT_TYPE), (b"{}", "application/json")],
)
def test_rejects_malformed_messages(
    contracts: RecommendationAnalysisContracts, body: bytes, content_type: str
) -> None:
    with pytest.raises(InvalidIntegrationEventError):
        contracts.decode_requested(body, content_type)


def test_encodes_a_completion_that_meets_the_v2_contract(
    contracts: RecommendationAnalysisContracts,
) -> None:
    event = contracts.encode(completed())

    assert event["type"] == "recommendation-analysis.completed.v2"
    assert event["tenantid"] == TENANT_ID
    assert event["subject"] == f"recommendation/{RECOMMENDATION_ID}"
    assert event["data"]["requestEventId"] == REQUEST_EVENT_ID
    assert event["data"]["analysis"]["findings"] == [
        {
            "category": "RISK",
            "title": "Tight delivery window",
            "description": "Stop 3 arrives two minutes before its window closes.",
        }
    ]


def test_encodes_a_failure_that_meets_the_v1_contract(
    contracts: RecommendationAnalysisContracts,
) -> None:
    event = contracts.encode(
        RecommendationAnalysisFailed(
            tenant_id=TENANT_ID,
            request_event_id=REQUEST_EVENT_ID,
            recommendation_id=RECOMMENDATION_ID,
        )
    )

    assert event["type"] == "recommendation-analysis.failed.v1"
    assert event["tenantid"] == TENANT_ID
    assert event["data"] == {
        "recommendationId": RECOMMENDATION_ID,
        "requestEventId": REQUEST_EVENT_ID,
    }


def test_rejects_a_completion_beyond_the_contract_limits(
    contracts: RecommendationAnalysisContracts,
) -> None:
    oversized = completed(analysis=an_analysis(findings=(a_finding(title="x" * 501),)))

    with pytest.raises(InvalidIntegrationEventError, match="contract"):
        contracts.encode(oversized)


def test_refuses_events_without_a_contract(
    contracts: RecommendationAnalysisContracts,
) -> None:
    with pytest.raises(TypeError):
        contracts.encode(IntegrationEvent(tenant_id=TENANT_ID))
