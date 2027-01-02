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
import {
  APP_CONFIG,
  type AppConfig,
} from "../../../../../../shared/infra/config/app-config.js";
import { HttpExceptionFilter } from "../../../../../../shared/infra/http/http-exception.filter.js";
import { TrxManager } from "../../../../../../shared/app/trx/trx-manager.js";
import { routeInputChangedAppEvent } from "../../../../public-api/events/route-input-changed.application-event.js";
import { Route } from "../../../route/domain/route.aggregate.js";
import {
  RouteRepository,
  type LoadedRoute,
} from "../../../route/domain/route.repository.js";
import { CancelShipmentHandler } from "../../app/commands/cancel-shipment/cancel-shipment.handler.js";
import { CompleteDeliveryHandler } from "../../app/commands/complete-delivery/complete-delivery.handler.js";
import { CompletePickupHandler } from "../../app/commands/complete-pickup/complete-pickup.handler.js";
import { CreateShipmentHandler } from "../../app/commands/create-shipment/create-shipment.handler.js";
import { UpdateShipmentDetailsHandler } from "../../app/commands/update-shipment-details/update-shipment-details.handler.js";
import { Shipment } from "../../domain/shipment.aggregate.js";
import type { ShipmentId } from "../../domain/shipment-id.js";
import {
  ShipmentRepository,
  type LoadedShipment,
} from "../../domain/shipment.repository.js";
import {
  ShipmentReadStore,
  type ShipmentListItem,
  type ShipmentSearchCriteria,
  type ShipmentSearchOptions,
} from "../../app/ports/shipment-read-store.js";
import { SearchShipmentsHandler } from "../../app/queries/search-shipments/search-shipments.handler.js";
import { ShipmentController } from "./shipment.controller.js";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const tenantId = "00000000-0000-4000-8000-000000000010";
const otherTenantId = "00000000-0000-4000-8000-000000000011";

