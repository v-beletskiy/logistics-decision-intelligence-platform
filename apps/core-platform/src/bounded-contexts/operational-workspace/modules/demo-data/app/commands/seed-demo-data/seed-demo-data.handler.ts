import { Injectable } from "@nestjs/common";

import { haversineDistanceKilometers } from "../../../../../../../shared/algorithms/geo/haversine-distance.js";
import type { GeoCoordinateProps } from "../../../../../../../shared/domain/value-objects/location/geo-coordinate.js";
import {
  DimensionUnit,
  VolumeUnit,
  WeightUnit,
} from "../../../../../../../shared/domain/value-objects/measurement/index.js";
import type {
  UseCaseContext,
  UseCaseRequest,
} from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import {
  addTime,
  atLocalTime,
  roundToMinutes,
} from "../../../../../../../shared/utils/datetime/datetime.js";
import { CompleteAssignmentCommand } from "../../../../assignment/app/commands/complete-assignment/complete-assignment.command.js";
import { CompleteAssignmentHandler } from "../../../../assignment/app/commands/complete-assignment/complete-assignment.handler.js";
import { CreateAssignmentCommand } from "../../../../assignment/app/commands/create-assignment/create-assignment.command.js";
import { CreateAssignmentHandler } from "../../../../assignment/app/commands/create-assignment/create-assignment.handler.js";
import { StartAssignmentCommand } from "../../../../assignment/app/commands/start-assignment/start-assignment.command.js";
import { StartAssignmentHandler } from "../../../../assignment/app/commands/start-assignment/start-assignment.handler.js";
import { RegisterDriverCommand } from "../../../../driver/app/commands/register-driver/register-driver.command.js";
import { RegisterDriverHandler } from "../../../../driver/app/commands/register-driver/register-driver.handler.js";
import { CancelRouteCommand } from "../../../../route/app/commands/cancel-route/cancel-route.command.js";
import { CancelRouteHandler } from "../../../../route/app/commands/cancel-route/cancel-route.handler.js";
import { CompleteRouteCommand } from "../../../../route/app/commands/complete-route/complete-route.command.js";
import { CompleteRouteHandler } from "../../../../route/app/commands/complete-route/complete-route.handler.js";
import { CreateRouteCommand } from "../../../../route/app/commands/create-route/create-route.command.js";
import { CreateRouteHandler } from "../../../../route/app/commands/create-route/create-route.handler.js";
import { RecordRouteStopArrivalCommand } from "../../../../route/app/commands/record-route-stop-arrival/record-route-stop-arrival.command.js";
import { RecordRouteStopArrivalHandler } from "../../../../route/app/commands/record-route-stop-arrival/record-route-stop-arrival.handler.js";
import { RecordRouteStopDepartureCommand } from "../../../../route/app/commands/record-route-stop-departure/record-route-stop-departure.command.js";
import { RecordRouteStopDepartureHandler } from "../../../../route/app/commands/record-route-stop-departure/record-route-stop-departure.handler.js";
import { StartRouteCommand } from "../../../../route/app/commands/start-route/start-route.command.js";
import { StartRouteHandler } from "../../../../route/app/commands/start-route/start-route.handler.js";
import { StartRouteStopCommand } from "../../../../route/app/commands/start-route-stop/start-route-stop.command.js";
import { StartRouteStopHandler } from "../../../../route/app/commands/start-route-stop/start-route-stop.handler.js";
import { RouteStatus } from "../../../../route/domain/route.aggregate.js";
import { RouteStopOperationType } from "../../../../route/domain/route-stop.aggregate.js";
import { CancelShipmentCommand } from "../../../../shipment/app/commands/cancel-shipment/cancel-shipment.command.js";
import { CancelShipmentHandler } from "../../../../shipment/app/commands/cancel-shipment/cancel-shipment.handler.js";
import { CompleteDeliveryCommand } from "../../../../shipment/app/commands/complete-delivery/complete-delivery.command.js";
import { CompleteDeliveryHandler } from "../../../../shipment/app/commands/complete-delivery/complete-delivery.handler.js";
import { CompletePickupCommand } from "../../../../shipment/app/commands/complete-pickup/complete-pickup.command.js";
import { CompletePickupHandler } from "../../../../shipment/app/commands/complete-pickup/complete-pickup.handler.js";
import { CreateShipmentCommand } from "../../../../shipment/app/commands/create-shipment/create-shipment.command.js";
import { CreateShipmentHandler } from "../../../../shipment/app/commands/create-shipment/create-shipment.handler.js";
import { RegisterVehicleCommand } from "../../../../vehicle/app/commands/register-vehicle/register-vehicle.command.js";
import { RegisterVehicleHandler } from "../../../../vehicle/app/commands/register-vehicle/register-vehicle.handler.js";
import { CompartmentType } from "../../../../vehicle/domain/compartment.entity.js";
import {
  demoDrivers,
  demoRoutes,
  demoVehicles,
  demoWaitingShipments,
  locateDemoCity,
  type DemoRoute,
  type DemoShipment,
} from "../../demo-data.js";
import type { SeedDemoDataCommand } from "./seed-demo-data.command.js";

