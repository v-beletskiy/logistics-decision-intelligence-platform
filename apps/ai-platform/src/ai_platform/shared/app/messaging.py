from dataclasses import dataclass
from typing import Protocol

from ai_platform.shared.app.trx import Trx


@dataclass(frozen=True, slots=True, kw_only=True)
class IntegrationEvent:
    """A use-case outcome published to other services through the outbox."""

    tenant_id: str


class Inbox(Protocol):
    """Records the integration events one consumer has fully processed."""

    async def contains(self, event_id: str) -> bool: ...

    async def record(self, trx: Trx, event_id: str) -> bool:
        """Return False when another delivery already recorded the event."""
        ...


class Outbox(Protocol):
    async def add(self, trx: Trx, event: IntegrationEvent) -> None: ...
