# AI Platform

Python service for AI-powered operational assistance.

## Local development

Install [uv](https://docs.astral.sh/uv/getting-started/installation/). The
project uses Python 3.13. Run the commands below from `apps/ai-platform`.

Generate the [gRPC bindings](#grpc-bindings) first, then run the checks that
match what you changed. The root `pnpm lint`, `pnpm typecheck`, and `pnpm test`
run the same scripts through Turbo.

```sh
uv run --locked ruff check
uv run --locked ruff format --check
uv run --locked lint-imports
uv run --locked mypy src tests
uv run --locked pytest
```

`lint-imports` enforces the layer contracts in `pyproject.toml`. `mypy` runs in
strict mode.

Each `uv run --locked` command syncs the environment from `uv.lock` and
fails if the lockfile needs updating. Use `uv sync --locked` on its own to
set up the virtual environment for your editor. Use `uv build` when you need
to verify or create the package artifacts in `dist/`.

## gRPC bindings

After setting up the repository with `pnpm install`, generate bindings for all
apps from the repository root.

```sh
pnpm grpc:generate
```

To generate Python bindings alone, run the same command from
`apps/ai-platform`. Like Core Platform, the app runs `buf generate` on
`packages/grpc-contracts`. [`buf.gen.yaml`](buf.gen.yaml) writes messages,
services, and typed `.pyi` stubs for both into `build/grpc/`, and removes
bindings for deleted protos. Run generation after a fresh checkout or a
contract change. The container build runs the same template.

The plugins are remote Buf Schema Registry plugins, so generation needs
network access. Their versions are pinned in `buf.gen.yaml`. When you upgrade
`protobuf` or `grpcio` in `uv.lock`, update the matching plugin versions too.
The protobuf runtime refuses generated code newer than itself.

The bindings are top-level packages outside `src/`, so they are not part of
`uv build`. pytest and mypy add `build/grpc` to their search paths, and the
container sets `PYTHONPATH`. To run the service outside a container, set
`PYTHONPATH=build/grpc` and `PROCESS_ROLE=worker`.

## Package structure

The layout follows Core Platform's
[structure ADR](../../docs/architecture/adrs/core-platform/0002-project-structure-and-dependency-rules.md)
with Python naming: snake_case modules and `execute()` handlers. The service
has one bounded context, AI Platform.

```text
src/ai_platform/
├── main.py                  # process entrypoint; PROCESS_ROLE selects what runs
├── cli/                     # one-off commands, such as database_migrations
├── composition/             # one composition root per process role
├── shared/
│   ├── domain/              # DomainError, DomainErrorCode
│   ├── app/                 # trx, inbox/outbox ports, error classes
│   └── infra/               # config, observability, persistence, messaging, grpc, runtime
└── bounded_contexts/ai_platform/
    ├── composition/         # the context's consumers, for each process role
    └── modules/<capability>/
        ├── domain/          # value objects, invariants, error codes, errors
        ├── app/
        │   ├── commands/    # one folder per use case: command and handler
        │   ├── ports/       # one file per outbound capability
        │   ├── models/      # types shared by several ports or use cases
        │   ├── <capability>_errors.py
        │   └── <capability>_integration_events.py
        ├── infra/           # adapters by boundary: grpc/, llm/, messaging/
        └── composition/     # creates the module's handlers with their adapters
```

As in Core Platform, add `queries/`, `event_handlers/`, or `mappers/` to `app/`
when a module first needs one. A type used by a single port stays in that
port's file.

Startup follows the same chain as Core Platform:

| Core Platform | AI Platform |
| --- | --- |
| `main.ts` | `main.py` |
| `worker-composition.module.ts` | `composition/worker_composition.py` |
| `persistence-infra.module.ts`, `integration-messaging-infra.module.ts` | `persistence_infra.py`, `integration_messaging_infra.py`, `grpc_infra.py` |
| `decision-intelligence-worker.module.ts` | `ai_platform_worker.py` |
| `recommendation-worker.module.ts` | `recommendation_analysis_worker.py` |

There is no dependency injection container. Infrastructure that owns
connections is an async context manager, so it closes when the process stops.
Bounded contexts and modules are wired by plain functions.

`worker` is the only process role so far. To add an API, add `API` to
`ProcessRole`, a composition root, and a case in `main.py`.

Dependencies point inward: `composition -> infra -> app -> domain`. Domain and
application code do not import infrastructure or frameworks such as psycopg,
aio-pika, gRPC, httpx, LangChain, or pydantic. Shared code does not import
bounded contexts, and shared persistence does not import messaging.
`lint-imports` checks these rules.

Adapters translate technical failures into `RejectedRequestError` (never
retried) or `TransientFailureError` (retried with backoff). The RabbitMQ
consumer dead-letters rejected requests and domain errors, and retries
transient failures up to five attempts before dead-lettering. Unexpected errors
are logged with a traceback and retried under the same limit.

Tests mirror the [testing ADR](../../docs/architecture/adrs/global/0008-be-testing-strategy.md).
As in Core Platform, a test sits beside the file it covers: `lifecycle_test.py`
next to `lifecycle.py`, like Core's `.spec.ts`. Domain tests check business
rules, handler tests use the in-memory ports from `tests/support/`, and adapter
tests replace the external system. `tests/integration/` holds tests that need a
real one. The build leaves `*_test.py` out of the installed package.

## Recommendation analysis worker

Follow the [development setup](../../README.md#local-development) to create the
stack and app env files. Set `OPENAI_MODEL` and `OPENAI_API_KEY` in the AI app
env file. Generate a random secret of at least 32 characters and set
`AI_SERVICE_CLIENT_SECRET` to the same value in the AI and Core env files.
The local app examples enable insecure Core transport for the Compose network.
Start both applications from the repository root.

```sh
pnpm docker:up
```

Compose provisions a separate AI database, runs `ai-platform-migrate`, and starts
the worker after Core and RabbitMQ are ready. The worker consumes v1 analysis
requests and publishes v2 completions after committing the request and its
outbox record. Outside local Compose, set an HTTPS token URL and configure the
Core gRPC TLS certificate and key. Set `CORE_GRPC_CA_PATH` when the service
certificate is signed by a private CA.

`ai-platform-migrate` applies each file in `db/migrations/` once, records it
in `schema_migrations`, and takes an advisory lock so concurrent runs wait.
`AI_FAKE_MODEL=true` replaces OpenAI with a deterministic analyzer.

Run `pnpm smoke` from the root to exercise the two services, both databases,
and RabbitMQ with the deterministic analyzer. Tests marked `database` are
skipped unless `AI_TEST_DATABASE_URL` points at an empty AI database. Those
tests migrate it, then check migrations, concurrent completion, and outbox
recovery.
