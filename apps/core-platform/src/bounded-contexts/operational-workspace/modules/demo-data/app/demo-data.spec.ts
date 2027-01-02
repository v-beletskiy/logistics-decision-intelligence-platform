import assert from "node:assert/strict";
import test from "node:test";

import { RouteStatus } from "../../route/domain/route.aggregate.js";
import {
  demoDrivers,
  demoRoutes,
  demoVehicles,
  type DemoRoute,
} from "./demo-data.js";

const label = ({ shipments }: DemoRoute) => shipments[0]!.join(" ");

test("every shipment of a route is picked up once and then delivered once", () => {
  for (const route of demoRoutes) {
    assert.equal(route.stops.length, route.shipments.length * 2, label(route));
    route.shipments.forEach((_, shipment) => {
      const pickup = route.stops.indexOf(`${shipment}P`);
      const delivery = route.stops.indexOf(`${shipment}D`);
      assert.ok(pickup >= 0 && pickup < delivery, label(route));
    });
  }
});

test("every crew exists, drives one route, and can carry all its shipments", () => {
  assert.equal(demoDrivers.length, demoVehicles.length);
  const crews = demoRoutes.flatMap(({ crew }) => crew ?? []);
  assert.equal(new Set(crews).size, crews.length);

  for (const route of demoRoutes) {
    if (route.crew === undefined) continue;
    const vehicle = demoVehicles[route.crew];
    assert.ok(vehicle, label(route));
    const total = (position: 2 | 3) =>
      route.shipments.reduce((sum, shipment) => sum + shipment[position], 0);
    assert.ok(total(2) <= vehicle.maxWeightKg, label(route));
    assert.ok(total(3) <= vehicle.maxVolumeM3, label(route));
  }
});

test("covers the life of a route and lists routes by start", () => {
  assert.deepEqual(
    new Set(demoRoutes.map(({ status }) => status)),
    new Set([
      RouteStatus.Completed,
      RouteStatus.Cancelled,
      RouteStatus.InProgress,
      RouteStatus.Planned,
    ]),
  );
  const starts = demoRoutes.map(({ startsInHours }) => startsInHours);
  assert.deepEqual(
    starts,
    starts.toSorted((a, b) => a - b),
  );
});
