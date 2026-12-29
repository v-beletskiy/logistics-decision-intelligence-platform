import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type { RouteDetails, RouteSummary } from "./route";

export const routeKeys = {
  all: ["routes"] as const,
  list: () => [...routeKeys.all, "list"] as const,
  detail: (routeId: string) => [...routeKeys.all, "detail", routeId] as const,
};

interface RoutesResponse {
  readonly items: readonly RouteSummary[];
}

/** Core Platform does not serve this yet. It only has route commands. */
export const routesQuery = () =>
  queryOptions({
    queryKey: routeKeys.list(),
    queryFn: async ({ signal }) =>
      (await apiRequest<RoutesResponse>("/routes", { signal })).items,
  });

/** Core Platform does not serve this yet. It only has route commands. */
export const routeQuery = (routeId: string) =>
  queryOptions({
    queryKey: routeKeys.detail(routeId),
    queryFn: ({ signal }) =>
      apiRequest<RouteDetails>(`/routes/${encodeURIComponent(routeId)}`, {
        signal,
      }),
  });
