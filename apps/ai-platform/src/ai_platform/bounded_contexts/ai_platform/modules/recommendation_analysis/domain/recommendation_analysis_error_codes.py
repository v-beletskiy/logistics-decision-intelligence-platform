from enum import unique

from ai_platform.shared.domain.errors import DomainErrorCode


@unique
class RecommendationAnalysisErrorCode(DomainErrorCode):
    SUMMARY_REQUIRED = "ai-platform.recommendation-analysis.summary-required"
    CONFIDENCE_OUT_OF_RANGE = (
        "ai-platform.recommendation-analysis.confidence-out-of-range"
    )
    TOO_MANY_FINDINGS = "ai-platform.recommendation-analysis.too-many-findings"
    FINDING_TITLE_REQUIRED = (
        "ai-platform.recommendation-analysis.finding-title-required"
    )
    FINDING_DESCRIPTION_REQUIRED = (
        "ai-platform.recommendation-analysis.finding-description-required"
    )
