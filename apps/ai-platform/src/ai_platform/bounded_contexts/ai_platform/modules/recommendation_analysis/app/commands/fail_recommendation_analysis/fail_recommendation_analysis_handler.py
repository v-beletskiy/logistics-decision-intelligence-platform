from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.fail_recommendation_analysis.fail_recommendation_analysis_command import (
    FailRecommendationAnalysisCommand,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisFailed,
)
from ai_platform.shared.app.messaging import Inbox, Outbox
from ai_platform.shared.app.trx import TrxManager


class FailRecommendationAnalysisHandler:
    """Tells Core that a request will not get an analysis.

    The inbox keeps no record of the request, so that replaying it from the
    dead-letter queue can still complete the analysis.
    """

    def __init__(self, inbox: Inbox, trx_manager: TrxManager, outbox: Outbox) -> None:
        self._inbox = inbox
        self._trx_manager = trx_manager
        self._outbox = outbox

    async def execute(self, command: FailRecommendationAnalysisCommand) -> None:
        if await self._inbox.contains(command.request_event_id):
            return
        async with self._trx_manager.begin() as trx:
            await self._outbox.add(
                trx,
                RecommendationAnalysisFailed(
                    tenant_id=command.tenant_id,
                    request_event_id=command.request_event_id,
                    recommendation_id=command.recommendation_id,
                ),
            )
