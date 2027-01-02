from collections.abc import Sequence

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.composition.recommendation_analysis_worker import (
    create_analyze_recommendation_handler,
    create_fail_recommendation_analysis_handler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.inbound.recommendation_analysis_requested_consumer import (
    RecommendationAnalysisRequestedConsumer,
)
from ai_platform.shared.infra.config.settings import OpenAISettings
from ai_platform.shared.infra.grpc.grpc_infra import GrpcInfra
from ai_platform.shared.infra.messaging.cloudevents import CloudEventCodec
from ai_platform.shared.infra.messaging.integration_messaging_infra import (
    IntegrationEventConsumer,
)
from ai_platform.shared.infra.persistence.persistence_infra import PersistenceInfra


def create_ai_platform_consumers(
    *,
    persistence: PersistenceInfra,
    grpc: GrpcInfra,
    codec: CloudEventCodec,
    openai: OpenAISettings | None,
) -> Sequence[IntegrationEventConsumer]:
    """Create the context's integration event consumers from its modules."""
    analysis_contracts = RecommendationAnalysisContracts(codec)
    analyze_recommendation = create_analyze_recommendation_handler(
        persistence=persistence,
        grpc=grpc,
        contracts=analysis_contracts,
        openai=openai,
    )
    return [
        RecommendationAnalysisRequestedConsumer(
            analysis_contracts,
            analyze_recommendation,
            create_fail_recommendation_analysis_handler(
                persistence=persistence, contracts=analysis_contracts
            ),
        )
    ]
