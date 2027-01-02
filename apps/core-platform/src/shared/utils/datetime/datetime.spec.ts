import assert from "node:assert/strict";
import { test } from "node:test";

import { addTime, atLocalTime, roundToMinutes } from "./datetime.js";

const utc = (value: string) => new Date(`${value}Z`);

test("adds and subtracts time", () => {
  const date = utc("2026-12-31T23:30:00");

  assert.deepEqual(
    addTime(date, { hours: 1, minutes: 15 }),
    utc("2027-01-01T00:45:00"),
  );
  assert.deepEqual(addTime(date, { hours: -2 }), utc("2026-12-31T21:30:00"));
});

test("uses the offset of the requested day, not of today", () => {
  const paris = { timeZone: "Europe/Paris", daysFromNow: 1, hour: 8 };

  assert.deepEqual(
    atLocalTime(utc("2026-01-10T12:00:00"), paris),
    utc("2026-01-11T07:00:00"),
  );
  // Clocks go forward on 29 March 2026.
  assert.deepEqual(
    atLocalTime(utc("2026-03-28T12:00:00"), paris),
    utc("2026-03-29T06:00:00"),
  );
});

test("counts days in the requested time zone", () => {
  // Already 1 January in Paris.
  const now = utc("2026-12-31T23:30:00");

  assert.deepEqual(
    atLocalTime(now, { timeZone: "Europe/Paris", daysFromNow: 1, hour: 8 }),
    utc("2027-01-02T07:00:00"),
  );
});

test("rejects an unknown time zone", () => {
  assert.throws(
    () =>
      atLocalTime(new Date(), { timeZone: "Nowhere", daysFromNow: 1, hour: 8 }),
    RangeError,
  );
});

test("rounds to the nearest step", () => {
  assert.deepEqual(
    roundToMinutes(utc("2026-01-10T12:07:29"), 15),
    utc("2026-01-10T12:00:00"),
  );
  assert.deepEqual(
    roundToMinutes(utc("2026-01-10T12:07:30"), 15),
    utc("2026-01-10T12:15:00"),
  );
});
