import { expect, it } from "vitest";

import { boundsOf } from "./geo";

const paris = { latitude: 48.857, longitude: 2.352 };
const lille = { latitude: 50.629, longitude: 3.057 };
const rennes = { latitude: 48.117, longitude: -1.678 };

it("finds the area that holds every point", () => {
  expect(boundsOf([paris, lille, rennes])).toEqual([
    -1.678, 48.117, 3.057, 50.629,
  ]);
});

it("has no area without points", () => {
  expect(boundsOf([])).toBeUndefined();
});
