import assert from "node:assert/strict";
import test from "node:test";

import type { CloudEvent } from "@logistics-decision-intelligence/integration-events";

import type { DomainEvent } from "../../../../../../../shared/domain/domain-event.js";
import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import { IntegrationEventPublisher } from "../../../../../../../shared/app/messaging/integration-event-publisher.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import { UseCaseContext } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { SYSTEM_PRINCIPALS } from "../../../../../../../shared/modules/access-control/app/identity/system-principals.js";
import {
  RouteOptimizationInputQuery,
  type RouteOptimizationInput,
} from "../../ports/route-optimization-input.query.js";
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
import { OptimizationStopOperationType } from "../../../domain/optimization-stop.js";
import {
  OptimizationRepository,
  type LoadedOptimization,
} from "../../../domain/optimization.repository.js";
import { RouteOptimizationTriggerPolicy } from "../../../domain/route-optimization-trigger.policy.js";
import { QueueOptimizationCommand } from "./queue-optimization.command.js";
import { QueueOptimizationHandler } from "./queue-optimization.handler.js";

const tenantId = "11111111-1111-4111-8111-111111111111";
const routeId = "22222222-2222-4222-8222-222222222222";

class ImmediateTrxManager extends TrxManager {
  run<TResult>(operation: () => Promise<TResult>): Promise<TResult> {
    return operation();
  }
}

class RecordingDomainEventBus extends DomainEventBus {
  readonly events: DomainEvent[] = [];

  async publish(event: DomainEvent): Promise<void> {
    this.events.push(event);
  }
}

class RecordingIntegrationEventPublisher extends IntegrationEventPublisher {
  readonly events: CloudEvent[] = [];

  async publishMany(events: readonly CloudEvent[]): Promise<void> {
    this.events.push(...events);
  }
}

class StubRouteOptimizationInputQuery extends RouteOptimizationInputQuery {
  constructor(
    private readonly input: RouteOptimizationInput,
    private readonly onRead = () => {},
  ) {
    super();
  }

  async get(): Promise<RouteOptimizationInput> {
    this.onRead();
    return this.input;
  }
}

class StubOptimizationRepository extends OptimizationRepository {
  readonly saved: LoadedOptimization[] = [];
  readonly added: Optimization[] = [];
  findCalls = 0;

  constructor(
    private readonly activeResults: readonly (LoadedOptimization | null)[],
  ) {
    super();
  }

  async findActiveByRouteIdForUpdate(): Promise<LoadedOptimization | null> {
    const result = this.activeResults[this.findCalls];
    this.findCalls += 1;
    return result ?? null;
  }

  async add(_tenantId: string, optimization: Optimization): Promise<void> {
    this.added.push(optimization);
  }

  async save(
    _tenantId: string,
    loadedOptimization: LoadedOptimization,
  ): Promise<string> {
    this.saved.push(loadedOptimization);
    return "2";
  }

  async findById(): Promise<LoadedOptimization | null> {
    throw new Error("Not used by this test.");
  }

  async delete(): Promise<void> {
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

function routeInput(inputVersion: string): RouteOptimizationInput {
  const plannedArrivalAt = new Date("2026-01-01T10:00:00.000Z");
  const plannedDepartureAt = new Date("2026-01-01T10:05:00.000Z");
  return {
    routeId,
    inputVersion,
    fixedOrigin: {
      routeStopId: "33333333-3333-4333-8333-333333333334",
      shipmentId: "33333333-3333-4333-8333-333333333333",
      operationType: OptimizationStopOperationType.Pickup,
      location: { latitude: 50.45, longitude: 30.52 },
      requestedTimeWindowStartAt: plannedArrivalAt,
      requestedTimeWindowEndAt: plannedDepartureAt,
      plannedArrivalAt,
      plannedDepartureAt,
      serviceDurationSeconds: 300,
    },
    stops: [],
  };
}

function loadedOptimization(inputVersion: string): LoadedOptimization {
  const aggregate = Optimization.reconstitute(OptimizationId.generate(), {
    routeId: RouteReference.from(routeId),
    status: OptimizationStatus.Queued,
    inputVersion,
  });
  return { aggregate, expectedRevision: "1" };
}

function context(): UseCaseContext {
  return UseCaseContext.fromIdentity({
    ...SYSTEM_PRINCIPALS.decisionIntelligenceOptimization,
    tenantId,
  });
}

test("replaces an older active optimization and expires its route's proposals", async () => {
  const active = loadedOptimization("snapshot-1");
  const repository = new StubOptimizationRepository([active]);
  const outdated = pendingRecommendation();
  const recommendations = new PendingRecommendationRepository([outdated]);
  const integrationEvents = new RecordingIntegrationEventPublisher();
  const domainEvents = new RecordingDomainEventBus();
  const handler = new QueueOptimizationHandler(
    repository,
    recommendations,
    integrationEvents,
    new RouteOptimizationTriggerPolicy(),
    new StubRouteOptimizationInputQuery(routeInput("snapshot-2"), () => {
      assert.equal(repository.findCalls, 1);
    }),
    new ImmediateTrxManager(),
    domainEvents,
  );

  await handler.exec({
    context: context(),
    input: new QueueOptimizationCommand(routeId),
  });

  assert.equal(active.aggregate.status, OptimizationStatus.Cancelled);
  assert.equal(repository.saved.length, 1);
  assert.equal(repository.added.length, 1);
  assert.equal(repository.added[0]?.inputVersion, "snapshot-2");
  assert.equal(integrationEvents.events.length, 1);
  assert.equal(outdated.aggregate.status, RecommendationStatus.Expired);
  assert.deepEqual(recommendations.saved, [outdated]);
  assert.equal(domainEvents.events.length, 3);
});

test("does not replace an active optimization for the same input version", async () => {
  const active = loadedOptimization("snapshot-2");
  const repository = new StubOptimizationRepository([active]);
  const recommendations = new PendingRecommendationRepository([
    pendingRecommendation(),
  ]);
  const integrationEvents = new RecordingIntegrationEventPublisher();
  const handler = new QueueOptimizationHandler(
    repository,
    recommendations,
    integrationEvents,
    new RouteOptimizationTriggerPolicy(),
    new StubRouteOptimizationInputQuery(routeInput("snapshot-2")),
    new ImmediateTrxManager(),
    new RecordingDomainEventBus(),
  );

  await handler.exec({
    context: context(),
    input: new QueueOptimizationCommand(routeId),
  });

  assert.equal(repository.findCalls, 1);
  assert.equal(repository.added.length, 0);
  assert.equal(repository.saved.length, 0);
  assert.equal(recommendations.saved.length, 0);
  assert.equal(integrationEvents.events.length, 0);
});
