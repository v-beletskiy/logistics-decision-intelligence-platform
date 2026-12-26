from psycopg_pool import AsyncConnectionPool

from ai_platform.shared.app.trx import Trx
from ai_platform.shared.infra.persistence.database import (
    Connection,
    connection_of,
    translate_database_errors,
)


class PostgresInbox:
    """The `integration_inbox` rows of one consumer."""

    def __init__(self, pool: AsyncConnectionPool[Connection], consumer_id: str) -> None:
        self._pool = pool
        self._consumer_id = consumer_id

    async def contains(self, event_id: str) -> bool:
        async with translate_database_errors(), self._pool.connection() as connection:
            cursor = await connection.execute(
                "SELECT 1 FROM integration_inbox WHERE consumer_id = %s "
                "AND event_id = %s",
                (self._consumer_id, event_id),
            )
            return await cursor.fetchone() is not None

    async def record(self, trx: Trx, event_id: str) -> bool:
        cursor = await connection_of(trx).execute(
            "INSERT INTO integration_inbox (consumer_id, event_id) VALUES (%s, %s) "
            "ON CONFLICT DO NOTHING RETURNING event_id",
            (self._consumer_id, event_id),
        )
        return await cursor.fetchone() is not None
