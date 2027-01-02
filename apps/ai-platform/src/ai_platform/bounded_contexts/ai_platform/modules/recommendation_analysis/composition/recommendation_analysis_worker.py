from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_handler import (
    AnalyzeRecommendationHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.fail_recommendation_analysis.fail_recommendation_analysis_handler import (
    FailRecommendationAnalysisHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.ports.recommendation_analyzer import (
    RecommendationAnalyzer,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.grpc.analysis_context_reader import (
    CoreAnalysisContextReader,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.llm.deterministic_analyzer import (
    DeterministicAnalyzer,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.llm.openai_analyzer import (
    OpenAIAnalyzer,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.inbound.recommendation_analysis_requested_consumer import (
    CONSUMER_ID,
)
from ai_platform.shared.infra.config.settings import OpenAISettings
from ai_platform.shared.infra.grpc.grpc_infra import GrpcInfra
from ai_platform.shared.infra.messaging.inbound.inbox import PostgresInbox
from ai_platform.shared.infra.messaging.outbound.outbox import PostgresOutbox
from ai_platform.shared.infra.persistence.persistence_infra import PersistenceInfra


def create_analyze_recommendation_handler(
    *,
    persistence: PersistenceInfra,
    grpc: GrpcInfra,
    contracts: RecommendationAnalysisContracts,
    openai: OpenAISettings | None,
) -> AnalyzeRecommendationHandler:
    return AnalyzeRecommendationHandler(
        inbox=PostgresInbox(persistence.pool, CONSUMER_ID),
        context_reader=CoreAnalysisContextReader(grpc.core_channel, grpc.core_tokens),
        analyzer=_create_analyzer(contracts, openai),
        trx_manager=persistence.trx_manager,
        outbox=PostgresOutbox(contracts.encode),
    )


def create_fail_recommendation_analysis_handler(
    *, persistence: PersistenceInfra, contracts: RecommendationAnalysisContracts
) -> FailRecommendationAnalysisHandler:
    return FailRecommendationAnalysisHandler(
        inbox=PostgresInbox(persistence.pool, CONSUMER_ID),
        trx_manager=persistence.trx_manager,
        outbox=PostgresOutbox(contracts.encode),
    )


def _create_analyzer(
    contracts: RecommendationAnalysisContracts, openai: OpenAISettings | None
) -> RecommendationAnalyzer:
    if openai is None:
        return DeterministicAnalyzer()
    analysis_schema = contracts.completed.schema["properties"]["analysis"]
    return OpenAIAnalyzer(openai.model, openai.api_key, analysis_schema)
