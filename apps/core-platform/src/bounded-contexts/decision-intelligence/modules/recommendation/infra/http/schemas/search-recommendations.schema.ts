import {
  type IdentifiedSchema,
  JSON_SCHEMA_DRAFT_07,
} from "@logistics-decision-intelligence/validation/json-schema";

import { pagePaginationProperties } from "../../../../../../../shared/infra/validation/pagination.schema.js";
import { corePlatformSchemaId } from "../../../../../../../shared/infra/validation/schema-id.js";
import { RecommendationStatus } from "../../../domain/recommendation.enums.js";

export const searchRecommendationsRequestSchema = {
  $schema: JSON_SCHEMA_DRAFT_07,
  $id: corePlatformSchemaId("http", "recommendations", "search-request", "v1"),
  type: "object",
  additionalProperties: false,
  properties: {
    ...pagePaginationProperties,
    statuses: {
      type: "array",
      minItems: 1,
      uniqueItems: true,
      items: {
        type: "string",
        enum: [
          RecommendationStatus.Pending,
          RecommendationStatus.Accepted,
          RecommendationStatus.Rejected,
          RecommendationStatus.Expired,
        ],
      },
    },
    routeIds: {
      type: "array",
      minItems: 1,
      maxItems: 100,
      uniqueItems: true,
      items: { type: "string", format: "uuid" },
    },
  },
} as const satisfies IdentifiedSchema;
