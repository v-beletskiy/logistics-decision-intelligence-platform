import {
  defineInternalApplicationEvent,
  type InternalApplicationEventOf,
} from "../../../../shared/app/messaging/internal-application-event-bus.js";

export interface DemoTenantCreatedPayload {
  readonly tenantId: string;
  readonly createdAt: Date;
}

/** An empty tenant exists. Subscribers add their sample data to it. */
export const demoTenantCreated =
  defineInternalApplicationEvent<DemoTenantCreatedPayload>()(
    "administration.demo-tenant.created",
  );

export type DemoTenantCreatedApplicationEvent = InternalApplicationEventOf<
  typeof demoTenantCreated
>;

export const demoTenantCreatedAppEvent = demoTenantCreated.create;
