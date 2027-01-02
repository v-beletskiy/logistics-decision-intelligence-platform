import * as assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";

import {
  createPageResult,
  type PageResult,
} from "@logistics-decision-intelligence/querying";
import { Global, Module, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from "@nestjs/platform-fastify";

import { AccessControlModule } from "../../../../../../shared/modules/access-control/access-control.module.js";
import { AccessTokenIssuer } from "../../../../../../shared/modules/access-control/app/authentication/access-token-issuer.js";
import { IdentityType } from "../../../../../../shared/modules/access-control/app/identity/identity-type.enum.js";
import { Role } from "../../../../../../shared/modules/access-control/domain/role.js";
import { DomainEventBus } from "../../../../../../shared/app/messaging/domain-event-bus.js";
import {
  InternalApplicationEventBus,
  type InternalApplicationEvent,
} from "../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { routePlanningClosed } from "../../../../public-api/events/route-planning-closed.application-event.js";
import {
  APP_CONFIG,
  type AppConfig,
} from "../../../../../../shared/infra/config/app-config.js";
import { HttpExceptionFilter } from "../../../../../../shared/infra/http/http-exception.filter.js";
import { TrxManager } from "../../../../../../shared/app/trx/trx-manager.js";
import {
  DimensionUnit,
  WeightUnit,
} from "../../../../../../shared/domain/value-objects/measurement/index.js";
import { CancelRouteHandler } from "../../app/commands/cancel-route/cancel-route.handler.js";
import { CompleteRouteHandler } from "../../app/commands/complete-route/complete-route.handler.js";
import { CreateRouteHandler } from "../../app/commands/create-route/create-route.handler.js";
import { RecordRouteStopArrivalHandler } from "../../app/commands/record-route-stop-arrival/record-route-stop-arrival.handler.js";
import { RecordRouteStopDepartureHandler } from "../../app/commands/record-route-stop-departure/record-route-stop-departure.handler.js";
import { StartRouteHandler } from "../../app/commands/start-route/start-route.handler.js";
import { StartRouteStopHandler } from "../../app/commands/start-route-stop/start-route-stop.handler.js";
import { AssignmentRepository } from "../../../assignment/domain/assignment.repository.js";
import { RoutePlanningPolicy } from "../../domain/route-planning.policy.js";
import { RouteId } from "../../domain/route-id.js";
import { RouteStopId } from "../../domain/route-stop-id.js";
import { Route } from "../../domain/route.aggregate.js";
import {
  RouteRepository,
  type LoadedRoute,
} from "../../domain/route.repository.js";
import { RouteStop } from "../../domain/route-stop.aggregate.js";
import {
  RouteStopRepository,
  type LoadedRouteStop,
} from "../../domain/route-stop.repository.js";
import { Shipment } from "../../../shipment/domain/shipment.aggregate.js";
import { ShipmentId } from "../../../shipment/domain/shipment-id.js";
import {
  ShipmentRepository,
  type LoadedShipment,
} from "../../../shipment/domain/shipment.repository.js";
import {
  RouteReadStore,
  type RouteDetailsItem,
  type RouteListItem,
  type RouteSearchCriteria,
  type RouteSearchOptions,
} from "../../app/ports/route-read-store.js";
import { GetRouteDetailsHandler } from "../../app/queries/get-route-details/get-route-details.handler.js";
import { SearchRoutesHandler } from "../../app/queries/search-routes/search-routes.handler.js";
import { RouteController } from "./route.controller.js";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const tenantId = "00000000-0000-4000-8000-000000000010";
const otherTenantId = "00000000-0000-4000-8000-000000000011";
const shipmentId = "00000000-0000-4000-8000-000000000001";

const testConfig: AppConfig = {
  processRole: "api",
  http: { host: "127.0.0.1", port: 3000 },
  schemaBaseUri: "https://schemas.example.com",
  database: { url: "postgres://unused", maxConnections: 1 },
  grpc: { host: "127.0.0.1", port: 50051 },
  authentication: {
    issuer: "route-http-test",
    audience: "core-platform",
    accessTokenTtlSeconds: 900,
    privateKeyPem: privateKey,
    publicKeyPem: publicKey,
  },
  demoTenants: { enabled: false },
  messaging: {
    rabbitMqUrl: "amqp://unused",
    reconnectDelayMs: 1,
    retryBaseDelayMs: 1,
    maxDeliveryAttempts: 1,
    maxIncomingMessageBytes: 1024,
    maxOutgoingMessageBytes: 1024,
    outboxPollIntervalMs: 1,
    outboxBatchSize: 1,
    outboxMaxBatchesPerDrain: 1,
    outboxProcessingLeaseMs: 1,
  },
};

@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useValue: testConfig }],
  exports: [APP_CONFIG],
})
class TestConfigModule {}

