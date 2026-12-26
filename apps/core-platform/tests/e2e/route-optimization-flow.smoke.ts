import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { Pool } from "pg";
import { connect } from "amqplib";

import {
  createRouteBody,
  createShipmentBody,
  routeOptimizationShipments,
} from "./fixtures/route-optimization-flow.fixture.ts";
import {
  createApiRequest,
  requiredEnvironment,
  showStep,
  verbose,
  waitFor,
} from "./support/smoke-test.ts";

type ApiRequest = ReturnType<typeof createApiRequest>;

interface SmokeContext {
  readonly api: ApiRequest;
  readonly database: Pool;
  readonly tenantId: string;
}

interface ShipmentFixture {
  readonly id: string;
  readonly body: ReturnType<typeof createShipmentBody>;
}

interface OptimizedRoute {
  readonly id: string;
  readonly revision: number;
  readonly inputVersion: string;
  readonly recommendation: RecommendationsResponse["items"][number];
}

interface OptimizationRow {
  readonly id: string;
  readonly input_version: string;
  readonly status: string;
}

interface ScheduledStop {
  readonly routeStopId: string;
  readonly plannedArrivalAt: string;
  readonly plannedDepartureAt: string;
}

interface RecommendationsResponse {
  readonly items: readonly {
    readonly id: string;
    readonly status: string;
    readonly optimizationId: string;
    readonly type: string;
    readonly score: number;
    readonly facts: readonly {
      readonly baselineValue: number;
      readonly recommendedValue: number;
    }[];
    readonly analysisStatus: string;
    readonly analysis?: unknown;
    readonly proposedRouteStopIds: readonly string[];
    readonly proposedRouteStops?: readonly ScheduledStop[];
  }[];
}

async function runRouteOptimizationSmoke(): Promise<void> {
  const tenantId = requiredEnvironment("SMOKE_TENANT_ID");
  const database = new Pool({
    connectionString: requiredEnvironment("DATABASE_URL"),
  });

  try {
    await verifyRoutingServices();
    const api = await signIn();
    const context = { api, database, tenantId };
    const shipments = await createShipments(api);
    const shipmentIds = shipments.map(({ id }) => id);

    await verifyMissingShipmentRejectsRoute(api, shipmentIds);
    const route = await verifyRouteGetsImprovingRecommendation(
      context,
      shipmentIds,
    );
    await verifyAiAnalysis(context, route);
    const editedShipment = await verifyTimeWindowEditReoptimizes(
      context,
      route,
      shipments[1],
    );
    const shipment = await verifyWeightEditSkipsOptimization(
      context,
      route,
      editedShipment,
    );
    await verifyQueueingFailureRollsBackShipmentEdit(context, route, shipment);
    const concurrentRouteId = await verifyConcurrentRouteCreationAndShipmentEdit(
      context,
      route.id,
      shipmentIds,
      shipment,
    );
    await verifyCancelledRouteIsSkipped(
      context,
      route.id,
      concurrentRouteId,
      shipment,
    );
    await verifyAcceptance(context, shipmentIds);
    await verifyLegacyProposalCanStillBeRejected(context, shipmentIds);
  } finally {
    await database.end();
  }
}

async function verifyMissingShipmentRejectsRoute(
  api: ApiRequest,
  shipmentIds: readonly string[],
): Promise<void> {
  const shipmentIdsWithMissing = [shipmentIds[0], shipmentIds[1], randomUUID()];
  await api("/api/v1/routes", {
    method: "POST",
    body: createRouteBody(shipmentIdsWithMissing),
    status: 404,
  });
  console.log("Route creation rejected a missing shipment.");
}