const testConfig: AppConfig = {
  processRole: "api",
  http: { host: "127.0.0.1", port: 3000 },
  schemaBaseUri: "https://schemas.example.com",
  database: { url: "postgres://unused", maxConnections: 1 },
  grpc: { host: "127.0.0.1", port: 50051 },
  authentication: {
    issuer: "shipment-http-test",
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

class RecordingApplicationEventBus extends InternalApplicationEventBus {
  readonly events: InternalApplicationEvent[] = [];

  async publish(event: InternalApplicationEvent): Promise<void> {
    this.events.push(event);
  }
}

const plannedRoutes = [
  Route.create({ plannedStopCount: 2 }),
  Route.create({ plannedStopCount: 4 }),
];

class RecordingRouteRepository implements Pick<
  RouteRepository,
  "findPlannedByShipmentIdForUpdate"
> {
  readonly lookups: { tenant: string; shipmentId: string }[] = [];
  routes: readonly LoadedRoute[] = plannedRoutes.map((aggregate) => ({
    aggregate,
    expectedRevision: "1",
  }));

  async findPlannedByShipmentIdForUpdate(
    tenant: string,
    shipmentId: ShipmentId,
  ): Promise<readonly LoadedRoute[]> {
    this.lookups.push({ tenant, shipmentId: shipmentId.value });
    return this.routes;
  }
}

class InMemoryShipmentRepository extends ShipmentRepository {
  private readonly records = new Map<
    string,
    { readonly aggregate: Shipment; revision: number }
  >();

  findById(tenant: string, id: ShipmentId): Promise<LoadedShipment | null> {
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

  findByIds(
    tenant: string,
    ids: readonly ShipmentId[],
  ): Promise<readonly Shipment[]> {
    const shipments: Shipment[] = [];
    for (const id of ids) {
      const record = this.records.get(`${tenant}:${id.value}`);
      if (record !== undefined) shipments.push(record.aggregate);
    }
    return Promise.resolve(shipments);
  }

  lockByIdsForShare(): Promise<number> {
    throw new Error("Not used by this test.");
  }

  add(tenant: string, shipment: Shipment): Promise<void> {
    this.records.set(`${tenant}:${shipment.id.value}`, {
      aggregate: shipment,
      revision: 1,
    });
    return Promise.resolve();
  }

  save(tenant: string, loaded: LoadedShipment): Promise<string> {
    const key = `${tenant}:${loaded.aggregate.id.value}`;
    const record = this.records.get(key);
    if (record === undefined) throw new Error("Shipment was not loaded.");
    record.revision += 1;
    return Promise.resolve(String(record.revision));
  }
}

class StubShipmentReadStore extends ShipmentReadStore {
  async search(
    { tenantId: tenant, stage }: ShipmentSearchCriteria,
    options: ShipmentSearchOptions,
  ): Promise<PageResult<ShipmentListItem>> {
    const item = { id: tenant, stage, direction: options.direction };
    return createPageResult(options, [item as unknown as ShipmentListItem], 1);
  }
}

@Module({
  imports: [TestConfigModule, AccessControlModule],
  controllers: [ShipmentController],
  providers: [
    HttpExceptionFilter,
    CreateShipmentHandler,
    UpdateShipmentDetailsHandler,
    CompletePickupHandler,
    CompleteDeliveryHandler,
    CancelShipmentHandler,
    SearchShipmentsHandler,
    { provide: ShipmentReadStore, useClass: StubShipmentReadStore },
    { provide: ShipmentRepository, useClass: InMemoryShipmentRepository },
    { provide: TrxManager, useClass: InMemoryTrxManager },
    { provide: DomainEventBus, useClass: DiscardingDomainEventBus },
    {
      provide: InternalApplicationEventBus,
      useClass: RecordingApplicationEventBus,
    },
    { provide: RouteRepository, useClass: RecordingRouteRepository },
  ],
})
class ShipmentHttpTestModule {}

function createShipmentDetails() {
  return {
    pickup: {
      address: {
        country: "UA",
        city: "Kyiv",
        street: "Halytska",
        buildingNumber: "12",
        postalCode: "02000",
      },
      location: { latitude: 50.4501, longitude: 30.5234 },
      timeWindow: {
        start: "2026-08-10T08:00:00.000Z",
        end: "2026-08-10T10:00:00.000Z",
      },
    },
    delivery: {
      address: {
        country: "UA",
        city: "Lviv",
        street: "Horodotska",
        buildingNumber: "8",
        postalCode: "79000",
      },
      location: { latitude: 49.8397, longitude: 24.0297 },
      timeWindow: {
        start: "2026-08-10T14:00:00.000Z",
        end: "2026-08-10T16:00:00.000Z",
      },
    },
    weight: { value: 400, unit: "KILOGRAM" },
    dimensions: {
      length: 200,
      width: 120,
      height: 150,
      unit: "CENTIMETER",
    },
  };
}

test("Shipment HTTP slice authenticates, validates, authorizes and executes every use case", async () => {
  const app = await NestFactory.create<NestFastifyApplication>(
    ShipmentHttpTestModule,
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
        id: "00000000-0000-4000-8000-000000000001",
        tenantId,
        roles: [Role.Planner],
        type: IdentityType.User,
      })
    ).accessToken;
    const otherTenantToken = (
      await tokens.issue({
        id: "00000000-0000-4000-8000-000000000002",
        tenantId: otherTenantId,
        roles: [Role.Planner],
        type: IdentityType.User,
      })
    ).accessToken;
    const authorization = { authorization: `Bearer ${plannerToken}` };

    const listed = await app.inject({
      method: "GET",
      url: "/api/v1/shipments?stage=WAITING_FOR_ROUTE&pageSize=50",
      headers: authorization,
    });
    assert.equal(listed.statusCode, 200);
    assert.deepEqual(listed.json(), {
      mode: "page",
      items: [{ id: tenantId, stage: "WAITING_FOR_ROUTE", direction: "asc" }],
      page: 1,
      pageSize: 50,
      totalItems: 1,
      totalPages: 1,
    });
    const unknownStage = await app.inject({
      method: "GET",
      url: "/api/v1/shipments?stage=LOST",
      headers: authorization,
    });
    assert.equal(unknownStage.statusCode, 400);

    const unauthenticated = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
    });
    assert.equal(unauthenticated.statusCode, 401);
    assert.match(
      unauthenticated.headers["content-type"] ?? "",
      /application\/problem\+json/,
    );

    const unexpectedField = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
      headers: authorization,
      payload: { ...createShipmentDetails(), unexpected: true },
    });
    assert.equal(unexpectedField.statusCode, 400);
    assert.equal(
      unexpectedField.json().type,
      "urn:problem:logistics:request.validation",
    );

    const invalidWeight = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
      headers: authorization,
      payload: {
        ...createShipmentDetails(),
        weight: { value: -1, unit: "KILOGRAM" },
      },
    });
    assert.equal(invalidWeight.statusCode, 400);

    const invalidTimeWindow = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
      headers: authorization,
      payload: {
        ...createShipmentDetails(),
        pickup: {
          ...createShipmentDetails().pickup,
          timeWindow: { start: "not-a-date", end: "2026-08-10T10:00:00.000Z" },
        },
      },
    });
    assert.equal(invalidTimeWindow.statusCode, 400);

    const created = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
      headers: authorization,
      payload: createShipmentDetails(),
    });
    assert.equal(created.statusCode, 201);
    const shipmentId = created.json().id as string;
    assert.ok(shipmentId.length > 0);

    const updated = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}`,
      headers: authorization,
      payload: {
        ...createShipmentDetails(),
        weight: { value: 500, unit: "KILOGRAM" },
      },
    });
    assert.equal(updated.statusCode, 204);
    assert.equal(updated.body, "");

    const routeRepository = app.get<RecordingRouteRepository>(RouteRepository);
    const applicationEvents = app.get<RecordingApplicationEventBus>(
      InternalApplicationEventBus,
    );
    assert.deepEqual(routeRepository.lookups, []);
    assert.deepEqual(applicationEvents.events, []);

    const movedPickup = createShipmentDetails();
    movedPickup.pickup.location.latitude += 0.01;
    const otherTenantUpdate = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}`,
      headers: { authorization: `Bearer ${otherTenantToken}` },
      payload: movedPickup,
    });
    assert.equal(otherTenantUpdate.statusCode, 404);
    assert.deepEqual(routeRepository.lookups, []);
    const changedWindow = structuredClone(movedPickup);
    changedWindow.delivery.timeWindow.end = "2026-08-10T17:00:00.000Z";
    const correctedStreet = structuredClone(changedWindow);
    correctedStreet.delivery.address.street += " Avenue";

    for (const payload of [
      movedPickup,
      changedWindow,
      correctedStreet,
      correctedStreet,
    ]) {
      const response = await app.inject({
        method: "PUT",
        url: `/api/v1/shipments/${shipmentId}`,
        headers: authorization,
        payload,
      });
      assert.equal(response.statusCode, 204);
    }
    assert.deepEqual(routeRepository.lookups, [
      { tenant: tenantId, shipmentId },
      { tenant: tenantId, shipmentId },
    ]);
    const expectedEvents = plannedRoutes.map(({ id }) =>
      routeInputChangedAppEvent({ tenantId, routeId: id.value }),
    );
    assert.deepEqual(applicationEvents.events, [
      ...expectedEvents,
      ...expectedEvents,
    ]);

    const pickupCompleted = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}/pickup`,
      headers: authorization,
    });
    assert.equal(pickupCompleted.statusCode, 204);

    const duplicateCompletePickup = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}/pickup`,
      headers: authorization,
    });
    assert.equal(duplicateCompletePickup.statusCode, 409);
    assert.equal(
      duplicateCompletePickup.json().type,
      "urn:problem:logistics:shipment.pickup-already-completed",
    );

    const deliveryCompleted = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}/delivery`,
      headers: authorization,
    });
    assert.equal(deliveryCompleted.statusCode, 204);

    const completedCancellation = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}/cancellation`,
      headers: authorization,
    });
    assert.equal(completedCancellation.statusCode, 409);
    assert.equal(
      completedCancellation.json().type,
      "urn:problem:logistics:shipment.cancellation-of-completed",
    );

    const secondCreated = await app.inject({
      method: "POST",
      url: "/api/v1/shipments",
      headers: authorization,
      payload: createShipmentDetails(),
    });
    assert.equal(secondCreated.statusCode, 201);
    const secondShipmentId = secondCreated.json().id as string;
    routeRepository.routes = [];
    const unplannedUpdate = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${secondShipmentId}`,
      headers: authorization,
      payload: movedPickup,
    });
    assert.equal(unplannedUpdate.statusCode, 204);
    assert.deepEqual(routeRepository.lookups.at(-1), {
      tenant: tenantId,
      shipmentId: secondShipmentId,
    });
    assert.equal(applicationEvents.events.length, 2 * expectedEvents.length);

    const deliveryBeforePickup = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${secondShipmentId}/delivery`,
      headers: authorization,
    });
    assert.equal(deliveryBeforePickup.statusCode, 409);
    assert.equal(
      deliveryBeforePickup.json().type,
      "urn:problem:logistics:shipment.delivery-requires-pickup",
    );

    const cancelled = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${secondShipmentId}/cancellation`,
      headers: authorization,
    });
    assert.equal(cancelled.statusCode, 204);

    const duplicateCancellation = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${secondShipmentId}/cancellation`,
      headers: authorization,
    });
    assert.equal(duplicateCancellation.statusCode, 409);
    assert.equal(
      duplicateCancellation.json().type,
      "urn:problem:logistics:shipment.already-cancelled",
    );

    const updateAfterCancellation = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${secondShipmentId}`,
      headers: authorization,
      payload: createShipmentDetails(),
    });
    assert.equal(updateAfterCancellation.statusCode, 409);
    assert.equal(
      updateAfterCancellation.json().type,
      "urn:problem:logistics:shipment.modification-not-allowed",
    );

    const tenantIsolated = await app.inject({
      method: "PUT",
      url: `/api/v1/shipments/${shipmentId}/pickup`,
      headers: { authorization: `Bearer ${otherTenantToken}` },
    });
    assert.equal(tenantIsolated.statusCode, 404);
  } finally {
    await app.close();
  }
});
