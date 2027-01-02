import assert from "node:assert/strict";
import test from "node:test";

import type { ISearchShipmentsPageResult } from "../queries/shipment.search.queries.js";
import { ShipmentSearchMapper } from "./shipment-search.mapper.js";

const row: ISearchShipmentsPageResult = {
  id: "shipment",
  reference: "SH-1001",
  status: "CREATED",
  pickup_country: "FR",
  pickup_city: "Lyon",
  pickup_street: "Rue de la République",
  pickup_building_number: "12",
  pickup_postal_code: "69002",
  pickup_latitude: 45.76,
  pickup_longitude: 4.83,
  pickup_start_at: new Date("2026-01-01T08:00:00.000Z"),
  pickup_end_at: new Date("2026-01-01T10:00:00.000Z"),
  delivery_country: "FR",
  delivery_city: "Dijon",
  delivery_street: "Rue Musette",
  delivery_building_number: "3",
  delivery_postal_code: "21000",
  delivery_latitude: 47.32,
  delivery_longitude: 5.04,
  delivery_start_at: new Date("2026-01-01T12:00:00.000Z"),
  delivery_end_at: new Date("2026-01-01T14:00:00.000Z"),
  weight_value: 750_000,
  weight_unit: "GRAM",
  length: 200,
  width: 100,
  height: 150,
  dimension_unit: "CENTIMETER",
  route_id: null,
  route_reference: null,
  totalItems: 1,
};

test("maps a waiting shipment and converts its measurements", () => {
  const [item] = ShipmentSearchMapper.toListItems([row]);
  assert.ok(item);
  const { volumeM3, ...shipment } = item;

  assert.ok(Math.abs(volumeM3 - 3) < 1e-9);
  assert.deepEqual(shipment, {
    id: "shipment",
    reference: "SH-1001",
    status: "CREATED",
    pickup: {
      address: {
        country: "FR",
        city: "Lyon",
        street: "Rue de la République",
        buildingNumber: "12",
        postalCode: "69002",
      },
      location: { latitude: 45.76, longitude: 4.83 },
      timeWindow: {
        start: "2026-01-01T08:00:00.000Z",
        end: "2026-01-01T10:00:00.000Z",
      },
    },
    delivery: {
      address: {
        country: "FR",
        city: "Dijon",
        street: "Rue Musette",
        buildingNumber: "3",
        postalCode: "21000",
      },
      location: { latitude: 47.32, longitude: 5.04 },
      timeWindow: {
        start: "2026-01-01T12:00:00.000Z",
        end: "2026-01-01T14:00:00.000Z",
      },
    },
    weightKg: 750,
    route: undefined,
  });
});

test("names the route that carries the shipment", () => {
  const [shipment] = ShipmentSearchMapper.toListItems([
    { ...row, route_id: "route", route_reference: "RT-1001" },
  ]);

  assert.deepEqual(shipment?.route, { id: "route", reference: "RT-1001" });
});
