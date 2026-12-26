"""Process entrypoint (`ai-platform`): starts the role named by PROCESS_ROLE."""

import asyncio
import contextlib
import logging

from ai_platform.composition.worker_composition import open_worker_composition
from ai_platform.shared.infra.config.settings import (
    ProcessRole,
    ProcessSettings,
    WorkerSettings,
)
from ai_platform.shared.infra.observability.logging import configure_logging
from ai_platform.shared.infra.runtime.lifecycle import run_until_stopped

LOGGER = logging.getLogger(__name__)


async def bootstrap(role: ProcessRole) -> None:
    match role:
        case ProcessRole.WORKER:
            async with open_worker_composition(
                WorkerSettings.from_environment()
            ) as workloads:
                LOGGER.info("process_ready", extra={"role": role})
                await run_until_stopped(*(start() for start in workloads))
    LOGGER.info("process_stopped", extra={"role": role})


def main() -> None:
    configure_logging()
    with contextlib.suppress(KeyboardInterrupt):
        asyncio.run(bootstrap(ProcessSettings.from_environment().process_role))


if __name__ == "__main__":
    main()
