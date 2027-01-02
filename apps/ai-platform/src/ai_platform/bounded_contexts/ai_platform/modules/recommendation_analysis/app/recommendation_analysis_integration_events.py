from dataclasses import dataclass

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    RecommendationAnalysis,
)
from ai_platform.shared.app.messaging import IntegrationEvent


@dataclass(frozen=True, slots=True, kw_only=True)
class RecommendationAnalysisCompleted(IntegrationEvent):
    """Core matches the analysis to its request through `request_event_id`."""

    request_event_id: str
    recommendation_id: str
    analysis: RecommendationAnalysis


@dataclass(frozen=True, slots=True, kw_only=True)
class RecommendationAnalysisFailed(IntegrationEvent):
    """No analysis will follow for the request, unless someone replays it."""

    request_event_id: str
    recommendation_id: str
