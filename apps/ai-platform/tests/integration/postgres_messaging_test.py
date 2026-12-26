"""Inbox, outbox, and migrations against a real PostgreSQL database.

Set AI_TEST_DATABASE_URL to an empty AI database to run these tests.
"""

import asyncio
import os
from collections.abc import AsyncIterator
from pathlib import Path

import psycopg
import pytest
from psycopg_pool import AsyncConnectionPool
from support.builders import (
    EVENT_SOURCE,
    REQUEST_EVENT_ID,
    SCHEMA_ROOT,
    a_context,
    a_request,
    an_analysis,
)
from support.fakes import StubAnalyzer, StubContextReader

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.commands.analyze_recommendation.analyze_recommendation_handler import (
    AnalyzeRecommendationHandler,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.infra.messaging.contracts import (
    RecommendationAnalysisContracts,
)
from ai_platform.shared.infra.messaging.cloudevents import CloudEventCodec
from ai_platform.shared.infra.messaging.inbound.inbox import PostgresInbox
from ai_platform.shared.infra.messaging.outbound.outbox import (
    OutboxMessage,
    PostgresOutbox,
    PostgresOutboxReader,
)
from ai_platform.shared.infra.persistence.database import (
    Connection,
    PostgresTrxManager,
    create_pool,
)
from ai_platform.shared.infra.persistence.migrations import (
    apply_migrations,
    load_migrations,
)

pytestmark = pytest.mark.database
MIGRATIONS = Path(__file__).resolve().parents[2] / "db" / "migrations"


@pytest.fixture
async def dsn() -> str:
    dsn = os.getenv("AI_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Set AI_TEST_DATABASE_URL to an empty AI database.")
    await apply_migrations(dsn, load_migrations(MIGRATIONS))
    async with await psycopg.AsyncConnection.connect(dsn) as connection:
        await connection.execute("TRUNCATE integration_inbox, integration_outbox")
    return dsn


@pytest.fixture
async def pool(dsn: str) -> AsyncIterator[AsyncConnectionPool[Connection]]:
    async with create_pool(dsn) as pool:
        yield pool


async def test_migrations_apply_once(dsn: str) -> None:
    assert await apply_migrations(dsn, load_migrations(MIGRATIONS)) == []


async def test_concurrent_deliveries_publish_one_completion_and_recover(
    pool: AsyncConnectionPool[Connection],
) -> None:
    contracts = RecommendationAnalysisContracts(
        CloudEventCodec(SCHEMA_ROOT, EVENT_SOURCE)
    )
    handler = AnalyzeRecommendationHandler(
        inbox=PostgresInbox(pool, "ai-platform.test.v1"),
        context_reader=StubContextReader(a_context()),
        analyzer=StubAnalyzer(an_analysis()),
        trx_manager=PostgresTrxManager(pool),
        outbox=PostgresOutbox(contracts.encode),
    )

    completed = await asyncio.gather(
        handler.execute(a_request()), handler.execute(a_request())
    )
    assert sorted(completed) == [False, True]

    reader = PostgresOutboxReader(pool)

    async def broker_unavailable(message: OutboxMessage) -> None:
        text = "Publisher confirmation did not arrive"
        raise TimeoutError(text)

    with pytest.raises(TimeoutError):
        await reader.publish_next(broker_unavailable)
    assert await reader.pending_count() == 1

    published: list[OutboxMessage] = []

    async def broker_confirms(message: OutboxMessage) -> None:
        published.append(message)

    assert await reader.publish_next(broker_confirms)
    assert not await reader.publish_next(broker_confirms)
    assert published[0].envelope["data"]["requestEventId"] == REQUEST_EVENT_ID
    assert await reader.pending_count() == 0
