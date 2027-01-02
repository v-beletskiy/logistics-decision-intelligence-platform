import logging
from collections.abc import Awaitable, Callable

import aio_pika
from aio_pika.abc import AbstractExchange, AbstractIncomingMessage, AbstractQueue
from aio_pika.exceptions import AMQPException

from ai_platform.shared.app.errors import RejectedRequestError, TransientFailureError
from ai_platform.shared.domain.errors import DomainError
from ai_platform.shared.infra.messaging.rabbitmq.topology import Subscription

LOGGER = logging.getLogger(__name__)
RETRY_HEADER = "x-ai-delivery-attempt"
DEFAULT_MAX_ATTEMPTS = 5

type LogFields = dict[str, object]
type MessageHandler = Callable[[AbstractIncomingMessage, LogFields], Awaitable[bool]]
"""Processes one message, adds fields to the log, and returns False for duplicates."""
type GiveUpHandler = Callable[[AbstractIncomingMessage], Awaitable[None]]
"""Reports a message that will not be processed before it is dead-lettered."""


class RetryingConsumer:
    """Acknowledges, retries with exponential backoff, or dead-letters messages.

    Deterministic failures (rejected requests and domain errors) are
    dead-lettered at once. Transient failures and unexpected errors are retried
    until `max_attempts`, then dead-lettered, so one message that triggers a bug
    cannot stop the process. `give_up` runs before a message is dead-lettered. If
    it fails temporarily, the message stays in the retry cycle, so that nobody
    waits for an outcome that was never reported.
    """

    def __init__(
        self,
        subscription: Subscription,
        handler: MessageHandler,
        retry_exchange: AbstractExchange,
        give_up: GiveUpHandler,
        max_attempts: int = DEFAULT_MAX_ATTEMPTS,
    ) -> None:
        self._subscription = subscription
        self._handler = handler
        self._retry_exchange = retry_exchange
        self._give_up = give_up
        self._max_attempts = max_attempts

    async def run(self, queue: AbstractQueue) -> None:
        """Consume the queue one message at a time until cancelled."""
        async with queue.iterator() as messages:
            async for message in messages:
                await self.consume(message)

    async def consume(self, message: AbstractIncomingMessage) -> None:
        log_fields: LogFields = {
            "queue": self._subscription.queue,
            "message_id": message.message_id,
        }
        try:
            processed = await self._handler(message, log_fields)
        except (RejectedRequestError, DomainError) as error:
            code = getattr(error, "code", None)
            LOGGER.warning(
                "integration_event_rejected",
                extra={**log_fields, "reason": str(error), "error_code": code},
            )
            await self._dead_letter(message, log_fields)
        except TransientFailureError as error:
            await self._retry(message, {**log_fields, "reason": str(error)})
        except Exception as error:
            LOGGER.exception("integration_event_failed_unexpectedly", extra=log_fields)
            await self._retry(message, {**log_fields, "reason": type(error).__name__})
        else:
            await message.ack()
            LOGGER.info(
                "integration_event_processed"
                if processed
                else "integration_event_duplicate",
                extra=log_fields,
            )

    async def _retry(
        self, message: AbstractIncomingMessage, log_fields: LogFields
    ) -> None:
        attempt = message.headers.get(RETRY_HEADER, 1)
        if type(attempt) is not int or not 1 <= attempt < self._max_attempts:
            LOGGER.warning("integration_event_attempts_exhausted", extra=log_fields)
            await self._dead_letter(message, log_fields)
            return
        await self._republish(message, attempt + 1, log_fields)

    async def _dead_letter(
        self, message: AbstractIncomingMessage, log_fields: LogFields
    ) -> None:
        try:
            await self._give_up(message)
        except TransientFailureError as error:
            await self._republish(
                message, self._max_attempts, {**log_fields, "reason": str(error)}
            )
            return
        except (RejectedRequestError, DomainError):
            LOGGER.warning("integration_event_failure_not_reported", extra=log_fields)
        except Exception:
            LOGGER.exception("integration_event_failure_not_reported", extra=log_fields)
        await message.reject(requeue=False)

    async def _republish(
        self, message: AbstractIncomingMessage, attempt: int, log_fields: LogFields
    ) -> None:
        """Deliver the message again as `attempt`, after an exponential delay."""
        try:
            await self._retry_exchange.publish(
                aio_pika.Message(
                    body=message.body,
                    content_type=message.content_type,
                    content_encoding=message.content_encoding,
                    delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                    message_id=message.message_id,
                    correlation_id=message.correlation_id,
                    headers={**message.headers, RETRY_HEADER: attempt},
                    expiration=2 ** (attempt - 2),
                ),
                routing_key=self._subscription.retry_queue,
                mandatory=True,
                timeout=5,
            )
        except (AMQPException, TimeoutError, OSError):
            LOGGER.warning("integration_event_retry_publish_failed", extra=log_fields)
            await message.nack(requeue=True)
            return
        await message.ack()
        LOGGER.warning(
            "integration_event_retried",
            extra={**log_fields, "delivery_attempt": attempt},
        )
