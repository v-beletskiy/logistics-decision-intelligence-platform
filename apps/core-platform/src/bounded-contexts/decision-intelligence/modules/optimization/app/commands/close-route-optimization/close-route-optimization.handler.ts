import { Injectable } from "@nestjs/common";

import {
  CommandHandler,
  type DomainEventsSource,
} from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { RouteReference } from "../../../../../domain/route-reference.js";
import { RecommendationRepository } from "../../../../recommendation/domain/recommendation.repository.js";
import { OptimizationRepository } from "../../../domain/optimization.repository.js";
import type { CloseRouteOptimizationCommand } from "./close-route-optimization.command.js";

/** Ends optimization of a route whose plan can no longer change. */
@Injectable()
export class CloseRouteOptimizationHandler extends CommandHandler {
  constructor(
    private readonly optimizationRepository: OptimizationRepository,
    private readonly recommendationRepository: RecommendationRepository,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(command: CloseRouteOptimizationCommand): Promise<void> {
    const { tenantId } = command;
    const routeId = RouteReference.from(command.routeId);
    await this.execUseCaseTrx(async () => {
      const eventsFrom: DomainEventsSource[] = [];
      // Also takes the route lock, even when no optimization is active.
      const active =
        await this.optimizationRepository.findActiveByRouteIdForUpdate(
          tenantId,
          routeId,
        );
      if (active) {
        active.aggregate.cancel();
        await this.optimizationRepository.save(tenantId, active);
        eventsFrom.push(active.aggregate);
      }
      const pending = await this.recommendationRepository.findPendingByRouteId(
        tenantId,
        routeId,
      );
      for (const recommendation of pending) {
        recommendation.aggregate.expire();
        await this.recommendationRepository.save(tenantId, recommendation);
        eventsFrom.push(recommendation.aggregate);
      }
      return { result: undefined, eventsFrom };
    });
  }
}
