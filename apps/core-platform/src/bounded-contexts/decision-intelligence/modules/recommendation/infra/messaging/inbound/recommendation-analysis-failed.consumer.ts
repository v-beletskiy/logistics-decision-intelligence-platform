import { Inject, Injectable } from "@nestjs/common";
import { recommendationAnalysisFailedV1 } from "@logistics-decision-intelligence/integration-event-contracts";

import { ApplicationException } from "../../../../../../../shared/app/app.exceptions.js";
import { DomainException } from "../../../../../../../shared/domain/domain.exceptions.js";
import {
  APP_CONFIG,
  type WorkerAppConfig,
} from "../../../../../../../shared/infra/config/app-config.js";
import { NonRetryableMessageException } from "../../../../../../../shared/infra/messaging/integration/errors.js";
import { IntegrationJobWorker } from "../../../../../../../shared/infra/messaging/integration/inbound/integration-job-worker.js";
import { RabbitMqIntegrationEventConsumer } from "../../../../../../../shared/infra/messaging/integration/inbound/rabbitmq-integration-event-consumer.js";
import { defineSubscription } from "../../../../../../../shared/infra/messaging/integration/inbound/integration-subscription.js";
import { FailRecommendationAnalysisCommand } from "../../../app/commands/fail-recommendation-analysis/fail-recommendation-analysis.command.js";
import { FailRecommendationAnalysisHandler } from "../../../app/commands/fail-recommendation-analysis/fail-recommendation-analysis.handler.js";

export const RECOMMENDATION_ANALYSIS_FAILED_SUBSCRIPTION =
  defineSubscription({
    consumerId:
      "core-platform.decision-intelligence.recommendation-analysis-failed.v1",
    queue: "core-platform.decision-intelligence.recommendation-analysis-failed",
    contracts: [recommendationAnalysisFailedV1],
  });

@Injectable()
export class RecommendationAnalysisFailedConsumer extends IntegrationJobWorker {
  constructor(
    private readonly consumer: RabbitMqIntegrationEventConsumer,
    private readonly failRecommendationAnalysis: FailRecommendationAnalysisHandler,
    @Inject(APP_CONFIG) config: WorkerAppConfig,
  ) {
    super(config);
  }

  protected async subscribe(): Promise<void> {
    await this.consumer.subscribe({
      ...RECOMMENDATION_ANALYSIS_FAILED_SUBSCRIPTION,
      handle: async (event) => {
        try {
          await this.failRecommendationAnalysis.exec(
            new FailRecommendationAnalysisCommand(
              event.tenantid,
              event.data.recommendationId,
              event.data.requestEventId,
            ),
          );
        } catch (error: unknown) {
          if (
            error instanceof ApplicationException ||
            error instanceof DomainException
          ) {
            throw new NonRetryableMessageException(error.message);
          }
          throw error;
        }
      },
    });
  }
}
