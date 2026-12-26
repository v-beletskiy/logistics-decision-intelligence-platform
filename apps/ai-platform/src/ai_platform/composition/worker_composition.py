"""Composition root of the worker process: infrastructure first, then contexts."""

from collections.abc import AsyncGenerator, Sequence
from contextlib import asynccontextmanager

from ai_platform.bounded_contexts.ai_platform.composition.ai_platform_worker import (
    create_ai_platform_consumers,
)
from ai_platform.shared.infra.config.settings import WorkerSettings
from ai_platform.shared.infra.grpc.grpc_infra import open_grpc_infra
from ai_platform.shared.infra.messaging.integration_messaging_infra import (
    open_integration_messaging_infra,
)
from ai_platform.shared.infra.persistence.persistence_infra import (
    open_persistence_infra,
)
from ai_platform.shared.infra.runtime.lifecycle import Workload


@asynccontextmanager
async def open_worker_composition(
    settings: WorkerSettings,
) -> AsyncGenerator[Sequence[Workload]]:
    """Yield the worker's workloads; close every connection on exit."""
    openai = None if settings.ai_fake_model else settings.openai()
    async with (
        open_persistence_infra(settings) as persistence,
        open_grpc_infra(settings) as grpc,
        open_integration_messaging_infra(settings, persistence) as messaging,
    ):
        consumers = create_ai_platform_consumers(
            persistence=persistence,
            grpc=grpc,
            codec=messaging.codec,
            openai=openai,
        )
        yield [
            *[await messaging.subscribe(consumer) for consumer in consumers],
            await messaging.relay_outbox(),
        ]
