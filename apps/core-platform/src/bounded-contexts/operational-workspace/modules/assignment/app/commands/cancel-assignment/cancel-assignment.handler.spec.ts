import assert from "node:assert/strict";
import test from "node:test";

import { DomainEventBus } from "../../../../../../../shared/app/messaging/domain-event-bus.js";
import {
  InternalApplicationEventBus,
  type InternalApplicationEvent,
} from "../../../../../../../shared/app/messaging/internal-application-event-bus.js";
import { TrxManager } from "../../../../../../../shared/app/trx/trx-manager.js";
import {
  DimensionUnit,
  Dimensions,
  Weight,
  WeightUnit,
} from "../../../../../../../shared/domain/value-objects/measurement/index.js";
import { AccessManager } from "../../../../../../../shared/modules/access-control/app/authorization/access-manager.js";
import { UseCaseContext } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { IdentityType } from "../../../../../../../shared/modules/access-control/app/identity/identity-type.enum.js";
import { routeInputChanged } from "../../../../../public-api/events/route-input-changed.application-event.js";
import { DriverId } from "../../../../driver/domain/driver-id.js";
import { Route } from "../../../../route/domain/route.aggregate.js";
import type { RouteRepository } from "../../../../route/domain/route.repository.js";
import { ShipmentId } from "../../../../shipment/domain/shipment-id.js";
import { VehicleId } from "../../../../vehicle/domain/vehicle-id.js";
import { AssignmentShipment } from "../../../domain/assignment-shipment.entity.js";
import {
  Assignment,
  AssignmentStatus,
} from "../../../domain/assignment.aggregate.js";
import type { AssignmentRepository } from "../../../domain/assignment.repository.js";
import { CancelAssignmentCommand } from "./cancel-assignment.command.js";
import { CancelAssignmentHandler } from "./cancel-assignment.handler.js";

const tenantId = "00000000-0000-4000-8000-000000000010";

class AllowAccessManager extends AccessManager {
  async authorize(): Promise<void> {}
}

class ImmediateTrxManager extends TrxManager {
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

/** Cancels the assignment of a route and returns what other contexts hear. */
async function cancelAssignmentOf(route: Route) {
  const assignment = Assignment.create({
    routeId: route.id,
    vehicleId: VehicleId.generate(),
    driverId: DriverId.generate(),
    shipments: [
      AssignmentShipment.create({
        shipmentId: ShipmentId.generate(),
        weight: Weight.create({ value: 100, unit: WeightUnit.Kilogram }),
        dimensions: Dimensions.create({
          length: 1,
          width: 1,
          height: 1,
          unit: DimensionUnit.Meter,
        }),
      }),
    ],
  });
  const assignments: Pick<AssignmentRepository, "findById" | "save"> = {
    findById: async () => ({ aggregate: assignment, expectedRevision: "1" }),
    save: async () => "2",
  };
  const routes: Pick<RouteRepository, "findById"> = {
    findById: async () => ({ aggregate: route, expectedRevision: "1" }),
  };
  const eventBus = new RecordingApplicationEventBus();
  const handler = new CancelAssignmentHandler(
    assignments as AssignmentRepository,
    routes as RouteRepository,
    eventBus,
    new ImmediateTrxManager(),
    new DiscardingDomainEventBus(),
  );
  allowAccess(handler);

  await handler.exec({
    context: UseCaseContext.fromIdentity({
      id: "user",
      tenantId,
      type: IdentityType.User,
      roles: [],
    }),
    input: new CancelAssignmentCommand(assignment.id.value),
  });

  assert.equal(assignment.status, AssignmentStatus.Cancelled);
  return eventBus.events;
}

test("asks for a new optimization while the route is still planned", async () => {
  const route = Route.create({ plannedStopCount: 2 });

  const events = await cancelAssignmentOf(route);

  assert.deepEqual(
    events.map(({ type, payload }) => ({ type, payload })),
    [
      {
        type: routeInputChanged.type,
        payload: { tenantId, routeId: route.id.value },
      },
    ],
  );
});

test("does not reopen the planning of a cancelled route", async () => {
  const route = Route.create({ plannedStopCount: 2 });
  route.cancel();

  assert.deepEqual(await cancelAssignmentOf(route), []);
});

function allowAccess(handler: CancelAssignmentHandler): void {
  const property = Object.getOwnPropertySymbols(
    CancelAssignmentHandler.prototype,
  ).find(({ description }) => description === "authorizedAccessManager");
  assert.ok(property);
  Reflect.set(handler, property, new AllowAccessManager());
}
