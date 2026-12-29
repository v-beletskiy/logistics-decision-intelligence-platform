import { expect, it } from "vitest";

import type { Vehicle } from "@/shared/domain/vehicle/vehicle";

import { excessLoad, fitsVehicle, totalLoad } from "./vehicle-fit";

const vehicle: Vehicle = {
  id: "1",
  registrationNumber: "GK-218-ZT",
  status: "AVAILABLE",
  maxWeightKg: 1_000,
  maxVolumeM3: 10,
};

it.each([
  ["exactly full", 1_000, 10, true],
  ["too heavy", 1_001, 10, false],
  ["too big", 1_000, 10.1, false],
])("checks a load that is %s", (_, weightKg, volumeM3, expected) => {
  expect(fitsVehicle({ weightKg, volumeM3 }, vehicle)).toBe(expected);
});

it("adds up the shipments", () => {
  expect(
    totalLoad([
      { weightKg: 400, volumeM3: 2.5 },
      { weightKg: 100, volumeM3: 1.5 },
    ]),
  ).toEqual({ weightKg: 500, volumeM3: 4 });
});

it("tells how much does not fit", () => {
  expect(excessLoad({ weightKg: 1_240, volumeM3: 4 }, vehicle)).toEqual({
    weightKg: 240,
    volumeM3: 0,
  });
});
