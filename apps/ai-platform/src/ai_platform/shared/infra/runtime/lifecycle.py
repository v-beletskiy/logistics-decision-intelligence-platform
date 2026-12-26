import asyncio
import signal
from collections.abc import Callable, Coroutine, Iterable
from typing import Any

type Workload = Callable[[], Coroutine[Any, Any, None]]
"""Starts one long-running loop of the process."""

STOP_SIGNALS = (signal.SIGTERM, signal.SIGINT)


async def run_until_stopped(
    *workloads: Coroutine[Any, Any, None],
    stop: asyncio.Event | None = None,
    signals: Iterable[signal.Signals] = STOP_SIGNALS,
) -> None:
    """Run workloads until one ends or fails, or a stop signal arrives.

    The remaining workloads are then cancelled and awaited, and a workload's
    failure is re-raised. `signals` set the `stop` event.
    """
    stop = stop or asyncio.Event()
    signals = tuple(signals)
    loop = asyncio.get_running_loop()
    for sig in signals:
        loop.add_signal_handler(sig, stop.set)
    tasks: set[asyncio.Task[Any]] = {
        asyncio.create_task(workload) for workload in workloads
    }
    tasks.add(asyncio.create_task(stop.wait()))
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        for sig in signals:
            loop.remove_signal_handler(sig)
