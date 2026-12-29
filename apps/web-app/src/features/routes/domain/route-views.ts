import type { RouteStatus, RouteSummary } from "@/shared/domain/route/route";

export const routeViews = ["active", "completed", "cancelled", "all"] as const;

export type RouteView = (typeof routeViews)[number];

const statuses: Record<Exclude<RouteView, "all">, readonly RouteStatus[]> = {
  active: ["DRAFT", "PLANNED", "IN_PROGRESS"],
  completed: ["COMPLETED"],
  cancelled: ["CANCELLED"],
};

export function routesInView(
  routes: readonly RouteSummary[],
  view: RouteView,
): readonly RouteSummary[] {
  if (view === "all") return routes;
  return routes.filter(({ status }) => statuses[view].includes(status));
}
