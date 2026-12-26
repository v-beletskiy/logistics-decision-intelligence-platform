FROM ghcr.io/astral-sh/uv:0.11.23 AS uv
FROM bufbuild/buf:1.72.0 AS buf

FROM python:3.13-slim AS grpc
COPY --from=buf /usr/local/bin/buf /usr/local/bin/buf
WORKDIR /workspace/apps/ai-platform
COPY packages/grpc-contracts/buf.yaml /workspace/packages/grpc-contracts/buf.yaml
COPY packages/grpc-contracts/proto /workspace/packages/grpc-contracts/proto
COPY apps/ai-platform/buf.gen.yaml ./
RUN buf generate ../../packages/grpc-contracts --template buf.gen.yaml

FROM python:3.13-slim AS build
COPY --from=uv /uv /usr/local/bin/uv
ENV UV_PYTHON_DOWNLOADS=never UV_LINK_MODE=copy UV_COMPILE_BYTECODE=1
WORKDIR /workspace/apps/ai-platform
COPY apps/ai-platform/pyproject.toml apps/ai-platform/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY apps/ai-platform/README.md ./
COPY apps/ai-platform/src ./src
RUN uv sync --locked --no-dev --no-editable

FROM python:3.13-slim
WORKDIR /workspace/apps/ai-platform
ENV PYTHONUNBUFFERED=1 PYTHONPATH=/workspace/apps/ai-platform/build/grpc
COPY --from=build /workspace/apps/ai-platform/.venv ./.venv
COPY --from=grpc /workspace/apps/ai-platform/build/grpc ./build/grpc
COPY apps/ai-platform/db/migrations ./db/migrations
COPY packages/integration-event-contracts/schemas /workspace/packages/integration-event-contracts/schemas
USER 65534:65534
ENTRYPOINT [".venv/bin/ai-platform"]
