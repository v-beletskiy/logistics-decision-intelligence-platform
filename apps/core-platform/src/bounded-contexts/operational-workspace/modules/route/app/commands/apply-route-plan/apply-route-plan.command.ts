import type { RouteStopSchedule } from "../../../domain/route-planning.policy.js";

export class ApplyRoutePlanCommand {
  constructor(
    readonly tenantId: string,
    readonly routeId: string,
    readonly expectedInputVersion: string,
    readonly orderedStops: readonly RouteStopSchedule[],
  ) {}
}
