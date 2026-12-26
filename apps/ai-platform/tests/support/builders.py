from datetime import UTC, datetime
from pathlib import Path

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_command import (
    AnalyzeRecommendationCommand,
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
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    Finding,
    FindingCategory,
    RecommendationAnalysis,
)

SCHEMA_ROOT = (
    Path(__file__).resolve().parents[4]
    / "packages"
    / "integration-event-contracts"
    / "schemas"
)
EVENT_SOURCE = "urn:logistics-decision-intelligence:ai-platform"

REQUEST_EVENT_ID = "00000000-0000-4000-8000-000000000001"
TENANT_ID = "00000000-0000-4000-8000-000000000002"
RECOMMENDATION_ID = "00000000-0000-4000-8000-000000000003"
ROUTE_ID = "00000000-0000-4000-8000-000000000004"
STOP_ID = "00000000-0000-4000-8000-000000000005"
SHIPMENT_ID = "00000000-0000-4000-8000-000000000006"


def a_finding(
    category: FindingCategory = FindingCategory.RISK,
    title: str = "Tight delivery window",
    description: str = "Stop 3 arrives two minutes before its window closes.",
) -> Finding:
    return Finding(category, title, description)


def an_analysis(
    summary: str = "The shorter route improves cost.",
    confidence: int = 80,
    findings: tuple[Finding, ...] = (),
) -> RecommendationAnalysis:
    return RecommendationAnalysis(summary, confidence, findings)


def a_request(request_event_id: str = REQUEST_EVENT_ID) -> AnalyzeRecommendationCommand:
    return AnalyzeRecommendationCommand(
        tenant_id=TENANT_ID,
        request_event_id=request_event_id,
        recommendation_id=RECOMMENDATION_ID,
        route_id=ROUTE_ID,
    )


def _at(hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 1, 5, hour, minute, tzinfo=UTC)


def a_context(
    recommendation_id: str = RECOMMENDATION_ID,
    recommendation_route_id: str = ROUTE_ID,
    route_id: str = ROUTE_ID,
) -> AnalysisContext:
    return AnalysisContext(
        RecommendationSnapshot(
            recommendation_id=recommendation_id,
            route_id=recommendation_route_id,
            recommendation_type="OPTIMIZE_ROUTE_PLAN",
            status="PENDING",
            score=82.5,
            metrics=(MetricComparison("TOTAL_DISTANCE", "KILOMETERS", 120, 90, 25),),
            proposed_stop_order=(STOP_ID,),
        ),
        RouteSnapshot(
            route_id,
            (
                RouteStopSnapshot(
                    stop_id=STOP_ID,
                    shipment_id=SHIPMENT_ID,
                    operation=StopOperation.DELIVERY,
                    latitude=50.45,
                    longitude=30.52,
                    requested_window=TimeWindow(_at(9), _at(11)),
                    planned_visit=TimeWindow(_at(10), _at(10, 15)),
                ),
            ),
        ),
    )
