import { ROUTE_ERROR_CODES } from "./route-error-codes.js";
import {
  DomainConflictException,
  DomainException,
} from "../../../../../shared/domain/domain.exceptions.js";

import {
  RouteStopOperationType,
  RouteStopStatus,
  type RouteStop,
  type RouteStopPlan,
} from "./route-stop.aggregate.js";

export interface RouteStopSchedule {
  readonly routeStopId: string;
  readonly plannedArrivalAt: Date;
  readonly plannedDepartureAt: Date;
  readonly serviceDurationSeconds: number;
}

/** Validates the cross-stop rules for creating and rescheduling a route. */
export class RoutePlanningPolicy {
  assertCanCreate(stops: readonly RouteStopPlan[]): void {
    if (!Array.isArray(stops) || stops.length < 2) {
      throw new DomainException(
        "A route must contain at least one pickup and one delivery stop.",
        ROUTE_ERROR_CODES.routeMustContainAtLeastOnePickupAndOneDeliveryStop,
      );
    }

    const operationsByShipment = new Map<
      string,
      Map<RouteStopOperationType, number>
    >();
    for (const [index, stop] of stops.entries()) {
      const shipmentId = stop.shipmentId.value;
      const operations = operationsByShipment.get(shipmentId) ?? new Map();
      if (operations.has(stop.operationType)) {
        throw new DomainException(
          `A route may contain only one ${stop.operationType.toLowerCase()} stop per shipment.`,
          ROUTE_ERROR_CODES.duplicateShipmentStopOperation,
        );
      }
      operations.set(stop.operationType, index);
      operationsByShipment.set(shipmentId, operations);
    }

    for (const [shipmentId, operations] of operationsByShipment) {
      const pickup = operations.get(RouteStopOperationType.Pickup);
      const delivery = operations.get(RouteStopOperationType.Delivery);
      if (pickup === undefined || delivery === undefined) {
        throw new DomainException(
          `Shipment ${shipmentId} requires both pickup and delivery route stops.`,
          ROUTE_ERROR_CODES.shipmentStopPairIsIncomplete,
        );
      }
      if (pickup > delivery) {
        throw new DomainException(
          `The pickup for shipment ${shipmentId} must precede its delivery.`,
          ROUTE_ERROR_CODES.shipmentPickupMustPrecedeDelivery,
        );
      }
    }
  }

  assertCanRescheduleStops(
    currentStops: readonly RouteStop[],
    schedule: readonly RouteStopSchedule[],
  ): void {
    const [origin] = currentStops;
    const [proposedOrigin] = schedule;
    if (!origin || !proposedOrigin || currentStops.length !== schedule.length) {
      throw invalidReplacementPlan();
    }

    if (
      origin.id.value !== proposedOrigin.routeStopId ||
      origin.plannedArrivalAt.getTime() !==
        proposedOrigin.plannedArrivalAt.getTime() ||
      origin.plannedDepartureAt.getTime() !==
        proposedOrigin.plannedDepartureAt.getTime()
    ) {
      throw invalidReplacementPlan();
    }

    const unmatchedStops = new Map(
      currentStops.map((stop) => [stop.id.value, stop]),
    );
    const orderedStops = schedule.map(
      ({ routeStopId, plannedArrivalAt }, index) => {
        const stop = unmatchedStops.get(routeStopId);
        if (!stop || stop.status !== RouteStopStatus.Planned) {
          throw invalidReplacementPlan();
        }

        const previous = schedule[index - 1];
        if (previous && plannedArrivalAt < previous.plannedDepartureAt) {
          throw invalidReplacementPlan();
        }
        unmatchedStops.delete(routeStopId);
        return stop;
      },
    );
    this.assertCanCreate(orderedStops);
  }
}

function invalidReplacementPlan(): DomainConflictException {
  return new DomainConflictException(
    "The proposed schedule must cover the planned stops in a valid order and preserve the route origin.",
    ROUTE_ERROR_CODES.routeReplacementPlanIsInvalid,
  );
}
