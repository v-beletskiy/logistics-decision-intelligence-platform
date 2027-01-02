import type { PageResult } from "@logistics-decision-intelligence/querying";
import type { FromSchema } from "json-schema-to-ts";

import type { RecommendationSearchItem } from "../../app/queries/search-recommendations/search-recommendations.result.js";
import type {
  recommendationParamsSchema,
  searchRecommendationsRequestSchema,
} from "./schemas/index.js";

export type SearchRecommendationsRequest = FromSchema<
  typeof searchRecommendationsRequestSchema
>;

export type SearchRecommendationsResponse =
  PageResult<RecommendationSearchItem>;

export type RecommendationParams = FromSchema<
  typeof recommendationParamsSchema
>;
