import { Injectable } from "@nestjs/common";
import { recommendationAnalysisRequestedV1 } from "@logistics-decision-intelligence/integration-event-contracts";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import {
  CommandHandler,
  type DomainEventsSource,
  type TransactionalCommandResult,
} from "../../../../../../../shared/app/handlers/command-handler.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { IntegrationEventPublisher } from "../../../../../../../shared/app/messaging/integration-event-publisher.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { decisionIntelligenceIntegrationEventFactory } from "../../../../../app/decision-intelligence-integration-events.js";
import type { RouteReference } from "../../../../../domain/route-reference.js";
import { OptimizationId } from "../../../domain/optimization-id.js";
import {
  type Optimization,
  OptimizationStatus,
} from "../../../domain/optimization.aggregate.js";
import {
  type LoadedOptimization,
  OptimizationRepository,
} from "../../../domain/optimization.repository.js";
import { RouteOptimizationEvaluator } from "../../../domain/route-optimization-evaluator.js";
import { Recommendation } from "../../../../recommendation/domain/recommendation.aggregate.js";
import { RecommendationRepository } from "../../../../recommendation/domain/recommendation.repository.js";
import { RecommendationType } from "../../../../../domain/recommendation-type.enum.js";
import { RecommendationMetric } from "../../../../../domain/recommendation-metric.enum.js";
import { MeasurementUnit } from "../../../../../domain/measurement-unit.enum.js";
import { RecommendationFact } from "../../../../../domain/recommendation-fact.entity.js";
import { CandidateRecommendation } from "../../../domain/candidate-recommendation.value-object.js";
import { RouteStopReference } from "../../../../../domain/route-stop-reference.js";
import { ProposedRoutePlan } from "../../../../recommendation/domain/proposed-route-plan.value-object.js";
import { CostMatrixProvider } from "../../ports/cost-matrix-provider.js";
import {
  type RouteOptimizationInput,
  RouteOptimizationInputQuery,
} from "../../ports/route-optimization-input.query.js";
import { RouteOptimizer } from "../../ports/route-optimizer.js";
import { ExecuteOptimizationCommand } from "./execute-optimization.command.js";

type InvalidInputReason = "missing-route" | "stale-input";

@Injectable()
export class ExecuteOptimizationHandler extends CommandHandler {
  constructor(
    private readonly optimizationRepository: OptimizationRepository,
    private readonly recommendationRepository: RecommendationRepository,
    private readonly matrixProvider: CostMatrixProvider,
    private readonly routeOptimizer: RouteOptimizer,
    private readonly evaluator: RouteOptimizationEvaluator,
    private readonly routeInputQuery: RouteOptimizationInputQuery,
    private readonly integrationEventPublisher: IntegrationEventPublisher,
    trxManager: TrxManager,
    domainEventBus: DomainEventBus,
  ) {
    super(trxManager, domainEventBus);
  }

  async exec(command: ExecuteOptimizationCommand): Promise<void> {
    const { tenantId, optimizationId } = command;
    const loaded = await this.optimizationRepository.findById(
      tenantId,
      OptimizationId.from(optimizationId),
    );
    if (!loaded) {
      throw new AggregateNotFoundException("Optimization");
    }
    const optimization = loaded.aggregate;
    if (optimization.status !== OptimizationStatus.Queued) {
      return;
    }

    const input = await this.routeInputQuery.get(
      tenantId,
      optimization.routeId.value,
    );
    if (!input) {
      await this.stopQueuedOptimization(tenantId, optimization, "missing-route");
      return;
    }
    if (optimization.inputVersion !== input.inputVersion) {
      await this.stopQueuedOptimization(tenantId, optimization, "stale-input");
      return;
    }

    const candidate = await this.calculateCandidate(optimization.routeId, input);
    await this.finalizeOptimization(tenantId, optimization, candidate);
  }

