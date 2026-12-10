/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/repository/queries/route.find-planned-by-shipment-id-for-update.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

/** 'FindPlannedRoutesByShipmentIdForUpdate' parameters type */
export interface IFindPlannedRoutesByShipmentIdForUpdateParams {
  shipmentId: string;
  tenantId: string;
}

/** 'FindPlannedRoutesByShipmentIdForUpdate' return type */
export interface IFindPlannedRoutesByShipmentIdForUpdateResult {
  active_stop_sequence: number | null;
  id: string;
  next_stop_sequence: number;
  planned_stop_count: number;
  revision: string;
  status: string;
}

/** 'FindPlannedRoutesByShipmentIdForUpdate' query type */
export interface IFindPlannedRoutesByShipmentIdForUpdateQuery {
  params: IFindPlannedRoutesByShipmentIdForUpdateParams;
  result: IFindPlannedRoutesByShipmentIdForUpdateResult;
}

const findPlannedRoutesByShipmentIdForUpdateIR: any = {"usedParamSet":{"tenantId":true,"shipmentId":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":170,"b":179}]},{"name":"shipmentId","required":true,"transform":{"type":"scalar"},"locs":[{"a":371,"b":382}]}],"statement":"SELECT\n  r.id,\n  r.status,\n  r.planned_stop_count,\n  r.next_stop_sequence,\n  r.active_stop_sequence,\n  r.revision\nFROM operational_workspace.routes r\nWHERE r.tenant_id = :tenantId!\n  AND r.status = 'PLANNED'\n  AND EXISTS (\n    SELECT 1\n    FROM operational_workspace.route_stops s\n    WHERE s.tenant_id = r.tenant_id\n      AND s.route_id = r.id\n      AND s.shipment_id = :shipmentId!\n  )\nORDER BY r.id\nFOR UPDATE OF r"};

/**
 * Query generated from SQL:
 * ```
 * SELECT
 *   r.id,
 *   r.status,
 *   r.planned_stop_count,
 *   r.next_stop_sequence,
 *   r.active_stop_sequence,
 *   r.revision
 * FROM operational_workspace.routes r
 * WHERE r.tenant_id = :tenantId!
 *   AND r.status = 'PLANNED'
 *   AND EXISTS (
 *     SELECT 1
 *     FROM operational_workspace.route_stops s
 *     WHERE s.tenant_id = r.tenant_id
 *       AND s.route_id = r.id
 *       AND s.shipment_id = :shipmentId!
 *   )
 * ORDER BY r.id
 * FOR UPDATE OF r
 * ```
 */
export const findPlannedRoutesByShipmentIdForUpdate = new PreparedQuery<IFindPlannedRoutesByShipmentIdForUpdateParams,IFindPlannedRoutesByShipmentIdForUpdateResult>(findPlannedRoutesByShipmentIdForUpdateIR);
