## Documentation

The project documentation is organized into multiple areas:

- [Vision](docs/vision.md) and [capability map](docs/capability-map.md)
- [Architecture Decision Records](docs/architecture/adrs/)
- [C4 architecture](docs/architecture/c4/) maintained in LikeC4
- [Domain design](docs/domain/) covering strategic and tactical models

### Ticket-to-implementation workflow

Use `/shape` to agree on a ticket and `/implement` to deliver the approved brief.
See the [Pi workflow guide](.pi/README.md) for command examples, clarification limits, and a setup test.

### C4 Diagrams

The architecture is maintained using LikeC4.

After modifying any `.c4` files, regenerate the rendered diagrams:

```bash
pnpm c4:export
```

Commit both the `.c4` sources and the generated diagrams.

### Domain Documentation

DDD diagrams are maintained as `.excalidraw` files. Can preview and edit via Excalidraw IDE extensions.

After modifying an Excalidraw diagram, export it as an **SVG** with the **same filename** and save it alongside the source file. This allows the diagrams to be previewed directly on GitHub while keeping the editable Excalidraw source under version control.

Example:

```text
context-map.excalidraw
context-map.svg
```

Commit both the `.excalidraw` source and the exported `.svg`.

## Local Development

Development is container-first. Docker Compose starts Core Platform, AI
Platform, their local PostgreSQL databases, and shared RabbitMQ. 

Prerequisites are Docker Desktop and Docker Compose. Create these files from the adjacent
`.env.example` templates.

- `infrastructure/development/.env` supplies Compose interpolation values,
  including host ports, database initialization settings, and broker credentials.
- `apps/core-platform/.env` supplies Core platform runtime settings such as the database
  pool size, broker retry policy, and local JWT signing keys.
- `apps/ai-platform/.env` supplies AI platform runtime settings such as the OpenAI model
  and API key.

Core Platform starts one role per process through `PROCESS_ROLE`: `api` serves
HTTP/gRPC transports and `worker` runs background consumers.

Route optimization needs a road map. Prepare it once:

```bash
pnpm docker:map:prepare
```

This downloads about 1.7 GB from [Geofabrik](https://download.geofabrik.de/europe/france.html)
and covers the regions of the demo data: northern France, from Lille to Dijon and
from Le Havre to Troyes. Routes elsewhere get wrong distances. To cover other
regions, change the list in
[prepare-map.sh](infrastructure/development/osrm/prepare-map.sh).

Configure [local authentication](#local-authentication) and the [AI worker](apps/ai-platform/README.md#recommendation-analysis-worker), then start both applications:

```bash
pnpm docker:up
```

After changing a Protobuf contract, regenerate the bindings for all apps from
the repository root:

```bash
pnpm grpc:generate
```

Commit the contract and Core Platform's generated TypeScript bindings together.
AI Platform's Python bindings are local build output. Install uv before running
generation for AI Platform.

Compose waits for both PostgreSQL services to become healthy, runs each
application's migrations, then starts the application processes.

Compose Watch synchronizes Core source changes and restarts its processes.
It rebuilds the AI worker when its source, dependencies, or shared contracts
change. After editing an app's `.env`, recreate its container so Docker
reloads `env_file`.

`JSON_SCHEMA_BASE_URI` is the stable HTTPS namespace for JSON Schema identities. Use
an organization-owned domain in deployed environments and keep the value stable
across environments once contracts are published.

The [Web App](apps/web-app/README.md) runs outside Compose. After `pnpm install`,
start it with `pnpm web-app:dev`.

### Local authentication

Core Platform signs short-lived access tokens with ES256. Generate a local key
pair outside the repository, encode the PEM files as single-line base64 values,
and set `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY` in
`apps/core-platform/.env`. Never commit private keys.

```bash
openssl ecparam -name prime256v1 -genkey -noout \
  | openssl pkcs8 -topk8 -nocrypt -out /tmp/ldi-jwt-private.pem
openssl pkey -in /tmp/ldi-jwt-private.pem -pubout \
  -out /tmp/ldi-jwt-public.pem
base64 < /tmp/ldi-jwt-private.pem | tr -d '\n'
base64 < /tmp/ldi-jwt-public.pem | tr -d '\n'
```

After migrations complete, provision the first tenant administrator through the
CLI. The password is passed through the environment rather than process
arguments:

```bash
INITIAL_ADMIN_PASSWORD='use-a-local-secret-manager' \
  pnpm docker:admin:provision:core-platform -- \
  --tenant-id 00000000-0000-4000-8000-000000000010 \
  --email admin@example.com
```

Local login is `POST /api/v1/auth/tokens`. There is no public registration
endpoint. For a tenant with sample data and no account, set
`DEMO_TENANTS_ENABLED=true` in `apps/core-platform/.env` and use "Try the demo" in
the Web App.

Stop the stack without deleting development data:

```bash
pnpm docker:down
```

Apply pending migrations for the application you changed.

```bash
pnpm docker:db:migrate:core-platform
pnpm docker:db:migrate:ai-platform
```

Build each production image independently:

```bash
pnpm docker:build:core-platform
pnpm docker:build:ai-platform
```

After changing repository SQL, first start the development stack so PostgreSQL
and migrations are ready, then generate bindings:

```bash
pnpm docker:up
pnpm docker:db:codegen:core-platform
```

`docker:db:codegen:core-platform` runs pgTyped in a temporary Core Platform container and
writes the generated `*.queries.ts` files to your local checkout. Review and
commit both the source `.sql` and generated `.queries.ts` files.

### Platform smoke test

With Docker running, run this from the repository root:

```bash
pnpm smoke
```

The runner starts an isolated Compose project with both applications, their
databases, RabbitMQ, OSRM, and VROOM. It provisions the test admin and
executes verification tests. The runner removes the smoke project
afterward. Run fast service checks separately with `pnpm test` or the test
command in the corresponding app.

To see the data behind each step, run `pnpm smoke --verbose`. It prints each new
route's stops, optimization, and recommendation, and the first recommendation's
AI analysis request and result. The analysis comes from a fake model, so it shows
the data flow rather than the quality of real answers.

The OSRM image builds its graph from a pinned
[Monaco road dataset](https://download.geofabrik.de/europe/monaco/). The first
build needs internet access to download the map, dependencies, and container
images.

## Production

The production docker image contains the application and migration runner, but no
database or broker. Run migrations as a deployment/release job before starting
the application against managed infrastructure.
