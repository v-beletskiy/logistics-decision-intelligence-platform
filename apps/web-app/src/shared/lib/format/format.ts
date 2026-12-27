const LOCALE = "en-GB";

const dayMs = 24 * 60 * 60 * 1000;
const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeStyle: "short" });
const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const relativeFormat = new Intl.RelativeTimeFormat(LOCALE);

export function formatDistance(kilometers: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "unit",
    unit: "kilometer",
    maximumFractionDigits: Math.abs(kilometers) < 10 ? 1 : 0,
  }).format(kilometers);
}

export function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** Describes a change in words, such as "38 km less", so it needs no sign. */
export function formatChange(
  change: number,
  formatValue: (value: number) => string,
): string {
  const size = formatValue(Math.abs(change));
  if (size === formatValue(0)) return "No change";
  return `${size} ${change < 0 ? "less" : "more"}`;
}

/** Formats a date in the viewer's time zone, such as "Today, 14:30". */
export function formatDateTime(date: Date, now: Date): string {
  return `${formatDay(date, now)}, ${timeFormat.format(date)}`;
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

function formatDay(date: Date, now: Date): string {
  const daysAway = Math.round((startOfDay(date) - startOfDay(now)) / dayMs);
  if (daysAway === 0) return "Today";
  if (daysAway === 1) return "Tomorrow";
  if (daysAway === -1) return "Yesterday";
  return dayFormat.format(date);
}

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}
