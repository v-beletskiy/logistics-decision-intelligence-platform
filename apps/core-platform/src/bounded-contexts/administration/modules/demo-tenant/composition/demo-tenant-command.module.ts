import { Module } from "@nestjs/common";

import { AccessControlModule } from "../../../../../shared/modules/access-control/access-control.module.js";
import { CreateDemoTenantHandler } from "../app/commands/create-demo-tenant/create-demo-tenant.handler.js";
import { DemoTenantPersistenceModule } from "../infra/persistence/demo-tenant-persistence.module.js";

@Module({
  imports: [AccessControlModule, DemoTenantPersistenceModule],
  providers: [CreateDemoTenantHandler],
  exports: [CreateDemoTenantHandler],
})
export class DemoTenantCommandModule {}
