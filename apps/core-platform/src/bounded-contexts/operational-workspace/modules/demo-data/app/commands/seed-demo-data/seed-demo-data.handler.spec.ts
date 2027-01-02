import assert from "node:assert/strict";
import test from "node:test";

import type {
  UseCaseContext,
  UseCaseRequest,
} from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import type { CreateRouteCommand } from "../../../../route/app/commands/create-route/create-route.command.js";
import type { RecordRouteStopArrivalCommand } from "../../../../route/app/commands/record-route-stop-arrival/record-route-stop-arrival.command.js";
import { RouteStopOperationType } from "../../../../route/domain/route-stop.aggregate.js";
import type { CreateShipmentCommand } from "../../../../shipment/app/commands/create-shipment/create-shipment.command.js";
import { SeedDemoDataCommand } from "./seed-demo-data.command.js";
import { SeedDemoDataHandler } from "./seed-demo-data.handler.js";

const now = new Date("2026-03-10T09:07:00.000Z");
const context = { tenantId: "tenant" } as UseCaseContext;

/** Constructor order of `SeedDemoDataHandler`. */
const commands = [
  "registerVehicle",
  "registerDriver",
  "createShipment",
  "completePickup",
  "completeDelivery",
  "cancelShipment",
  "createRoute",
  "startRoute",
  "startRouteStop",
  "recordArrival",
  "recordDeparture",
  "completeRoute",
  "cancelRoute",
  "createAssignment",
  "startAssignment",
  "completeAssignment",
] as const;
type CommandName = (typeof commands)[number];

interface Call {
  readonly name: CommandName;
  readonly id: string;
  readonly input: unknown;
}

/** Seeds through stand-ins that record every command and return an identifier. */
async function seed() {
  const calls: Call[] = [];
  const handlers = commands.map((name) => ({
    exec: async (request: UseCaseRequest<unknown>) => {
      assert.equal(request.context, context);
      const id = `${name}-${calls.length}`;
      calls.push({ name, id, input: request.input });
      return id;
    },
  }));
  const handler = Reflect.construct(
    SeedDemoDataHandler,
    handlers,
  ) as SeedDemoDataHandler;
  await handler.exec({ context, input: new SeedDemoDataCommand(now) });
  return {
    calls,
    inputsOf: <TInput>(name: CommandName) =>
      calls.filter((call) => call.name === name).map((c) => c.input as TInput),
  };
}

test("runs every command that the sample routes need", async () => {
  const { inputsOf } = await seed();

  assert.deepEqual(
    Object.fromEntries(commands.map((name) => [name, inputsOf(name).length])),
    {
      registerVehicle: 10,
      registerDriver: 10,
      createShipment: 32,
      completePickup: 5,
      completeDelivery: 3,
      cancelShipment: 1,
      createRoute: 11,
      startRoute: 3,
      startRouteStop: 8,
      recordArrival: 8,
      recordDeparture: 8,
      completeRoute: 2,
      cancelRoute: 1,
      createAssignment: 9,
      startAssignment: 3,
      completeAssignment: 2,
    },
  );
});

test("plans every stop within the time window of its shipment", async () => {
  const { calls, inputsOf } = await seed();

  for (const { stops } of inputsOf<CreateRouteCommand>("createRoute")) {
    stops.forEach((stop, index) => {
      const { details } = calls.find(({ id }) => id === stop.shipmentId)!
        .input as CreateShipmentCommand;
      const { timeWindow } =
        stop.operationType === RouteStopOperationType.Pickup
          ? details.pickup
          : details.delivery;
      assert.ok(timeWindow.start < stop.plannedArrivalAt);
      assert.ok(timeWindow.end > stop.plannedDepartureAt);
      const previous = stops[index - 1];
      assert.ok(
        !previous || previous.plannedDepartureAt <= stop.plannedArrivalAt,
      );
    });
  }
});

test("records visits in the past only", async () => {
  const { inputsOf } = await seed();

  for (const { arrivedAt } of inputsOf<RecordRouteStopArrivalCommand>(
    "recordArrival",
  )) {
    assert.ok(arrivedAt < now);
  }
});

test("lets waiting shipments be picked up in the morning, French time", async () => {
  const { inputsOf } = await seed();

  const waiting = inputsOf<CreateShipmentCommand>("createShipment").at(-1)!;

  // 07:00 to 13:00 in Paris on the next day.
  assert.deepEqual(waiting.details.pickup.timeWindow, {
    start: new Date("2026-03-11T06:00:00.000Z"),
    end: new Date("2026-03-11T12:00:00.000Z"),
  });
});
