import { formatDistance, formatDuration } from "@/shared/lib/format/format";

import type { RouteMetric } from "../recommendation";

const formatters: Record<RouteMetric, (value: number) => string> = {
  TOTAL_DISTANCE: formatDistance,
  TOTAL_DURATION: formatDuration,
};

/** Formats a metric's value in its own unit, such as "478 km". */
export function formatRouteMetric(metric: RouteMetric, value: number): string {
  return formatters[metric](value);
}

/** Describes a change in words, such as "38 km less", so it needs no sign. */
export function formatRouteMetricChange(
  metric: RouteMetric,
  change: number,
): string {
  const size = formatRouteMetric(metric, Math.abs(change));
  if (size === formatRouteMetric(metric, 0)) return "No change";
  return `${size} ${change < 0 ? "less" : "more"}`;
}
