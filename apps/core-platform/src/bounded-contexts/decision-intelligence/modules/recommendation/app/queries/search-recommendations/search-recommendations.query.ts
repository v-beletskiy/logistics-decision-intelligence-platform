import type { RecommendationStatus } from "../../../domain/recommendation.enums.js";

export interface SearchRecommendationsQueryInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly statuses?: readonly RecommendationStatus[];
  readonly routeIds?: readonly string[];
}

export class SearchRecommendationsQuery {
  constructor(readonly input: SearchRecommendationsQueryInput) {}
}
