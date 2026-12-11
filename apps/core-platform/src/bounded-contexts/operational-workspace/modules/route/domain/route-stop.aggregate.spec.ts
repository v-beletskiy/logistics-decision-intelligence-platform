import * as assert from "node:assert/strict";
import { test } from "node:test";

import {
  RouteStop,
  RouteStopOperationType,
  RouteStopStatus,
} from "./route-stop.aggregate.js";
import { RouteId } from "./route-id.js";
import { ShipmentId } from "../../shipment/domain/shipment-id.js";

function createStop(): RouteStop {
  return RouteStop.create({
    routeId: RouteId.generate(),
    shipmentId: ShipmentId.generate(),
    sequence: 1,
    operationType: RouteStopOperationType.Pickup,
    plannedArrivalAt: new Date("2026-08-05T08:00:00Z"),
    plannedDepartureAt: new Date("2026-08-05T09:00:00Z"),
  });
}

test("RouteStop records arrival then departure as its execution lifecycle", () => {
  const stop = createStop();
  const arrival = new Date("2026-08-05T08:10:00Z");
  const departure = new Date("2026-08-05T08:45:00Z");

  stop.recordArrival(arrival);
  assert.equal(stop.status, RouteStopStatus.InProgress);
  stop.recordDeparture(departure);

  assert.equal(stop.status, RouteStopStatus.Completed);
  assert.deepEqual(stop.actualArrivalAt, arrival);
  assert.deepEqual(stop.actualDepartureAt, departure);
  assert.notEqual(stop.actualArrivalAt, arrival);
  assert.notEqual(stop.actualDepartureAt, departure);
});

test("RouteStop protects its dates from external mutation", () => {
  const plannedArrival = new Date("2026-08-05T08:00:00Z");
  const stop = RouteStop.create({
    routeId: RouteId.generate(),
    shipmentId: ShipmentId.generate(),
    sequence: 1,
    operationType: RouteStopOperationType.Pickup,
    plannedArrivalAt: plannedArrival,
    plannedDepartureAt: new Date("2026-08-05T09:00:00Z"),
  });

  plannedArrival.setUTCFullYear(2030);
  const exposedArrival = stop.plannedArrivalAt;
  exposedArrival.setUTCFullYear(2031);

  assert.equal(stop.plannedArrivalAt.toISOString(), "2026-08-05T08:00:00.000Z");
});

test("RouteStop does not complete before an arrival", () => {
  const stop = createStop();
  assert.throws(
    () => stop.recordDeparture(new Date("2026-08-05T08:45:00Z")),
    /in-progress route stop/,
  );
});

test("RouteStop applies a planned sequence and schedule to the existing stop", () => {
  const stop = createStop();
  const id = stop.id;
  const arrival = new Date("2026-08-05T09:10:00Z");
  const departure = new Date("2026-08-05T09:25:00Z");

  assert.equal(stop.reschedule(2, arrival, departure, 600), true);

  assert.equal(stop.id, id);
  assert.equal(stop.sequence, 2);
  assert.deepEqual(stop.plannedArrivalAt, arrival);
  assert.deepEqual(stop.plannedDepartureAt, departure);
  assert.equal(stop.plannedServiceDurationSeconds, 600);
  assert.equal(
    stop.pullDomainEvents()[0]?.type,
    "RouteStopRescheduledDomainEvent",
  );
});
