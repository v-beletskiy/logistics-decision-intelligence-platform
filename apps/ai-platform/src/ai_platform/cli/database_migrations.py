"""Apply pending AI database migrations."""

import asyncio
import logging

from ai_platform.shared.infra.config.settings import DatabaseSettings
from ai_platform.shared.infra.observability.logging import configure_logging
from ai_platform.shared.infra.persistence.migrations import (
    apply_migrations,
    load_migrations,
)

LOGGER = logging.getLogger(__name__)


def main() -> None:
    configure_logging()
    settings = DatabaseSettings.from_environment()
    migrations = load_migrations(settings.ai_migration_dir)
    applied = asyncio.run(
        apply_migrations(settings.database_url.get_secret_value(), migrations)
    )
    LOGGER.info("migrations_complete", extra={"applied": applied})


if __name__ == "__main__":
    main()
