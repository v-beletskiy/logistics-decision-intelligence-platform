from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class AnalyzeRecommendationCommand:
    tenant_id: str
    request_event_id: str
    recommendation_id: str
    route_id: str
