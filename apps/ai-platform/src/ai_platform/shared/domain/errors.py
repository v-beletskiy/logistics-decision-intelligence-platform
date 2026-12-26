from enum import StrEnum


class DomainErrorCode(StrEnum):
    """Base for a module's catalog of stable `context.module.error` codes."""


class DomainError(Exception):
    """A business rule or invariant was violated.

    Domain errors are deterministic: repeating the same operation fails the same
    way, so callers never retry them.
    """

    def __init__(self, message: str, code: DomainErrorCode) -> None:
        super().__init__(message)
        self.code = code
