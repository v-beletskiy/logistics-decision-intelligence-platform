from aio_pika.abc import AbstractIncomingMessage

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_handler import (
    AnalyzeRecommendationHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.shared.infra.messaging.cloudevents import (
    InvalidIntegrationEventError,
)
from ai_platform.shared.infra.messaging.inbound.retrying_consumer import LogFields
from ai_platform.shared.infra.messaging.rabbitmq.topology import Subscription

# Inbox identity; changing it would make processed requests look new.
CONSUMER_ID = "ai-platform.recommendation-analysis.requested.v1"
QUEUE = "ai-platform.recommendation-analysis.requested"


class RecommendationAnalysisRequestedConsumer:
    def __init__(
        self,
        contracts: RecommendationAnalysisContracts,
        handler: AnalyzeRecommendationHandler,
    ) -> None:
        self._contracts = contracts
        self._handler = handler
        self.subscription = Subscription(QUEUE, contracts.requested.event_type)

    async def handle(self, message: AbstractIncomingMessage, log: LogFields) -> bool:
        # Retries reach the queue through the default exchange, keyed by its name.
        if message.routing_key not in (self.subscription.event_type, QUEUE):
            text = "Unexpected routing key for an analysis request."
            raise InvalidIntegrationEventError(text)
        command = self._contracts.decode_requested(message.body, message.content_type)
        log["event_id"] = command.request_event_id
        return await self._handler.execute(command)
