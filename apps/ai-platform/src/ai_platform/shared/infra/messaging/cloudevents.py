import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

from jsonschema import Draft7Validator, FormatChecker, ValidationError

from ai_platform.shared.app.errors import RejectedRequestError

CONTENT_TYPE = "application/cloudevents+json"
MAX_EVENT_BYTES = 1_048_576
ENVELOPE_SCHEMA = "envelope/v1.schema.json"

type CloudEvent = dict[str, Any]


class InvalidIntegrationEventError(RejectedRequestError):
    """An event does not meet its published contract."""


class ContractSchema:
    """A JSON Schema from `packages/integration-event-contracts`."""

    def __init__(self, path: Path) -> None:
        self.schema: dict[str, Any] = json.loads(path.read_text())
        Draft7Validator.check_schema(self.schema)
        self._validator = Draft7Validator(self.schema, format_checker=FormatChecker())

    @property
    def event_type(self) -> str:
        return str(self.schema["x-event-type"])

    @property
    def schema_id(self) -> str:
        return str(self.schema["$id"])

    def validate(self, instance: object) -> None:
        self._validator.validate(instance)


class CloudEventCodec:
    """Encodes and decodes CloudEvents envelopes against the shared contracts."""

    def __init__(self, schema_root: Path, source: str) -> None:
        self.schema_root = schema_root
        self._envelope = ContractSchema(schema_root / ENVELOPE_SCHEMA)
        self._source = source

    def contract(self, relative_path: str) -> ContractSchema:
        return ContractSchema(self.schema_root / relative_path)

    def decode(
        self, body: bytes, content_type: str | None, contract: ContractSchema
    ) -> CloudEvent:
        try:
            if len(body) > MAX_EVENT_BYTES or content_type != CONTENT_TYPE:
                message = "Invalid integration event content metadata."
                raise InvalidIntegrationEventError(message)
            event: CloudEvent = json.loads(body)
            self._envelope.validate(event)
            if (
                event["type"] != contract.event_type
                or event["dataschema"] != contract.schema_id
            ):
                message = "Unexpected integration event contract."
                raise InvalidIntegrationEventError(message)
            contract.validate(event["data"])
        except (ValueError, ValidationError, RecursionError) as error:
            message = "Invalid integration event."
            raise InvalidIntegrationEventError(message) from error
        return event

    def encode(
        self,
        contract: ContractSchema,
        *,
        tenant_id: str,
        subject: str,
        data: dict[str, Any],
    ) -> CloudEvent:
        event: CloudEvent = {
            "specversion": "1.0",
            "id": str(uuid4()),
            "source": self._source,
            "type": contract.event_type,
            "subject": subject,
            "time": datetime.now(UTC).isoformat(),
            "dataschema": contract.schema_id,
            "tenantid": tenant_id,
            "data": data,
        }
        try:
            self._envelope.validate(event)
            contract.validate(data)
        except ValidationError as error:
            message = f"Event does not meet the {contract.event_type} contract."
            raise InvalidIntegrationEventError(message) from error
        if len(json.dumps(event).encode()) > MAX_EVENT_BYTES:
            message = f"{contract.event_type} event is too large."
            raise InvalidIntegrationEventError(message)
        return event
