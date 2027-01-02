import { Injectable } from "@nestjs/common";

import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { InternalApplicationEventBus } from "../../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import {
  AccessTokenIssuer,
  type IssuedAccessToken,
} from "../../../../../../../shared/modules/access-control/app/authentication/access-token-issuer.js";
import { IdentityType } from "../../../../../../../shared/modules/access-control/app/identity/identity-type.enum.js";
import { Role } from "../../../../../../../shared/modules/access-control/domain/role.js";
import { demoTenantCreatedAppEvent } from "../../../../../public-api/events/demo-tenant-created.application-event.js";
import { DemoTenant } from "../../../domain/demo-tenant.js";
import { DemoTenantRepository } from "../../../domain/demo-tenant.repository.js";

/** Creates a tenant with sample data and signs its visitor in. */
@Injectable()
export class CreateDemoTenantHandler extends CommandHandler {
  constructor(
    private readonly demoTenants: DemoTenantRepository,
    private readonly applicationEventBus: InternalApplicationEventBus,
    private readonly tokens: AccessTokenIssuer,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(): Promise<IssuedAccessToken> {
    const demoTenant = await this.execUseCaseTrx(async () => {
      const created = DemoTenant.create(new Date());
      await this.demoTenants.add(created);
      await this.applicationEventBus.publish(
        demoTenantCreatedAppEvent({
          tenantId: created.tenantId,
          createdAt: created.createdAt,
        }),
      );
      return { result: created, eventsFrom: [] };
    });

    return this.tokens.issue({
      id: demoTenant.userId,
      tenantId: demoTenant.tenantId,
      roles: [Role.Dispatcher, Role.Planner],
      type: IdentityType.User,
    });
  }
}