/** The sample company works in France. */
const TIME_ZONE = "Europe/Paris";
const SERVICE_MINUTES = 20;
/** Roads are longer than a straight line. */
const ROAD_FACTOR = 1.25;
const AVERAGE_SPEED_KMH = 70;
/** Leaves the optimizer room to move stops within the route. */
const HOURS_BEFORE_START = 1;
const HOURS_AFTER_END = 2;
/** Stops of a running route that the driver already left. */
const VISITED_STOPS_IN_PROGRESS = 2;

interface PlannedStop {
  readonly shipment: number;
  readonly operationType: RouteStopOperationType;
  readonly plannedArrivalAt: Date;
  readonly plannedDepartureAt: Date;
}

interface Crew {
  readonly vehicleId: string;
  readonly driverId: string;
}

interface TimeWindow {
  readonly start: Date;
  readonly end: Date;
}

/**
 * Fills an empty tenant with sample data. It runs the same commands as the API,
 * so every business rule applies and the optimizer proposes better routes.
 */
@Injectable()
export class SeedDemoDataHandler {
  constructor(
    private readonly registerVehicle: RegisterVehicleHandler,
    private readonly registerDriver: RegisterDriverHandler,
    private readonly createShipment: CreateShipmentHandler,
    private readonly completePickup: CompletePickupHandler,
    private readonly completeDelivery: CompleteDeliveryHandler,
    private readonly cancelShipment: CancelShipmentHandler,
    private readonly createRoute: CreateRouteHandler,
    private readonly startRoute: StartRouteHandler,
    private readonly startRouteStop: StartRouteStopHandler,
    private readonly recordArrival: RecordRouteStopArrivalHandler,
    private readonly recordDeparture: RecordRouteStopDepartureHandler,
    private readonly completeRoute: CompleteRouteHandler,
    private readonly cancelRoute: CancelRouteHandler,
    private readonly createAssignment: CreateAssignmentHandler,
    private readonly startAssignment: StartAssignmentHandler,
    private readonly completeAssignment: CompleteAssignmentHandler,
  ) {}

  async exec({
    context,
    input: { now },
  }: UseCaseRequest<SeedDemoDataCommand>): Promise<void> {
    const crews = await this.registerCrews(context);
    for (const route of demoRoutes) {
      await this.addRoute(context, route, crews, now);
    }
    for (const shipment of demoWaitingShipments) {
      await this.addShipment(
        context,
        shipment,
        tomorrow(now, 7, 13),
        tomorrow(now, 10, 19),
      );
    }
  }

  private async registerCrews(
    context: UseCaseContext,
  ): Promise<readonly Crew[]> {
    const crews: Crew[] = [];
    for (const [index, vehicle] of demoVehicles.entries()) {
      const [length, width, height] = vehicle.cargoSpaceMeters;
      const vehicleId = await this.registerVehicle.exec({
        context,
        input: new RegisterVehicleCommand({
          registrationNumber: vehicle.registrationNumber,
          name: vehicle.name,
          compartments: [
            {
              type: CompartmentType.DryCargo,
              capacity: {
                maxWeight: {
                  value: vehicle.maxWeightKg,
                  unit: WeightUnit.Kilogram,
                },
                maxVolume: {
                  value: vehicle.maxVolumeM3,
                  unit: VolumeUnit.CubicMeter,
                },
                maxItemDimensions: {
                  length,
                  width,
                  height,
                  unit: DimensionUnit.Meter,
                },
              },
            },
          ],
        }),
      });
      const [firstName, lastName] = demoDrivers[index]!;
      const driverId = await this.registerDriver.exec({
        context,
        input: new RegisterDriverCommand({
          firstName,
          lastName,
          licenseNumber: `FR-${7_310_400 + index * 37}`,
        }),
      });
      crews.push({ vehicleId, driverId });
    }
    return crews;
  }

