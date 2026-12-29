import {
  estimateDrivingMinutes,
  planSchedule,
} from "@/features/routes/domain/plan-schedule/plan-schedule";
import type { DriverStatus } from "@/shared/domain/driver/driver";
import type {
  PendingRecommendation,
  Recommendation,
} from "@/shared/domain/recommendation/recommendation";
import type { RouteStatus, RouteStop } from "@/shared/domain/route/route";
import type {
  Shipment,
  ShipmentEndpoint,
} from "@/shared/domain/shipment/shipment";
import type { VehicleStatus } from "@/shared/domain/vehicle/vehicle";

import { shortestOrder, totalKilometers } from "./optimizer";
import * as seeds from "./seeds";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const SERVICE_MINUTES = 20;
/** How long a new route waits for its proposal, and then for the analysis. */
const OPTIMIZATION_MS = 8_000;
const ANALYSIS_MS = 12_000;

export interface StoredRoute {
  readonly id: string;
  readonly reference: string;
  status: RouteStatus;
  stops: readonly RouteStop[];
  crew?: { readonly vehicleId: string; readonly driverId: string };
}

export interface StoredRecommendation extends Omit<
  Recommendation,
  "status" | "analysisStatus"
> {
  readonly routeId: string;
  readonly createdAt: number;
  /** Omitted when the analysis never finishes. */
  readonly analysisReadyAt?: number;
  readonly isOutdated: boolean;
  status: Recommendation["status"];
}

export interface StoredVehicle extends seeds.VehicleSeed {
  readonly id: string;
  readonly status: VehicleStatus;
}

export interface StoredDriver {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly licenseNumber: string;
  readonly status: DriverStatus;
  readonly certifications: readonly never[];
}

export interface Database {
  readonly routes: StoredRoute[];
  readonly shipments: Shipment[];
  readonly vehicles: readonly StoredVehicle[];
  readonly drivers: readonly StoredDriver[];
  readonly recommendations: StoredRecommendation[];
}

const ID_PREFIXES = {
  recommendation: 0,
  route: 1,
  stop: 2,
  shipment: 3,
  vehicle: 4,
  driver: 5,
} as const;

