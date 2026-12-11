/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/repository/queries/route-stop.update-schedules.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** 'UpdateRouteStopSchedules' parameters type */
export interface IUpdateRouteStopSchedulesParams {
  routeId: string;
  stops: Json;
  tenantId: string;
}

/** 'UpdateRouteStopSchedules' return type */
export interface IUpdateRouteStopSchedulesResult {
  id: string;
}

/** 'UpdateRouteStopSchedules' query type */
export interface IUpdateRouteStopSchedulesQuery {
  params: IUpdateRouteStopSchedulesParams;
  result: IUpdateRouteStopSchedulesResult;
}

const updateRouteStopSchedulesIR: any = {"usedParamSet":{"stops":true,"tenantId":true,"routeId":true},"params":[{"name":"stops","required":true,"transform":{"type":"scalar"},"locs":[{"a":54,"b":60}]},{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":374,"b":383}]},{"name":"routeId","required":true,"transform":{"type":"scalar"},"locs":[{"a":409,"b":417}]}],"statement":"WITH incoming AS (\n  SELECT * FROM jsonb_to_recordset(:stops!::jsonb) AS batch(\n    id uuid,\n    expected_revision bigint,\n    sequence integer,\n    planned_arrival_at timestamptz,\n    planned_departure_at timestamptz,\n    planned_service_duration_seconds integer\n  )\n),\nlocked AS (\n  SELECT stop.id\n  FROM operational_workspace.route_stops AS stop\n  WHERE stop.tenant_id = :tenantId!\n    AND stop.route_id = :routeId!\n    AND EXISTS (\n      SELECT 1 FROM incoming\n      WHERE incoming.id = stop.id AND incoming.expected_revision = stop.revision\n    )\n  ORDER BY stop.id\n  FOR UPDATE OF stop\n)\nUPDATE operational_workspace.route_stops AS stop\nSET sequence = incoming.sequence,\n    planned_arrival_at = incoming.planned_arrival_at,\n    planned_departure_at = incoming.planned_departure_at,\n    planned_service_duration_seconds = incoming.planned_service_duration_seconds,\n    revision = stop.revision + 1,\n    updated_at = now()\nFROM incoming\nWHERE stop.id = incoming.id\n  AND stop.id IN (SELECT id FROM locked)\n  AND (SELECT count(*) FROM locked) = (SELECT count(*) FROM incoming)\nRETURNING stop.id"};

/**
 * Query generated from SQL:
 * ```
 * WITH incoming AS (
 *   SELECT * FROM jsonb_to_recordset(:stops!::jsonb) AS batch(
 *     id uuid,
 *     expected_revision bigint,
 *     sequence integer,
 *     planned_arrival_at timestamptz,
 *     planned_departure_at timestamptz,
 *     planned_service_duration_seconds integer
 *   )
 * ),
 * locked AS (
 *   SELECT stop.id
 *   FROM operational_workspace.route_stops AS stop
 *   WHERE stop.tenant_id = :tenantId!
 *     AND stop.route_id = :routeId!
 *     AND EXISTS (
 *       SELECT 1 FROM incoming
 *       WHERE incoming.id = stop.id AND incoming.expected_revision = stop.revision
 *     )
 *   ORDER BY stop.id
 *   FOR UPDATE OF stop
 * )
 * UPDATE operational_workspace.route_stops AS stop
 * SET sequence = incoming.sequence,
 *     planned_arrival_at = incoming.planned_arrival_at,
 *     planned_departure_at = incoming.planned_departure_at,
 *     planned_service_duration_seconds = incoming.planned_service_duration_seconds,
 *     revision = stop.revision + 1,
 *     updated_at = now()
 * FROM incoming
 * WHERE stop.id = incoming.id
 *   AND stop.id IN (SELECT id FROM locked)
 *   AND (SELECT count(*) FROM locked) = (SELECT count(*) FROM incoming)
 * RETURNING stop.id
 * ```
 */
export const updateRouteStopSchedules = new PreparedQuery<IUpdateRouteStopSchedulesParams,IUpdateRouteStopSchedulesResult>(updateRouteStopSchedulesIR);
