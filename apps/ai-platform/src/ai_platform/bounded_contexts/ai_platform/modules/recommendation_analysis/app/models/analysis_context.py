"""What the analysis needs to know, in this context's own terms."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum


@dataclass(frozen=True, slots=True)
class MetricComparison:
    """One measured difference between the current plan and the recommendation.

    `metric` and `unit` are open sets that Core extends, so they stay text.
    """

    metric: str
    unit: str
    current: float
    recommended: float
    improvement_percent: float


@dataclass(frozen=True, slots=True)
class RecommendationSnapshot:
    recommendation_id: str
    route_id: str
    recommendation_type: str
    status: str
    score: float
    metrics: tuple[MetricComparison, ...]
    proposed_stop_order: tuple[str, ...]


class StopOperation(StrEnum):
    PICKUP = "PICKUP"
    DELIVERY = "DELIVERY"


@dataclass(frozen=True, slots=True)
class TimeWindow:
    start: datetime
    end: datetime


@dataclass(frozen=True, slots=True)
class RouteStopSnapshot:
    stop_id: str
    shipment_id: str
    operation: StopOperation
    latitude: float
    longitude: float
    requested_window: TimeWindow
    planned_visit: TimeWindow


@dataclass(frozen=True, slots=True)
class RouteSnapshot:
    """The route as currently planned, before the recommendation is applied."""

    route_id: str
    stops: tuple[RouteStopSnapshot, ...]


@dataclass(frozen=True, slots=True)
class AnalysisContext:
    recommendation: RecommendationSnapshot
    route: RouteSnapshot
