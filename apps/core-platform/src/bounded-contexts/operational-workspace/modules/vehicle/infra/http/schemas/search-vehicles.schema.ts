import {
  type IdentifiedSchema,
  JSON_SCHEMA_DRAFT_07,
} from "@logistics-decision-intelligence/validation/json-schema";

import { pagePaginationProperties } from "../../../../../../../shared/infra/validation/pagination.schema.js";
import { corePlatformSchemaId } from "../../../../../../../shared/infra/validation/schema-id.js";
import { VehicleStatus } from "../../../domain/vehicle.aggregate.js";

export const searchVehiclesRequestSchema = {
  $schema: JSON_SCHEMA_DRAFT_07,
  $id: corePlatformSchemaId("http", "vehicles", "search-request", "v1"),
  type: "object",
  additionalProperties: false,
  properties: {
    ...pagePaginationProperties,
    status: {
      type: "string",
      enum: [
        VehicleStatus.Available,
        VehicleStatus.Unavailable,
        VehicleStatus.Maintenance,
        VehicleStatus.Decommissioned,
      ],
    },
  },
} as const satisfies IdentifiedSchema;
