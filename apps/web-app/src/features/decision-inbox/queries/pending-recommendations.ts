import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type { PendingRecommendation } from "../domain/recommendation";

interface PendingRecommendationsResponse {
  readonly items: readonly PendingRecommendation[];
}

/**
 * Core Platform does not serve this yet. Its `GET /recommendations` requires a
 * `routeId` and returns neither the route summary nor `createdAt`.
 */
export const pendingRecommendationsQuery = queryOptions({
  queryKey: ["recommendations", { status: "PENDING" }],
  queryFn: async ({ signal }) => {
    const { items } = await apiRequest<PendingRecommendationsResponse>(
      "/recommendations?status=PENDING",
      { signal },
    );
    return items;
  },
  refetchInterval: 30_000,
});
