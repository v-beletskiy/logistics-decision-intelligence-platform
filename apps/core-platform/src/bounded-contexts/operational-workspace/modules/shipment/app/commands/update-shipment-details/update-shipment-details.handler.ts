import { Injectable } from "@nestjs/common";

import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { InternalApplicationEventBus } from "../../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { routeInputChangedAppEvent } from "../../../../../public-api/events/route-input-changed.application-event.js";
import { RouteRepository } from "../../../../route/domain/route.repository.js";
import { ShipmentId } from "../../../domain/shipment-id.js";
import { ShipmentRepository } from "../../../domain/shipment.repository.js";
import { ShipmentInputMapper } from "../../mappers/shipment-input.mapper.js";
import { UpdateShipmentDetailsCommand } from "./update-shipment-details.command.js";

@Injectable()
export class UpdateShipmentDetailsHandler extends CommandHandler {
  constructor(
    private readonly shipmentRepository: ShipmentRepository,
    private readonly routeRepository: RouteRepository,
    private readonly internalApplicationEventBus: InternalApplicationEventBus,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  @Authorized(Permission.ShipmentManage)
  async exec(
    request: UseCaseRequest<UpdateShipmentDetailsCommand>,
  ): Promise<void> {
    const { context, input: command } = request;
    return this.execUseCaseTrx(async () => {
      const loadedShipment = await this.shipmentRepository.findById(
        context.tenantId,
        ShipmentId.from(command.shipmentId),
      );
      if (!loadedShipment) throw new AggregateNotFoundException("Shipment");

      const shipment = loadedShipment.aggregate;
      const previousPickup = shipment.pickup;
      const previousDelivery = shipment.delivery;

      shipment.updateDetails(ShipmentInputMapper.toDetails(command.details));
      await this.shipmentRepository.save(context.tenantId, loadedShipment);

      const planningInputsChanged =
        !previousPickup.location.equals(shipment.pickup.location) ||
        !previousPickup.timeWindow.equals(shipment.pickup.timeWindow) ||
        !previousDelivery.location.equals(shipment.delivery.location) ||
        !previousDelivery.timeWindow.equals(shipment.delivery.timeWindow);
      if (planningInputsChanged) {
        const routes = await this.routeRepository.findPlannedByShipmentIdForUpdate(
          context.tenantId,
          shipment.id,
        );
        for (const { aggregate } of routes) {
          await this.internalApplicationEventBus.publish(
            routeInputChangedAppEvent({
              tenantId: context.tenantId,
              routeId: aggregate.id.value,
            }),
          );
        }
      }
      return { result: undefined, eventsFrom: [shipment] };
    });
  }
}
