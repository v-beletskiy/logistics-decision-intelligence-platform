import asyncio
import logging
from collections.abc import AsyncIterator
from types import TracebackType
from typing import Any, Self, cast
from unittest.mock import AsyncMock

import pytest
from aio_pika.abc import AbstractExchange, AbstractIncomingMessage, AbstractQueue
from aio_pika.exceptions import AMQPError

from ai_platform.shared.app.errors import RejectedRequestError, TransientFailureError
from ai_platform.shared.domain.errors import DomainError, DomainErrorCode
from ai_platform.shared.infra.messaging.inbound.retrying_consumer import (
    RETRY_HEADER,
    LogFields,
    RetryingConsumer,
)
from ai_platform.shared.infra.messaging.rabbitmq.topology import Subscription

SUBSCRIPTION = Subscription("ai-platform.test", "test.happened.v1")


class ErrorCode(DomainErrorCode):
    INVARIANT = "test.invariant"


class FakeMessage:
    def __init__(self, headers: dict[str, Any] | None = None) -> None:
        self.body = b"{}"
        self.headers = headers or {}
        self.content_type = "application/cloudevents+json"
        self.content_encoding = "utf-8"
        self.message_id = "message-1"
        self.correlation_id = "correlation-1"
        self.ack = AsyncMock()
        self.nack = AsyncMock()
        self.reject = AsyncMock()


def a_consumer(
    outcome: bool | Exception,
    exchange: AsyncMock | None = None,
    give_up: AsyncMock | None = None,
) -> tuple[RetryingConsumer, AsyncMock]:
    async def handler(message: AbstractIncomingMessage, log: LogFields) -> bool:
        log["event_id"] = "event-1"
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    retry_exchange = exchange or AsyncMock()
    consumer = RetryingConsumer(
        SUBSCRIPTION,
        handler,
        cast("AbstractExchange", retry_exchange),
        give_up or AsyncMock(),
        max_attempts=3,
    )
    return consumer, retry_exchange


async def consume(consumer: RetryingConsumer, message: FakeMessage) -> None:
    await consumer.consume(cast("AbstractIncomingMessage", message))


@pytest.mark.parametrize("processed", [True, False])
async def test_acknowledges_processed_and_duplicate_messages(processed: bool) -> None:
    consumer, _ = a_consumer(processed)
    message = FakeMessage()

    await consume(consumer, message)

    message.ack.assert_awaited_once()
    message.reject.assert_not_awaited()


@pytest.mark.parametrize(
    "error",
    [RejectedRequestError("bad"), DomainError("invariant", ErrorCode.INVARIANT)],
)
async def test_dead_letters_deterministic_failures_without_retrying(
    error: Exception,
) -> None:
    consumer, exchange = a_consumer(error)
    message = FakeMessage()

    await consume(consumer, message)

    message.reject.assert_awaited_once_with(requeue=False)
    exchange.publish.assert_not_awaited()


async def test_retries_transient_failures_with_exponential_backoff() -> None:
    consumer, exchange = a_consumer(TransientFailureError("down"))
    message = FakeMessage({RETRY_HEADER: 2})

    await consume(consumer, message)

    retry = exchange.publish.await_args
    assert retry.kwargs["routing_key"] == SUBSCRIPTION.retry_queue
    assert retry.args[0].headers[RETRY_HEADER] == 3
    assert retry.args[0].expiration == 2
    assert retry.args[0].correlation_id == "correlation-1"
    message.ack.assert_awaited_once()


@pytest.mark.parametrize("attempt", [3, 0, "2"])
async def test_dead_letters_when_attempts_are_exhausted_or_invalid(
    attempt: object,
) -> None:
    consumer, exchange = a_consumer(TransientFailureError("down"))
    message = FakeMessage({RETRY_HEADER: attempt})

    await consume(consumer, message)

    message.reject.assert_awaited_once_with(requeue=False)
    exchange.publish.assert_not_awaited()


async def test_logs_and_retries_unexpected_errors(
    caplog: pytest.LogCaptureFixture,
) -> None:
    consumer, exchange = a_consumer(KeyError("bug"))
    message = FakeMessage()

    with caplog.at_level(logging.ERROR):
        await consume(consumer, message)

    assert exchange.publish.await_args.args[0].headers[RETRY_HEADER] == 2
    message.ack.assert_awaited_once()
    assert caplog.records[0].message == "integration_event_failed_unexpectedly"
    assert caplog.records[0].exc_info is not None


