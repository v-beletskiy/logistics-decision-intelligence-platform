import assert from "node:assert/strict";
import test from "node:test";

import { RouteStatus } from "../../../domain/route.aggregate.js";

import type { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import { findRouteAnalysisContextByRouteId } from "./queries/route-analysis-context.find-by-route-id.queries.js";
import { searchRoutesPage } from "./queries/route.search.queries.js";
import { PgRouteReadStore } from "./pg-route.read-store.js";

const tenantId = "00000000-0000-4000-8000-000000000010";
const routeId = "00000000-0000-4000-8000-000000000020";

function databaseWithRows(rows: readonly unknown[]): {
  readonly database: PgDatabase;
  readonly calls: Array<{ readonly statement: unknown; readonly params: unknown }>;
} {
  const calls: Array<{ statement: unknown; params: unknown }> = [];
  return {
    database: {
      exec: async (statement: unknown, params: unknown) => {
        calls.push({ statement, params });
        return statement === findRouteAnalysisContextByRouteId ? rows : [];
      },
    } as unknown as PgDatabase,
    calls,
  };
}

test("loads a Route analysis snapshot with one projection query", async () => {
  const fixture = databaseWithRows([
    {
      route_id: routeId,
      route_revision: "4",
      route_status: "PLANNED",
      route_stop_id: "00000000-0000-4000-8000-000000000040",
      shipment_id: "00000000-0000-4000-8000-000000000030",
      operation_type: "PICKUP",
      requested_time_window_start_at: new Date("2026-01-01T09:00:00.000Z"),
      requested_time_window_end_at: new Date("2026-01-01T12:00:00.000Z"),
      planned_arrival_at: new Date("2026-01-01T10:00:00.000Z"),
      planned_departure_at: new Date("2026-01-01T10:05:00.000Z"),
      planned_service_duration_seconds: null,
      latitude: 50.45,
      longitude: 30.52,
    },
    {
      route_id: routeId,
      route_revision: "4",
      route_status: "PLANNED",
      route_stop_id: "00000000-0000-4000-8000-000000000041",
      shipment_id: "00000000-0000-4000-8000-000000000031",
      operation_type: "DELIVERY",
      requested_time_window_start_at: new Date("2026-01-01T10:00:00.000Z"),
      requested_time_window_end_at: new Date("2026-01-01T14:00:00.000Z"),
      planned_arrival_at: new Date("2026-01-01T11:00:00.000Z"),
      planned_departure_at: new Date("2026-01-01T11:05:00.000Z"),
      planned_service_duration_seconds: 240,
      latitude: 49.84,
      longitude: 24.03,
    },
  ]);

  const result = await new PgRouteReadStore(
    fixture.database,
  ).getAnalysisContext(tenantId, routeId);

  assert.deepEqual(result, {
    routeId,
    routeVersion: 4,
    routeStatus: RouteStatus.Planned,
    stops: [
      {
        routeStopId: "00000000-0000-4000-8000-000000000040",
        shipmentId: "00000000-0000-4000-8000-000000000030",
        operationType: "PICKUP",
        location: { latitude: 50.45, longitude: 30.52 },
        requestedTimeWindowStartAt: new Date("2026-01-01T09:00:00.000Z"),
        requestedTimeWindowEndAt: new Date("2026-01-01T12:00:00.000Z"),
        plannedArrivalAt: new Date("2026-01-01T10:00:00.000Z"),
        plannedDepartureAt: new Date("2026-01-01T10:05:00.000Z"),
      },
      {
        routeStopId: "00000000-0000-4000-8000-000000000041",
        shipmentId: "00000000-0000-4000-8000-000000000031",
        operationType: "DELIVERY",
        location: { latitude: 49.84, longitude: 24.03 },
        requestedTimeWindowStartAt: new Date("2026-01-01T10:00:00.000Z"),
        requestedTimeWindowEndAt: new Date("2026-01-01T14:00:00.000Z"),
        plannedArrivalAt: new Date("2026-01-01T11:00:00.000Z"),
        plannedDepartureAt: new Date("2026-01-01T11:05:00.000Z"),
        plannedServiceDurationSeconds: 240,
      },
    ],
  });
  assert.deepEqual(fixture.calls, [
    {
      statement: findRouteAnalysisContextByRouteId,
      params: { tenantId, routeId },
    },
  ]);
});

test("returns null when the Route does not exist", async () => {
  const fixture = databaseWithRows([]);

  const result = await new PgRouteReadStore(
    fixture.database,
  ).getAnalysisContext(tenantId, routeId);

  assert.equal(result, null);
});

function databaseWithPage(rows: readonly unknown[]) {
  const params: unknown[] = [];
  const database = {
    exec: async (statement: unknown, input: unknown) => {
      assert.equal(statement, searchRoutesPage);
      params.push(input);
      return rows;
    },
  } as unknown as PgDatabase;
  return { database, params };
}

test("returns one page of routes with the total", async () => {
  const { database, params } = databaseWithPage([
    {
      id: routeId,
      reference: "RT-1001",
      status: "PLANNED",
      stop_count: 4,
      origin_city: "Lyon",
      destination_city: "Dijon",
      starts_at: new Date("2026-01-01T10:00:00.000Z"),
      vehicle_registration_number: null,
      driver_first_name: null,
      driver_last_name: null,
      totalItems: 11,
    },
  ]);

  const result = await new PgRouteReadStore(database).search(
    { tenantId, statuses: [RouteStatus.Planned] },
    { mode: "page", page: 3, pageSize: 5, direction: "desc" },
  );

  assert.deepEqual(params, [
    {
      tenantId,
      statuses: ["PLANNED"],
      direction: "desc",
      offset: 10,
      limit: 5,
    },
  ]);
  assert.deepEqual(result, {
    mode: "page",
    items: [
      {
        id: routeId,
        reference: "RT-1001",
        status: "PLANNED",
        stopCount: 4,
        originCity: "Lyon",
        destinationCity: "Dijon",
        startsAt: "2026-01-01T10:00:00.000Z",
        assignment: undefined,
      },
    ],
    page: 3,
    pageSize: 5,
    totalItems: 11,
    totalPages: 3,
  });
});

test("keeps the total when the requested page has no routes", async () => {
  const { database } = databaseWithPage([{ id: null, totalItems: 11 }]);

  const result = await new PgRouteReadStore(database).search(
    { tenantId },
    { mode: "page", page: 9, pageSize: 5, direction: "asc" },
  );

  assert.deepEqual([result.items, result.totalItems], [[], 11]);
});