async function verifyRouteGetsImprovingRecommendation(
  context: SmokeContext,
  shipmentIds: readonly string[],
): Promise<OptimizedRoute> {
  const routeId = await createRoute(context.api, shipmentIds);
  const revision = await routeRevision(context, routeId);
  const originalStops = await liveStops(context, routeId);
  await showStops(context, `Route ${routeId}: original stops`, shipmentIds, originalStops);
  const optimization = await completedOptimization(context, routeId, 1);
  showStep("Optimization", optimization);
  const items = await listRecommendations(context.api, routeId);
  assert.equal(items.length, 1);
  const [recommendation] = items;
  const { id, type, status, score, facts } = recommendation;
  showStep("Recommendation", { id, type, status, score, facts });
  await showStops(
    context,
    "Recommendation: proposed stops",
    shipmentIds,
    recommendation.proposedRouteStops ?? [],
  );
  assert.equal(recommendation.optimizationId, optimization.id);
  assert.equal(recommendation.type, "OPTIMIZE_ROUTE_PLAN");
  assert.ok(recommendation.score > 0);
  assert.ok(
    recommendation.facts.some(
      (fact) => fact.recommendedValue < fact.baselineValue,
    ),
  );

  const originalOrder = originalStops.map(({ routeStopId }) => routeStopId);
  const schedule = recommendation.proposedRouteStops;
  assert.ok(schedule);
  assert.deepEqual(
    schedule.map(({ routeStopId }) => routeStopId),
    recommendation.proposedRouteStopIds,
  );
  assert.deepEqual(schedule[0], originalStops[0]);
  for (const [index, stop] of schedule.entries()) {
    assert.ok(
      Date.parse(stop.plannedDepartureAt) >= Date.parse(stop.plannedArrivalAt),
    );
    if (index > 0) {
      assert.ok(
        Date.parse(stop.plannedArrivalAt) >=
          Date.parse(schedule[index - 1].plannedDepartureAt),
      );
    }
  }
  assert.equal(recommendation.proposedRouteStopIds[0], originalOrder[0]);
  assert.deepEqual(
    new Set(recommendation.proposedRouteStopIds),
    new Set(originalOrder),
  );
  assert.notDeepEqual(recommendation.proposedRouteStopIds, originalOrder);
  console.log("Created a route and read an improving recommendation from Core.");

  return {
    id: routeId,
    revision,
    inputVersion: optimization.input_version,
    recommendation,
  };
}

async function verifyTimeWindowEditReoptimizes(
  context: SmokeContext,
  route: OptimizedRoute,
  shipment: ShipmentFixture,
): Promise<ShipmentFixture> {
  const updatedShipment = withDeliveryWindowEnd(shipment, "2030-01-11T00:00:00.000Z");
  await updateShipment(context.api, updatedShipment);

  const stale = await decide(
    context.api,
    route.recommendation.id,
    "acceptance",
    409,
  );
  assert.equal(
    stale?.type,
    "urn:problem:logistics:operational-workspace.route.planning-input-changed",
  );
  assert.equal(await recommendationStatus(context, route), "PENDING");
  const optimization = await completedOptimization(context, route.id, 2);
  assert.notEqual(optimization.input_version, route.inputVersion);
  assert.equal(await routeRevision(context, route.id), route.revision);
  console.log("A time-window edit changed the snapshot version without updating the route.");
  return updatedShipment;
}

async function verifyWeightEditSkipsOptimization(
  context: SmokeContext,
  route: OptimizedRoute,
  shipment: ShipmentFixture,
): Promise<ShipmentFixture> {
  const updatedShipment = structuredClone(shipment);
  updatedShipment.body.weight.value = 120;
  await updateShipment(context.api, updatedShipment);

  assert.equal(await routeRevision(context, route.id), route.revision);
  assert.equal((await optimizations(context, route.id)).length, 2);
  console.log("A weight edit queued no job.");
  return updatedShipment;
}

async function verifyQueueingFailureRollsBackShipmentEdit(
  context: SmokeContext,
  route: OptimizedRoute,
  shipment: ShipmentFixture,
): Promise<void> {
  const { api, database, tenantId } = context;
  await database.query(`ALTER TABLE decision_intelligence.optimizations
    ADD CONSTRAINT smoke_reject_queued_job CHECK (status <> 'QUEUED')`);
  try {
    const rejectedEdit = withDeliveryWindowEnd(shipment, "2030-01-12T00:00:00.000Z");
    await updateShipment(api, rejectedEdit, 500);

    assert.equal(await routeRevision(context, route.id), route.revision);
    assert.equal((await optimizations(context, route.id)).length, 2);
    const { rows } = await database.query<{ delivery_end_at: Date }>(
      `SELECT delivery_end_at FROM operational_workspace.shipments
       WHERE tenant_id = $1 AND id = $2`,
      [tenantId, shipment.id],
    );
    assert.equal(
      rows[0].delivery_end_at.toISOString(),
      shipment.body.delivery.timeWindow.end,
    );
  } finally {
    await database.query(
      `ALTER TABLE decision_intelligence.optimizations DROP CONSTRAINT smoke_reject_queued_job`,
    );
  }
  console.log("A queueing failure rolled back the shipment edit.");
}

