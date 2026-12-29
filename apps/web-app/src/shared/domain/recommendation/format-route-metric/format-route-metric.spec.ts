import { expect, it } from "vitest";

import {
  formatRouteMetric,
  formatRouteMetricChange,
} from "./format-route-metric";

it("formats each metric in its own unit", () => {
  expect(formatRouteMetric("TOTAL_DISTANCE", 478)).toBe("478 km");
  expect(formatRouteMetric("TOTAL_DURATION", 9_240)).toBe("2 h 34 min");
});

it("describes a change in words", () => {
  expect(formatRouteMetricChange("TOTAL_DISTANCE", -44)).toBe("44 km less");
  expect(formatRouteMetricChange("TOTAL_DURATION", 180)).toBe("3 min more");
});

it("ignores a change too small to show", () => {
  expect(formatRouteMetricChange("TOTAL_DURATION", -10)).toBe("No change");
});
