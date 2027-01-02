import type { RouteSearch } from "@/shared/domain/route/route";

export const routeViews = ["active", "completed", "cancelled", "all"] as const;

export type RouteView = (typeof routeViews)[number];

/** Work ahead starts with the next route, and past work with the latest. */
const searches: Record<RouteView, Omit<RouteSearch, "page">> = {
  active: {
    statuses: ["DRAFT", "PLANNED", "IN_PROGRESS"],
    direction: "asc",
  },
  completed: { statuses: ["COMPLETED"], direction: "desc" },
  cancelled: { statuses: ["CANCELLED"], direction: "desc" },
  all: { direction: "desc" },
};

export function routeSearch(view: RouteView, page: number): RouteSearch {
  return { ...searches[view], page };
}
