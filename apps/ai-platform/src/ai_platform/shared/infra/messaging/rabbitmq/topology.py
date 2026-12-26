from dataclasses import dataclass

import aio_pika
from aio_pika.abc import AbstractChannel, AbstractExchange, AbstractQueue

INTEGRATION_EXCHANGE = "logistics.integration"
DEAD_LETTER_EXCHANGE = "logistics.integration.dlx"


@dataclass(frozen=True, slots=True)
class Subscription:
    """A durable queue bound to one integration event type.

    Retries wait in `<queue>.retry` until their TTL expires and then return to
    the queue. Rejected messages are dead-lettered to `<queue>.dead`.
    """

    queue: str
    event_type: str

    @property
    def retry_queue(self) -> str:
        return f"{self.queue}.retry"

    @property
    def dead_queue(self) -> str:
        return f"{self.queue}.dead"

    @property
    def dead_letter_key(self) -> str:
        return f"queue.{self.queue}"


async def declare_integration_exchange(channel: AbstractChannel) -> AbstractExchange:
    return await channel.declare_exchange(
        INTEGRATION_EXCHANGE, aio_pika.ExchangeType.TOPIC, durable=True
    )


async def declare_subscription(
    channel: AbstractChannel, subscription: Subscription
) -> AbstractQueue:
    integration = await declare_integration_exchange(channel)
    dead_letter = await channel.declare_exchange(
        DEAD_LETTER_EXCHANGE, aio_pika.ExchangeType.TOPIC, durable=True
    )
    queue = await channel.declare_queue(
        subscription.queue,
        durable=True,
        arguments={
            "x-dead-letter-exchange": DEAD_LETTER_EXCHANGE,
            "x-dead-letter-routing-key": subscription.dead_letter_key,
        },
    )
    await queue.bind(integration, subscription.event_type)
    await channel.declare_queue(
        subscription.retry_queue,
        durable=True,
        arguments={
            "x-dead-letter-exchange": "",
            "x-dead-letter-routing-key": subscription.queue,
        },
    )
    dead_queue = await channel.declare_queue(subscription.dead_queue, durable=True)
    await dead_queue.bind(dead_letter, subscription.dead_letter_key)
    return queue
