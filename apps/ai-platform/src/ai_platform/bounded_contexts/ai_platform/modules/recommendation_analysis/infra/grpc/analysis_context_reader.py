"""Consumer-owned adapter that reads the analysis context from Core over gRPC."""

from typing import Protocol

import grpc
from decision_intelligence.v1.recommendation_analysis_service_pb2 import (
    GetRecommendationAnalysisContextRequest,
)
from decision_intelligence.v1.recommendation_analysis_service_pb2_grpc import (
    RecommendationAnalysisStub,
)
from operational_workspace.v1.route_analysis_service_pb2 import (
    GetRouteAnalysisContextRequest,
)
from operational_workspace.v1.route_analysis_service_pb2_grpc import RouteAnalysisStub

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.recommendation_analysis_errors import (
    InvalidAnalysisRequestError,
    TemporaryAnalysisFailureError,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.grpc.analysis_context_mapper import (
    to_analysis_context,
)

RPC_TIMEOUT_SECONDS = 5
RETRYABLE_STATUS_CODES = frozenset(
    {
        grpc.StatusCode.UNAVAILABLE,
        grpc.StatusCode.DEADLINE_EXCEEDED,
        grpc.StatusCode.RESOURCE_EXHAUSTED,
        grpc.StatusCode.INTERNAL,
        grpc.StatusCode.ABORTED,
    }
)


class AccessTokens(Protocol):
    async def get(self) -> str: ...


class CoreAnalysisContextReader:
    def __init__(self, channel: grpc.aio.Channel, tokens: AccessTokens) -> None:
        self._recommendations = RecommendationAnalysisStub(channel)
        self._routes = RouteAnalysisStub(channel)
        self._tokens = tokens

    async def read(
        self, tenant_id: str, recommendation_id: str, route_id: str
    ) -> AnalysisContext:
        metadata = (("authorization", f"Bearer {await self._tokens.get()}"),)
        try:
            recommendation = (
                await self._recommendations.GetRecommendationAnalysisContext(
                    GetRecommendationAnalysisContextRequest(
                        tenant_id=tenant_id, recommendation_id=recommendation_id
                    ),
                    metadata=metadata,
                    timeout=RPC_TIMEOUT_SECONDS,
                )
            )
            route = await self._routes.GetRouteAnalysisContext(
                GetRouteAnalysisContextRequest(tenant_id=tenant_id, route_id=route_id),
                metadata=metadata,
                timeout=RPC_TIMEOUT_SECONDS,
            )
        except grpc.aio.AioRpcError as error:
            if error.code() in RETRYABLE_STATUS_CODES:
                message = "Core could not provide analysis context."
                raise TemporaryAnalysisFailureError(message) from error
            message = f"Core rejected the context query ({error.code().name})."
            raise InvalidAnalysisRequestError(message) from error

        return to_analysis_context(recommendation.recommendation, route.context)