class InMemoryTrxManager extends TrxManager {
  run<TResult>(operation: () => Promise<TResult>): Promise<TResult> {
    return operation();
  }
}

class DiscardingDomainEventBus extends DomainEventBus {
  async publish(): Promise<void> {}
}

class InMemoryRouteRepository extends RouteRepository {
  private readonly records = new Map<
    string,
    { readonly aggregate: Route; revision: number }
  >();

  findById(tenant: string, id: RouteId): Promise<LoadedRoute | null> {
    const record = this.records.get(`${tenant}:${id.value}`);
    return Promise.resolve(
      record === undefined
        ? null
        : {
            aggregate: record.aggregate,
            expectedRevision: String(record.revision),
          },
    );
  }

  findByIdForUpdate(tenant: string, id: RouteId): Promise<LoadedRoute | null> {
    return this.findById(tenant, id);
  }

  findPlannedByShipmentIdForUpdate(): Promise<readonly LoadedRoute[]> {
    throw new Error("Not used by this test.");
  }

  add(tenant: string, route: Route): Promise<void> {
    this.records.set(`${tenant}:${route.id.value}`, {
      aggregate: route,
      revision: 1,
    });
    return Promise.resolve();
  }

  save(tenant: string, loaded: LoadedRoute): Promise<string> {
    const key = `${tenant}:${loaded.aggregate.id.value}`;
    const record = this.records.get(key);
    if (record === undefined) throw new Error("Route was not loaded.");
    record.revision += 1;
    return Promise.resolve(String(record.revision));
  }
}

class InMemoryRouteStopRepository extends RouteStopRepository {
  private readonly records = new Map<
    string,
    { readonly aggregate: RouteStop; revision: number }
  >();

  findById(tenant: string, id: RouteStopId): Promise<LoadedRouteStop | null> {
    for (const [key, record] of this.records) {
      if (key.endsWith(`:${id.value}`)) {
        return Promise.resolve({
          aggregate: record.aggregate,
          expectedRevision: String(record.revision),
        });
      }
    }
    return Promise.resolve(null);
  }

  findByRouteIdAndSequence(
    tenant: string,
    routeId: RouteId,
    sequence: number,
  ): Promise<LoadedRouteStop | null> {
    const record = this.records.get(`${tenant}:${routeId.value}:${sequence}`);
    return Promise.resolve(
      record === undefined
        ? null
        : {
            aggregate: record.aggregate,
            expectedRevision: String(record.revision),
          },
    );
  }

  findByRouteIdAndSequenceForUpdate(
    tenant: string,
    routeId: RouteId,
    sequence: number,
  ): Promise<LoadedRouteStop | null> {
    return this.findByRouteIdAndSequence(tenant, routeId, sequence);
  }

  findAllByRouteId(
    tenant: string,
    routeId: RouteId,
  ): Promise<readonly LoadedRouteStop[]> {
    const records: LoadedRouteStop[] = [];
    for (const [key, record] of this.records) {
      if (key.startsWith(`${tenant}:${routeId.value}:`)) {
        records.push({
          aggregate: record.aggregate,
          expectedRevision: String(record.revision),
        });
      }
    }
    records.sort((a, b) => a.aggregate.sequence - b.aggregate.sequence);
    return Promise.resolve(records);
  }

  addMany(tenant: string, stops: readonly RouteStop[]): Promise<void> {
    for (const stop of stops) {
      this.records.set(`${tenant}:${stop.routeId.value}:${stop.sequence}`, {
        aggregate: stop,
        revision: 1,
      });
    }
    return Promise.resolve();
  }

