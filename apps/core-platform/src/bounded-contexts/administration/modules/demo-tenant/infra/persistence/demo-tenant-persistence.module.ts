import { Module } from "@nestjs/common";

import { DemoTenantRepository } from "../../domain/demo-tenant.repository.js";
import { PgDemoTenantRepository } from "./repository/pg-demo-tenant.repository.js";

@Module({
  providers: [
    { provide: DemoTenantRepository, useClass: PgDemoTenantRepository },
  ],
  exports: [DemoTenantRepository],
})
export class DemoTenantPersistenceModule {}
