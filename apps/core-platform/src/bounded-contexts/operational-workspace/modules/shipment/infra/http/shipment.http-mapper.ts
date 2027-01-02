import type { ShipmentDetailsInput } from "../../app/models/shipment-details.input.js";
import {
  DimensionUnit,
  WeightUnit,
} from "../../../../../../shared/domain/value-objects/measurement/index.js";
import type { SearchShipmentsQueryInput } from "../../app/queries/search-shipments/search-shipments.query.js";
import type {
  CreateShipmentRequest,
  CreatedShipmentResponse,
  UpdateShipmentDetailsRequest,
  SearchShipmentsRequest,
} from "./shipment.http-contracts.js";

export class ShipmentHttpMapper {
  static toShipmentDetailsInput(
    request: CreateShipmentRequest | UpdateShipmentDetailsRequest,
  ): ShipmentDetailsInput {
    return {
      pickup: {
        address: request.pickup.address,
        location: request.pickup.location,
        timeWindow: {
          start: new Date(request.pickup.timeWindow.start),
          end: new Date(request.pickup.timeWindow.end),
        },
      },
      delivery: {
        address: request.delivery.address,
        location: request.delivery.location,
        timeWindow: {
          start: new Date(request.delivery.timeWindow.start),
          end: new Date(request.delivery.timeWindow.end),
        },
      },
      weight: {
        value: request.weight.value,
        unit: request.weight.unit as WeightUnit,
      },
      dimensions: {
        length: request.dimensions.length,
        width: request.dimensions.width,
        height: request.dimensions.height,
        unit: request.dimensions.unit as DimensionUnit,
      },
    };
  }

  static toCreatedShipmentResponse(
    shipmentId: string,
  ): CreatedShipmentResponse {
    return { id: shipmentId };
  }

  static toSearchShipmentsQueryInput(
    request: SearchShipmentsRequest,
  ): SearchShipmentsQueryInput {
    return {
      page: request.page,
      pageSize: request.pageSize,
      stage: request.stage,
      direction: request.direction,
    };
  }
}
