from typing import Protocol

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    RecommendationAnalysis,
)


class RecommendationAnalyzer(Protocol):
    """Explains a recommendation from its context."""

    async def analyze(self, context: AnalysisContext) -> RecommendationAnalysis: ...
