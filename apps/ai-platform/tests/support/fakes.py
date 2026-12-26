"""In-memory implementations of application ports for component tests."""

from collections.abc import AsyncGenerator, Callable
from contextlib import asynccontextmanager

from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.app.models.analysis_context import (
    AnalysisContext,
)
from ai_platform.bounded_contexts.ai_platform.modules.recommendation_analysis.domain.recommendation_analysis import (
    RecommendationAnalysis,
)
from ai_platform.shared.app.messaging import IntegrationEvent
from ai_platform.shared.app.trx import Trx


class FakeTrx:
    def __init__(self) -> None:
        self.on_commit: list[Callable[[], None]] = []


class FakeTrxManager:
    """Applies staged writes only when the block exits without raising."""

    def __init__(self) -> None:
        self.commits = 0
        self.rollbacks = 0

    @asynccontextmanager
    async def begin(self) -> AsyncGenerator[Trx]:
        trx = FakeTrx()
        try:
            yield trx
        except BaseException:
            self.rollbacks += 1
            raise
        for apply in trx.on_commit:
            apply()
        self.commits += 1


def _staged(trx: Trx) -> list[Callable[[], None]]:
    assert isinstance(trx, FakeTrx)
    return trx.on_commit


class InMemoryInbox:
    def __init__(self, *processed: str) -> None:
        self.processed = set(processed)

    async def contains(self, event_id: str) -> bool:
        return event_id in self.processed

    async def record(self, trx: Trx, event_id: str) -> bool:
        if event_id in self.processed:
            return False
        _staged(trx).append(lambda: self.processed.add(event_id))
        return True


class RacingInbox(InMemoryInbox):
    """Another delivery of the same event commits between `contains` and `record`."""

    async def record(self, trx: Trx, event_id: str) -> bool:
        self.processed.add(event_id)
        return await super().record(trx, event_id)


class InMemoryOutbox:
    def __init__(self) -> None:
        self.events: list[IntegrationEvent] = []

    async def add(self, trx: Trx, event: IntegrationEvent) -> None:
        _staged(trx).append(lambda: self.events.append(event))


class StubContextReader:
    def __init__(self, context: AnalysisContext) -> None:
        self.context = context
        self.reads: list[tuple[str, str, str]] = []

    async def read(
        self, tenant_id: str, recommendation_id: str, route_id: str
    ) -> AnalysisContext:
        self.reads.append((tenant_id, recommendation_id, route_id))
        return self.context


class StubAnalyzer:
    def __init__(self, result: RecommendationAnalysis | Exception) -> None:
        self.result = result
        self.contexts: list[AnalysisContext] = []

    async def analyze(self, context: AnalysisContext) -> RecommendationAnalysis:
        self.contexts.append(context)
        if isinstance(self.result, Exception):
            raise self.result
        return self.result
