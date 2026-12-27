import { describe, expect, it } from "vitest";

import {
  formatChange,
  formatDateTime,
  formatDistance,
  formatDuration,
  formatRelativeTime,
} from "./format";

const now = new Date(2026, 11, 27, 16, 0);
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute);

it("shows decimals only for short distances", () => {
  expect(formatDistance(4.25)).toBe("4.3 km");
  expect(formatDistance(317.6)).toBe("318 km");
});

it.each([
  [40, "1 min"],
  [2_820, "47 min"],
  [3_600, "1 h"],
  [3_599, "1 h"],
  [9_240, "2 h 34 min"],
])("formats %i seconds as %s", (seconds, expected) => {
  expect(formatDuration(seconds)).toBe(expected);
});

it("describes a change in words", () => {
  expect(formatChange(-44, formatDistance)).toBe("44 km less");
  expect(formatChange(180, formatDuration)).toBe("3 min more");
  expect(formatChange(-10, formatDuration)).toBe("No change");
});

describe("formatDateTime", () => {
  it.each([
    [at(27, 19, 30), "Today, 19:30"],
    [at(28, 0, 15), "Tomorrow, 00:15"],
    [at(26, 23, 45), "Yesterday, 23:45"],
    [at(29, 8), "Tue 29 Dec, 08:00"],
  ])("formats %s as %s", (date, expected) => {
    expect(formatDateTime(date, now)).toBe(expected);
  });
});

it.each([
  [at(27, 16), "now"],
  [at(27, 15, 36), "24 minutes ago"],
  [at(27, 19), "in 3 hours"],
  [at(29, 16), "in 2 days"],
])("formats %s relative to now as %s", (date, expected) => {
  expect(formatRelativeTime(date, now)).toBe(expected);
});
