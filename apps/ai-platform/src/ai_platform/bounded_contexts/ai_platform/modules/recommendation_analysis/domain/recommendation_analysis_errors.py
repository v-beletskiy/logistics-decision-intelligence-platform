from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_error_codes import (
    RecommendationAnalysisErrorCode,
)
from ai_platform.shared.domain.errors import DomainError


class InvalidRecommendationAnalysisError(DomainError):
    def __init__(self, message: str, code: RecommendationAnalysisErrorCode) -> None:
        super().__init__(message, code)
