from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_command import (
    AnalyzeRecommendationCommand,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.ports.analysis_context_reader import (
    AnalysisContextReader,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.ports.recommendation_analyzer import (
    RecommendationAnalyzer,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisCompleted,
)
from ai_platform.shared.app.messaging import Inbox, Outbox
from ai_platform.shared.app.trx import TrxManager


class AnalyzeRecommendationHandler:
    """Explains a recommendation and publishes the analysis exactly once."""

    def __init__(
        self,
        inbox: Inbox,
        context_reader: AnalysisContextReader,
        analyzer: RecommendationAnalyzer,
        trx_manager: TrxManager,
        outbox: Outbox,
    ) -> None:
        self._inbox = inbox
        self._context_reader = context_reader
        self._analyzer = analyzer
        self._trx_manager = trx_manager
        self._outbox = outbox

    async def execute(self, command: AnalyzeRecommendationCommand) -> bool:
        """Return False when the request was already processed."""
        if await self._inbox.contains(command.request_event_id):
            return False

        analysis_context = await self._context_reader.read(
            command.tenant_id, command.recommendation_id, command.route_id
        )
        _require_context_for(command, analysis_context)
        analysis = await self._analyzer.analyze(analysis_context)

        async with self._trx_manager.begin() as trx:
            if not await self._inbox.record(trx, command.request_event_id):
                return False
            await self._outbox.add(
                trx,
                RecommendationAnalysisCompleted(
                    tenant_id=command.tenant_id,
                    request_event_id=command.request_event_id,
                    recommendation_id=command.recommendation_id,
                    analysis=analysis,
                ),
            )
        return True


def _require_context_for(
    command: AnalyzeRecommendationCommand, context: AnalysisContext
) -> None:
    if (
        context.recommendation.recommendation_id != command.recommendation_id
        or context.recommendation.route_id != command.route_id
        or context.route.route_id != command.route_id
    ):
        raise InvalidAnalysisRequestError("Core returned mismatched analysis context.")
