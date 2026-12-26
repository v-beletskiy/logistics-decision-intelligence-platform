from typing import Protocol

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)


class AnalysisContextReader(Protocol):
    """Loads the recommendation and its route from the service that owns them."""

    async def read(
        self, tenant_id: str, recommendation_id: str, route_id: str
    ) -> AnalysisContext: ...