export function mockId(kind: keyof typeof ID_PREFIXES, number: number): string {
  return `${ID_PREFIXES[kind]}0000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

/** Dates are relative to `now`, so the demo data never looks out of date. */
export function createDatabase(now = new Date()): Database {
  const database: Database = {
    routes: [],
    shipments: [],
    vehicles: seeds.vehicles.map((vehicle, index) => ({
      ...vehicle,
      id: mockId("vehicle", index),
      status: "AVAILABLE",
    })),
    drivers: seeds.drivers.map(([firstName, lastName], index) => ({
      id: mockId("driver", index),
      firstName,
      lastName,
      licenseNumber: `FR-${7_310_400 + index * 37}`,
      status: "AVAILABLE",
      certifications: [],
    })),
    recommendations: [],
  };

  for (const seed of seeds.routes) addSeededRoute(database, seed, now);

  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  seeds.waitingShipments.forEach(([from, to, weightKg, volumeM3], index) => {
    const number = 2100 + index;
    database.shipments.push({
      id: mockId("shipment", number),
      reference: `SH-${number}`,
      status: "CREATED",
      pickup: endpoint(from, window(tomorrow, 7, 13)),
      delivery: endpoint(to, window(tomorrow, 10, 19)),
      weightKg,
      volumeM3,
    });
  });
  return database;
}

function addSeededRoute(
  database: Database,
  seed: seeds.RouteSeed,
  now: Date,
): void {
  const quarterHourMs = 15 * MINUTE_MS;
  const startsAt = new Date(
    Math.round((now.getTime() + seed.startsInHours * HOUR_MS) / quarterHourMs) *
      quarterHourMs,
  );
  const route = {
    id: mockId("route", seed.number),
    reference: `RT-${seed.number}`,
  };
  const unscheduledStops = seed.stops.map((code, index): RouteStop => {
    const shipmentIndex = Number(code.slice(0, -1));
    const isPickup = code.endsWith("P");
    const number = shipmentNumber(seed, shipmentIndex);
    const city = seed.shipments[shipmentIndex]![isPickup ? 0 : 1];
    return {
      ...endpoint(city, { start: "", end: "" }),
      id: mockId("stop", seed.number * 100 + index),
      sequence: index + 1,
      operationType: isPickup ? "PICKUP" : "DELIVERY",
      status: stopStatus(seed.status, index),
      shipment: {
        id: mockId("shipment", number),
        reference: `SH-${number}`,
      },
      plannedArrivalAt: "",
      plannedDepartureAt: "",
    };
  });
  const current = planSchedule(unscheduledStops, startsAt, SERVICE_MINUTES);
  const proposed = seed.proposal
    ? planSchedule(shortestOrder(current), startsAt, SERVICE_MINUTES)
    : current;
  const stops = current.map((stop) => ({
    ...stop,
    timeWindow: windowAround([
      stop.plannedArrivalAt,
      proposed.find(({ id }) => id === stop.id)!.plannedArrivalAt,
    ]),
  }));

  database.routes.push({
    ...route,
    status: seed.status,
    stops,
    crew:
      seed.crew === undefined
        ? undefined
        : {
            vehicleId: mockId("vehicle", seed.crew),
            driverId: mockId("driver", seed.crew),
          },
  });

  seed.shipments.forEach((_, index) => {
    const number = shipmentNumber(seed, index);
    const id = mockId("shipment", number);
    const stopFor = (operation: RouteStop["operationType"]) =>
      stops.find(
        ({ shipment, operationType }) =>
          shipment.id === id && operationType === operation,
      )!;
    database.shipments.push({
      id,
      reference: `SH-${number}`,
      status: shipmentStatus(seed.status),
      pickup: toEndpoint(stopFor("PICKUP")),
      delivery: toEndpoint(stopFor("DELIVERY")),
      weightKg: 480 + ((number * 137) % 1_400),
      volumeM3: 3 + ((number * 7) % 60) / 10,
      route,
    });
  });

  if (seed.proposal) {
    const createdAt = now.getTime() - seed.proposal.createdHoursAgo * HOUR_MS;
    addRecommendation(database, {
      routeId: route.id,
      stops,
      startsAt,
      createdAt,
      proposal: seed.proposal,
      analysisReadyAt: seed.proposal.analysis ? createdAt : undefined,
    });
  }
}

/** Proposes a better order for a new route, if there is one. */
export function optimizeNewRoute(
  database: Database,
  route: StoredRoute,
  now: Date,
): void {
  const createdAt = now.getTime() + OPTIMIZATION_MS;
  addRecommendation(database, {
    routeId: route.id,
    stops: route.stops,
    startsAt: new Date(route.stops[0]!.plannedArrivalAt),
    createdAt,
    analysisReadyAt: createdAt + ANALYSIS_MS,
    proposal: {
      createdHoursAgo: 0,
      analysis: {
        summary:
          "The new stop order removes a detour and still picks up every shipment before its delivery.",
        confidence: 86,
        findings: [
          {
            category: "ASSUMPTION",
            title: "Usual traffic",
            description: "Driving times assume no roadworks or closures.",
          },
        ],
      },
    },
  });
}

function addRecommendation(
  database: Database,
  input: {
    readonly routeId: string;
    readonly stops: readonly RouteStop[];
    readonly startsAt: Date;
    readonly createdAt: number;
    readonly analysisReadyAt?: number;
    readonly proposal: seeds.ProposalSeed;
  },
): void {
  const { stops, startsAt, proposal } = input;
  const before = totalKilometers(stops);
  const better = shortestOrder(stops);
  const after = totalKilometers(better);
  if (after >= before) return;

  const minutesBefore = estimateDrivingMinutes(before);
  const minutesAfter =
    estimateDrivingMinutes(after) + (proposal.slowerByMinutes ?? 0);
  const savedDistance = (before - after) / before;
  const savedTime = (minutesBefore - minutesAfter) / minutesBefore;

  database.recommendations.push({
    id: mockId("recommendation", database.recommendations.length + 1),
    routeId: input.routeId,
    status: "PENDING",
    createdAt: input.createdAt,
    analysisReadyAt: input.analysisReadyAt,
    isOutdated: proposal.isOutdated ?? false,
    score: Math.max(0, Math.round((savedDistance + savedTime) * 500) / 10),
    proposedRouteStops: planSchedule(better, startsAt, SERVICE_MINUTES).map(
      ({ id, plannedArrivalAt, plannedDepartureAt }) => ({
        routeStopId: id,
        plannedArrivalAt,
        plannedDepartureAt,
      }),
    ),
    facts: [
      {
        metric: "TOTAL_DISTANCE",
        baselineValue: Math.round(before),
        recommendedValue: Math.round(after),
        unit: "KILOMETERS",
      },
      {
        metric: "TOTAL_DURATION",
        baselineValue: minutesBefore * 60,
        recommendedValue: minutesAfter * 60,
        unit: "SECONDS",
      },
    ],
    analysis: proposal.analysis,
  });
}

/** The recommendations that exist at `now`, as Core Platform returns them. */
export function visibleRecommendations(
  { recommendations }: Database,
  now: Date,
): readonly (Recommendation & {
  readonly routeId: string;
  readonly createdAt: string;
})[] {
  return recommendations
    .filter(({ createdAt }) => createdAt <= now.getTime())
    .map((stored) => {
      const isAnalyzed =
        stored.analysisReadyAt !== undefined &&
        stored.analysisReadyAt <= now.getTime();
      return {
        id: stored.id,
        routeId: stored.routeId,
        status: stored.status,
        score: stored.score,
        createdAt: new Date(stored.createdAt).toISOString(),
        proposedRouteStops: stored.proposedRouteStops,
        facts: stored.facts,
        analysisStatus: isAnalyzed ? "COMPLETED" : "PENDING",
        analysis: isAnalyzed ? stored.analysis : undefined,
      };
    });
}

export function pendingRecommendations(
  now = new Date(),
  database = createDatabase(now),
): readonly PendingRecommendation[] {
  return visibleRecommendations(database, now)
    .filter(({ status }) => status === "PENDING")
    .map(({ routeId, ...recommendation }) => {
      const route = database.routes.find(({ id }) => id === routeId)!;
      return { ...recommendation, route: routeSummary(route) };
    });
}

export function routeSummary({ id, reference, stops }: StoredRoute) {
  return {
    id,
    reference,
    originCity: stops[0]!.address.city,
    destinationCity: stops.at(-1)!.address.city,
    stopCount: stops.length,
    startsAt: stops[0]!.plannedArrivalAt,
  };
}

function toEndpoint(stop: ShipmentEndpoint): ShipmentEndpoint {
  const { address, location, timeWindow } = stop;
  return { address, location, timeWindow };
}

function endpoint(
  city: seeds.City,
  timeWindow: ShipmentEndpoint["timeWindow"],
): ShipmentEndpoint {
  const { latitude, longitude, ...address } = seeds.places[city];
  return {
    address: { country: "France", city, ...address },
    location: { latitude, longitude },
    timeWindow,
  };
}

function window(day: Date, fromHour: number, toHour: number) {
  const at = (hour: number) => {
    const date = new Date(day);
    date.setHours(hour);
    return date.toISOString();
  };
  return { start: at(fromHour), end: at(toHour) };
}

/** A window of whole half hours that every given arrival meets. */
function windowAround(arrivals: readonly string[]) {
  const halfHourMs = 30 * MINUTE_MS;
  const times = arrivals.map((arrival) => new Date(arrival).getTime());
  const start =
    Math.floor((Math.min(...times) - HOUR_MS) / halfHourMs) * halfHourMs;
  const end = Math.ceil((Math.max(...times) + 1) / halfHourMs) * halfHourMs;
  return {
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  };
}

function shipmentNumber(route: seeds.RouteSeed, index: number): number {
  return (route.number - 1000) * 10 + 1500 + index;
}

function stopStatus(route: RouteStatus, index: number): RouteStop["status"] {
  if (route === "COMPLETED") return "COMPLETED";
  if (route === "CANCELLED") return "CANCELLED";
  if (route === "IN_PROGRESS" && index < 2) return "COMPLETED";
  return "PLANNED";
}

function shipmentStatus(route: RouteStatus): Shipment["status"] {
  if (route === "COMPLETED") return "COMPLETED";
  if (route === "CANCELLED") return "CANCELLED";
  if (route === "IN_PROGRESS") return "IN_PROGRESS";
  return "CREATED";
}
