import { Injectable } from "@nestjs/common";

import { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import type { DemoTenant } from "../../../domain/demo-tenant.js";
import { DemoTenantRepository } from "../../../domain/demo-tenant.repository.js";
import { insertDemoTenant } from "./queries/demo-tenant.insert.queries.js";

@Injectable()
export class PgDemoTenantRepository extends DemoTenantRepository {
  constructor(private readonly database: PgDatabase) {
    super();
  }

  async add({
    tenantId,
    userId,
    createdAt,
    expiresAt,
  }: DemoTenant): Promise<void> {
    await this.database.exec(insertDemoTenant, {
      tenantId,
      userId,
      createdAt,
      expiresAt,
    });
  }
}
