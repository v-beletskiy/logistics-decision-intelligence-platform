import { CompartmentType } from "../../domain/compartment.entity.js";
import type { RegisterVehicleInput } from "../../app/models/register-vehicle.input.js";
import type { VehicleCompartmentInput } from "../../app/models/vehicle-compartment.input.js";
import type { SearchVehiclesQueryInput } from "../../app/queries/search-vehicles/search-vehicles.query.js";
import type {
  AddVehicleCompartmentRequest,
  RegisterVehicleRequest,
  UpdateVehicleCompartmentRequest,
  SearchVehiclesRequest,
} from "./vehicle.http-contracts.js";

export class VehicleHttpMapper {
  static toRegisterVehicleInput(
    request: RegisterVehicleRequest,
  ): RegisterVehicleInput {
    return {
      registrationNumber: request.registrationNumber,
      name: request.name,
      depotId: request.depotId,
      compartments: request.compartments.map((compartment) =>
        VehicleHttpMapper.toVehicleCompartmentInput(compartment),
      ),
    };
  }

  static toVehicleCompartmentInput(
    request: AddVehicleCompartmentRequest | UpdateVehicleCompartmentRequest,
  ): VehicleCompartmentInput {
    return {
      type: request.type as CompartmentType,
      name: request.name,
      capacity: request.capacity,
    };
  }

  static toCreatedVehicleResponse(id: string): { readonly id: string } {
    return { id };
  }

  static toSearchVehiclesQueryInput(
    request: SearchVehiclesRequest,
  ): SearchVehiclesQueryInput {
    return {
      page: request.page,
      pageSize: request.pageSize,
      status: request.status,
    };
  }
}