  save(tenant: string, loaded: LoadedRouteStop): Promise<string> {
    const key = `${tenant}:${loaded.aggregate.routeId.value}:${loaded.aggregate.sequence}`;
    const record = this.records.get(key);
    if (record === undefined) throw new Error("Route stop was not loaded.");
    record.revision += 1;
    return Promise.resolve(String(record.revision));
  }
  async saveSchedules(): Promise<void> {
    throw new Error("Route rescheduling is not used by these tests.");
  }
}

class InMemoryShipmentRepository extends ShipmentRepository {
  private readonly shipments = new Map<string, Shipment>();

  constructor() {
    super();
    this.shipments.set(shipmentId, createSeededShipment());
  }

  findById(tenant: string, id: ShipmentId): Promise<LoadedShipment | null> {
    const shipment = this.shipments.get(id.value);
    return Promise.resolve(
      shipment === undefined
        ? null
        : { aggregate: shipment, expectedRevision: "1" },
    );
  }

  findByIds(tenant: string, ids: readonly ShipmentId[]): Promise<Shipment[]> {
    const found: Shipment[] = [];
    for (const id of ids) {
      const shipment = this.shipments.get(id.value);
      if (shipment !== undefined) found.push(shipment);
    }
    return Promise.resolve(found);
  }

  async lockByIdsForShare(
    tenant: string,
    ids: readonly ShipmentId[],
  ): Promise<number> {
    return (await this.findByIds(tenant, ids)).length;
  }

  add(tenant: string, shipment: Shipment): Promise<void> {
    this.shipments.set(shipment.id.value, shipment);
    return Promise.resolve();
  }

  save(): Promise<string> {
    return Promise.resolve("1");
  }
}

class InMemoryAssignmentRepository extends AssignmentRepository {
  findById(): Promise<null> {
    return Promise.resolve(null);
  }

  findByIds(): Promise<readonly never[]> {
    return Promise.resolve([]);
  }

  existsActiveForRoute(): Promise<boolean> {
    return Promise.resolve(false);
  }

  existsRunningForRoute(): Promise<boolean> {
    return Promise.resolve(true);
  }

  existsActiveForVehicle(): Promise<boolean> {
    return Promise.resolve(false);
  }

  existsActiveForDriver(): Promise<boolean> {
    return Promise.resolve(false);
  }

  add(): Promise<void> {
    return Promise.resolve();
  }

  save(): Promise<string> {
    return Promise.resolve("1");
  }
}

function createSeededShipment(): Shipment {
  const created = Shipment.create({
    pickup: {
      address: {
        country: "UA",
        city: "Kyiv",
        street: "Halytska",
        buildingNumber: "1",
        postalCode: "02000",
      },
      location: { latitude: 50.4501, longitude: 30.5234 },
      timeWindow: {
        start: new Date("2026-08-05T07:00:00Z"),
        end: new Date("2026-08-05T09:00:00Z"),
      },
    },
    delivery: {
      address: {
        country: "UA",
        city: "Lviv",
        street: "Horodotska",
        buildingNumber: "2",
        postalCode: "79000",
      },
      location: { latitude: 49.8397, longitude: 24.0297 },
      timeWindow: {
        start: new Date("2026-08-05T10:00:00Z"),
        end: new Date("2026-08-05T12:00:00Z"),
      },
    },
    weight: { value: 100, unit: WeightUnit.Kilogram },
    dimensions: {
      length: 1,
      width: 1,
      height: 1,
      unit: DimensionUnit.Meter,
    },
  });
  return created;
}

const publishedEvents: InternalApplicationEvent[] = [];
const readableRouteId = "00000000-0000-4000-8000-000000000099";

class StubRouteReadStore extends RouteReadStore {
  async search(
    { tenantId: tenant, statuses }: RouteSearchCriteria,
    options: RouteSearchOptions,
  ): Promise<PageResult<RouteListItem>> {
    const item = { id: tenant, statuses, direction: options.direction };
    return createPageResult(options, [item as unknown as RouteListItem], 26);
  }

  async listByIds(): Promise<never> {
    throw new Error("Not used by this test.");
  }

  async getDetails(
    tenant: string,
    routeId: string,
  ): Promise<RouteDetailsItem | null> {
    return tenant === tenantId && routeId === readableRouteId
      ? ({ id: routeId, reference: "RT-1001" } as RouteDetailsItem)
      : null;
  }

