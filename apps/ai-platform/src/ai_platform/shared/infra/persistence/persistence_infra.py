from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from dataclasses import dataclass

from psycopg_pool import AsyncConnectionPool

from ai_platform.shared.infra.config.settings import DatabaseSettings
from ai_platform.shared.infra.persistence.database import (
    Connection,
    PostgresTrxManager,
    create_pool,
)


@dataclass(frozen=True, slots=True)
class PersistenceInfra:
    pool: AsyncConnectionPool[Connection]
    trx_manager: PostgresTrxManager


@asynccontextmanager
async def open_persistence_infra(
    settings: DatabaseSettings,
) -> AsyncGenerator[PersistenceInfra]:
    async with create_pool(settings.database_url.get_secret_value()) as pool:
        yield PersistenceInfra(pool, PostgresTrxManager(pool))
