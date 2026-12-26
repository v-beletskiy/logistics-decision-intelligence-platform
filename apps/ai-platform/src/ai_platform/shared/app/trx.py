from contextlib import AbstractAsyncContextManager
from typing import Protocol


class Trx(Protocol):
    """An open unit of work. Adapters that take part in it receive it explicitly."""


class TrxManager(Protocol):
    def begin(self) -> AbstractAsyncContextManager[Trx]:
        """Commit when the block exits normally and roll back when it raises."""
        ...
