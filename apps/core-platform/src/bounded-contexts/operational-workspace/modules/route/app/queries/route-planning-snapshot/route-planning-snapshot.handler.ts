import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import {
  RoutePlanningSnapshotQuery,
  RoutePlanningStopOperationType,
  type RoutePlanningSnapshot,
  type RoutePlanningStopSnapshot,
} from "../../../../../public-api/queries/route-planning-snapshot.query.js";
import { RouteStopOperationType } from "../../../domain/route-stop.aggregate.js";
import { GetRouteAnalysisContextHandler } from "../get-route-analysis-context/get-route-analysis-context.handler.js";
import { GetRouteAnalysisContextQuery } from "../get-route-analysis-context/get-route-analysis-context.query.js";
import type { RouteAnalysisStopResult } from "../get-route-analysis-context/get-route-analysis-context.result.js";

const routeStopOperationTypeMapping: Record<
  RouteStopOperationType,
  RoutePlanningStopOperationType
> = {
  [RouteStopOperationType.Pickup]: RoutePlanningStopOperationType.Pickup,
  [RouteStopOperationType.Delivery]: RoutePlanningStopOperationType.Delivery,
};

/** Maps the Route read model to Operational Workspace's published snapshot. */
@Injectable()
export class RoutePlanningSnapshotHandler implements RoutePlanningSnapshotQuery {
  constructor(
    private readonly getRouteAnalysisContext: GetRouteAnalysisContextHandler,
  ) {}

  async get(
    tenantId: string,
    routeId: string,
  ): Promise<RoutePlanningSnapshot | null> {
    try {
      const context = await this.getRouteAnalysisContext.exec(
        new GetRouteAnalysisContextQuery(tenantId, routeId),
      );
      const orderedStops = context.stops.map(toPlanningStopSnapshot);
      const inputVersion = createHash("sha256")
        .update(
          JSON.stringify([
            context.routeStatus,
            orderedStops.map((stop) => [
              stop.routeStopId,
              stop.shipmentId,
              stop.operationType,
              stop.location.latitude,
              stop.location.longitude,
              stop.requestedTimeWindowStartAt.toISOString(),
              stop.requestedTimeWindowEndAt.toISOString(),
              stop.plannedArrivalAt.toISOString(),
              stop.plannedDepartureAt.toISOString(),
              // Preserve the fingerprint of existing optimization jobs when the derived value still applies.
              ...(stop.serviceDurationSeconds ===
              inferredServiceDurationSeconds(stop)
                ? []
                : [stop.serviceDurationSeconds]),
            ]),
          ]),
        )
        .digest("hex");
      return {
        routeId: context.routeId,
        inputVersion,
        orderedStops,
      };
    } catch (error: unknown) {
      if (error instanceof AggregateNotFoundException) {
        return null;
      }
      throw error;
    }
  }
}

function toPlanningStopSnapshot(
  stop: RouteAnalysisStopResult,
): RoutePlanningStopSnapshot {
  return {
    routeStopId: stop.routeStopId,
    shipmentId: stop.shipmentId,
    operationType: routeStopOperationTypeMapping[stop.operationType],
    location: stop.location,
    requestedTimeWindowStartAt: stop.requestedTimeWindowStartAt,
    requestedTimeWindowEndAt: stop.requestedTimeWindowEndAt,
    plannedArrivalAt: stop.plannedArrivalAt,
    plannedDepartureAt: stop.plannedDepartureAt,
    serviceDurationSeconds:
      stop.plannedServiceDurationSeconds ??
      inferredServiceDurationSeconds(stop),
  };
}

function inferredServiceDurationSeconds(
  stop: Pick<
    RoutePlanningStopSnapshot,
    "plannedArrivalAt" | "plannedDepartureAt"
  >,
): number {
  return (
    Math.round(stop.plannedDepartureAt.getTime() / 1000) -
    Math.round(stop.plannedArrivalAt.getTime() / 1000)
  );
}
