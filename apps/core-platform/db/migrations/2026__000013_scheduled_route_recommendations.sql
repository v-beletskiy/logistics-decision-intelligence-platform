ALTER TABLE decision_intelligence.recommendation_route_plan_stops
  ADD COLUMN planned_arrival_at timestamptz,
  ADD COLUMN planned_departure_at timestamptz,
  ADD COLUMN service_duration_seconds integer,
  ADD CONSTRAINT recommendation_route_plan_stops_schedule_check CHECK (
    (
      planned_arrival_at IS NULL
      AND planned_departure_at IS NULL
      AND service_duration_seconds IS NULL
    ) OR (
      planned_arrival_at IS NOT NULL
      AND planned_departure_at IS NOT NULL
      AND planned_departure_at >= planned_arrival_at
      AND service_duration_seconds IS NOT NULL
      AND service_duration_seconds >= 0
    )
  );

ALTER TABLE operational_workspace.route_stops
  ADD COLUMN planned_service_duration_seconds integer
    CHECK (planned_service_duration_seconds >= 0),
  DROP CONSTRAINT route_stops_tenant_sequence_unique,
  ADD CONSTRAINT route_stops_tenant_sequence_unique
    UNIQUE (tenant_id, route_id, sequence) DEFERRABLE INITIALLY IMMEDIATE;
