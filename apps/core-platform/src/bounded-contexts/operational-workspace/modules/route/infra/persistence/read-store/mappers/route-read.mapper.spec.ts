import assert from "node:assert/strict";
import test from "node:test";

import type { IFindRouteDetailsByIdResult } from "../queries/route-details.find-by-id.queries.js";
import { RouteReadMapper } from "./route-read.mapper.js";

const stop: IFindRouteDetailsByIdResult = {
  route_id: "route",
  route_reference: "RT-1001",
  route_status: "PLANNED",
  vehicle_registration_number: "GA-482-KL",
  driver_first_name: "Claire",
  driver_last_name: "Moreau",
  stop_id: "stop-1",
  sequence: 1,
  operation_type: "PICKUP",
  stop_status: "PLANNED",
  planned_arrival_at: new Date("2026-01-01T10:00:00.000Z"),
  planned_departure_at: new Date("2026-01-01T10:20:00.000Z"),
  shipment_id: "shipment",
  shipment_reference: "SH-1001",
  country: "FR",
  city: "Lyon",
  street: "Rue de la République",
  building_number: "12",
  postal_code: "69002",
  latitude: 45.76,
  longitude: 4.83,
  time_window_start_at: new Date("2026-01-01T09:00:00.000Z"),
  time_window_end_at: new Date("2026-01-01T12:00:00.000Z"),
};

test("builds route details from one row per stop", () => {
  const details = RouteReadMapper.toDetails([
    stop,
    { ...stop, stop_id: "stop-2", sequence: 2, operation_type: "DELIVERY" },
  ]);

  assert.equal(details?.reference, "RT-1001");
  assert.deepEqual(details?.assignment, {
    vehicleRegistrationNumber: "GA-482-KL",
    driverName: "Claire Moreau",
  });
  assert.deepEqual(
    details?.stops.map(({ id, sequence, operationType }) => [
      id,
      sequence,
      operationType,
    ]),
    [
      ["stop-1", 1, "PICKUP"],
      ["stop-2", 2, "DELIVERY"],
    ],
  );
  assert.deepEqual(details?.stops[0]?.timeWindow, {
    start: "2026-01-01T09:00:00.000Z",
    end: "2026-01-01T12:00:00.000Z",
  });
});

test("leaves the assignment out of a route without a crew", () => {
  const details = RouteReadMapper.toDetails([
    {
      ...stop,
      vehicle_registration_number: null,
      driver_first_name: null,
      driver_last_name: null,
    },
  ]);

  assert.equal(details?.assignment, undefined);
});

test("returns null when the tenant has no such route", () => {
  assert.equal(RouteReadMapper.toDetails([]), null);
});
