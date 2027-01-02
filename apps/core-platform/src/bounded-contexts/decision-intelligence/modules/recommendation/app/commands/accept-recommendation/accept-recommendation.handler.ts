import { Injectable } from "@nestjs/common";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { InternalApplicationEventBus } from "../../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import { RecommendationType } from "../../../../../domain/recommendation-type.enum.js";
import { recommendationAcceptedAppEvent } from "../../../../../public-api/events/recommendation-accepted.application-event.js";
import { OptimizationStatus } from "../../../../optimization/domain/optimization.aggregate.js";
import { OptimizationRepository } from "../../../../optimization/domain/optimization.repository.js";
import { RecommendationId } from "../../../domain/recommendation-id.js";
import { RecommendationRepository } from "../../../domain/recommendation.repository.js";
import {
  InvalidRecommendationOptimizationException,
  RecommendationProposalScheduleRequiredException,
} from "../../recommendation.exceptions.js";
import { AcceptRecommendationCommand } from "./accept-recommendation.command.js";

@Injectable()
export class AcceptRecommendationHandler extends CommandHandler {
  constructor(
    private readonly recommendations: RecommendationRepository,
    private readonly optimizations: OptimizationRepository,
    private readonly applicationEventBus: InternalApplicationEventBus,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  @Authorized(Permission.RecommendationAccept)
  async exec(
    request: UseCaseRequest<AcceptRecommendationCommand>,
  ): Promise<void> {
    const {
      context: { tenantId },
      input,
    } = request;
    await this.execUseCaseTrx(async () => {
      const loaded = await this.recommendations.findById(
        tenantId,
        RecommendationId.from(input.recommendationId),
      );
      if (!loaded) throw new AggregateNotFoundException("Recommendation");

      const recommendation = loaded.aggregate;
      recommendation.accept();
      const scheduledStops = recommendation.proposedRoutePlan?.scheduledStops;
      if (
        recommendation.type !== RecommendationType.OptimizeRoutePlan ||
        !scheduledStops
      ) {
        throw new RecommendationProposalScheduleRequiredException();
      }

      const optimization = await this.optimizations.findById(
        tenantId,
        recommendation.optimizationId,
      );
      if (
        !optimization ||
        optimization.aggregate.status !== OptimizationStatus.Completed ||
        !optimization.aggregate.routeId.equals(recommendation.routeId)
      ) {
        throw new InvalidRecommendationOptimizationException();
      }

      // Applying the plan locks the route. Commands that expire recommendations
      // lock the route first too, so the order here prevents a deadlock.
      await this.applicationEventBus.publish(
        recommendationAcceptedAppEvent({
          tenantId,
          routeId: recommendation.routeId.value,
          inputVersion: optimization.aggregate.inputVersion,
          orderedStops: scheduledStops.map(({ routeStopId, schedule }) => ({
            routeStopId: routeStopId.value,
            ...schedule,
          })),
        }),
      );
      await this.recommendations.save(tenantId, loaded);
      return { result: undefined, eventsFrom: [recommendation] };
    });
  }
}
