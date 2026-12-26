import asyncio
import os
import signal

import pytest

from ai_platform.shared.infra.runtime.lifecycle import run_until_stopped


class Workload:
    def __init__(self) -> None:
        self.started = asyncio.Event()
        self.cancelled = False

    async def run_forever(self) -> None:
        self.started.set()
        try:
            await asyncio.Event().wait()
        except asyncio.CancelledError:
            self.cancelled = True
            raise


async def test_cancels_workloads_when_stop_is_requested() -> None:
    stop = asyncio.Event()
    workload = Workload()

    async def request_stop() -> None:
        await workload.started.wait()
        stop.set()

    stopper = asyncio.create_task(request_stop())
    await run_until_stopped(workload.run_forever(), stop=stop, signals=())
    await stopper

    assert workload.cancelled


async def test_reraises_a_failed_workload_after_cancelling_the_others() -> None:
    survivor = Workload()

    async def fail() -> None:
        await survivor.started.wait()
        message = "broker connection lost"
        raise ConnectionError(message)

    with pytest.raises(ConnectionError, match="broker"):
        await run_until_stopped(survivor.run_forever(), fail(), signals=())

    assert survivor.cancelled


async def test_stops_on_sigterm() -> None:
    workload = Workload()

    async def send_sigterm() -> None:
        await workload.started.wait()
        os.kill(os.getpid(), signal.SIGTERM)

    sender = asyncio.create_task(send_sigterm())
    await run_until_stopped(workload.run_forever(), signals=(signal.SIGTERM,))
    await sender

    assert workload.cancelled
    # The handler is removed, so the default SIGTERM action is restored.
    assert signal.getsignal(signal.SIGTERM) is signal.SIG_DFL
