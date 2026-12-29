import { describe, expect, it } from "vitest";

import {
  formatDateTime,
  formatDistance,
  formatDuration,
  formatRelativeTime,
  formatDateTimeRange,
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

it.each([
  [at(28, 8), at(28, 12), "Tomorrow, 08:00–12:00"],
  [at(27, 22), at(28, 1, 30), "Today, 22:00–tomorrow, 01:30"],
])("names the second day only when it differs", (start, end, expected) => {
  const window = { start: start.toISOString(), end: end.toISOString() };
  expect(formatDateTimeRange(window, now)).toBe(expected);
});

it.each([
  [at(28, 8), "tomorrow, 08:00"],
  [at(29, 8), "Tue 29 Dec, 08:00"],
])("writes %s as %s in a sentence", (date, expected) => {
  expect(formatDateTime(date, now, { midSentence: true })).toBe(expected);
});

it("writes a period in a sentence", () => {
  const window = {
    start: at(28, 8).toISOString(),
    end: at(28, 12).toISOString(),
  };
  expect(formatDateTimeRange(window, now, { midSentence: true })).toBe(
    "tomorrow, 08:00–12:00",
  );
});
