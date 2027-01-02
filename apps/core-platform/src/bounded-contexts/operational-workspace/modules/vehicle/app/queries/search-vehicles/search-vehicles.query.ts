import type { VehicleStatus } from "../../../domain/vehicle.aggregate.js";

export interface SearchVehiclesQueryInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly status?: VehicleStatus;
}

export class SearchVehiclesQuery {
  constructor(readonly input: SearchVehiclesQueryInput) {}
}
