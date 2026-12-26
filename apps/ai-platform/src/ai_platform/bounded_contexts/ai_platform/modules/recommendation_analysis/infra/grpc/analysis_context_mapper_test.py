from datetime import UTC, datetime

import pytest
from decision_intelligence.v1.recommendation_analysis_types_pb2 import (
    RecommendationContext,
    RecommendationFact,
)
from operational_workspace.v1.route_analysis_types_pb2 import (
    ROUTE_STOP_OPERATION_TYPE_DELIVERY,
    ROUTE_STOP_OPERATION_TYPE_UNSPECIFIED,
    RouteAnalysisContext,
    RouteStop,
)
from shared.v1.geography_pb2 import GeoPoint
from support.builders import (
    RECOMMENDATION_ID,
    ROUTE_ID,
    SHIPMENT_ID,
    STOP_ID,
    a_context,
)

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.grpc.analysis_context_mapper import (
    REQUIRED_STOP_FIELDS,
    to_analysis_context,
)


def at(hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 1, 5, hour, minute, tzinfo=UTC)


def a_recommendation() -> RecommendationContext:
    return RecommendationContext(
        id=RECOMMENDATION_ID,
        route_id=ROUTE_ID,
        type="OPTIMIZE_ROUTE_PLAN",
        status="PENDING",
        score=82.5,
        facts=[
            RecommendationFact(
                metric="TOTAL_DISTANCE",
                baseline_value=120,
                recommended_value=90,
                unit="KILOMETERS",
                improvement=25,
            )
        ],
        proposed_route_stop_ids=[STOP_ID],
    )


def a_stop() -> RouteStop:
    return RouteStop(
        route_stop_id=STOP_ID,
        shipment_id=SHIPMENT_ID,
        operation_type=ROUTE_STOP_OPERATION_TYPE_DELIVERY,
        location=GeoPoint(latitude=50.45, longitude=30.52),
        requested_time_window_start_at=at(9),
        requested_time_window_end_at=at(11),
        planned_arrival_at=at(10),
        planned_departure_at=at(10, 15),
    )


def a_route(stop: RouteStop) -> RouteAnalysisContext:
    return RouteAnalysisContext(route_id=ROUTE_ID, route_version=3, stops=[stop])


def test_translates_core_messages_into_the_analysis_context() -> None:
    assert to_analysis_context(a_recommendation(), a_route(a_stop())) == a_context()


@pytest.mark.parametrize("field", REQUIRED_STOP_FIELDS)
def test_rejects_a_stop_with_a_missing_field(field: str) -> None:
    stop = a_stop()
    stop.ClearField(field)

    with pytest.raises(InvalidAnalysisRequestError, match="incomplete route stop"):
        to_analysis_context(a_recommendation(), a_route(stop))


def test_rejects_a_stop_with_an_unknown_operation() -> None:
    stop = a_stop()
    stop.operation_type = ROUTE_STOP_OPERATION_TYPE_UNSPECIFIED

    with pytest.raises(InvalidAnalysisRequestError, match="incomplete route stop"):
        to_analysis_context(a_recommendation(), a_route(stop))
