# Engineering Guidelines

The Logistics Decision Intelligence Platform complements transportation, fleet management, and telematics systems. It ingests operational data and provides analytics, recommendations, and integration APIs. Core Platform is a modular monolith with explicit bounded contexts. Applications under `apps/` are independently deployable.

## Find the context for your task

Start with the affected application, bounded context, module, and entry point. Use the nearest implementation and tests to see how the relevant decisions are applied. Read the documents for the changes you are making and follow the applicable ADRs.

| Task | Read |
| --- | --- |
| Product intent or capability ownership | [Vision](docs/vision.md), [capability map](docs/capability-map.md) |
| System topology or bounded-context ownership | [C4 architecture](docs/architecture/c4/), [strategic context map](docs/domain/strategic-design/context-map.svg) |
| Core Platform module placement, dependencies, or public APIs | [Modular monolith ADR](docs/architecture/adrs/core-platform/0001-core-platform-as-modular-monolith.md), [structure and dependency ADR](docs/architecture/adrs/core-platform/0002-project-structure-and-dependency-rules.md) |
| Domain rules or an application use case | [Domain ADR](docs/architecture/adrs/global/0001-be-domain-layer.md), [Application ADR](docs/architecture/adrs/global/0002-be-application-layer.md), and the relevant aggregate, use case, or policy in [tactical design](docs/domain/tactical-design/) |
| Cross-context or cross-service changes | [Communication ADR](docs/architecture/adrs/global/0003-be-communication.md), [inter-context workflows](docs/domain/tactical-design/inter-context-workflows.md), and the producer's public contract |
| Shared business concepts | [Shared Kernel spec](docs/domain/tactical-design/shared-kernel.md) |
| Authorization, wiring, persistence, validation, testing, or error handling | The matching [global ADR](docs/architecture/adrs/global/) |
| Optimization job execution | [Optimization job ADR](docs/architecture/adrs/core-platform/0003-optimization-job-execution-concepts.md) and [optimization specs](docs/domain/tactical-design/decision-intelligence/optimization/) |
| Web App | [Web App ADRs](docs/architecture/adrs/web-app/) |
| Setup, checks, or generated sources | [README](README.md), root [package.json](package.json), [Turbo tasks](turbo.json), and the affected package's scripts |

## Architecture and ownership

- Keep the codebase aligned with Domain-Driven Design, Clean Architecture, and Hexagonal Architecture. Keep dependencies directed inward. Infrastructure implements Application or Domain ports, Application orchestrates use cases, and Domain owns business rules and invariants. Keep controllers thin and transport DTOs, frameworks, and databases out of Domain.
- Model business behavior with cohesive aggregates, entities, value objects, domain services, events, factories, and specifications as appropriate. Prefer immutable domain objects where practical, explicit interfaces, and composition over inheritance.
- Keep application imports within one deployable app. Use HTTP, gRPC, or asynchronous messaging between apps, with shared contracts in `packages/` where appropriate. Within Core Platform, use producer-owned public APIs for cross-context queries and typed application events. Keep each context's handlers and domain model private. Prefer event-driven communication and justify synchronous dependencies.
- Use `packages/` for generic reusable code and shared contracts. Keep bounded-context-specific implementations with their owner.
- Authenticate with JWT. Use shared Access Control for deny-by-default authorization. Roles grant permissions and policies evaluate contextual constraints. Validate external input and apply least privilege. Keep credentials out of source and commits.
- Validate request format at the transport, use-case preconditions in Application, and business rules in Domain. Handle technical failures in Infrastructure and preserve their classification. Limit retries to transient infrastructure failures.
- Use structured logs, request or correlation IDs, actionable error handling, and metrics where appropriate.

## Implement and verify

1. Identify the relevant ADRs, domain specs, ownership boundaries, and existing patterns before editing. Ask for clarification when a missing decision would change the architecture. Get explicit approval for major architectural changes or new abstractions that existing ADRs do not require.
2. Make incremental, task-scoped changes. Prefer simple types, cohesive code, and visible side effects. Keep unrelated refactoring out of the change.
3. Add automated tests for the behavior you change. Prefer domain unit tests and application component tests. Add infrastructure integration tests where appropriate. Follow the [testing ADR](docs/architecture/adrs/global/0008-be-testing-strategy.md) for broader coverage.
4. Run the checks applicable to the change. The root scripts provide `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. After a Protobuf change, run `pnpm grpc:generate` and commit the generated Core Platform bindings with the contract. Follow the [README](README.md) for database code generation and other setup.
5. Review the diff against the requirements and architectural boundaries. Report the checks that passed and anything still unverified.
