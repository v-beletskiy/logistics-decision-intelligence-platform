import assert from "node:assert/strict";
import test from "node:test";

import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { MeasurementUnit } from "../../../../../domain/measurement-unit.enum.js";
import { RecommendationFact } from "../../../../../domain/recommendation-fact.entity.js";
import { RecommendationMetric } from "../../../../../domain/recommendation-metric.enum.js";
import { RecommendationType } from "../../../../../domain/recommendation-type.enum.js";
import { RouteReference } from "../../../../../domain/route-reference.js";
import { RouteStopReference } from "../../../../../domain/route-stop-reference.js";
import { ProposedRoutePlan } from "../../../../recommendation/domain/proposed-route-plan.value-object.js";
import { Recommendation } from "../../../../recommendation/domain/recommendation.aggregate.js";
import { RecommendationStatus } from "../../../../recommendation/domain/recommendation.enums.js";
import {
  RecommendationRepository,
  type LoadedRecommendation,
} from "../../../../recommendation/domain/recommendation.repository.js";
import {
  Optimization,
  OptimizationStatus,
} from "../../../domain/optimization.aggregate.js";
import { OptimizationId } from "../../../domain/optimization-id.js";
import {
  OptimizationRepository,
  type LoadedOptimization,
} from "../../../domain/optimization.repository.js";
import { CloseRouteOptimizationCommand } from "./close-route-optimization.command.js";
import { CloseRouteOptimizationHandler } from "./close-route-optimization.handler.js";

const tenantId = "11111111-1111-4111-8111-111111111111";
const routeId = "22222222-2222-4222-8222-222222222222";

class ImmediateTrxManager extends TrxManager {
  run<TResult>(operation: () => Promise<TResult>): Promise<TResult> {
    return operation();
  }
}

class DiscardingDomainEventBus extends DomainEventBus {
  async publish(): Promise<void> {}
}

class StubOptimizationRepository extends OptimizationRepository {
  readonly saved: LoadedOptimization[] = [];

  constructor(private readonly active: LoadedOptimization | null) {
    super();
  }

  async findActiveByRouteIdForUpdate(): Promise<LoadedOptimization | null> {
    return this.active;
  }

  async save(
    _tenantId: string,
    optimization: LoadedOptimization,
  ): Promise<string> {
    this.saved.push(optimization);
    return "2";
  }

  async findById(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async add(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async delete(): Promise<never> {
    throw new Error("Not used by this test.");
  }
}

class PendingRecommendationRepository extends RecommendationRepository {
  readonly saved: LoadedRecommendation[] = [];

  constructor(private readonly pending: readonly LoadedRecommendation[] = []) {
    super();
  }

  async findPendingByRouteId(): Promise<readonly LoadedRecommendation[]> {
    return this.pending;
  }

  async save(
    _tenantId: string,
    recommendation: LoadedRecommendation,
  ): Promise<string> {
    this.saved.push(recommendation);
    return "2";
  }

  async findById(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async findPending(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async add(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async addMany(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async delete(): Promise<never> {
    throw new Error("Not used by this test.");
  }
}

function pendingRecommendation(): LoadedRecommendation {
  const aggregate = Recommendation.create({
    routeId: RouteReference.from(routeId),
    optimizationId: OptimizationId.generate(),
    type: RecommendationType.OptimizeRoutePlan,
    proposedRoutePlan: ProposedRoutePlan.create({
      orderedStops: [
        "55555555-5555-4555-8555-555555555555",
        "66666666-6666-4666-8666-666666666666",
      ].map((stopId, index) => ({
        routeStopId: RouteStopReference.from(stopId),
        schedule: {
          plannedArrivalAt: new Date(Date.UTC(2026, 0, 1, 10 + index)),
          plannedDepartureAt: new Date(Date.UTC(2026, 0, 1, 10 + index, 5)),
          serviceDurationSeconds: 300,
        },
      })),
    }),
    facts: [
      RecommendationFact.create({
        metric: RecommendationMetric.TotalDistance,
        baselineValue: 100,
        recommendedValue: 90,
        unit: MeasurementUnit.Kilometers,
        improvement: -10,
      }),
    ],
    score: 10,
  });
  aggregate.pullDomainEvents();
  return { aggregate, expectedRevision: "1" };
}

async function close(
  active: LoadedOptimization | null,
  pending: readonly LoadedRecommendation[],
) {
  const optimizations = new StubOptimizationRepository(active);
  const recommendations = new PendingRecommendationRepository(pending);
  await new CloseRouteOptimizationHandler(
    optimizations,
    recommendations,
    new ImmediateTrxManager(),
    new DiscardingDomainEventBus(),
  ).exec(new CloseRouteOptimizationCommand(tenantId, routeId));
  return { optimizations, recommendations };
}

test("cancels the active optimization and expires pending proposals", async () => {
  const active: LoadedOptimization = {
    aggregate: Optimization.reconstitute(OptimizationId.generate(), {
      routeId: RouteReference.from(routeId),
      status: OptimizationStatus.Queued,
      inputVersion: "snapshot-1",
    }),
    expectedRevision: "1",
  };
  const proposal = pendingRecommendation();

  const { optimizations, recommendations } = await close(active, [proposal]);

  assert.equal(active.aggregate.status, OptimizationStatus.Cancelled);
  assert.deepEqual(optimizations.saved, [active]);
  assert.equal(proposal.aggregate.status, RecommendationStatus.Expired);
  assert.deepEqual(recommendations.saved, [proposal]);
});

test("changes nothing for a route without optimization or proposals", async () => {
  const { optimizations, recommendations } = await close(null, []);

  assert.equal(optimizations.saved.length, 0);
  assert.equal(recommendations.saved.length, 0);
});
