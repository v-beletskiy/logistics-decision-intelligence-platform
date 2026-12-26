import asyncio
import time

import httpx

from ai_platform.shared.app.errors import RejectedRequestError, TransientFailureError

SERVICE_CLIENT_ID = "ai-platform"
REFRESH_MARGIN_SECONDS = 30


class ServiceTokenClient:
    """Caches a Core service token from the OAuth client-credentials grant."""

    def __init__(
        self,
        client: httpx.AsyncClient,
        url: str,
        secret: str,
        client_id: str = SERVICE_CLIENT_ID,
    ) -> None:
        self._client = client
        self._url = url
        self._auth = (client_id, secret)
        self._lock = asyncio.Lock()
        self._token = ""
        self._refresh_at = 0.0

    async def get(self) -> str:
        async with self._lock:
            if time.monotonic() < self._refresh_at:
                return self._token
            token, ttl = await self._request_token()
            self._token = token
            self._refresh_at = time.monotonic() + max(0, ttl - REFRESH_MARGIN_SECONDS)
            return token

    async def _request_token(self) -> tuple[str, int]:
        try:
            response = await self._client.post(
                self._url,
                auth=self._auth,
                data={"grant_type": "client_credentials"},
            )
            response.raise_for_status()
        except httpx.RequestError as error:
            message = "Core token endpoint unreachable."
            raise TransientFailureError(message) from error
        except httpx.HTTPStatusError as error:
            status = error.response.status_code
            if status == 429 or status >= 500:
                message = "Core token endpoint unavailable."
                raise TransientFailureError(message) from error
            message = "Core service credentials rejected."
            raise RejectedRequestError(message) from error

        try:
            payload = response.json()
            token, ttl = payload["access_token"], payload["expires_in"]
        except (KeyError, TypeError, ValueError) as error:
            message = "Invalid token response from Core."
            raise TransientFailureError(message) from error
        if not isinstance(token, str) or not token or type(ttl) is not int or ttl <= 0:
            message = "Invalid token response from Core."
            raise TransientFailureError(message)
        return token, ttl
