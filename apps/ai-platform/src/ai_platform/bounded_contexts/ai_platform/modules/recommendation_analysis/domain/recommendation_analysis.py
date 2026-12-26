from dataclasses import dataclass
from enum import StrEnum

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_error_codes import (
    RecommendationAnalysisErrorCode,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_errors import (
    InvalidRecommendationAnalysisError,
)

MIN_CONFIDENCE = 0
MAX_CONFIDENCE = 100
MAX_FINDINGS = 20


class FindingCategory(StrEnum):
    STRENGTH = "STRENGTH"
    RISK = "RISK"
    ASSUMPTION = "ASSUMPTION"


@dataclass(frozen=True, slots=True)
class Finding:
    """One grounded observation about a recommendation."""

    category: FindingCategory
    title: str
    description: str

    def __post_init__(self) -> None:
        if not self.title.strip():
            raise InvalidRecommendationAnalysisError(
                "A finding needs a title.",
                RecommendationAnalysisErrorCode.FINDING_TITLE_REQUIRED,
            )
        if not self.description.strip():
            raise InvalidRecommendationAnalysisError(
                "A finding needs a description.",
                RecommendationAnalysisErrorCode.FINDING_DESCRIPTION_REQUIRED,
            )


@dataclass(frozen=True, slots=True)
class RecommendationAnalysis:
    """An AI explanation of a recommendation's strengths, risks, and assumptions."""

    summary: str
    confidence: int
    findings: tuple[Finding, ...]

    def __post_init__(self) -> None:
        if not self.summary.strip():
            raise InvalidRecommendationAnalysisError(
                "An analysis needs a summary.",
                RecommendationAnalysisErrorCode.SUMMARY_REQUIRED,
            )
        if not MIN_CONFIDENCE <= self.confidence <= MAX_CONFIDENCE:
            raise InvalidRecommendationAnalysisError(
                f"Confidence must be between {MIN_CONFIDENCE} and {MAX_CONFIDENCE}.",
                RecommendationAnalysisErrorCode.CONFIDENCE_OUT_OF_RANGE,
            )
        if len(self.findings) > MAX_FINDINGS:
            raise InvalidRecommendationAnalysisError(
                f"An analysis has at most {MAX_FINDINGS} findings.",
                RecommendationAnalysisErrorCode.TOO_MANY_FINDINGS,
            )
