import pytest
from pydantic import ValidationError

from ai_platform.shared.infra.config.settings import (
    ProcessRole,
    ProcessSettings,
    WorkerSettings,
)

REQUIRED = {
    "DATABASE_URL": "postgresql://ai@localhost/ai",
    "RABBITMQ_URL": "amqp://localhost",
    "CORE_GRPC_TARGET": "core:50051",
    "CORE_SERVICE_TOKEN_URL": "https://core/api/v1/auth/service-tokens",
    "AI_SERVICE_CLIENT_SECRET": "s" * 32,
}


@pytest.fixture(autouse=True)
def environment(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("OPENAI_MODEL", "OPENAI_API_KEY", "AI_ALLOW_INSECURE_CORE"):
        monkeypatch.delenv(name, raising=False)
    for name, value in REQUIRED.items():
        monkeypatch.setenv(name, value)


def test_reads_settings_from_the_environment() -> None:
    settings = WorkerSettings.from_environment()

    assert settings.core_grpc_target == "core:50051"
    assert settings.ai_allow_insecure_core is False
    assert "s" * 32 not in repr(settings)


def test_requires_https_for_the_token_url_unless_insecure_core_is_allowed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("CORE_SERVICE_TOKEN_URL", "http://core/token")
    with pytest.raises(ValidationError, match="HTTPS"):
        WorkerSettings.from_environment()

    monkeypatch.setenv("AI_ALLOW_INSECURE_CORE", "true")
    assert (
        WorkerSettings.from_environment().core_service_token_url == "http://core/token"
    )


def test_requires_model_settings_only_when_the_model_is_used(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("OPENAI_API_KEY", "")
    with pytest.raises(ValueError, match="OPENAI_MODEL"):
        WorkerSettings.from_environment().openai()

    monkeypatch.setenv("OPENAI_MODEL", "gpt-test")
    monkeypatch.setenv("OPENAI_API_KEY", "sk-test")
    assert WorkerSettings.from_environment().openai().model == "gpt-test"


def test_requires_a_supported_process_role(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("PROCESS_ROLE", "worker")
    assert ProcessSettings.from_environment().process_role is ProcessRole.WORKER

    monkeypatch.setenv("PROCESS_ROLE", "scheduler")
    with pytest.raises(ValidationError, match="process_role"):
        ProcessSettings.from_environment()

    monkeypatch.delenv("PROCESS_ROLE")
    with pytest.raises(ValidationError, match="process_role"):
        ProcessSettings.from_environment()
