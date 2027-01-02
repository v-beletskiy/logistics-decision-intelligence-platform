import {
  defineInternalApplicationEvent,
  type InternalApplicationEventOf,
} from "../../../../shared/app/messaging/internal-application-event-bus.js";

export interface RoutePlanningClosedPayload {
  readonly routeId: string;
  readonly tenantId: string;
}

/** The route started or was cancelled, so its plan can no longer change. */
export const routePlanningClosed =
  defineInternalApplicationEvent<RoutePlanningClosedPayload>()(
    "operational-workspace.route.planning-closed",
  );

export type RoutePlanningClosedApplicationEvent = InternalApplicationEventOf<
  typeof routePlanningClosed
>;

export const routePlanningClosedAppEvent = routePlanningClosed.create;
