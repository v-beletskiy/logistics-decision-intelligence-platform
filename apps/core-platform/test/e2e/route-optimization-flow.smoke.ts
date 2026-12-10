import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { Pool } from "pg";

import {
  createRouteBody,
  createShipmentBody,
  routeOptimizationShipments,
} from "./fixtures/route-optimization-flow.fixture.ts";
import {
  createApiRequest,
  requiredEnvironment,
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
}

interface OptimizationRow {
  readonly id: string;
  readonly input_version: string;
  readonly status: string;
}

interface RecommendationsResponse {
  readonly items: readonly {
    readonly optimizationId: string;
    readonly type: string;
    readonly score: number;
    readonly facts: readonly {
      readonly baselineValue: number;
      readonly recommendedValue: number;
    }[];
    readonly proposedRouteStopIds: readonly string[];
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
  const optimization = await completedOptimization(context, routeId, 1);
  const { items } = await context.api<RecommendationsResponse>(
    `/api/v1/recommendations?routeId=${routeId}`,
  );
  assert.equal(items.length, 1);
  const [recommendation] = items;
  assert.equal(recommendation.optimizationId, optimization.id);
  assert.equal(recommendation.type, "OPTIMIZE_ROUTE_PLAN");
  assert.ok(recommendation.score > 0);
  assert.ok(
    recommendation.facts.some(
      (fact) => fact.recommendedValue < fact.baselineValue,
    ),
  );

  const { rows } = await context.database.query<{ id: string }>(
    `SELECT id FROM operational_workspace.route_stops
     WHERE tenant_id = $1 AND route_id = $2 ORDER BY sequence`,
    [context.tenantId, routeId],
  );
  const originalOrder = rows.map(({ id }) => id);
  assert.equal(recommendation.proposedRouteStopIds[0], originalOrder[0]);
  assert.deepEqual(
    new Set(recommendation.proposedRouteStopIds),
    new Set(originalOrder),
  );
  assert.notDeepEqual(recommendation.proposedRouteStopIds, originalOrder);
  console.log("Created a route and read an improving recommendation from Core.");

  return { id: routeId, revision, inputVersion: optimization.input_version };
}

async function verifyTimeWindowEditReoptimizes(
  context: SmokeContext,
  route: OptimizedRoute,
  shipment: ShipmentFixture,
): Promise<ShipmentFixture> {
  const updatedShipment = withDeliveryWindowEnd(shipment, "2030-01-11T00:00:00.000Z");
  await updateShipment(context.api, updatedShipment);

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

async function signIn(): Promise<ApiRequest> {
  const apiUrl = requiredEnvironment("CORE_API_URL");
  const request = createApiRequest(apiUrl);
  const { accessToken } = await request<{ accessToken: string }>("/api/v1/auth/tokens", {
    method: "POST",
    body: {
      email: "smoke@example.test",
      password: requiredEnvironment("SMOKE_ADMIN_PASSWORD"),
    },
  });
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

    const table: { code: string; durations: number[][]; distances: number[][] } =
      await tableResponse.json();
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
