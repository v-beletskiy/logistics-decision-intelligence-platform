import { DateTime } from "luxon";

interface TimeAmount {
  readonly hours?: number;
  readonly minutes?: number;
}

interface LocalTime {
  /** IANA name, such as `Europe/Paris`. */
  readonly timeZone: string;
  /** Calendar days after the day of `now` in that time zone. */
  readonly daysFromNow: number;
  readonly hour: number;
}

/** Negative amounts go back in time. */
export function addTime(date: Date, amount: TimeAmount): Date {
  return DateTime.fromJSDate(date).plus(amount).toJSDate();
}

/** The moment when clocks in a time zone show an hour on a given day. */
export function atLocalTime(
  now: Date,
  { timeZone, daysFromNow, hour }: LocalTime,
): Date {
  const local = DateTime.fromJSDate(now, { zone: timeZone });
  if (!local.isValid) {
    throw new RangeError("A valid date and time zone are required.");
  }
  return local
    .plus({ days: daysFromNow })
    .startOf("day")
    .set({ hour })
    .toJSDate();
}

/** Rounds to a clock step, such as 15 for quarter hours. */
export function roundToMinutes(date: Date, step: number): Date {
  const stepMs = step * 60_000;
  return new Date(Math.round(date.getTime() / stepMs) * stepMs);
}