  async getAnalysisContext(): Promise<never> {
    throw new Error("Not used by this test.");
  }
}

@Module({
  imports: [TestConfigModule, AccessControlModule],
  controllers: [RouteController],
  providers: [
    HttpExceptionFilter,
    CreateRouteHandler,
    StartRouteHandler,
    StartRouteStopHandler,
    RecordRouteStopArrivalHandler,
    RecordRouteStopDepartureHandler,
    CompleteRouteHandler,
    CancelRouteHandler,
    SearchRoutesHandler,
    GetRouteDetailsHandler,
    { provide: RouteReadStore, useClass: StubRouteReadStore },
    RoutePlanningPolicy,
    { provide: RouteRepository, useClass: InMemoryRouteRepository },
    { provide: RouteStopRepository, useClass: InMemoryRouteStopRepository },
    { provide: ShipmentRepository, useClass: InMemoryShipmentRepository },
    { provide: AssignmentRepository, useClass: InMemoryAssignmentRepository },
    { provide: TrxManager, useClass: InMemoryTrxManager },
    { provide: DomainEventBus, useClass: DiscardingDomainEventBus },
    {
      provide: InternalApplicationEventBus,
      useValue: {
        publish: async (event: InternalApplicationEvent) => {
          publishedEvents.push(event);
        },
      },
    },
  ],
})
class RouteHttpTestModule {}

function createRouteRequest() {
  return {
    stops: [
      {
        shipmentId,
        operationType: "PICKUP",
        plannedArrivalAt: "2026-08-05T08:00:00.000Z",
        plannedDepartureAt: "2026-08-05T09:00:00.000Z",
      },
      {
        shipmentId,
        operationType: "DELIVERY",
        plannedArrivalAt: "2026-08-05T10:00:00.000Z",
        plannedDepartureAt: "2026-08-05T11:00:00.000Z",
      },
    ],
  };
}

