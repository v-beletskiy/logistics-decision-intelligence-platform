import { Injectable } from "@nestjs/common";
import { optimizationJobEnqueuedV1 } from "@logistics-decision-intelligence/integration-event-contracts";

import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import {
  CommandHandler,
  type DomainEventsSource,
} from "../../../../../../../shared/app/handlers/command-handler.js";
import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { IntegrationEventPublisher } from "../../../../../../../shared/app/messaging/integration-event-publisher.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { decisionIntelligenceIntegrationEventFactory } from "../../../../../app/decision-intelligence-integration-events.js";
import { RouteReference } from "../../../../../domain/route-reference.js";
import { RecommendationRepository } from "../../../../recommendation/domain/recommendation.repository.js";
import { Optimization } from "../../../domain/optimization.aggregate.js";
import { OptimizationRepository } from "../../../domain/optimization.repository.js";
import { OptimizationTriggerPolicy } from "../../../domain/optimization-trigger.policy.js";
import { RouteOptimizationInputQuery } from "../../ports/route-optimization-input.query.js";
import { QueueOptimizationCommand } from "./queue-optimization.command.js";

@Injectable()
export class QueueOptimizationHandler extends CommandHandler {
  constructor(
    private readonly optimizationRepository: OptimizationRepository,
    private readonly recommendationRepository: RecommendationRepository,
    private readonly integrationEventPublisher: IntegrationEventPublisher,
    private readonly optimizationTriggerPolicy: OptimizationTriggerPolicy,
    private readonly routeInputQuery: RouteOptimizationInputQuery,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(request: UseCaseRequest<QueueOptimizationCommand>): Promise<void> {
    const { context, input: command } = request;
    const routeId = RouteReference.from(command.routeId);
    await this.execUseCaseTrx(async () => {
      const eventsFrom: DomainEventsSource[] = [];
      const active =
        await this.optimizationRepository.findActiveByRouteIdForUpdate(
          context.tenantId,
          routeId,
        );
      const routeInput = await this.routeInputQuery.get(
        context.tenantId,
        command.routeId,
      );
      if (!routeInput) {
        throw new AggregateNotFoundException("Route");
      }

      if (
        !this.optimizationTriggerPolicy.shouldReoptimize({
          currentInputVersion: routeInput.inputVersion,
          previousInputVersion: active?.aggregate.inputVersion,
        })
      ) {
        return { result: undefined, eventsFrom };
      }

      const optimization = Optimization.queue({
        routeId,
        inputVersion: routeInput.inputVersion,
      });
      if (active) {
        active.aggregate.cancel();
        await this.optimizationRepository.save(context.tenantId, active);
        eventsFrom.push(active.aggregate);
      }

      await this.optimizationRepository.add(context.tenantId, optimization);
      eventsFrom.push(optimization);

      // The route lock taken above keeps an optimization from adding another one.
      const pending = await this.recommendationRepository.findPendingByRouteId(
        context.tenantId,
        routeId,
      );
      for (const recommendation of pending) {
        recommendation.aggregate.expire();
        await this.recommendationRepository.save(
          context.tenantId,
          recommendation,
        );
        eventsFrom.push(recommendation.aggregate);
      }

      await this.integrationEventPublisher.publish(
        decisionIntelligenceIntegrationEventFactory.create(
          optimizationJobEnqueuedV1,
          {
            tenantid: context.tenantId,
            subject: optimization.id.value,
            data: {
              optimizationId: optimization.id.value,
              tenantId: context.tenantId,
            },
          },
        ),
      );

      return { result: undefined, eventsFrom };
    });
  }
}
