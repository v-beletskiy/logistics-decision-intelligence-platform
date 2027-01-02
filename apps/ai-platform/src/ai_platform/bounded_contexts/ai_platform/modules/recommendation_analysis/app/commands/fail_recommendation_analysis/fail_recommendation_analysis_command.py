from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class FailRecommendationAnalysisCommand:
    tenant_id: str
    request_event_id: str
    recommendation_id: str
