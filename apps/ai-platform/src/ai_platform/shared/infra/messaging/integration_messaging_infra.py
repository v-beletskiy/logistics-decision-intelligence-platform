from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from functools import partial
from typing import Protocol

import aio_pika
from aio_pika.abc import AbstractConnection, AbstractIncomingMessage

from ai_platform.shared.infra.config.settings import WorkerSettings
from ai_platform.shared.infra.messaging.cloudevents import CloudEventCodec
from ai_platform.shared.infra.messaging.inbound.retrying_consumer import (
    LogFields,
    RetryingConsumer,
)
from ai_platform.shared.infra.messaging.outbound.outbox import PostgresOutboxReader
from ai_platform.shared.infra.messaging.outbound.outbox_relay import (
    OutboxRelay,
    PendingOutbox,
)
from ai_platform.shared.infra.messaging.rabbitmq.topology import (
    Subscription,
    declare_integration_exchange,
    declare_subscription,
)
from ai_platform.shared.infra.persistence.persistence_infra import PersistenceInfra
from ai_platform.shared.infra.runtime.lifecycle import Workload

EVENT_SOURCE = "urn:logistics-decision-intelligence:ai-platform"
BROKER_CONNECT_TIMEOUT_SECONDS = 5


class IntegrationEventConsumer(Protocol):
    """A module's inbound adapter for one subscription."""

    @property
    def subscription(self) -> Subscription: ...

    async def handle(self, message: AbstractIncomingMessage, log: LogFields) -> bool:
        """Process one message; return False when it was already processed."""
        ...

    async def give_up(self, message: AbstractIncomingMessage) -> None:
        """Report that a message will not be processed."""
        ...


class IntegrationMessagingInfra:
    """Turns consumers and the outbox into workloads on one broker connection."""

    def __init__(
        self, broker: AbstractConnection, codec: CloudEventCodec, outbox: PendingOutbox
    ) -> None:
        self._broker = broker
        self._outbox = outbox
        self.codec = codec

    async def subscribe(self, consumer: IntegrationEventConsumer) -> Workload:
        """Declare the consumer's queues and return the loop that serves them."""
        subscriber = await self._broker.channel(publisher_confirms=False)
        await subscriber.set_qos(prefetch_count=1)
        retry_publisher = await self._broker.channel(on_return_raises=True)
        queue = await declare_subscription(subscriber, consumer.subscription)
        retrying_consumer = RetryingConsumer(
            consumer.subscription,
            consumer.handle,
            retry_publisher.default_exchange,
            consumer.give_up,
        )
        return partial(retrying_consumer.run, queue)

    async def relay_outbox(self) -> Workload:
        publisher = await self._broker.channel(on_return_raises=True)
        exchange = await declare_integration_exchange(publisher)
        return OutboxRelay(self._outbox, exchange).run


@asynccontextmanager
async def open_integration_messaging_infra(
    settings: WorkerSettings, persistence: PersistenceInfra
) -> AsyncGenerator[IntegrationMessagingInfra]:
    codec = CloudEventCodec(settings.ai_contract_schema_dir, EVENT_SOURCE)
    async with await aio_pika.connect_robust(
        settings.rabbitmq_url.get_secret_value(),
        timeout=BROKER_CONNECT_TIMEOUT_SECONDS,
    ) as broker:
        yield IntegrationMessagingInfra(
            broker, codec, PostgresOutboxReader(persistence.pool)
        )