async function verifyConcurrentRouteCreationAndShipmentEdit(
  context: SmokeContext,
  existingRouteId: string,
  shipmentIds: readonly string[],
  shipment: ShipmentFixture,
): Promise<string> {
  const updatedShipment = withDeliveryWindowEnd(shipment, "2030-01-12T00:00:00.000Z");
  const newRouteId = await createRouteWhileEditingShipment(
    context,
    shipmentIds,
    updatedShipment,
  );

  await completedOptimization(context, existingRouteId, 3);
  await completedOptimization(context, newRouteId, 2);
  assert.equal(await routeRevision(context, newRouteId), 1);
  console.log("A concurrent shipment edit reoptimized both the existing route and the new route.");
  return newRouteId;
}

async function verifyCancelledRouteIsSkipped(
  context: SmokeContext,
  activeRouteId: string,
  cancelledRouteId: string,
  shipment: ShipmentFixture,
): Promise<void> {
  await context.api(`/api/v1/routes/${cancelledRouteId}/cancellation`, {
    method: "PUT",
    status: 204,
  });
  const cancelledRevision = await routeRevision(context, cancelledRouteId);

  const updatedShipment = withDeliveryWindowEnd(shipment, "2030-01-13T00:00:00.000Z");
  await updateShipment(context.api, updatedShipment);

  await completedOptimization(context, activeRouteId, 4);
  assert.equal(await routeRevision(context, cancelledRouteId), cancelledRevision);
  assert.equal((await optimizations(context, cancelledRouteId)).length, 2);
  console.log("A shipment edit skipped the cancelled route.");
}

async function verifyAcceptance(
  context: SmokeContext,
  shipmentIds: readonly string[],
): Promise<void> {
  const route = await verifyRouteGetsImprovingRecommendation(
    context,
    shipmentIds,
  );
  const original = await liveStops(context, route.id);
  const { database, api } = context;
  const { id } = route.recommendation;
  const dispatcher = await signInAs(context, "DISPATCHER");

  const planner = await signInAs(context, "PLANNER");
  await decide(planner, id, "acceptance", 403);
  await decide(planner, id, "rejection", 403);
  await decide(dispatcher, randomUUID(), "acceptance", 404);
  await decide(dispatcher, "invalid-id", "acceptance", 400);

  // Fail the route save after the recommendation and stop changes have been written.
  await database.query(`ALTER TABLE operational_workspace.routes
    ADD CONSTRAINT smoke_reject_route_revision CHECK (revision = 1) NOT VALID`);
  try {
    await decide(dispatcher, id, "acceptance", 500);
    assert.deepEqual(await liveStops(context, route.id), original);
    assert.equal(await routeRevision(context, route.id), route.revision);
    assert.equal(await recommendationStatus(context, route), "PENDING");
  } finally {
    await database.query(`ALTER TABLE operational_workspace.routes
      DROP CONSTRAINT smoke_reject_route_revision`);
  }

  await decide(dispatcher, id, "acceptance", 204);
  assert.deepEqual(
    await liveStops(context, route.id),
    route.recommendation.proposedRouteStops,
  );
  assert.equal(await routeRevision(context, route.id), route.revision + 1);
  assert.equal(await recommendationStatus(context, route), "ACCEPTED");
  assert.equal((await optimizations(context, route.id)).length, 1);
  await decide(api, id, "acceptance", 409);
  await decide(api, id, "rejection", 409);
  console.log(
    "The dispatcher applied the reviewed schedule. A failed route write rolled back acceptance.",
  );
}

