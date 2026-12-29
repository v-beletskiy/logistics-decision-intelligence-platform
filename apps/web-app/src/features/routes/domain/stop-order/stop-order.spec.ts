import { expect, it } from "vitest";

import {
  addShipment,
  canMoveStop,
  moveStop,
  removeShipment,
  type StopDraft,
} from "./stop-order";

const inOrder = (stops: readonly StopDraft[]) =>
  stops.map(
    ({ shipmentId, operationType }) => `${operationType} ${shipmentId}`,
  );

const twoShipments = addShipment(addShipment([], "A"), "B");

it("adds pickups before all deliveries", () => {
  expect(inOrder(twoShipments)).toEqual([
    "PICKUP A",
    "PICKUP B",
    "DELIVERY A",
    "DELIVERY B",
  ]);
});

it("removes both stops of a shipment", () => {
  expect(inOrder(removeShipment(twoShipments, "A"))).toEqual([
    "PICKUP B",
    "DELIVERY B",
  ]);
});

it("moves a stop past another shipment's stop", () => {
  expect(inOrder(moveStop(twoShipments, 1, 1))).toEqual([
    "PICKUP A",
    "DELIVERY A",
    "PICKUP B",
    "DELIVERY B",
  ]);
});

it("keeps each pickup before its delivery", () => {
  const stops = addShipment([], "A");

  expect(canMoveStop(stops, 0, 1)).toBe(false);
  expect(moveStop(stops, 0, 1)).toEqual(stops);
});

it("does not move a stop past either end", () => {
  expect(canMoveStop(twoShipments, 0, -1)).toBe(false);
  expect(canMoveStop(twoShipments, 3, 1)).toBe(false);
});
