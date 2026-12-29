import { expect, it } from "vitest";

import type { Recommendation } from "@/shared/domain/recommendation/recommendation";
import type { RouteStop } from "@/shared/domain/route/route";

import { currentPlan, findProposal, proposedPlan } from "./route-plan";

function stop(id: string, arrivalAt: string, windowEnd: string): RouteStop {
  return {
    id,
    sequence: 1,
    operationType: "PICKUP",
    status: "PLANNED",
    shipment: { id: "1", reference: "SH-1" },
    address: {
      country: "France",
      city: id,
      street: "Rue",
      buildingNumber: "1",
      postalCode: "75000",
    },
    location: { latitude: 0, longitude: 0 },
    timeWindow: { start: "2026-12-28T06:00:00Z", end: windowEnd },
    plannedArrivalAt: arrivalAt,
    plannedDepartureAt: arrivalAt,
  };
}

const stops = [
  stop("A", "2026-12-28T08:00:00Z", "2026-12-28T09:00:00Z"),
  stop("B", "2026-12-28T09:00:00Z", "2026-12-28T12:00:00Z"),
  stop("C", "2026-12-28T11:00:00Z", "2026-12-28T10:00:00Z"),
];

const scheduled = (routeStopId: string, plannedArrivalAt: string) => ({
  routeStopId,
  plannedArrivalAt,
  plannedDepartureAt: plannedArrivalAt,
});

it("marks stops that arrive after their window", () => {
  expect(currentPlan(stops).map(({ isLate }) => isLate)).toEqual([
    false,
    false,
    true,
  ]);
});

it("shows where each stop moved from and its new arrival", () => {
  const plan = proposedPlan(stops, [
    scheduled("A", "2026-12-28T08:00:00Z"),
    scheduled("C", "2026-12-28T09:30:00Z"),
    scheduled("B", "2026-12-28T12:30:00Z"),
  ]);

  expect(
    plan.map(({ stop: { id }, position, movedFrom, isLate }) => [
      id,
      position,
      movedFrom,
      isLate,
    ]),
  ).toEqual([
    ["A", 1, undefined, false],
    ["C", 2, 3, false],
    ["B", 3, 2, true],
  ]);
});

it("picks the pending proposal with the biggest saving", () => {
  const recommendation = (
    id: string,
    status: Recommendation["status"],
    score: number,
  ): Recommendation => ({
    id,
    status,
    score,
    proposedRouteStops: [],
    facts: [],
    analysisStatus: "PENDING",
  });

  expect(
    findProposal([
      recommendation("small", "PENDING", 5),
      recommendation("big", "PENDING", 12),
      recommendation("decided", "ACCEPTED", 30),
    ])?.id,
  ).toBe("big");
});