async function verifyLegacyProposalCanStillBeRejected(
  context: SmokeContext,
  shipmentIds: readonly string[],
): Promise<void> {
  const route = await verifyRouteGetsImprovingRecommendation(
    context,
    shipmentIds,
  );
  const original = await liveStops(context, route.id);
  const { api, database, tenantId } = context;
  const { id } = route.recommendation;
  await database.query(
    `UPDATE decision_intelligence.recommendation_route_plan_stops
    SET planned_arrival_at = NULL, planned_departure_at = NULL, service_duration_seconds = NULL
    WHERE tenant_id = $1 AND recommendation_id = $2`,
    [tenantId, id],
  );
  await database.query(
    `UPDATE decision_intelligence.recommendations SET analysis_request_event_id = NULL
    WHERE tenant_id = $1 AND id = $2`,
    [tenantId, id],
  );

  const [legacy] = await listRecommendations(api, route.id);
  assert.deepEqual(
    legacy.proposedRouteStopIds,
    route.recommendation.proposedRouteStopIds,
  );
  assert.equal(legacy.proposedRouteStops, undefined);
  const conflict = await decide(api, id, "acceptance", 409);
  assert.equal(
    conflict?.type,
    "urn:problem:logistics:decision-intelligence.recommendation.proposal-schedule-required",
  );

  await decide(api, id, "rejection", 204);
  assert.equal(await recommendationStatus(context, route), "REJECTED");
  assert.equal(await routeRevision(context, route.id), route.revision);
  assert.deepEqual(await liveStops(context, route.id), original);
  console.log(
    "The API kept order-only proposals visible and recorded a rejection without changing the route.",
  );
}

function decide(
  api: ApiRequest,
  recommendationId: string,
  action: "acceptance" | "rejection",
  status: number,
) {
  return api<{ type: string } | undefined>(
    `/api/v1/recommendations/${recommendationId}/${action}`,
    {
      method: "PUT",
      status,
    },
  );
}

async function listRecommendations(api: ApiRequest, routeId: string) {
  const { items } = await api<RecommendationsResponse>(
    `/api/v1/recommendations?routeId=${routeId}`,
  );
  return items;
}

async function recommendationStatus(
  { api }: SmokeContext,
  route: OptimizedRoute,
) {
  const items = await listRecommendations(api, route.id);
  return items.find(({ id }) => id === route.recommendation.id)?.status;
}

async function liveStops(
  { database, tenantId }: SmokeContext,
  routeId: string,
): Promise<ScheduledStop[]> {
  const { rows } = await database.query<{
    id: string;
    planned_arrival_at: Date;
    planned_departure_at: Date;
  }>(
    `SELECT id, planned_arrival_at, planned_departure_at FROM operational_workspace.route_stops
     WHERE tenant_id = $1 AND route_id = $2 ORDER BY sequence`,
    [tenantId, routeId],
  );
  return rows.map(({ id, planned_arrival_at, planned_departure_at }) => ({
    routeStopId: id,
    plannedArrivalAt: planned_arrival_at.toISOString(),
    plannedDepartureAt: planned_departure_at.toISOString(),
  }));
}

async function signInAs(
  { database, tenantId }: SmokeContext,
  role: "DISPATCHER" | "PLANNER",
) {
  const email = `smoke-${role.toLowerCase()}@example.test`;
  await database.query(
    `INSERT INTO administration.users (id, tenant_id, email, password_hash, roles)
    SELECT $1, tenant_id, $2, password_hash, ARRAY[$3]::text[]
    FROM administration.users WHERE tenant_id = $4 AND email = 'smoke@example.test'`,
    [randomUUID(), email, role, tenantId],
  );
  return signIn(email);
}

async function signIn(email = "smoke@example.test"): Promise<ApiRequest> {
  const apiUrl = requiredEnvironment("CORE_API_URL");
  const request = createApiRequest(apiUrl);
  const { accessToken } = await request<{ accessToken: string }>(
    "/api/v1/auth/tokens",
    {
      method: "POST",
      body: {
        email,
        password: requiredEnvironment("SMOKE_ADMIN_PASSWORD"),
      },
    },
  );
  return createApiRequest(apiUrl, accessToken);
}

function createShipments(api: ApiRequest): Promise<ShipmentFixture[]> {
  return Promise.all(
    routeOptimizationShipments.map(async (shipment) => {
      const body = createShipmentBody(shipment);
      const { id } = await api<{ id: string }>("/api/v1/shipments", {
        method: "POST",
        body,
      });
      return { id, body };
    }),
  );
}

async function createRoute(
  api: ApiRequest,
  shipmentIds: readonly string[],
): Promise<string> {
  const { id } = await api<{ id: string }>("/api/v1/routes", {
    method: "POST",
    body: createRouteBody(shipmentIds),
  });
  return id;
}

