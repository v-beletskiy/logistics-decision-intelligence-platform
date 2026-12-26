import asyncio
import json
import logging
from collections.abc import Awaitable, Callable
from typing import Protocol

import aio_pika
from aio_pika.abc import AbstractExchange
from aio_pika.exceptions import AMQPException

from ai_platform.shared.app.errors import TransientFailureError
from ai_platform.shared.infra.messaging.cloudevents import CONTENT_TYPE
from ai_platform.shared.infra.messaging.outbound.outbox import OutboxMessage

LOGGER = logging.getLogger(__name__)


class PendingOutbox(Protocol):
    async def publish_next(
        self, publish: Callable[[OutboxMessage], Awaitable[None]]
    ) -> bool: ...

    async def pending_count(self) -> int: ...


class OutboxRelay:
    """Publishes committed outbox rows with publisher confirms, oldest first."""

    def __init__(
        self,
        outbox: PendingOutbox,
        exchange: AbstractExchange,
        idle_delay: float = 1.0,
        report_interval: float = 30.0,
    ) -> None:
        self._outbox = outbox
        self._exchange = exchange
        self._idle_delay = idle_delay
        self._report_interval = report_interval

    async def publish(self, message: OutboxMessage) -> None:
        await self._exchange.publish(
            aio_pika.Message(
                body=json.dumps(message.envelope).encode(),
                content_type=CONTENT_TYPE,
                content_encoding="utf-8",
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                message_id=message.event_id,
            ),
            routing_key=message.envelope["type"],
            mandatory=True,
            timeout=5,
        )

    async def run(self) -> None:
        loop = asyncio.get_running_loop()
        report_after = loop.time() + self._report_interval
        while True:
            try:
                if loop.time() >= report_after:
                    report_after = loop.time() + self._report_interval
                    LOGGER.info(
                        "outbox_pending",
                        extra={"pending": await self._outbox.pending_count()},
                    )
                if await self._outbox.publish_next(self.publish):
                    continue
            except (TransientFailureError, AMQPException, TimeoutError, OSError):
                LOGGER.warning("outbox_publish_deferred", exc_info=True)
            await asyncio.sleep(self._idle_delay)
