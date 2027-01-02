import {
  type IdentifiedSchema,
  JSON_SCHEMA_DRAFT_07,
} from "@logistics-decision-intelligence/validation/json-schema";

import { pagePaginationProperties } from "../../../../../../../shared/infra/validation/pagination.schema.js";
import { corePlatformSchemaId } from "../../../../../../../shared/infra/validation/schema-id.js";
import { ShipmentStage } from "../../../app/ports/shipment-read-store.js";

export const searchShipmentsRequestSchema = {
  $schema: JSON_SCHEMA_DRAFT_07,
  $id: corePlatformSchemaId("http", "shipments", "search-request", "v1"),
  type: "object",
  additionalProperties: false,
  properties: {
    ...pagePaginationProperties,
    stage: {
      type: "string",
      enum: [
        ShipmentStage.WaitingForRoute,
        ShipmentStage.OnRoute,
        ShipmentStage.Closed,
      ],
    },
    direction: { type: "string", enum: ["asc", "desc"] },
  },
} as const satisfies IdentifiedSchema;
