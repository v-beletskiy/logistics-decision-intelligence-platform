import { SchemaRegistry } from "@logistics-decision-intelligence/validation/json-schema";

import { JsonSchemaPipe } from "../../../../../../../shared/infra/http/json-schema.pipe.js";
import { recommendationParamsSchema } from "./recommendation-params.schema.js";
import { searchRecommendationsRequestSchema } from "./search-recommendations.schema.js";

export { recommendationParamsSchema, searchRecommendationsRequestSchema };

const recommendationSchemas = new SchemaRegistry([recommendationParamsSchema]);

const recommendationSearchSchemas = new SchemaRegistry(
  [searchRecommendationsRequestSchema],
  { coerceTypes: "array" },
);

export const searchRecommendationsRequestPipe = new JsonSchemaPipe(
  recommendationSearchSchemas,
  searchRecommendationsRequestSchema,
);

export const recommendationParamsPipe = new JsonSchemaPipe(
  recommendationSchemas,
  recommendationParamsSchema,
);
