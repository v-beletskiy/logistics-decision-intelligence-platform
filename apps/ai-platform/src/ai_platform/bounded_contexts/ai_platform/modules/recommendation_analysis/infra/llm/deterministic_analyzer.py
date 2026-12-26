from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    RecommendationAnalysis,
)


class DeterministicAnalyzer:
    """A model-free analyzer for smoke tests and local runs without an API key."""

    async def analyze(self, context: AnalysisContext) -> RecommendationAnalysis:
        return RecommendationAnalysis(
            summary="Reviewed the recommendation and its route context.",
            confidence=80,
            findings=(),
        )
