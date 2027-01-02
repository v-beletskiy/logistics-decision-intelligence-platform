import assert from "node:assert/strict";
import test from "node:test";

import { VehicleSearchMapper } from "./vehicle-search.mapper.js";

test("adds up the capacity of every compartment in kilograms and cubic meters", () => {
  const [vehicle] = VehicleSearchMapper.toListItems([
    {
      id: "vehicle",
      registration_number: "GA-482-KL",
      name: null,
      status: "AVAILABLE",
      totalItems: 1,
      compartments: [
        {
          maxWeight: 1_200,
          maxWeightUnit: "KILOGRAM",
          maxVolume: 8,
          maxVolumeUnit: "CUBIC_METER",
        },
        {
          maxWeight: 300_000,
          maxWeightUnit: "GRAM",
          maxVolume: 2_000,
          maxVolumeUnit: "LITER",
        },
      ],
    },
  ]);

  assert.deepEqual(vehicle, {
    id: "vehicle",
    registrationNumber: "GA-482-KL",
    name: undefined,
    status: "AVAILABLE",
    maxWeightKg: 1_500,
    maxVolumeM3: 10,
  });
});
