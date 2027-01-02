import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";

import {
  routePlanningClosed,
  type RoutePlanningClosedApplicationEvent,
} from "../../../../../../operational-workspace/public-api/events/route-planning-closed.application-event.js";
import { CloseRouteOptimizationCommand } from "../../commands/close-route-optimization/close-route-optimization.command.js";
import { CloseRouteOptimizationHandler } from "../../commands/close-route-optimization/close-route-optimization.handler.js";

@Injectable()
export class RoutePlanningClosedHandler {
  constructor(
    private readonly closeRouteOptimization: CloseRouteOptimizationHandler,
  ) {}

  @OnEvent(routePlanningClosed.type, { suppressErrors: false })
  async exec(event: RoutePlanningClosedApplicationEvent): Promise<void> {
    const { tenantId, routeId } = event.payload;
    await this.closeRouteOptimization.exec(
      new CloseRouteOptimizationCommand(tenantId, routeId),
    );
  }
}
