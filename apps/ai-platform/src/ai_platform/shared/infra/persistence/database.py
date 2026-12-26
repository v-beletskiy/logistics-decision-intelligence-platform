from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Any

import psycopg
from psycopg_pool import AsyncConnectionPool

from ai_platform.shared.app.errors import TransientFailureError
from ai_platform.shared.app.trx import Trx

type Connection = psycopg.AsyncConnection[Any]


def create_pool(dsn: str) -> AsyncConnectionPool[Connection]:
    """Create a closed pool; open it with `async with`."""
    return AsyncConnectionPool(
        dsn, min_size=1, max_size=5, open=False, kwargs={"connect_timeout": 5}
    )


@asynccontextmanager
async def translate_database_errors() -> AsyncGenerator[None]:
    """Classify connection, serialization, and deadlock failures as retryable."""
    try:
        yield
    except psycopg.OperationalError as error:
        message = "The AI database is temporarily unavailable."
        raise TransientFailureError(message) from error


@dataclass(frozen=True, slots=True)
class PostgresTrx:
    connection: Connection


def connection_of(trx: Trx) -> Connection:
    if not isinstance(trx, PostgresTrx):
        message = f"Expected a PostgresTrx, got {type(trx).__name__}."
        raise TypeError(message)
    return trx.connection


class PostgresTrxManager:
    def __init__(self, pool: AsyncConnectionPool[Connection]) -> None:
        self._pool = pool

    @asynccontextmanager
    async def begin(self) -> AsyncGenerator[Trx]:
        async with translate_database_errors(), self._pool.connection() as connection:
            yield PostgresTrx(connection)