async function updateShipment(
  api: ApiRequest,
  shipment: ShipmentFixture,
  status = 204,
): Promise<void> {
  await api(`/api/v1/shipments/${shipment.id}`, {
    method: "PUT",
    body: shipment.body,
    status,
  });
}

function withDeliveryWindowEnd(
  shipment: ShipmentFixture,
  end: string,
): ShipmentFixture {
  const updatedShipment = structuredClone(shipment);
  updatedShipment.body.delivery.timeWindow.end = end;
  return updatedShipment;
}

async function verifyAiAnalysis(
  { api, database, tenantId }: SmokeContext,
  route: OptimizedRoute,
): Promise<void> {
  const recommendationId = route.recommendation.id;
  const event = await waitFor("Core to attach the generated analysis", async () => {
    const { rows } = await database.query<{ event: { id: string; type: string }; confidence: number }>(
      `SELECT o.event, r.confidence FROM decision_intelligence.recommendations r
       JOIN shared.integration_outbox o ON o.event_id = r.analysis_request_event_id
       WHERE r.tenant_id = $1 AND r.id = $2 AND r.summary IS NOT NULL`,
      [tenantId, recommendationId],
    );
    if (!rows[0]) return undefined;
    assert.equal(rows[0].confidence, 80);
    return rows[0].event;
  });
  const analyzed = (await listRecommendations(api, route.id)).find(
    ({ id }) => id === recommendationId,
  );
  showStep("Analysis request sent to AI Platform", event);
  showStep("AI analysis saved in Core", {
    analysisStatus: analyzed?.analysisStatus,
    analysis: analyzed?.analysis,
  });

  // Replay to the worker before a fresh request, whose successful completion
  // confirms the worker has consumed the preceding replay from its queue.
  const broker = await connect(requiredEnvironment("RABBITMQ_URL"));
  const aiDatabase = new Pool({
    connectionString: requiredEnvironment("AI_SMOKE_DATABASE_URL"),
  });
  const markerEvent = { ...event, id: randomUUID() };
  try {
    const channel = await broker.createConfirmChannel();
    for (const delivery of [event, markerEvent]) {
      channel.publish("logistics.integration", delivery.type, Buffer.from(JSON.stringify(delivery)), {
        contentType: "application/cloudevents+json",
        messageId: delivery.id,
        persistent: true,
      });
    }
    await channel.waitForConfirms();

    await waitFor("the worker to process the replay and marker", async () => {
      const { rows } = await aiDatabase.query(
        "SELECT 1 FROM integration_inbox WHERE event_id = $1",
        [markerEvent.id],
      );
      return rows.length || undefined;
    });
    const { rows } = await aiDatabase.query(
      "SELECT count(*)::int AS count FROM integration_outbox WHERE envelope->'data'->>'requestEventId' = $1",
      [event.id],
    );
    assert.equal(rows[0].count, 1);
    console.log("Core attached the AI analysis and replay produced one committed completion.");
  } finally {
    await Promise.all([broker.close(), aiDatabase.end()]);
  }
}

async function verifyRoutingServices(): Promise<void> {
  const points = routeOptimizationShipments.flatMap(({ pickup, delivery }) => [pickup, delivery]);
  const coordinates = points.map(({ longitude, latitude }) => `${longitude},${latitude}`).join(";");
  const osrm = new URL(
    `/table/v1/driving/${coordinates}?annotations=duration,distance`,
    requiredEnvironment("OSRM_URL"),
  );
  const vroom = requiredEnvironment("VROOM_URL");

  await waitFor("OSRM and VROOM readiness", async () => {
    const [tableResponse, solverResponse] = await Promise.all(
      [osrm, vroom].map((url) =>
        fetch(url, { signal: AbortSignal.timeout(2_000) }).catch(() => undefined),
      ),
    );
    if (!tableResponse?.ok || !solverResponse) return;
    await solverResponse.body?.cancel();

    const table: {
      code: string;
      durations: number[][];
      distances: number[][];
    } = await tableResponse.json();
    assert.equal(table.code, "Ok");
    for (const matrix of [table.durations, table.distances]) {
      assert.equal(matrix.length, points.length);
      assert.ok(
        matrix.every((row) => row.length === points.length && row.every(Number.isFinite)),
      );
    }
    return true;
  });
}

