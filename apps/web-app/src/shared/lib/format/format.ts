const LOCALE = "en-GB";

const dayMs = 24 * 60 * 60 * 1000;
const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeStyle: "short" });
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const relativeFormat = new Intl.RelativeTimeFormat(LOCALE);

export function formatDistance(kilometers: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "unit",
    unit: "kilometer",
    maximumFractionDigits: Math.abs(kilometers) < 10 ? 1 : 0,
  }).format(kilometers);
}

export function formatWeight(kilograms: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "unit",
    unit: "kilogram",
    maximumFractionDigits: 0,
  }).format(kilograms);
}

/** Formats a number without its unit, for text that names the unit once. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(
    value,
  );
}

export function formatVolume(cubicMeters: number): string {
  return `${formatNumber(cubicMeters)} m³`;
}

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

interface DateTimeOptions {
  /** Writes "today" instead of "Today", for use inside a sentence. */
  readonly midSentence?: boolean;
}

/** Formats a date in the viewer's time zone, such as "Today, 14:30". */
export function formatDateTime(
  date: Date,
  now: Date,
  { midSentence = false }: DateTimeOptions = {},
): string {
  const day = formatNearbyDay(date, now);
  const dayText = midSentence ? day?.toLowerCase() : day;
  return `${dayText ?? dayFormat.format(date)}, ${timeFormat.format(date)}`;
}

/** Formats a date without relative words, such as "Tue, 29 Dec 2026". */
export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

/** Formats a period in the viewer's time zone, such as "Today, 08:00–12:00". */
export function formatDateTimeRange(
  { start, end }: { readonly start: string; readonly end: string },
  now: Date,
  options?: DateTimeOptions,
): string {
  const from = new Date(start);
  const until = new Date(end);
  const endsSameDay = startOfDay(from) === startOfDay(until);
  const lastPart = endsSameDay
    ? timeFormat.format(until)
    : formatDateTime(until, now, { midSentence: true });
  return `${formatDateTime(from, now, options)}–${lastPart}`;
}

/** Formats the distance between two moments, such as "in 3 hours". */
export function formatRelativeTime(date: Date, now: Date): string {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60_000);
  if (minutes === 0) return "now";
  if (Math.abs(minutes) < 60) return relativeFormat.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeFormat.format(hours, "hour");
  return relativeFormat.format(Math.round(hours / 24), "day");
}

function formatNearbyDay(date: Date, now: Date): string | undefined {
  const daysAway = Math.round((startOfDay(date) - startOfDay(now)) / dayMs);
  if (daysAway === 0) return "Today";
  if (daysAway === 1) return "Tomorrow";
  if (daysAway === -1) return "Yesterday";
  return undefined;
}

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}
