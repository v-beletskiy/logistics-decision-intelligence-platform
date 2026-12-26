from collections.abc import Callable

import httpx
import pytest

from ai_platform.shared.app.errors import RejectedRequestError, TransientFailureError
from ai_platform.shared.infra.grpc.service_token_client import (
    ServiceTokenClient,
)

TOKEN_URL = "https://core.test/api/v1/auth/service-tokens"


def a_client(
    respond: Callable[[httpx.Request], httpx.Response],
) -> tuple[ServiceTokenClient, list[httpx.Request]]:
    requests: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return respond(request)

    http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    return ServiceTokenClient(http, TOKEN_URL, "secret"), requests


async def test_requests_a_client_credentials_token_and_caches_it() -> None:
    client, requests = a_client(
        lambda _: httpx.Response(200, json={"access_token": "t1", "expires_in": 300})
    )

    assert await client.get() == "t1"
    assert await client.get() == "t1"

    assert len(requests) == 1
    assert requests[0].content == b"grant_type=client_credentials"
    assert requests[0].headers["authorization"].startswith("Basic ")


async def test_refreshes_tokens_that_expire_within_the_margin() -> None:
    client, requests = a_client(
        lambda _: httpx.Response(200, json={"access_token": "t", "expires_in": 10})
    )

    await client.get()
    await client.get()

    assert len(requests) == 2


@pytest.mark.parametrize("status", [429, 500, 503])
async def test_treats_unavailable_endpoints_as_transient(status: int) -> None:
    client, _ = a_client(lambda _: httpx.Response(status))

    with pytest.raises(TransientFailureError):
        await client.get()


async def test_treats_unreachable_endpoints_as_transient() -> None:
    def refuse(request: httpx.Request) -> httpx.Response:
        message = "refused"
        raise httpx.ConnectError(message, request=request)

    client, _ = a_client(refuse)

    with pytest.raises(TransientFailureError):
        await client.get()


@pytest.mark.parametrize("status", [400, 401, 403])
async def test_treats_rejected_credentials_as_deterministic(status: int) -> None:
    client, _ = a_client(lambda _: httpx.Response(status))

    with pytest.raises(RejectedRequestError):
        await client.get()


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"access_token": "", "expires_in": 300},
        {"access_token": "t", "expires_in": 0},
    ],
)
async def test_treats_malformed_token_responses_as_transient(payload: object) -> None:
    client, _ = a_client(lambda _: httpx.Response(200, json=payload))

    with pytest.raises(TransientFailureError):
        await client.get()
