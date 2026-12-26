class RejectedRequestError(Exception):
    """The request cannot succeed as sent, so it must not be retried."""


class TransientFailureError(Exception):
    """A dependency is temporarily unavailable, so the request can be retried."""
