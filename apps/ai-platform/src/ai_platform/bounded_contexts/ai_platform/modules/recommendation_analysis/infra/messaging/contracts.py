from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_command import (
    AnalyzeRecommendationCommand,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_integration_events import (
    RecommendationAnalysisCompleted,
)
from ai_platform.shared.app.messaging import IntegrationEvent
from ai_platform.shared.infra.messaging.cloudevents import CloudEvent, CloudEventCodec

REQUESTED_V1 = (
    "core-platform/decision-intelligence/recommendation-analysis-requested/"
    "v1.schema.json"
)
COMPLETED_V2 = "ai-platform/recommendation-analysis/completed/v2.schema.json"


class RecommendationAnalysisContracts:
    """Maps the module's integration events to and from their published contracts."""

    def __init__(self, codec: CloudEventCodec) -> None:
        self._codec = codec
        self.requested = codec.contract(REQUESTED_V1)
        self.completed = codec.contract(COMPLETED_V2)

    def decode_requested(
        self, body: bytes, content_type: str | None
    ) -> AnalyzeRecommendationCommand:
        event = self._codec.decode(body, content_type, self.requested)
        data = event["data"]
        return AnalyzeRecommendationCommand(
            tenant_id=event["tenantid"],
            request_event_id=event["id"],
            recommendation_id=data["recommendationId"],
            route_id=data["routeId"],
        )

    def encode(self, event: IntegrationEvent) -> CloudEvent:
        if not isinstance(event, RecommendationAnalysisCompleted):
            message = f"No contract for {type(event).__name__}."
            raise TypeError(message)
        analysis = event.analysis
        return self._codec.encode(
            self.completed,
            tenant_id=event.tenant_id,
            subject=f"recommendation/{event.recommendation_id}",
            data={
                "recommendationId": event.recommendation_id,
                "requestEventId": event.request_event_id,
                "analysis": {
                    "summary": analysis.summary,
                    "confidence": analysis.confidence,
                    "findings": [
                        {
                            "category": finding.category.value,
                            "title": finding.title,
                            "description": finding.description,
                        }
                        for finding in analysis.findings
                    ],
                },
            },
        )
