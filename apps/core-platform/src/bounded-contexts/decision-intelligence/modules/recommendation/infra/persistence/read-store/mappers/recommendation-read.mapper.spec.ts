import assert from "node:assert/strict";
import test from "node:test";

import { RecommendationReadMapper } from "./recommendation-read.mapper.js";

test("maps recommendation projection rows to read models", () => {
  const [recommendation] = RecommendationReadMapper.toListItems([
    {
      id: "11111111-1111-4111-8111-111111111111",
      route_id: "55555555-5555-4555-8555-555555555555",
      optimization_id: "22222222-2222-4222-8222-222222222222",
      type: "OPTIMIZE_ROUTE_PLAN",
      status: "PENDING",
      score: 12,
      created_at: new Date("2026-01-01T09:00:00.000Z"),
      analysis_status: "COMPLETED",
      summary: "The proposed order reduces distance.",
      confidence: 92,
      proposed_route_stops: [
        {
          routeStopId: "33333333-3333-4333-8333-333333333333",
          plannedArrivalAt: "2026-01-01T10:00:00+00:00",
          plannedDepartureAt: "2026-01-01T10:05:00+00:00",
          serviceDurationSeconds: 300,
        },
        {
          routeStopId: "44444444-4444-4444-8444-444444444444",
          plannedArrivalAt: "2026-01-01T11:00:00+00:00",
          plannedDepartureAt: "2026-01-01T11:05:00+00:00",
          serviceDurationSeconds: 300,
        },
      ],
      facts: [
        {
          metric: "TOTAL_DISTANCE",
          baselineValue: 100,
          recommendedValue: 88,
          unit: "KILOMETERS",
          improvement: -12,
        },
      ],
      findings: [
        {
          category: "STRENGTH",
          title: "Shorter route",
          description: "The proposed order saves distance.",
        },
      ],
      totalItems: 1,
    },
  ]);

  assert.deepEqual(recommendation?.proposedRouteStops?.[0], {
    routeStopId: "33333333-3333-4333-8333-333333333333",
    plannedArrivalAt: "2026-01-01T10:00:00.000Z",
    plannedDepartureAt: "2026-01-01T10:05:00.000Z",
  });
  assert.equal(recommendation?.createdAt, "2026-01-01T09:00:00.000Z");
  assert.equal(recommendation?.analysisStatus, "COMPLETED");
  assert.equal(recommendation?.analysis?.confidence, 92);
  assert.equal(recommendation?.facts[0]?.improvement, -12);
  assert.deepEqual(recommendation?.proposedRouteStopIds, [
    "33333333-3333-4333-8333-333333333333",
    "44444444-4444-4444-8444-444444444444",
  ]);
});

test("keeps the stop order when a proposal has an incomplete schedule", () => {
  const [recommendation] = RecommendationReadMapper.toListItems([
    {
      id: "11111111-1111-4111-8111-111111111111",
      route_id: "55555555-5555-4555-8555-555555555555",
      optimization_id: "22222222-2222-4222-8222-222222222222",
      type: "OPTIMIZE_ROUTE_PLAN",
      status: "PENDING",
      score: 12,
      created_at: new Date("2026-01-01T09:00:00.000Z"),
      analysis_status: "PENDING",
      summary: null,
      confidence: null,
      facts: [],
      findings: [],
      proposed_route_stops: [
        {
          routeStopId: "33333333-3333-4333-8333-333333333333",
          plannedArrivalAt: "2026-01-01T10:00:00+00:00",
          plannedDepartureAt: "2026-01-01T10:05:00+00:00",
          serviceDurationSeconds: 300,
        },
        {
          routeStopId: "44444444-4444-4444-8444-444444444444",
          plannedArrivalAt: null,
          plannedDepartureAt: null,
          serviceDurationSeconds: null,
        },
      ],
      totalItems: 1,
    },
  ]);
  assert.deepEqual(recommendation?.proposedRouteStopIds, [
    "33333333-3333-4333-8333-333333333333",
    "44444444-4444-4444-8444-444444444444",
  ]);
  assert.equal(recommendation?.proposedRouteStops, undefined);
});
