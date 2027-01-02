import assert from "node:assert/strict";
import test from "node:test";

import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import {
  InternalApplicationEventBus,
  type InternalApplicationEvent,
} from "../../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import {
  AccessTokenIssuer,
  type IssuedAccessToken,
} from "../../../../../../../shared/modules/access-control/app/authentication/access-token-issuer.js";
import type { UserIdentity } from "../../../../../../../shared/modules/access-control/app/identity/identity.js";
import { Role } from "../../../../../../../shared/modules/access-control/domain/role.js";
import { demoTenantCreated } from "../../../../../public-api/events/demo-tenant-created.application-event.js";
import type { DemoTenant } from "../../../domain/demo-tenant.js";
import { DemoTenantRepository } from "../../../domain/demo-tenant.repository.js";
import { CreateDemoTenantHandler } from "./create-demo-tenant.handler.js";

const token: IssuedAccessToken = {
  accessToken: "token",
  tokenType: "Bearer",
  expiresIn: 900,
};

class InMemoryDemoTenantRepository extends DemoTenantRepository {
  readonly demoTenants: DemoTenant[] = [];

  async add(demoTenant: DemoTenant): Promise<void> {
    this.demoTenants.push(demoTenant);
  }
}

class RecordingAccessTokenIssuer extends AccessTokenIssuer {
  readonly identities: UserIdentity[] = [];

  async issue(identity: UserIdentity): Promise<IssuedAccessToken> {
    this.identities.push(identity);
    return token;
  }
}

class ImmediateTrxManager extends TrxManager {
  run<TResult>(operation: () => Promise<TResult>): Promise<TResult> {
    return operation();
  }
}

class DiscardingDomainEventBus extends DomainEventBus {
  async publish(): Promise<void> {}
}

class RecordingApplicationEventBus extends InternalApplicationEventBus {
  readonly events: InternalApplicationEvent[] = [];

  async publish(event: InternalApplicationEvent): Promise<void> {
    this.events.push(event);
  }
}

function setUp(eventBus = new RecordingApplicationEventBus()) {
  const repository = new InMemoryDemoTenantRepository();
  const tokens = new RecordingAccessTokenIssuer();
  const handler = new CreateDemoTenantHandler(
    repository,
    eventBus,
    tokens,
    new ImmediateTrxManager(),
    new DiscardingDomainEventBus(),
  );
  return { repository, tokens, eventBus, handler };
}

test("creates a separate tenant for every visitor and signs them in", async () => {
  const { repository, tokens, eventBus, handler } = setUp();

  assert.equal(await handler.exec(), token);
  await handler.exec();

  const [first, second] = repository.demoTenants;
  assert.ok(first && second);
  assert.notEqual(first.tenantId, second.tenantId);
  assert.equal(
    first.expiresAt.getTime() - first.createdAt.getTime(),
    24 * 60 * 60 * 1_000,
  );
  assert.deepEqual(eventBus.events[0]?.payload, {
    tenantId: first.tenantId,
    createdAt: first.createdAt,
  });
  assert.equal(eventBus.events[0]?.type, demoTenantCreated.type);
  assert.equal(tokens.identities[0]?.id, first.userId);
  assert.equal(tokens.identities[0]?.tenantId, first.tenantId);
  assert.deepEqual(tokens.identities[0]?.roles, [
    Role.Dispatcher,
    Role.Planner,
  ]);
});

test("signs nobody in when the sample data cannot be added", async () => {
  class FailingApplicationEventBus extends RecordingApplicationEventBus {
    override async publish(): Promise<void> {
      throw new Error("Seeding failed.");
    }
  }
  const { tokens, handler } = setUp(new FailingApplicationEventBus());

  await assert.rejects(handler.exec(), /Seeding failed/);
  assert.equal(tokens.identities.length, 0);
});
