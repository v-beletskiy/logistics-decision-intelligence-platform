"""Translates Core's gRPC messages into this module's analysis context."""

from datetime import UTC, datetime

from decision_intelligence.v1.recommendation_analysis_types_pb2 import (
    RecommendationContext,
)
from google.protobuf.timestamp_pb2 import Timestamp
from operational_workspace.v1.route_analysis_types_pb2 import (
    ROUTE_STOP_OPERATION_TYPE_DELIVERY,
    ROUTE_STOP_OPERATION_TYPE_PICKUP,
    RouteAnalysisContext,
    RouteStop,
)

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
    MetricComparison,
    RecommendationSnapshot,
    RouteSnapshot,
    RouteStopSnapshot,
    StopOperation,
    TimeWindow,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
)

STOP_OPERATIONS = {
    ROUTE_STOP_OPERATION_TYPE_PICKUP: StopOperation.PICKUP,
    ROUTE_STOP_OPERATION_TYPE_DELIVERY: StopOperation.DELIVERY,
}
# Protobuf reads a missing message as zeros, such as a time in 1970.
REQUIRED_STOP_FIELDS = (
    "location",
    "requested_time_window_start_at",
    "requested_time_window_end_at",
    "planned_arrival_at",
    "planned_departure_at",
)


def to_analysis_context(
    recommendation: RecommendationContext, route: RouteAnalysisContext
) -> AnalysisContext:
    return AnalysisContext(
        RecommendationSnapshot(
            recommendation_id=recommendation.id,
            route_id=recommendation.route_id,
            recommendation_type=recommendation.type,
            status=recommendation.status,
            score=recommendation.score,
            metrics=tuple(
                MetricComparison(
                    metric=fact.metric,
                    unit=fact.unit,
                    current=fact.baseline_value,
                    recommended=fact.recommended_value,
                    improvement_percent=fact.improvement,
                )
                for fact in recommendation.facts
            ),
            proposed_stop_order=tuple(recommendation.proposed_route_stop_ids),
        ),
        RouteSnapshot(route.route_id, tuple(_to_stop(stop) for stop in route.stops)),
    )


def _to_stop(stop: RouteStop) -> RouteStopSnapshot:
    operation = STOP_OPERATIONS.get(stop.operation_type)
    missing = [name for name in REQUIRED_STOP_FIELDS if not stop.HasField(name)]
    if operation is None or missing:
        message = f"Core returned an incomplete route stop ({stop.route_stop_id})."
        raise InvalidAnalysisRequestError(message)
    return RouteStopSnapshot(
        stop_id=stop.route_stop_id,
        shipment_id=stop.shipment_id,
        operation=operation,
        latitude=stop.location.latitude,
        longitude=stop.location.longitude,
        requested_window=TimeWindow(
            _to_utc(stop.requested_time_window_start_at),
            _to_utc(stop.requested_time_window_end_at),
        ),
        planned_visit=TimeWindow(
            _to_utc(stop.planned_arrival_at), _to_utc(stop.planned_departure_at)
        ),
    )


def _to_utc(timestamp: Timestamp) -> datetime:
    return timestamp.ToDatetime(tzinfo=UTC)
