import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { MAX_PAGE_SIZE, type Page } from "@/shared/api/page";

import type {
  PendingRecommendation,
  Recommendation,
  RecommendationStatus,
} from "./recommendation";

interface PendingRecommendationSearch {
  /** Leave out for the proposals of every route. */
  readonly routeIds?: readonly string[];
  readonly page?: number;
}

interface RecommendationParams extends PendingRecommendationSearch {
  readonly statuses?: readonly RecommendationStatus[];
  readonly pageSize?: number;
}

export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: (params: RecommendationParams) =>
    [...recommendationKeys.all, "list", params] as const,
};

export const pendingRecommendationsQuery = ({
  routeIds,
  page = 1,
}: PendingRecommendationSearch = {}) => {
  const params = {
    statuses: ["PENDING"],
    routeIds,
    page,
    // The inbox puts urgent proposals first, which needs as many as possible.
    pageSize: MAX_PAGE_SIZE,
  } satisfies RecommendationParams;
  return queryOptions({
    queryKey: recommendationKeys.list(params),
    queryFn: ({ signal }) =>
      apiRequest<Page<PendingRecommendation>>("/recommendations", {
        params,
        signal,
      }),
    refetchInterval: ({ state }) =>
      isWaiting(state.data?.items) ? 5_000 : 30_000,
  });
};

/** Proposals or their analysis are likely to arrive soon. */
function isWaiting(items: readonly Recommendation[] = []): boolean {
  return (
    items.length === 0 ||
    items.some(({ analysisStatus }) => analysisStatus === "PENDING")
  );
}

/** The open proposals of the route that the user is looking at. */
export const routeProposalsQuery = (routeId: string) =>
  queryOptions({
    ...pendingRecommendationsQuery({ routeIds: [routeId] }),
    // Proposals and their analysis arrive while the page is open.
    refetchInterval: 10_000,
  });
