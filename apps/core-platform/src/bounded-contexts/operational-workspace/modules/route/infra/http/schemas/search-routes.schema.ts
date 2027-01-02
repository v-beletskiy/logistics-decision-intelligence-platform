import {
  type IdentifiedSchema,
  JSON_SCHEMA_DRAFT_07,
} from "@logistics-decision-intelligence/validation/json-schema";

import { pagePaginationProperties } from "../../../../../../../shared/infra/validation/pagination.schema.js";
import { corePlatformSchemaId } from "../../../../../../../shared/infra/validation/schema-id.js";
import { RouteStatus } from "../../../domain/route.aggregate.js";

export const searchRoutesRequestSchema = {
  $schema: JSON_SCHEMA_DRAFT_07,
  $id: corePlatformSchemaId("http", "routes", "search-request", "v1"),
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
          RouteStatus.Draft,
          RouteStatus.Planned,
          RouteStatus.InProgress,
          RouteStatus.Completed,
          RouteStatus.Cancelled,
        ],
      },
    },
    direction: { type: "string", enum: ["asc", "desc"] },
  },
} as const satisfies IdentifiedSchema;