async function createRouteWhileEditingShipment(
  { api, database }: SmokeContext,
  shipmentIds: readonly string[],
  shipment: ShipmentFixture,
): Promise<string> {
  const barrier = await database.connect();
  try {
    await barrier.query("BEGIN");
    // Pause route creation at the stop insert, after it locks the shipments.
    await barrier.query("LOCK TABLE operational_workspace.route_stops IN SHARE MODE");
    const create = createRoute(api, shipmentIds);
    const update = (async () => {
      await waitForDatabaseLock(database, "INSERT INTO operational_workspace.route_stops%");
      await updateShipment(api, shipment);
    })();
    // Unblock route creation only after the edit has reached its own lock wait.
    const release = waitForDatabaseLock(
      database,
      "UPDATE operational_workspace.shipments%",
    ).finally(() => barrier.query("ROLLBACK"));

    const [created, updated, released] = await Promise.allSettled([
      create,
      update,
      release,
    ]);
    if (created.status === "rejected") throw created.reason;
    if (updated.status === "rejected") throw updated.reason;
    if (released.status === "rejected") throw released.reason;
    return created.value;
  } finally {
    // Close the dedicated connection even if barrier setup failed mid-transaction.
    barrier.release(true);
  }
}

async function waitForDatabaseLock(database: Pool, queryPattern: string): Promise<void> {
  await waitFor(`lock on ${queryPattern}`, async () => {
    const { rows } = await database.query<{ waiting: boolean }>(
      `SELECT EXISTS (
        SELECT 1 FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND query ILIKE $1
       ) AS waiting`,
      [queryPattern],
    );
    if (rows[0].waiting) return true;
  });
}

async function showStops(
  { database, tenantId }: SmokeContext,
  title: string,
  shipmentIds: readonly string[],
  stops: readonly ScheduledStop[],
): Promise<void> {
  if (!verbose) return;
  const { rows } = await database.query<{
    id: string;
    shipment_id: string;
    operation_type: string;
  }>(
    `SELECT id, shipment_id, operation_type FROM operational_workspace.route_stops
     WHERE tenant_id = $1 AND id = ANY($2::uuid[])`,
    [tenantId, stops.map(({ routeStopId }) => routeStopId)],
  );
  const details = new Map(rows.map((row) => [row.id, row]));
  showStep(
    title,
    stops.map(({ routeStopId, plannedArrivalAt, plannedDepartureAt }) => {
      const stop = details.get(routeStopId);
      const shipmentNumber = shipmentIds.indexOf(stop?.shipment_id ?? "") + 1;
      return `Shipment ${shipmentNumber} ${stop?.operation_type}: ${plannedArrivalAt} to ${plannedDepartureAt}`;
    }),
  );
}

async function routeRevision(
  { database, tenantId }: SmokeContext,
  routeId: string,
): Promise<number> {
  const { rows } = await database.query<{ revision: string }>(
    `SELECT revision FROM operational_workspace.routes WHERE tenant_id = $1 AND id = $2`,
    [tenantId, routeId],
  );
  return Number(rows[0].revision);
}

async function optimizations(
  { database, tenantId }: SmokeContext,
  routeId: string,
): Promise<OptimizationRow[]> {
  const { rows } = await database.query<OptimizationRow>(
    `SELECT id, input_version, status FROM decision_intelligence.optimizations
     WHERE tenant_id = $1 AND route_id = $2 ORDER BY created_at, id`,
    [tenantId, routeId],
  );
  return rows;
}

function completedOptimization(
  context: SmokeContext,
  routeId: string,
  runNumber: number,
): Promise<OptimizationRow> {
  return waitFor(`optimization run ${runNumber} for route ${routeId}`, async () => {
    const rows = await optimizations(context, routeId);
    assert.ok(rows.length <= runNumber, `Unexpected optimization for route ${routeId}`);
    const job = rows[runNumber - 1];
    if (job?.status === "COMPLETED") {
      assert.match(job.input_version, /^[0-9a-f]{64}$/);
      return job;
    }
    assert.ok(
      !job || job.status === "QUEUED" || job.status === "RUNNING",
      `Unexpected job status: ${job?.status}`,
    );
  });
}

await runRouteOptimizationSmoke();
