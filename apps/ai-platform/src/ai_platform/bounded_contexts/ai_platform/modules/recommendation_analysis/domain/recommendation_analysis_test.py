import re

import pytest
from support.builders import a_finding, an_analysis

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    MAX_FINDINGS,
    FindingCategory,
    RecommendationAnalysis,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_error_codes import (
    RecommendationAnalysisErrorCode,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis_errors import (
    InvalidRecommendationAnalysisError,
)


def test_creates_an_analysis_with_findings_in_order() -> None:
    risk = a_finding(FindingCategory.RISK)
    strength = a_finding(FindingCategory.STRENGTH, title="Fewer kilometres")

    analysis = RecommendationAnalysis("Saves fuel.", 75, (risk, strength))

    assert analysis.findings == (risk, strength)
    assert analysis.confidence == 75


@pytest.mark.parametrize("confidence", [0, 100])
def test_accepts_confidence_at_the_bounds(confidence: int) -> None:
    assert an_analysis(confidence=confidence).confidence == confidence


@pytest.mark.parametrize("confidence", [-1, 101])
def test_rejects_confidence_outside_0_to_100(confidence: int) -> None:
    with pytest.raises(InvalidRecommendationAnalysisError) as error:
        an_analysis(confidence=confidence)
    assert error.value.code == RecommendationAnalysisErrorCode.CONFIDENCE_OUT_OF_RANGE


def test_rejects_more_than_the_maximum_number_of_findings() -> None:
    with pytest.raises(InvalidRecommendationAnalysisError) as error:
        an_analysis(findings=(a_finding(),) * (MAX_FINDINGS + 1))
    assert error.value.code == RecommendationAnalysisErrorCode.TOO_MANY_FINDINGS


def test_rejects_a_blank_summary() -> None:
    with pytest.raises(InvalidRecommendationAnalysisError) as error:
        an_analysis(summary="  ")
    assert error.value.code == RecommendationAnalysisErrorCode.SUMMARY_REQUIRED


@pytest.mark.parametrize(
    ("title", "description", "code"),
    [
        ("", "Evidence.", RecommendationAnalysisErrorCode.FINDING_TITLE_REQUIRED),
        ("Title", " ", RecommendationAnalysisErrorCode.FINDING_DESCRIPTION_REQUIRED),
    ],
)
def test_rejects_findings_without_text(
    title: str, description: str, code: RecommendationAnalysisErrorCode
) -> None:
    with pytest.raises(InvalidRecommendationAnalysisError) as error:
        a_finding(title=title, description=description)
    assert error.value.code == code


@pytest.mark.parametrize("code", RecommendationAnalysisErrorCode)
def test_error_codes_follow_the_platform_format(
    code: RecommendationAnalysisErrorCode,
) -> None:
    # The same `context.module.error` format as Core Platform's error codes.
    assert re.fullmatch(r"ai-platform\.recommendation-analysis\.[a-z]+(-[a-z]+)*", code)


def test_is_an_immutable_value() -> None:
    analysis = an_analysis()
    assert analysis == an_analysis()
    with pytest.raises(AttributeError):
        analysis.confidence = 10  # type: ignore[misc]
