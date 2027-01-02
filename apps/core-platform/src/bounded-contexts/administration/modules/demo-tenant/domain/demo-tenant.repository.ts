import type { DemoTenant } from "./demo-tenant.js";

export abstract class DemoTenantRepository {
  abstract add(demoTenant: DemoTenant): Promise<void>;
}
