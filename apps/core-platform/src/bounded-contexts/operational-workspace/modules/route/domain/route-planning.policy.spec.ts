import * as assert from "node:assert/strict";
import { test } from "node:test";

import { ShipmentId } from "../../shipment/domain/shipment-id.js";
import { RouteId } from "./route-id.js";
import { RouteStop, RouteStopOperationType } from "./route-stop.aggregate.js";
import { RoutePlanningPolicy } from "./route-planning.policy.js";

const policy = new RoutePlanningPolicy();
const start = new Date("2026-08-05T08:00:00Z");
const end = new Date("2026-08-05T09:00:00Z");
const shipmentId = ShipmentId.generate();

test("RoutePlanningPolicy accepts one ordered pickup-delivery pair", () => {
  assert.doesNotThrow(() =>
    policy.assertCanCreate([
      {
        shipmentId,
        operationType: RouteStopOperationType.Pickup,
        plannedArrivalAt: start,
        plannedDepartureAt: end,
      },
      {
        shipmentId,
        operationType: RouteStopOperationType.Delivery,
        plannedArrivalAt: start,
        plannedDepartureAt: end,
      },
    ]),
  );
});

test("RoutePlanningPolicy rejects delivery before pickup", () => {
  assert.throws(
    () =>
      policy.assertCanCreate([
        {
          shipmentId,
          operationType: RouteStopOperationType.Delivery,
          plannedArrivalAt: start,
          plannedDepartureAt: end,
        },
        {
          shipmentId,
          operationType: RouteStopOperationType.Pickup,
          plannedArrivalAt: start,
          plannedDepartureAt: end,
        },
      ]),
    /must precede its delivery/,
  );
});

function plannedPair() {
  const routeId = RouteId.generate();
  return [RouteStopOperationType.Pickup, RouteStopOperationType.Delivery].map(
    (operationType, index) =>
      RouteStop.create({
        routeId,
        shipmentId,
        operationType,
        sequence: index + 1,
        plannedArrivalAt: start,
        plannedDepartureAt: end,
      }),
  );
}

function stopSchedule(stop: RouteStop) {
  return {
    routeStopId: stop.id.value,
    plannedArrivalAt: stop.plannedArrivalAt,
    plannedDepartureAt: stop.plannedDepartureAt,
    serviceDurationSeconds: 3600,
  };
}

test("approves a new schedule without changing the route stops", () => {
  const [origin, delivery] = plannedPair();
  const proposedDelivery = {
    ...stopSchedule(delivery),
    plannedArrivalAt: new Date("2026-08-05T09:10:00Z"),
    plannedDepartureAt: new Date("2026-08-05T09:25:00Z"),
    serviceDurationSeconds: 600,
  };

  policy.assertCanRescheduleStops(
    [origin, delivery],
    [stopSchedule(origin), proposedDelivery],
  );

  assert.deepEqual(delivery.plannedArrivalAt, start);
  assert.deepEqual(delivery.plannedDepartureAt, end);
  assert.equal(delivery.plannedServiceDurationSeconds, undefined);
  assert.deepEqual(delivery.pullDomainEvents(), []);
});

test("rejects a proposed stop that overlaps the previous stop", () => {
  const [origin, delivery] = plannedPair();

  assert.throws(
    () =>
      policy.assertCanRescheduleStops(
        [origin, delivery],
        [stopSchedule(origin), stopSchedule(delivery)],
      ),
    /valid order/,
  );
  assert.equal(delivery.plannedServiceDurationSeconds, undefined);
});

test("rejects a repeated stop ID in a schedule of the correct length", () => {
  const [origin, delivery] = plannedPair();
  const repeatedOrigin = {
    ...stopSchedule(origin),
    plannedArrivalAt: new Date("2026-08-05T09:10:00Z"),
    plannedDepartureAt: new Date("2026-08-05T10:10:00Z"),
  };

  assert.throws(
    () =>
      policy.assertCanRescheduleStops(
        [origin, delivery],
        [stopSchedule(origin), repeatedOrigin],
      ),
    /must cover the planned stops/,
  );
});
