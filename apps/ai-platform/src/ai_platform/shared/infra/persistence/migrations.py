import logging
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

import psycopg

LOGGER = logging.getLogger(__name__)
# Serializes concurrent migration runs against the same database.
MIGRATION_LOCK_ID = 0x41_49_4D_49  # "AIMI"


@dataclass(frozen=True, slots=True)
class Migration:
    version: str
    sql: bytes


def load_migrations(directory: Path) -> list[Migration]:
    """Read `*.sql` files in name order; the file name is the version."""
    migrations = [
        Migration(path.name, path.read_bytes())
        for path in sorted(directory.glob("*.sql"))
    ]
    if not migrations:
        message = f"No AI Platform migrations in {directory}."
        raise ValueError(message)
    return migrations


async def apply_migrations(dsn: str, migrations: Sequence[Migration]) -> list[str]:
    """Apply each migration once, each in its own transaction; return new versions."""
    applied_now: list[str] = []
    async with await psycopg.AsyncConnection.connect(
        dsn, connect_timeout=5, autocommit=True
    ) as connection:
        await connection.execute("SELECT pg_advisory_lock(%s)", (MIGRATION_LOCK_ID,))
        await connection.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations ("
            "version text PRIMARY KEY, "
            "applied_at timestamptz NOT NULL DEFAULT now())"
        )
        cursor = await connection.execute("SELECT version FROM schema_migrations")
        applied = {version for (version,) in await cursor.fetchall()}
        for migration in migrations:
            if migration.version in applied:
                continue
            async with connection.transaction():
                await connection.execute(migration.sql)
                await connection.execute(
                    "INSERT INTO schema_migrations (version) VALUES (%s)",
                    (migration.version,),
                )
            applied_now.append(migration.version)
            LOGGER.info("migration_applied", extra={"version": migration.version})
    return applied_now
