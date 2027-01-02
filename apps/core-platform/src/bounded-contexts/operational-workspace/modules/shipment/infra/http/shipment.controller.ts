import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";

import { CurrentUseCaseContext } from "../../../../../../shared/modules/access-control/infra/authentication/current-use-case-context.decorator.js";
import type { UseCaseContext } from "../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { CancelShipmentCommand } from "../../app/commands/cancel-shipment/cancel-shipment.command.js";
import { CancelShipmentHandler } from "../../app/commands/cancel-shipment/cancel-shipment.handler.js";
import { CompleteDeliveryCommand } from "../../app/commands/complete-delivery/complete-delivery.command.js";
import { CompleteDeliveryHandler } from "../../app/commands/complete-delivery/complete-delivery.handler.js";
import { CompletePickupCommand } from "../../app/commands/complete-pickup/complete-pickup.command.js";
import { CompletePickupHandler } from "../../app/commands/complete-pickup/complete-pickup.handler.js";
import { CreateShipmentCommand } from "../../app/commands/create-shipment/create-shipment.command.js";
import { CreateShipmentHandler } from "../../app/commands/create-shipment/create-shipment.handler.js";
import { UpdateShipmentDetailsCommand } from "../../app/commands/update-shipment-details/update-shipment-details.command.js";
import { UpdateShipmentDetailsHandler } from "../../app/commands/update-shipment-details/update-shipment-details.handler.js";
import { SearchShipmentsHandler } from "../../app/queries/search-shipments/search-shipments.handler.js";
import { SearchShipmentsQuery } from "../../app/queries/search-shipments/search-shipments.query.js";
import type {
  CreateShipmentRequest,
  CreatedShipmentResponse,
  SearchShipmentsRequest,
  SearchShipmentsResponse,
  ShipmentRouteParams,
  UpdateShipmentDetailsRequest,
} from "./shipment.http-contracts.js";
import { ShipmentHttpMapper } from "./shipment.http-mapper.js";
import {
  createShipmentRequestPipe,
  shipmentRouteParamsPipe,
  updateShipmentDetailsRequestPipe,
  searchShipmentsRequestPipe,
} from "./schemas/index.js";

@Controller({ path: "shipments", version: "1" })
export class ShipmentController {
  constructor(
    private readonly createShipmentHandler: CreateShipmentHandler,
    private readonly updateShipmentDetailsHandler: UpdateShipmentDetailsHandler,
    private readonly completePickupHandler: CompletePickupHandler,
    private readonly completeDeliveryHandler: CompleteDeliveryHandler,
    private readonly cancelShipmentHandler: CancelShipmentHandler,
    private readonly searchShipmentsHandler: SearchShipmentsHandler,
  ) {}

  @Post()
  async create(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Body(createShipmentRequestPipe) request: CreateShipmentRequest,
  ): Promise<CreatedShipmentResponse> {
    const shipmentId = await this.createShipmentHandler.exec({
      context: executionContext,
      input: new CreateShipmentCommand(
        ShipmentHttpMapper.toShipmentDetailsInput(request),
      ),
    });
    return ShipmentHttpMapper.toCreatedShipmentResponse(shipmentId);
  }

  @Get()
  search(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Query(searchShipmentsRequestPipe) request: SearchShipmentsRequest,
  ): Promise<SearchShipmentsResponse> {
    return this.searchShipmentsHandler.exec({
      context: executionContext,
      input: new SearchShipmentsQuery(
        ShipmentHttpMapper.toSearchShipmentsQueryInput(request),
      ),
    });
  }

  @Put(":shipmentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  updateDetails(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Param(shipmentRouteParamsPipe) params: ShipmentRouteParams,
    @Body(updateShipmentDetailsRequestPipe)
    request: UpdateShipmentDetailsRequest,
  ): Promise<void> {
    return this.updateShipmentDetailsHandler.exec({
      context: executionContext,
      input: new UpdateShipmentDetailsCommand(
        params.shipmentId,
        ShipmentHttpMapper.toShipmentDetailsInput(request),
      ),
    });
  }

  @Put(":shipmentId/pickup")
  @HttpCode(HttpStatus.NO_CONTENT)
  completePickup(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Param(shipmentRouteParamsPipe) params: ShipmentRouteParams,
  ): Promise<void> {
    return this.completePickupHandler.exec({
      context: executionContext,
      input: new CompletePickupCommand(params.shipmentId),
    });
  }

  @Put(":shipmentId/delivery")
  @HttpCode(HttpStatus.NO_CONTENT)
  completeDelivery(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Param(shipmentRouteParamsPipe) params: ShipmentRouteParams,
  ): Promise<void> {
    return this.completeDeliveryHandler.exec({
      context: executionContext,
      input: new CompleteDeliveryCommand(params.shipmentId),
    });
  }

  @Put(":shipmentId/cancellation")
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Param(shipmentRouteParamsPipe) params: ShipmentRouteParams,
  ): Promise<void> {
    return this.cancelShipmentHandler.exec({
      context: executionContext,
      input: new CancelShipmentCommand(params.shipmentId),
    });
  }
}
