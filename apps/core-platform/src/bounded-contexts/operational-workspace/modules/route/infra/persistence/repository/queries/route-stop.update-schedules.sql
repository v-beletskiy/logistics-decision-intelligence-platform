/* @name UpdateRouteStopSchedules */
WITH incoming AS (
  SELECT * FROM jsonb_to_recordset(:stops!::jsonb) AS batch(
    id uuid,
    expected_revision bigint,
    sequence integer,
    planned_arrival_at timestamptz,
    planned_departure_at timestamptz,
    planned_service_duration_seconds integer
  )
),
locked AS (
  SELECT stop.id
  FROM operational_workspace.route_stops AS stop
  WHERE stop.tenant_id = :tenantId!
    AND stop.route_id = :routeId!
    AND EXISTS (
      SELECT 1 FROM incoming
      WHERE incoming.id = stop.id AND incoming.expected_revision = stop.revision
    )
  ORDER BY stop.id
  FOR UPDATE OF stop
)
UPDATE operational_workspace.route_stops AS stop
SET sequence = incoming.sequence,
    planned_arrival_at = incoming.planned_arrival_at,
    planned_departure_at = incoming.planned_departure_at,
    planned_service_duration_seconds = incoming.planned_service_duration_seconds,
    revision = stop.revision + 1,
    updated_at = now()
FROM incoming
WHERE stop.id = incoming.id
  AND stop.id IN (SELECT id FROM locked)
  AND (SELECT count(*) FROM locked) = (SELECT count(*) FROM incoming)
RETURNING stop.id;
