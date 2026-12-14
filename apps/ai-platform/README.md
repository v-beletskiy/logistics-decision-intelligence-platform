# AI Platform

Python service for AI-powered operational assistance.

## Local development

Install [uv](https://docs.astral.sh/uv/getting-started/installation/). The
project uses Python 3.13. Run the commands below from `apps/ai-platform`.

Run the check that matches what you changed.

```sh
uv run --locked ruff check
uv run --locked ruff format --check
```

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
`apps/ai-platform`. The app uses the local
Python Protobuf compiler to compile `packages/grpc-contracts/proto` into
`build/grpc/`. Run generation after a fresh checkout or a contract change.
`uv build` packages the Python source separately.

## Package structure

`src/ai_platform/` is the installed Python package. As capabilities are
implemented, put each one under `modules/`. Its `app/` owns use cases and
application ports, `domain/` owns business rules, and `infra/` owns
adapters for gRPC, RabbitMQ, LangChain, and persistence. Dependencies point
inward from infrastructure to application and domain. Process wiring belongs
in `composition/`.
