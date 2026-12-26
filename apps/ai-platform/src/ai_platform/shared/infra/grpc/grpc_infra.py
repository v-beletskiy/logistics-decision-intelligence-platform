from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from dataclasses import dataclass

import grpc
import httpx

from ai_platform.shared.infra.config.settings import WorkerSettings
from ai_platform.shared.infra.grpc.channel import create_core_channel
from ai_platform.shared.infra.grpc.service_token_client import ServiceTokenClient

HTTP_TIMEOUT_SECONDS = 5


@dataclass(frozen=True, slots=True)
class GrpcInfra:
    """The channel to Core and the service tokens that authenticate its calls."""

    core_channel: grpc.aio.Channel
    core_tokens: ServiceTokenClient


@asynccontextmanager
async def open_grpc_infra(settings: WorkerSettings) -> AsyncGenerator[GrpcInfra]:
    async with (
        create_core_channel(
            settings.core_grpc_target,
            insecure=settings.ai_allow_insecure_core,
            ca_path=settings.core_grpc_ca_path,
        ) as core_channel,
        httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as http,
    ):
        yield GrpcInfra(
            core_channel,
            ServiceTokenClient(
                http,
                settings.core_service_token_url,
                settings.ai_service_client_secret.get_secret_value(),
            ),
        )