test("Route HTTP slice authenticates, validates, authorizes and executes every use case", async () => {
  const app = await NestFactory.create<NestFastifyApplication>(
    RouteHttpTestModule,
    new FastifyAdapter(),
    { logger: false },
  );
  app.setGlobalPrefix("api");
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(app.get(HttpExceptionFilter));
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  try {
    const tokens = app.get(AccessTokenIssuer);
    const plannerToken = (
      await tokens.issue({
        id: "00000000-0000-4000-8000-000000000002",
        tenantId,
        roles: [Role.Planner],
        type: IdentityType.User,
      })
    ).accessToken;
    const otherTenantToken = (
      await tokens.issue({
        id: "00000000-0000-4000-8000-000000000003",
        tenantId: otherTenantId,
        roles: [Role.Planner],
        type: IdentityType.User,
      })
    ).accessToken;
    const authorization = { authorization: `Bearer ${plannerToken}` };

    const listed = await app.inject({
      method: "GET",
      url: "/api/v1/routes",
      headers: authorization,
    });
    assert.equal(listed.statusCode, 200);
    assert.deepEqual(listed.json(), {
      mode: "page",
      items: [{ id: tenantId, direction: "asc" }],
      page: 1,
      pageSize: 25,
      totalItems: 26,
      totalPages: 2,
    });
    for (const [search, statuses] of [
      ["statuses=DRAFT&statuses=PLANNED", ["DRAFT", "PLANNED"]],
      ["statuses=COMPLETED", ["COMPLETED"]],
    ] as const) {
      const filtered = await app.inject({
        method: "GET",
        url: `/api/v1/routes?${search}&direction=desc&page=2&pageSize=10`,
        headers: authorization,
      });
      assert.equal(filtered.statusCode, 200);
      assert.deepEqual(filtered.json(), {
        mode: "page",
        items: [{ id: tenantId, statuses, direction: "desc" }],
        page: 2,
        pageSize: 10,
        totalItems: 26,
        totalPages: 3,
      });
    }
    for (const search of ["pageSize=101", "page=0", "statuses=UNKNOWN"]) {
      const invalid = await app.inject({
        method: "GET",
        url: `/api/v1/routes?${search}`,
        headers: authorization,
      });
      assert.equal(invalid.statusCode, 400);
    }
    const details = await app.inject({
      method: "GET",
      url: `/api/v1/routes/${readableRouteId}`,
      headers: authorization,
    });
    assert.equal(details.statusCode, 200);
    assert.deepEqual(details.json(), {
      id: readableRouteId,
      reference: "RT-1001",
    });
    const otherTenantDetails = await app.inject({
      method: "GET",
      url: `/api/v1/routes/${readableRouteId}`,
      headers: { authorization: `Bearer ${otherTenantToken}` },
    });
    assert.equal(otherTenantDetails.statusCode, 404);

    const unauthenticated = await app.inject({
      method: "POST",
      url: "/api/v1/routes",
    });
    assert.equal(unauthenticated.statusCode, 401);
    assert.match(
      unauthenticated.headers["content-type"] ?? "",
      /application\/problem\+json/,
    );

    const unexpectedField = await app.inject({
      method: "POST",
      url: "/api/v1/routes",
      headers: authorization,
      payload: { ...createRouteRequest(), unexpected: true },
    });
    assert.equal(unexpectedField.statusCode, 400);
    assert.equal(
      unexpectedField.json().type,
      "urn:problem:logistics:request.validation",
    );

    const invalidOperationType = await app.inject({
      method: "POST",
      url: "/api/v1/routes",
      headers: authorization,
      payload: {
        stops: [
          { ...createRouteRequest().stops[0], operationType: "LOADING" },
          createRouteRequest().stops[1],
        ],
      },
    });
    assert.equal(invalidOperationType.statusCode, 400);

    const created = await app.inject({
      method: "POST",
      url: "/api/v1/routes",
      headers: authorization,
      payload: createRouteRequest(),
    });
    assert.equal(created.statusCode, 201);
    const routeId = created.json().id as string;
    assert.ok(routeId.length > 0);

    const started = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/start`,
      headers: authorization,
    });
    assert.equal(started.statusCode, 204);

    const stopStarted = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/1/start`,
      headers: authorization,
    });
    assert.equal(stopStarted.statusCode, 204);

    const arrival = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/1/arrival`,
      headers: authorization,
      payload: { arrivedAt: "2026-08-05T08:10:00.000Z" },
    });
    assert.equal(arrival.statusCode, 204);

    const departure = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/1/departure`,
      headers: authorization,
      payload: { departedAt: "2026-08-05T08:45:00.000Z" },
    });
    assert.equal(departure.statusCode, 204);

    const secondStopStarted = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/2/start`,
      headers: authorization,
    });
    assert.equal(secondStopStarted.statusCode, 204);

    const secondArrival = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/2/arrival`,
      headers: authorization,
      payload: { arrivedAt: "2026-08-05T10:10:00.000Z" },
    });
    assert.equal(secondArrival.statusCode, 204);

    const secondDeparture = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/stops/2/departure`,
      headers: authorization,
      payload: { departedAt: "2026-08-05T10:45:00.000Z" },
    });
    assert.equal(secondDeparture.statusCode, 204);

    const completed = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${routeId}/completion`,
      headers: authorization,
    });
    assert.equal(completed.statusCode, 204);

    const secondCreated = await app.inject({
      method: "POST",
      url: "/api/v1/routes",
      headers: authorization,
      payload: createRouteRequest(),
    });
    assert.equal(secondCreated.statusCode, 201);
    const secondRouteId = secondCreated.json().id as string;

    const outOfOrderStop = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${secondRouteId}/stops/1/start`,
      headers: authorization,
    });
    assert.equal(outOfOrderStop.statusCode, 409);
    assert.equal(
      outOfOrderStop.json().type,
      "urn:problem:logistics:operational-workspace.route.route-stop-execution-requires-an-in-progress-route",
    );

    const cancelled = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${secondRouteId}/cancellation`,
      headers: authorization,
    });
    assert.equal(cancelled.statusCode, 204);

    const tenantIsolated = await app.inject({
      method: "PUT",
      url: `/api/v1/routes/${secondRouteId}`,
      headers: { authorization: `Bearer ${otherTenantToken}` },
    });
    assert.equal(tenantIsolated.statusCode, 404);

    assert.deepEqual(
      publishedEvents
        .filter(({ type }) => type === routePlanningClosed.type)
        .map(({ payload }) => payload),
      [
        { tenantId, routeId },
        { tenantId, routeId: secondRouteId },
      ],
    );
  } finally {
    await app.close();
  }
});
