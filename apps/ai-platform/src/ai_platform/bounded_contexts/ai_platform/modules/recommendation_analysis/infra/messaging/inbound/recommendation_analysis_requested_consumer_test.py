import json
from typing import TYPE_CHECKING, cast

import pytest
from aio_pika.abc import AbstractIncomingMessage
from support.builders import (
    EVENT_SOURCE,
    RECOMMENDATION_ID,
    REQUEST_EVENT_ID,
    ROUTE_ID,
    SCHEMA_ROOT,
    TENANT_ID,
    a_context,
    an_analysis,
)
from support.fakes import (
    FakeTrxManager,
    InMemoryInbox,
    InMemoryOutbox,
    StubAnalyzer,
    StubContextReader,
)

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_handler import (
    AnalyzeRecommendationHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.fail_recommendation_analysis.fail_recommendation_analysis_handler import (
    FailRecommendationAnalysisHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisFailed,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.inbound.recommendation_analysis_requested_consumer import (
    QUEUE,
    RecommendationAnalysisRequestedConsumer,
)
from ai_platform.shared.infra.messaging.cloudevents import (
    CONTENT_TYPE,
    CloudEventCodec,
    InvalidIntegrationEventError,
)

if TYPE_CHECKING:
    from ai_platform.shared.infra.messaging.inbound.retrying_consumer import (
        LogFields,
    )


class FakeMessage:
    def __init__(self, body: bytes, routing_key: str) -> None:
        self.body = body
        self.routing_key = routing_key
        self.content_type = CONTENT_TYPE


@pytest.fixture
def outbox() -> InMemoryOutbox:
    return InMemoryOutbox()


@pytest.fixture
def consumer(outbox: InMemoryOutbox) -> RecommendationAnalysisRequestedConsumer:
    contracts = RecommendationAnalysisContracts(
        CloudEventCodec(SCHEMA_ROOT, EVENT_SOURCE)
    )
    handler = AnalyzeRecommendationHandler(
        InMemoryInbox(),
        StubContextReader(a_context()),
        StubAnalyzer(an_analysis()),
        FakeTrxManager(),
        outbox,
    )
    return RecommendationAnalysisRequestedConsumer(
        contracts,
        handler,
        FailRecommendationAnalysisHandler(InMemoryInbox(), FakeTrxManager(), outbox),
    )


def a_message(
    consumer: RecommendationAnalysisRequestedConsumer, routing_key: str
) -> AbstractIncomingMessage:
    event = {
        "specversion": "1.0",
        "id": REQUEST_EVENT_ID,
        "source": "urn:logistics-decision-intelligence:core-platform",
        "type": consumer.subscription.event_type,
        "subject": f"recommendation/{RECOMMENDATION_ID}",
        "time": "2026-12-18T10:00:00+00:00",
        "dataschema": (
            "urn:logistics-decision-intelligence:core-platform:"
            "decision-intelligence:recommendation-analysis-requested:v1"
        ),
        "tenantid": TENANT_ID,
        "data": {"recommendationId": RECOMMENDATION_ID, "routeId": ROUTE_ID},
    }
    return cast(
        "AbstractIncomingMessage", FakeMessage(json.dumps(event).encode(), routing_key)
    )


@pytest.mark.parametrize("via", ["exchange", "retry"])
async def test_handles_requests_from_the_exchange_and_the_retry_queue(
    consumer: RecommendationAnalysisRequestedConsumer, via: str
) -> None:
    routing_key = consumer.subscription.event_type if via == "exchange" else QUEUE
    log: LogFields = {}

    assert await consumer.handle(a_message(consumer, routing_key), log)
    assert log["event_id"] == REQUEST_EVENT_ID


async def test_rejects_unexpected_routing_keys(
    consumer: RecommendationAnalysisRequestedConsumer,
) -> None:
    with pytest.raises(InvalidIntegrationEventError):
        await consumer.handle(a_message(consumer, "other.event.v1"), {})


async def test_reports_a_failed_analysis_when_the_request_is_given_up(
    consumer: RecommendationAnalysisRequestedConsumer, outbox: InMemoryOutbox
) -> None:
    await consumer.give_up(a_message(consumer, QUEUE))

    assert outbox.events == [
        RecommendationAnalysisFailed(
            tenant_id=TENANT_ID,
            request_event_id=REQUEST_EVENT_ID,
            recommendation_id=RECOMMENDATION_ID,
        )
    ]
