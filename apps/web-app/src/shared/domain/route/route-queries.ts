import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import type { Page } from "@/shared/api/page";

import type { RouteDetails, RouteSearch, RouteSummary } from "./route";

export const routeKeys = {
  all: ["routes"] as const,
  list: (search: RouteSearch) => [...routeKeys.all, "list", search] as const,
  detail: (routeId: string) => [...routeKeys.all, "detail", routeId] as const,
};

export const routesQuery = (search: RouteSearch) =>
  queryOptions({
    queryKey: routeKeys.list(search),
    queryFn: ({ signal }) =>
      apiRequest<Page<RouteSummary>>("/routes", {
        params: { ...search },
        signal,
      }),
    placeholderData: keepPreviousData,
  });

export const routeQuery = (routeId: string) =>
  queryOptions({
    queryKey: routeKeys.detail(routeId),
    queryFn: ({ signal }) =>
      apiRequest<RouteDetails>(`/routes/${encodeURIComponent(routeId)}`, {
        signal,
      }),
  });
