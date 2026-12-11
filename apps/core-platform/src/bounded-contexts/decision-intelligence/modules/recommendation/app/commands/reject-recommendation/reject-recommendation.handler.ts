import { Injectable } from "@nestjs/common";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import { RecommendationId } from "../../../domain/recommendation-id.js";
import { RecommendationRepository } from "../../../domain/recommendation.repository.js";
import { RejectRecommendationCommand } from "./reject-recommendation.command.js";

@Injectable()
export class RejectRecommendationHandler extends CommandHandler {
  constructor(
    private readonly recommendations: RecommendationRepository,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  @Authorized(Permission.RecommendationReject)
  async exec(
    request: UseCaseRequest<RejectRecommendationCommand>,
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

      loaded.aggregate.reject();
      await this.recommendations.save(tenantId, loaded);
      return { result: undefined, eventsFrom: [loaded.aggregate] };
    });
  }
}