  private async addRoute(
    context: UseCaseContext,
    route: DemoRoute,
    crews: readonly Crew[],
    now: Date,
  ): Promise<void> {
    const stops = planStops(route, now);
    const window = {
      start: addTime(stops[0]!.plannedArrivalAt, {
        hours: -HOURS_BEFORE_START,
      }),
      end: addTime(stops.at(-1)!.plannedDepartureAt, {
        hours: HOURS_AFTER_END,
      }),
    };
    const shipmentIds: string[] = [];
    for (const shipment of route.shipments) {
      shipmentIds.push(
        await this.addShipment(context, shipment, window, window),
      );
    }
    const routeId = await this.createRoute.exec({
      context,
      input: new CreateRouteCommand(
        stops.map(({ shipment, ...stop }) => ({
          ...stop,
          shipmentId: shipmentIds[shipment]!,
        })),
      ),
    });

    if (route.status === RouteStatus.Cancelled) {
      await this.cancelRoute.exec({
        context,
        input: new CancelRouteCommand(routeId),
      });
      for (const shipmentId of shipmentIds) {
        await this.cancelShipment.exec({
          context,
          input: new CancelShipmentCommand(shipmentId),
        });
      }
      return;
    }

    if (route.crew === undefined) return;
    const { vehicleId, driverId } = crews[route.crew]!;
    const assignmentId = await this.createAssignment.exec({
      context,
      input: new CreateAssignmentCommand(routeId, vehicleId, driverId),
    });
    if (route.status === RouteStatus.Planned) return;

    await this.startAssignment.exec({
      context,
      input: new StartAssignmentCommand(assignmentId),
    });
    await this.startRoute.exec({
      context,
      input: new StartRouteCommand(routeId),
    });
    const visited =
      route.status === RouteStatus.InProgress
        ? stops.slice(0, VISITED_STOPS_IN_PROGRESS)
        : stops;
    for (const [index, stop] of visited.entries()) {
      await this.visitStop(
        context,
        routeId,
        index + 1,
        stop,
        shipmentIds[stop.shipment]!,
      );
    }
    if (route.status === RouteStatus.InProgress) return;

    await this.completeRoute.exec({
      context,
      input: new CompleteRouteCommand(routeId),
    });
    await this.completeAssignment.exec({
      context,
      input: new CompleteAssignmentCommand(assignmentId),
    });
  }

  private async visitStop(
    context: UseCaseContext,
    routeId: string,
    sequence: number,
    stop: PlannedStop,
    shipmentId: string,
  ): Promise<void> {
    await this.startRouteStop.exec({
      context,
      input: new StartRouteStopCommand(routeId, sequence),
    });
    await this.recordArrival.exec({
      context,
      input: new RecordRouteStopArrivalCommand(
        routeId,
        sequence,
        stop.plannedArrivalAt,
      ),
    });
    await this.recordDeparture.exec({
      context,
      input: new RecordRouteStopDepartureCommand(
        routeId,
        sequence,
        stop.plannedDepartureAt,
      ),
    });
    if (stop.operationType === RouteStopOperationType.Pickup) {
      await this.completePickup.exec({
        context,
        input: new CompletePickupCommand(shipmentId),
      });
    } else {
      await this.completeDelivery.exec({
        context,
        input: new CompleteDeliveryCommand(shipmentId),
      });
    }
  }

  private addShipment(
    context: UseCaseContext,
    [from, to, weightKg, volumeM3]: DemoShipment,
    pickupWindow: TimeWindow,
    deliveryWindow: TimeWindow,
  ): Promise<string> {
    return this.createShipment.exec({
      context,
      input: new CreateShipmentCommand({
        pickup: { ...locateDemoCity(from), timeWindow: pickupWindow },
        delivery: { ...locateDemoCity(to), timeWindow: deliveryWindow },
        weight: { value: weightKg, unit: WeightUnit.Kilogram },
        dimensions: {
          length: volumeM3 / 4,
          width: 2,
          height: 2,
          unit: DimensionUnit.Meter,
        },
      }),
    });
  }
}

function planStops(route: DemoRoute, now: Date): readonly PlannedStop[] {
  let time = roundToMinutes(addTime(now, { hours: route.startsInHours }), 15);
  let previous: GeoCoordinateProps | undefined;
  return route.stops.map((code) => {
    const shipment = Number(code.slice(0, -1));
    const isPickup = code.endsWith("P");
    const [from, to] = route.shipments[shipment]!;
    const { location } = locateDemoCity(isPickup ? from : to);
    const plannedArrivalAt = previous
      ? addTime(time, { minutes: drivingMinutes(previous, location) })
      : time;
    previous = location;
    time = addTime(plannedArrivalAt, { minutes: SERVICE_MINUTES });
    return {
      shipment,
      operationType: isPickup
        ? RouteStopOperationType.Pickup
        : RouteStopOperationType.Delivery,
      plannedArrivalAt,
      plannedDepartureAt: time,
    };
  });
}

function drivingMinutes(
  from: GeoCoordinateProps,
  to: GeoCoordinateProps,
): number {
  const kilometers = haversineDistanceKilometers(from, to) * ROAD_FACTOR;
  return Math.round((kilometers / AVERAGE_SPEED_KMH) * 60);
}

function tomorrow(now: Date, fromHour: number, toHour: number): TimeWindow {
  const at = (hour: number) =>
    atLocalTime(now, { timeZone: TIME_ZONE, daysFromNow: 1, hour });
  return { start: at(fromHour), end: at(toHour) };
}
