import type { PageResult } from "@logistics-decision-intelligence/querying";
import type { FromSchema } from "json-schema-to-ts";

import type { VehicleListItem } from "../../app/ports/vehicle-read-store.js";
import type {
  addVehicleCompartmentRequestSchema,
  changeVehicleAvailabilityRequestSchema,
  searchVehiclesRequestSchema,
  registerVehicleRequestSchema,
  updateVehicleCompartmentRequestSchema,
  updateVehicleDetailsRequestSchema,
  vehicleCompartmentRouteParamsSchema,
  vehicleRouteParamsSchema,
} from "./schemas/index.js";

export type VehicleRouteParams = FromSchema<typeof vehicleRouteParamsSchema>;

export type VehicleCompartmentRouteParams = FromSchema<
  typeof vehicleCompartmentRouteParamsSchema
>;

export type RegisterVehicleRequest = FromSchema<
  typeof registerVehicleRequestSchema
>;

export type UpdateVehicleDetailsRequest = FromSchema<
  typeof updateVehicleDetailsRequestSchema
>;

export type ChangeVehicleAvailabilityRequest = FromSchema<
  typeof changeVehicleAvailabilityRequestSchema
>;

export type AddVehicleCompartmentRequest = FromSchema<
  typeof addVehicleCompartmentRequestSchema
>;

export type UpdateVehicleCompartmentRequest = FromSchema<
  typeof updateVehicleCompartmentRequestSchema
>;

export type SearchVehiclesRequest = FromSchema<typeof searchVehiclesRequestSchema>;

export type SearchVehiclesResponse = PageResult<VehicleListItem>;

export interface CreatedVehicleResponse {
  readonly id: string;
}
