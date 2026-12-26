from ai_platform.shared.app.errors import RejectedRequestError, TransientFailureError


class InvalidAnalysisRequestError(RejectedRequestError):
    """The request or its context cannot be analyzed successfully."""


class TemporaryAnalysisFailureError(TransientFailureError):
    """A dependency of the analysis can be retried."""
