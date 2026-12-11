/* @name AddRecommendationRoutePlanStops
   @param rows -> ((tenantId!, recommendationId!, routeStopId!, sequence!, plannedArrivalAt, plannedDepartureAt, serviceDurationSeconds)...) */
INSERT INTO decision_intelligence.recommendation_route_plan_stops (
  tenant_id,
  recommendation_id,
  route_stop_id,
  sequence,
  planned_arrival_at,
  planned_departure_at,
  service_duration_seconds
)
VALUES :rows
ON CONFLICT (tenant_id, recommendation_id, route_stop_id) DO NOTHING;
