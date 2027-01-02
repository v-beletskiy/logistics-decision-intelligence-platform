# ADR-0004 — Demo Tenants

## Context

Visitors should be able to try the complete product without an account. They need
realistic data, and nobody else may see or change it. A shared demo account does
not give them that. Prepared tenants would need a pool to maintain, although
creating one takes less than a second.

## Decision

### Access

`POST /demo-tenants` needs no authentication. It creates a tenant and returns an
access token for a visitor with the Dispatcher and Planner roles. The visitor has
no user account or password, so a lost or expired token cannot be renewed.

The endpoint answers `404` unless `DEMO_TENANTS_ENABLED=true`. The default is
`false`.

### Sample Data

Administration publishes `DemoTenantCreatedApplicationEvent`. Operational
Workspace handles it in the same transaction, so a visitor never gets a tenant
with partial data.

The seeding use case dispatches the existing commands for vehicles, drivers,
shipments, routes, and assignments. The sample data therefore follows the same
business rules as real data.

Recommendations are not seeded. The optimizer and AI Platform produce them from
the sample routes.

### Marking

Demo tenants are recorded separately with an expiry time, so that a later cleanup
can find them.

## Consequences

- Visitors use the same code, permissions, and tenant isolation as customers.
- Proposals appear a few seconds after the tenant, because the workers are
  asynchronous.
- A demo ends when its token expires. `JWT_ACCESS_TOKEN_TTL_SECONDS` sets this for
  all users.
- Nothing limits how many demo tenants are created, and nothing deletes them yet.
  Keep the setting off on a public host until both exist.