async def test_dead_letters_unexpected_errors_after_the_last_attempt() -> None:
    consumer, exchange = a_consumer(KeyError("bug"))
    message = FakeMessage({RETRY_HEADER: 3})

    await consume(consumer, message)

    message.reject.assert_awaited_once_with(requeue=False)
    exchange.publish.assert_not_awaited()


@pytest.mark.parametrize(
    ("error", "attempt"),
    [(RejectedRequestError("bad"), 1), (TransientFailureError("down"), 3)],
)
async def test_reports_messages_before_dead_lettering_them(
    error: Exception, attempt: int
) -> None:
    message = FakeMessage({RETRY_HEADER: attempt})
    give_up = AsyncMock(
        side_effect=lambda _: message.reject.assert_not_awaited(),
    )
    consumer, _ = a_consumer(error, give_up=give_up)

    await consume(consumer, message)

    give_up.assert_awaited_once_with(message)
    message.reject.assert_awaited_once_with(requeue=False)


async def test_does_not_report_messages_that_will_be_retried() -> None:
    give_up = AsyncMock()
    consumer, _ = a_consumer(TransientFailureError("down"), give_up=give_up)

    await consume(consumer, FakeMessage({RETRY_HEADER: 2}))

    give_up.assert_not_awaited()


async def test_retries_when_the_failure_cannot_be_reported_yet() -> None:
    give_up = AsyncMock(side_effect=TransientFailureError("database down"))
    consumer, exchange = a_consumer(RejectedRequestError("bad"), give_up=give_up)
    message = FakeMessage()

    await consume(consumer, message)

    assert exchange.publish.await_args.args[0].headers[RETRY_HEADER] == 3
    message.ack.assert_awaited_once()
    message.reject.assert_not_awaited()


@pytest.mark.parametrize("error", [RejectedRequestError("bad"), KeyError("bug")])
async def test_dead_letters_messages_whose_failure_cannot_be_reported(
    error: Exception,
) -> None:
    consumer, exchange = a_consumer(
        RejectedRequestError("bad"), give_up=AsyncMock(side_effect=error)
    )
    message = FakeMessage()

    await consume(consumer, message)

    message.reject.assert_awaited_once_with(requeue=False)
    exchange.publish.assert_not_awaited()


async def test_leaves_the_message_unsettled_when_the_process_stops() -> None:
    async def handler(message: AbstractIncomingMessage, log: LogFields) -> bool:
        raise asyncio.CancelledError

    exchange = AsyncMock()
    message = FakeMessage()

    with pytest.raises(asyncio.CancelledError):
        await consume(
            RetryingConsumer(SUBSCRIPTION, handler, exchange, AsyncMock()), message
        )

    exchange.publish.assert_not_awaited()
    message.ack.assert_not_awaited()
    message.reject.assert_not_awaited()


async def test_requeues_when_the_retry_cannot_be_published() -> None:
    exchange = AsyncMock()
    exchange.publish.side_effect = AMQPError("broker unavailable")
    consumer, _ = a_consumer(TransientFailureError("down"), exchange)
    message = FakeMessage()

    await consume(consumer, message)

    message.nack.assert_awaited_once_with(requeue=True)
    message.ack.assert_not_awaited()


class FakeQueue:
    """Yields its messages through `iterator()` like an aio-pika queue."""

    def __init__(self, *messages: FakeMessage) -> None:
        self.messages = messages
        self.closed = False

    def iterator(self) -> Self:
        return self

    async def __aenter__(self) -> AsyncIterator[FakeMessage]:
        return self._iterate()

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        self.closed = True

    async def _iterate(self) -> AsyncIterator[FakeMessage]:
        for message in self.messages:
            yield message


async def test_consumes_queued_messages_in_order_and_closes_the_iterator() -> None:
    order: list[str] = []

    async def handler(message: AbstractIncomingMessage, log: LogFields) -> bool:
        order.append(str(message.message_id))
        return True

    first, second = FakeMessage(), FakeMessage()
    first.message_id, second.message_id = "first", "second"
    queue = FakeQueue(first, second)
    consumer = RetryingConsumer(SUBSCRIPTION, handler, AsyncMock(), AsyncMock())

    await consumer.run(cast("AbstractQueue", queue))

    assert order == ["first", "second"]
    first.ack.assert_awaited_once()
    second.ack.assert_awaited_once()
    assert queue.closed
