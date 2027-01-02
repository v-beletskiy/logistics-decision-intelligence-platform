import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";

import { UseCaseContext } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { SYSTEM_PRINCIPALS } from "../../../../../../../shared/modules/access-control/app/identity/system-principals.js";
import {
  demoTenantCreated,
  type DemoTenantCreatedApplicationEvent,
} from "../../../../../../administration/public-api/events/demo-tenant-created.application-event.js";
import { SeedDemoDataCommand } from "../../commands/seed-demo-data/seed-demo-data.command.js";
import { SeedDemoDataHandler } from "../../commands/seed-demo-data/seed-demo-data.handler.js";

@Injectable()
export class DemoTenantCreatedHandler {
  constructor(private readonly seedDemoData: SeedDemoDataHandler) {}

  @OnEvent(demoTenantCreated.type, { suppressErrors: false })
  async exec(event: DemoTenantCreatedApplicationEvent): Promise<void> {
    const { tenantId, createdAt } = event.payload;
    await this.seedDemoData.exec({
      context: UseCaseContext.fromIdentity({
        ...SYSTEM_PRINCIPALS.operationalWorkspaceDemoData,
        tenantId,
      }),
      input: new SeedDemoDataCommand(createdAt),
    });
  }
}
