from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path
from typing import Self
from urllib.parse import urlsplit

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class ProcessRole(StrEnum):
    """Processes this image can run. An API role joins with its first endpoint."""

    WORKER = "worker"


class EnvironmentSettings(BaseSettings):
    model_config = SettingsConfigDict(frozen=True, env_ignore_empty=True)

    @classmethod
    def from_environment(cls) -> Self:
        """Read every field from its environment variable and validate it."""
        # Type checkers without the pydantic plugin reject `cls()` for its
        # missing arguments; validating an empty input loads the same values.
        return cls.model_validate({})


class ProcessSettings(EnvironmentSettings):
    process_role: ProcessRole


class DatabaseSettings(EnvironmentSettings):
    """Settings for processes that only need the AI database."""

    database_url: SecretStr
    ai_migration_dir: Path = Path("db/migrations")


@dataclass(frozen=True, slots=True)
class OpenAISettings:
    model: str
    api_key: SecretStr


class WorkerSettings(DatabaseSettings):
    rabbitmq_url: SecretStr
    core_grpc_target: str
    core_service_token_url: str
    core_grpc_ca_path: Path | None = None
    ai_service_client_secret: SecretStr
    ai_allow_insecure_core: bool = False
    ai_contract_schema_dir: Path = Path(
        "../../packages/integration-event-contracts/schemas"
    )
    # Analyze with fixed output instead of OpenAI, for smoke tests.
    ai_fake_model: bool = False
    openai_model: str | None = None
    openai_api_key: SecretStr | None = None

    @model_validator(mode="after")
    def _require_secure_token_url(self) -> Self:
        allowed = {"https", "http"} if self.ai_allow_insecure_core else {"https"}
        if urlsplit(self.core_service_token_url).scheme not in allowed:
            message = "CORE_SERVICE_TOKEN_URL must use HTTPS."
            raise ValueError(message)
        return self

    def openai(self) -> OpenAISettings:
        if not self.openai_model or not self.openai_api_key:
            message = "OPENAI_MODEL and OPENAI_API_KEY must be configured."
            raise ValueError(message)
        return OpenAISettings(self.openai_model, self.openai_api_key)
