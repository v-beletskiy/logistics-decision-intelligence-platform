import { delay, type RequestHandler } from "msw";
import { http, HttpResponse } from "msw/http";

import type { Page } from "@/shared/api/page";
import type {
  RouteDetails,
  RouteSummary,
  StopOperationType,
} from "@/shared/domain/route/route";
import type { Shipment, ShipmentStage } from "@/shared/domain/shipment/shipment";

import {
  createDatabase,
  mockId,
  optimizeNewRoute,
  pendingRecommendations,
  routeSummary,
  type StoredRoute,
} from "./database";

const API = "*/api/v1";

let database = createDatabase();

/** Undoes every change, so that tests do not affect each other. */
export function resetDatabase(): void {
  database = createDatabase();
}

/** Copies a waiting shipment, so that tests can fill more than one page. */
export function addWaitingShipments(count: number): void {
  const template = database.shipments.find(
    (shipment) => stageOf(shipment) === "WAITING_FOR_ROUTE",
  )!;
  for (let index = 0; index < count; index += 1) {
    database.shipments.push({
      ...template,
      id: mockId("shipment", 9000 + index),
      reference: `SH-${9000 + index}`,
    });
  }
}

interface CreateRouteBody {
  readonly stops: readonly {
    readonly shipmentId: string;
    readonly operationType: StopOperationType;
    readonly plannedArrivalAt: string;
    readonly plannedDepartureAt: string;
  }[];
}

interface CreateAssignmentBody {
  readonly routeId: string;
  readonly vehicleId: string;
  readonly driverId: string;
}

/**
 * Mocked Core Platform endpoints, shared by the dev server and tests. Commands
 * change `database`, so the pages work together until the page is reloaded.
 */
export const handlers: RequestHandler[] = [
  http.post(`${API}/auth/tokens`, async ({ request }) => {
    const { password } = (await request.json()) as { password: string };
    if (password === "wrong") {
      return problem(
        401,
        "authentication.invalid-credentials",
        "Invalid credentials.",
      );
    }
    return HttpResponse.json({
      accessToken: "mock-access-token",
      tokenType: "Bearer",
      expiresIn: 8 * 60 * 60,
    });
  }),

  http.post(`${API}/demo-tenants`, async () => {
    await delay();
    return HttpResponse.json(
      {
        accessToken: "mock-demo-token",
        tokenType: "Bearer",
        expiresIn: 60 * 60,
      },
      { status: 201 },
    );
  }),

  http.get(`${API}/recommendations`, ({ request }) => {
    const now = new Date();
    const search = new URL(request.url).searchParams;
    const routeIds = search.getAll("routeIds");
    // The web app only ever asks for pending recommendations.
    const pending = pendingRecommendations(now, database).filter(
      ({ route }) => routeIds.length === 0 || routeIds.includes(route.id),
    );
    return pageOf(pending, search);
  }),

  http.put(`${API}/recommendations/:id/acceptance`, async ({ params }) => {
    await delay();
    const recommendation = findRecommendation(params.id);
    if (!recommendation) return notFound("Recommendation");
    if (recommendation.status !== "PENDING") return alreadyDecided();
    if (recommendation.isOutdated) {
      return problem(
        409,
        "operational-workspace.route.planning-input-changed",
        "The route planning inputs changed.",
      );
    }
    recommendation.status = "ACCEPTED";
    const route = findRoute(recommendation.routeId)!;
    route.stops = recommendation.proposedRouteStops!.map(
      ({ routeStopId, plannedArrivalAt, plannedDepartureAt }, index) => ({
        ...route.stops.find(({ id }) => id === routeStopId)!,
        sequence: index + 1,
        plannedArrivalAt,
        plannedDepartureAt,
      }),
    );
    return noContent();
  }),

  http.put(`${API}/recommendations/:id/rejection`, async ({ params }) => {
    await delay();
    const recommendation = findRecommendation(params.id);
    if (!recommendation) return notFound("Recommendation");
    if (recommendation.status !== "PENDING") return alreadyDecided();
    recommendation.status = "REJECTED";
    return noContent();
  }),

  http.get(`${API}/routes`, ({ request }) => {
    const search = new URL(request.url).searchParams;
    const statuses = search.getAll("statuses");
    const items = database.routes
      .filter(
        ({ status }) => statuses.length === 0 || statuses.includes(status),
      )
      .map((route): RouteSummary => ({
        ...routeSummary(route),
        status: route.status,
        assignment: assignmentOf(route),
      }))
      .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt));
    return pageOf(inDirection(items, search), search);
  }),

  http.get(`${API}/routes/:id`, ({ params }) => {
    const route = findRoute(params.id);
    if (!route) return notFound("Route");
    const { id, reference, status, stops } = route;
    return HttpResponse.json({
      id,
      reference,
      status,
      stops,
      assignment: assignmentOf(route),
    } satisfies RouteDetails);
  }),

  http.post(`${API}/routes`, async ({ request }) => {
    await delay();
    const { stops } = (await request.json()) as CreateRouteBody;
    const number = 1100 + database.routes.length;
    const route: StoredRoute = {
      id: mockId("route", number),
      reference: `RT-${number}`,
      status: "PLANNED",
      stops: stops.map((stop, index) => {
        const shipment = database.shipments.find(
          ({ id }) => id === stop.shipmentId,
        )!;
        const isPickup = stop.operationType === "PICKUP";
        return {
          ...(isPickup ? shipment.pickup : shipment.delivery),
          id: mockId("stop", number * 100 + index),
          sequence: index + 1,
          operationType: stop.operationType,
          status: "PLANNED",
          shipment: { id: shipment.id, reference: shipment.reference },
          plannedArrivalAt: stop.plannedArrivalAt,
          plannedDepartureAt: stop.plannedDepartureAt,
        };
      }),
    };
    database.routes.push(route);
    database.shipments.forEach((shipment, index) => {
      if (stops.some(({ shipmentId }) => shipmentId === shipment.id)) {
        const { id, reference } = route;
        database.shipments[index] = { ...shipment, route: { id, reference } };
      }
    });
    optimizeNewRoute(database, route, new Date());
    return HttpResponse.json({ id: route.id }, { status: 201 });
  }),

  http.post(`${API}/assignments`, async ({ request }) => {
    await delay();
    const { routeId, vehicleId, driverId } =
      (await request.json()) as CreateAssignmentBody;
    const route = findRoute(routeId);
    if (!route) return notFound("Route");
    const activeCrews = database.routes
      .filter(({ status }) => status === "PLANNED" || status === "IN_PROGRESS")
      .map(({ crew }) => crew);
    if (activeCrews.some((crew) => crew?.vehicleId === vehicleId)) {
      return problem(
        409,
        "operational-workspace.assignment.vehicle-cannot-participate-in-multiple-active-assignments-simultaneously",
        "A vehicle cannot participate in multiple active assignments simultaneously.",
      );
    }
    if (activeCrews.some((crew) => crew?.driverId === driverId)) {
      return problem(
        409,
        "operational-workspace.assignment.driver-cannot-participate-in-multiple-active-assignments-simultaneously",
        "A driver cannot participate in multiple active assignments simultaneously.",
      );
    }
    route.crew = { vehicleId, driverId };
    return HttpResponse.json({ id: crypto.randomUUID() }, { status: 201 });
  }),

  http.get(`${API}/shipments`, ({ request }) => {
    const search = new URL(request.url).searchParams;
    const stage = search.get("stage");
    const items = database.shipments
      .filter((shipment) => stage === null || stageOf(shipment) === stage)
      .toSorted((a, b) =>
        a.pickup.timeWindow.start.localeCompare(b.pickup.timeWindow.start),
      );
    return pageOf(inDirection(items, search), search);
  }),

  http.get(`${API}/vehicles`, ({ request }) =>
    pageOf(database.vehicles, new URL(request.url).searchParams),
  ),

  http.get(`${API}/drivers`, ({ request }) =>
    pageOf(database.drivers, new URL(request.url).searchParams),
  ),
];

