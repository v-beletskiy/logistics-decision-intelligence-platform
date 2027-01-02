import { Injectable } from "@nestjs/common";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { CommandHandler } from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { RecommendationId } from "../../../domain/recommendation-id.js";
import { RecommendationStatus } from "../../../domain/recommendation.enums.js";
import { RecommendationRepository } from "../../../domain/recommendation.repository.js";
import type { FailRecommendationAnalysisCommand } from "./fail-recommendation-analysis.command.js";

@Injectable()
export class FailRecommendationAnalysisHandler extends CommandHandler {
  constructor(
    private readonly recommendationRepository: RecommendationRepository,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(command: FailRecommendationAnalysisCommand): Promise<void> {
    await this.execUseCaseTrx(async () => {
      const loaded = await this.recommendationRepository.findById(
        command.tenantId,
        RecommendationId.from(command.recommendationId),
      );
      if (!loaded) throw new AggregateNotFoundException("Recommendation");
      if (
        loaded.aggregate.status !== RecommendationStatus.Pending ||
        !loaded.aggregate.failAnalysis(command.requestEventId)
      ) {
        return { result: undefined, eventsFrom: [] };
      }

      await this.recommendationRepository.save(command.tenantId, loaded);
      return { result: undefined, eventsFrom: [loaded.aggregate] };
    });
  }
}