  private async calculateCandidate(
    routeId: RouteReference,
    input: RouteOptimizationInput,
  ): Promise<CandidateRecommendation | undefined> {
    const optimizationStops = [input.fixedOrigin, ...input.stops];
    const matrix = await this.matrixProvider.compute(
      optimizationStops.map((stop) => stop.location),
    );
    const solution = await this.routeOptimizer.optimize({
      fixedOrigin: input.fixedOrigin,
      stops: input.stops,
      matrix,
    });
    const evaluation = this.evaluator.evaluate({
      stops: optimizationStops,
      matrix,
      orderedStopIndexes: solution.orderedStops.map(
        ({ stopIndex }) => stopIndex,
      ),
    });
    if (evaluation.score > 0) {
      return CandidateRecommendation.create({
        routeId,
        type: RecommendationType.OptimizeRoutePlan,
        proposedRoutePlan: ProposedRoutePlan.create({
          orderedStops: solution.orderedStops.map(
            ({ stopIndex, ...schedule }) => ({
              routeStopId: RouteStopReference.from(
                optimizationStops[stopIndex]?.routeStopId,
              ),
              schedule,
            }),
          ),
        }),
        facts: [
          RecommendationFact.create({
            metric: RecommendationMetric.TotalDistance,
            baselineValue: evaluation.baseline.distanceKm,
            recommendedValue: evaluation.recommended.distanceKm,
            unit: MeasurementUnit.Kilometers,
            improvement: evaluation.distanceImprovementPercent,
          }),
          RecommendationFact.create({
            metric: RecommendationMetric.TotalDuration,
            baselineValue: evaluation.baseline.durationSeconds,
            recommendedValue: evaluation.recommended.durationSeconds,
            unit: MeasurementUnit.Seconds,
            improvement: evaluation.durationImprovementPercent,
          }),
        ],
        score: evaluation.score,
      });
    }
    return undefined;
  }

  private async finalizeOptimization(
    tenantId: string,
    queuedOptimization: Optimization,
    candidate: CandidateRecommendation | undefined,
  ): Promise<void> {
    await this.execUseCaseTrx(async () => {
      const current = await this.findQueuedForUpdate(
        tenantId,
        queuedOptimization,
      );
      if (!current) {
        return { result: undefined, eventsFrom: [] };
      }
      const currentInput = await this.routeInputQuery.get(
        tenantId,
        current.aggregate.routeId.value,
      );
      if (!currentInput) {
        return this.saveInvalidInputOutcome(tenantId, current, "missing-route");
      }
      if (current.aggregate.inputVersion !== currentInput.inputVersion) {
        return this.saveInvalidInputOutcome(tenantId, current, "stale-input");
      }

      const optimization = current.aggregate;
      optimization.start(currentInput.inputVersion);

      const recommendations = candidate
        ? [
            Recommendation.create({
              routeId: candidate.routeId,
              optimizationId: optimization.id,
              type: candidate.type,
              proposedRoutePlan: candidate.proposedRoutePlan,
              facts: candidate.facts,
              score: candidate.score,
            }),
          ]
        : [];

      await this.saveRecommendationsAndRequestAnalysis(
        tenantId,
        recommendations,
      );

      optimization.complete();
      await this.optimizationRepository.save(tenantId, current);

      return {
        result: undefined,
        eventsFrom: [
          optimization,
          ...recommendations,
        ] satisfies DomainEventsSource[],
      };
    });
  }

  private async saveRecommendationsAndRequestAnalysis(
    tenantId: string,
    recommendations: readonly Recommendation[],
  ): Promise<void> {
    const analysisRequests = recommendations.map((recommendation) => {
      const event = decisionIntelligenceIntegrationEventFactory.create(
        recommendationAnalysisRequestedV1,
        {
          tenantid: tenantId,
          subject: `recommendation/${recommendation.id.value}`,
          data: {
            recommendationId: recommendation.id.value,
            routeId: recommendation.routeId.value,
          },
        },
      );
      recommendation.requestAnalysis(event.id);
      return event;
    });
    await this.recommendationRepository.addMany(tenantId, recommendations);
    await this.integrationEventPublisher.publishMany(analysisRequests);
  }

  private async findQueuedForUpdate(
    tenantId: string,
    optimization: Optimization,
  ) {
    const active =
      await this.optimizationRepository.findActiveByRouteIdForUpdate(
        tenantId,
        optimization.routeId,
      );
    return active?.aggregate.id.equals(optimization.id) &&
      active.aggregate.status === OptimizationStatus.Queued
      ? active
      : null;
  }

  private async stopQueuedOptimization(
    tenantId: string,
    optimization: Optimization,
    reason: InvalidInputReason,
  ): Promise<void> {
    await this.execUseCaseTrx(async () => {
      const loaded = await this.findQueuedForUpdate(tenantId, optimization);
      if (!loaded) {
        return { result: undefined, eventsFrom: [] };
      }

      return this.saveInvalidInputOutcome(tenantId, loaded, reason);
    });
  }

  private async saveInvalidInputOutcome(
    tenantId: string,
    loaded: LoadedOptimization,
    reason: InvalidInputReason,
  ): Promise<TransactionalCommandResult<void>> {
    const optimization = loaded.aggregate;
    if (reason === "missing-route") {
      optimization.fail();
    } else {
      optimization.cancel();
    }

    await this.optimizationRepository.save(tenantId, loaded);
    return { result: undefined, eventsFrom: [optimization] };
  }
}