function pageOf<T>(items: readonly T[], search: URLSearchParams) {
  const page = Number(search.get("page") ?? 1);
  const pageSize = Number(search.get("pageSize") ?? 25);
  return HttpResponse.json({
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    totalItems: items.length,
    totalPages: Math.ceil(items.length / pageSize),
  } satisfies Page<T>);
}

function inDirection<T>(
  items: readonly T[],
  search: URLSearchParams,
): readonly T[] {
  return search.get("direction") === "desc" ? items.toReversed() : items;
}

function stageOf({ status, route }: Shipment): ShipmentStage {
  if (status === "COMPLETED" || status === "CANCELLED") return "CLOSED";
  return status === "CREATED" && !route ? "WAITING_FOR_ROUTE" : "ON_ROUTE";
}

function findRoute(id: unknown) {
  return database.routes.find((route) => route.id === id);
}

function findRecommendation(id: unknown) {
  return database.recommendations.find(
    (recommendation) => recommendation.id === id,
  );
}

function assignmentOf({ crew }: StoredRoute): RouteDetails["assignment"] {
  const vehicle = database.vehicles.find(({ id }) => id === crew?.vehicleId);
  const driver = database.drivers.find(({ id }) => id === crew?.driverId);
  return (
    vehicle &&
    driver && {
      vehicleRegistrationNumber: vehicle.registrationNumber,
      driverName: `${driver.firstName} ${driver.lastName}`,
    }
  );
}

function noContent() {
  return new HttpResponse(null, { status: 204 });
}

function notFound(resource: string) {
  return problem(
    404,
    "application.aggregate-not-found",
    `${resource} not found.`,
  );
}

function alreadyDecided() {
  return problem(
    409,
    "decision-intelligence.recommendation.recommendation-has-already-been-accepted",
    "This recommendation has already been decided.",
  );
}

function problem(status: number, code: string, detail: string) {
  return HttpResponse.json(
    {
      type: `urn:problem:logistics:${code}`,
      title: "The request failed.",
      status,
      detail,
    },
    { status, headers: { "content-type": "application/problem+json" } },
  );
}
