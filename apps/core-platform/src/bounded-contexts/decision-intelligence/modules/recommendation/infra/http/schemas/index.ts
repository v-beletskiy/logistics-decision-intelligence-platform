import { SchemaRegistry } from "@logistics-decision-intelligence/validation/json-schema";

import { JsonSchemaPipe } from "../../../../../../../shared/infra/http/json-schema.pipe.js";
import { listRecommendationsRequestSchema } from "./list-recommendations-request.schema.js";

import { recommendationParamsSchema } from "./recommendation-params.schema.js";

export { listRecommendationsRequestSchema, recommendationParamsSchema };

const recommendationSchemas = new SchemaRegistry([
  listRecommendationsRequestSchema,
  recommendationParamsSchema,
]);

export const listRecommendationsRequestPipe = new JsonSchemaPipe(
  recommendationSchemas,
  listRecommendationsRequestSchema,
);

export const recommendationParamsPipe = new JsonSchemaPipe(
  recommendationSchemas,
  recommendationParamsSchema,
);
