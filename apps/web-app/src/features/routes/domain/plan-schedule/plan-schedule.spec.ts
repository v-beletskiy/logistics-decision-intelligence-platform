import { expect, it } from "vitest";

import type {
  Shipment,
  ShipmentEndpoint,
} from "@/shared/domain/shipment/shipment";
import type { GeoCoordinate } from "@/shared/lib/geo/geo";

import { addShipment } from "../stop-order/stop-order";
import { estimateKilometers, locateStops, planSchedule } from "./plan-schedule";

const paris = { latitude: 48.857, longitude: 2.352 };
const lille = { latitude: 50.629, longitude: 3.057 };

it("estimates road distance from the straight line", () => {
  // The straight line is about 204 km, and the road about 225 km.
  expect(estimateKilometers(paris, lille)).toBeGreaterThan(210);
  expect(estimateKilometers(paris, lille)).toBeLessThan(270);
});

it("adds driving time between stops and service time at each stop", () => {
  const [first, second, third] = planSchedule(
    [{ location: paris }, { location: paris }, { location: lille }],
    new Date("2026-12-28T08:00:00Z"),
    20,
  );

  expect(first).toMatchObject({
    plannedArrivalAt: "2026-12-28T08:00:00.000Z",
    plannedDepartureAt: "2026-12-28T08:20:00.000Z",
  });
  expect(second).toMatchObject({
    plannedArrivalAt: "2026-12-28T08:20:00.000Z",
    plannedDepartureAt: "2026-12-28T08:40:00.000Z",
  });
  expect(new Date(third!.plannedArrivalAt).getTime()).toBeGreaterThan(
    new Date("2026-12-28T11:00:00Z").getTime(),
  );
});

it("places each stop at its shipment's pickup or delivery", () => {
  const shipment: Shipment = {
    id: "A",
    reference: "SH-1",
    status: "CREATED",
    pickup: endpoint("Paris", paris),
    delivery: endpoint("Lille", lille),
    weightKg: 100,
    volumeM3: 1,
  };

  const stops = locateStops(addShipment([], "A"), [shipment]);

  expect(stops).toMatchObject([
    { operationType: "PICKUP", reference: "SH-1", location: paris },
    { operationType: "DELIVERY", reference: "SH-1", location: lille },
  ]);
});

it("does not place a stop whose shipment is missing", () => {
  expect(() => locateStops(addShipment([], "A"), [])).toThrow(
    "Shipment A is not loaded.",
  );
});

function endpoint(city: string, location: GeoCoordinate): ShipmentEndpoint {
  return {
    address: {
      country: "FR",
      city,
      street: "Rue de Lyon",
      buildingNumber: "1",
      postalCode: "00000",
    },
    location,
    timeWindow: { start: "2026-12-28T08:00:00Z", end: "2026-12-28T18:00:00Z" },
  };
}
