from support.builders import RECOMMENDATION_ID, REQUEST_EVENT_ID, TENANT_ID
from support.fakes import FakeTrxManager, InMemoryInbox, InMemoryOutbox

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.fail_recommendation_analysis.fail_recommendation_analysis_command import (
    FailRecommendationAnalysisCommand,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.fail_recommendation_analysis.fail_recommendation_analysis_handler import (
    FailRecommendationAnalysisHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisFailed,
)

COMMAND = FailRecommendationAnalysisCommand(
    TENANT_ID, REQUEST_EVENT_ID, RECOMMENDATION_ID
)


async def test_publishes_the_failure_and_keeps_the_request_replayable() -> None:
    inbox, outbox = InMemoryInbox(), InMemoryOutbox()

    await FailRecommendationAnalysisHandler(inbox, FakeTrxManager(), outbox).execute(
        COMMAND
    )

    assert outbox.events == [
        RecommendationAnalysisFailed(
            tenant_id=TENANT_ID,
            request_event_id=REQUEST_EVENT_ID,
            recommendation_id=RECOMMENDATION_ID,
        )
    ]
    assert inbox.processed == set()


async def test_reports_nothing_when_the_analysis_was_already_published() -> None:
    inbox, outbox = InMemoryInbox(REQUEST_EVENT_ID), InMemoryOutbox()

    await FailRecommendationAnalysisHandler(inbox, FakeTrxManager(), outbox).execute(
        COMMAND
    )

    assert outbox.events == []
