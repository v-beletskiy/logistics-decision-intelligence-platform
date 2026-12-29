import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";

import type {
  PendingRecommendation,
  Recommendation,
  RecommendationStatus,
} from "./recommendation";

interface RecommendationFilters {
  readonly routeId?: string;
  readonly status?: RecommendationStatus;
}

export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: (filters: RecommendationFilters) =>
    [...recommendationKeys.all, "list", filters] as const,
};

interface RecommendationsResponse<T extends Recommendation> {
  readonly items: readonly T[];
}

/**
 * Core Platform does not serve this yet. Its `GET /recommendations` requires a
 * `routeId` and returns neither the route summary nor `createdAt`.
 */
export const pendingRecommendationsQuery = () => {
  const filters = { status: "PENDING" } satisfies RecommendationFilters;
  return queryOptions({
    queryKey: recommendationKeys.list(filters),
    queryFn: async ({ signal }) => {
      const { items } = await apiRequest<
        RecommendationsResponse<PendingRecommendation>
      >("/recommendations", { params: filters, signal });
      return items;
    },
    refetchInterval: 30_000,
  });
};

export const routeRecommendationsQuery = (routeId: string) => {
  const filters = { routeId } satisfies RecommendationFilters;
  return queryOptions({
    queryKey: recommendationKeys.list(filters),
    queryFn: async ({ signal }) => {
      const { items } = await apiRequest<
        RecommendationsResponse<Recommendation>
      >("/recommendations", { params: filters, signal });
      return items;
    },
    // Proposals and their analysis arrive while the page is open.
    refetchInterval: 10_000,
  });
};
