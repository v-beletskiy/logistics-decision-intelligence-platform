import { delay, type RequestHandler } from "msw";
import { http, HttpResponse } from "msw/http";

import type {
  RouteDetails,
  RouteSummary,
  StopOperationType,
} from "@/shared/domain/route/route";

import {
  createDatabase,
  mockId,
  optimizeNewRoute,
  pendingRecommendations,
  routeSummary,
  type StoredRoute,
  visibleRecommendations,
} from "./database";

const API = "*/api/v1";

let database = createDatabase();

/** Undoes every change, so that tests do not affect each other. */
export function resetDatabase(): void {
  database = createDatabase();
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

  http.get(`${API}/recommendations`, ({ request }) => {
    const now = new Date();
    const routeId = new URL(request.url).searchParams.get("routeId");
    if (routeId === null) {
      return HttpResponse.json({
        items: pendingRecommendations(now, database),
      });
    }
    return HttpResponse.json({
      items: visibleRecommendations(database, now).filter(
        (recommendation) => recommendation.routeId === routeId,
      ),
    });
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

  http.get(`${API}/routes`, () => {
    const items = database.routes
      .map((route): RouteSummary => ({
        ...routeSummary(route),
        status: route.status,
        assignment: assignmentOf(route),
      }))
      .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt));
    return HttpResponse.json({ items });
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

  http.get(`${API}/shipments`, () =>
    HttpResponse.json({ items: database.shipments }),
  ),

  http.get(`${API}/vehicles`, () =>
    HttpResponse.json({ items: database.vehicles }),
  ),

  http.get(`${API}/drivers`, () =>
    HttpResponse.json({
      mode: "page",
      items: database.drivers,
      page: 1,
      pageSize: 100,
      totalItems: database.drivers.length,
      totalPages: 1,
    }),
  ),
];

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
