import pytest
from support.builders import (
    RECOMMENDATION_ID,
    REQUEST_EVENT_ID,
    ROUTE_ID,
    TENANT_ID,
    a_context,
    a_request,
    an_analysis,
)
from support.fakes import (
    FakeTrxManager,
    InMemoryInbox,
    InMemoryOutbox,
    RacingInbox,
    StubAnalyzer,
    StubContextReader,
)

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_handler import (
    AnalyzeRecommendationHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
    TemporaryAnalysisFailureError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisCompleted,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    RecommendationAnalysis,
)


class Harness:
    def __init__(
        self,
        context: AnalysisContext | None = None,
        analysis: RecommendationAnalysis | Exception | None = None,
        processed: tuple[str, ...] = (),
    ) -> None:
        self.inbox = InMemoryInbox(*processed)
        self.reader = StubContextReader(context or a_context())
        self.analyzer = StubAnalyzer(analysis or an_analysis())
        self.trx = FakeTrxManager()
        self.outbox = InMemoryOutbox()
        self.handler = AnalyzeRecommendationHandler(
            self.inbox, self.reader, self.analyzer, self.trx, self.outbox
        )


async def test_publishes_the_analysis_correlated_with_its_request() -> None:
    harness = Harness()

    assert await harness.handler.execute(a_request())

    assert harness.reader.reads == [(TENANT_ID, RECOMMENDATION_ID, ROUTE_ID)]
    assert harness.outbox.events == [
        RecommendationAnalysisCompleted(
            tenant_id=TENANT_ID,
            request_event_id=REQUEST_EVENT_ID,
            recommendation_id=RECOMMENDATION_ID,
            analysis=an_analysis(),
        )
    ]
    assert REQUEST_EVENT_ID in harness.inbox.processed
    assert harness.trx.commits == 1


async def test_skips_requests_that_were_already_processed() -> None:
    harness = Harness(processed=(REQUEST_EVENT_ID,))

    assert not await harness.handler.execute(a_request())

    assert harness.reader.reads == []
    assert harness.analyzer.contexts == []
    assert harness.outbox.events == []


async def test_does_not_publish_twice_when_a_concurrent_delivery_won() -> None:
    harness = Harness()
    harness.inbox = RacingInbox()
    harness.handler = AnalyzeRecommendationHandler(
        harness.inbox, harness.reader, harness.analyzer, harness.trx, harness.outbox
    )

    assert not await harness.handler.execute(a_request())
    assert harness.outbox.events == []


@pytest.mark.parametrize(
    "context",
    [
        a_context(recommendation_id="00000000-0000-4000-8000-0000000000ff"),
        a_context(recommendation_route_id="00000000-0000-4000-8000-0000000000ff"),
        a_context(route_id="00000000-0000-4000-8000-0000000000ff"),
    ],
)
async def test_rejects_context_that_does_not_match_the_request(
    context: AnalysisContext,
) -> None:
    harness = Harness(context=context)

    with pytest.raises(InvalidAnalysisRequestError, match="mismatched"):
        await harness.handler.execute(a_request())

    assert harness.analyzer.contexts == []
    assert harness.trx.commits == 0


async def test_records_nothing_when_analysis_fails() -> None:
    harness = Harness(analysis=TemporaryAnalysisFailureError("Model unavailable."))

    with pytest.raises(TemporaryAnalysisFailureError):
        await harness.handler.execute(a_request())

    assert harness.inbox.processed == set()
    assert harness.outbox.events == []
