from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool

from ai_platform.shared.app.messaging import IntegrationEvent
from ai_platform.shared.app.trx import Trx
from ai_platform.shared.infra.messaging.cloudevents import CloudEvent
from ai_platform.shared.infra.persistence.database import (
    Connection,
    connection_of,
    translate_database_errors,
)

type IntegrationEventEncoder = Callable[[IntegrationEvent], CloudEvent]


@dataclass(frozen=True, slots=True)
class OutboxMessage:
    event_id: str
    envelope: CloudEvent


class PostgresOutbox:
    """Writes encoded integration events in the caller's transaction."""

    def __init__(self, encode: IntegrationEventEncoder) -> None:
        self._encode = encode

    async def add(self, trx: Trx, event: IntegrationEvent) -> None:
        envelope = self._encode(event)
        await connection_of(trx).execute(
            "INSERT INTO integration_outbox (event_id, envelope) VALUES (%s, %s)",
            (envelope["id"], Jsonb(envelope)),
        )


class PostgresOutboxReader:
    """Hands pending outbox rows to a publisher, one locked row at a time."""

    def __init__(self, pool: AsyncConnectionPool[Connection]) -> None:
        self._pool = pool

    async def publish_next(
        self, publish: Callable[[OutboxMessage], Awaitable[None]]
    ) -> bool:
        """Mark the row published only after `publish` returns."""
        async with translate_database_errors(), self._pool.connection() as connection:
            cursor = await connection.execute(
                "SELECT event_id, envelope FROM integration_outbox "
                "WHERE published_at IS NULL ORDER BY enqueued_at, event_id "
                "LIMIT 1 FOR UPDATE SKIP LOCKED"
            )
            record = await cursor.fetchone()
            if record is None:
                return False
            event_id, envelope = record
            await publish(OutboxMessage(str(event_id), envelope))
            await connection.execute(
                "UPDATE integration_outbox SET published_at = now() "
                "WHERE event_id = %s",
                (event_id,),
            )
        return True

    async def pending_count(self) -> int:
        async with translate_database_errors(), self._pool.connection() as connection:
            cursor = await connection.execute(
                "SELECT count(*) FROM integration_outbox WHERE published_at IS NULL"
            )
            result = await cursor.fetchone()
            return int(result[0]) if result else 0
