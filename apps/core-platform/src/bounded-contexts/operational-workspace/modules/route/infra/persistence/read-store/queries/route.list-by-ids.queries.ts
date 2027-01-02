/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/read-store/queries/route.list-by-ids.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type stringArray = (string)[];

/** 'ListRoutesByIds' parameters type */
export interface IListRoutesByIdsParams {
  routeIds: stringArray;
  tenantId: string;
}

/** 'ListRoutesByIds' return type */
export interface IListRoutesByIdsResult {
  destination_city: string;
  id: string;
  origin_city: string;
  reference: string;
  starts_at: Date;
  stop_count: number;
}

/** 'ListRoutesByIds' query type */
export interface IListRoutesByIdsQuery {
  params: IListRoutesByIdsParams;
  result: IListRoutesByIdsResult;
}

const listRoutesByIdsIR: any = {"usedParamSet":{"tenantId":true,"routeIds":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":1121,"b":1130}]},{"name":"routeIds","required":true,"transform":{"type":"scalar"},"locs":[{"a":1149,"b":1158}]}],"statement":"SELECT\n  r.id,\n  r.reference,\n  r.planned_stop_count AS stop_count,\n  origin.city AS \"origin_city!\",\n  destination.city AS \"destination_city!\",\n  origin.planned_arrival_at AS starts_at\nFROM operational_workspace.routes r\nJOIN LATERAL (\n  SELECT\n    CASE s.operation_type\n      WHEN 'PICKUP' THEN shipment.pickup_city\n      ELSE shipment.delivery_city\n    END AS city,\n    s.planned_arrival_at\n  FROM operational_workspace.route_stops s\n  JOIN operational_workspace.shipments shipment\n    ON shipment.tenant_id = s.tenant_id\n    AND shipment.id = s.shipment_id\n  WHERE s.tenant_id = r.tenant_id\n    AND s.route_id = r.id\n  ORDER BY s.sequence\n  LIMIT 1\n) origin ON true\nJOIN LATERAL (\n  SELECT\n    CASE s.operation_type\n      WHEN 'PICKUP' THEN shipment.pickup_city\n      ELSE shipment.delivery_city\n    END AS city\n  FROM operational_workspace.route_stops s\n  JOIN operational_workspace.shipments shipment\n    ON shipment.tenant_id = s.tenant_id\n    AND shipment.id = s.shipment_id\n  WHERE s.tenant_id = r.tenant_id\n    AND s.route_id = r.id\n  ORDER BY s.sequence DESC\n  LIMIT 1\n) destination ON true\nWHERE r.tenant_id = :tenantId!\n  AND r.id = ANY(:routeIds!::uuid[])"};

/**
 * Query generated from SQL:
 * ```
 * SELECT
 *   r.id,
 *   r.reference,
 *   r.planned_stop_count AS stop_count,
 *   origin.city AS "origin_city!",
 *   destination.city AS "destination_city!",
 *   origin.planned_arrival_at AS starts_at
 * FROM operational_workspace.routes r
 * JOIN LATERAL (
 *   SELECT
 *     CASE s.operation_type
 *       WHEN 'PICKUP' THEN shipment.pickup_city
 *       ELSE shipment.delivery_city
 *     END AS city,
 *     s.planned_arrival_at
 *   FROM operational_workspace.route_stops s
 *   JOIN operational_workspace.shipments shipment
 *     ON shipment.tenant_id = s.tenant_id
 *     AND shipment.id = s.shipment_id
 *   WHERE s.tenant_id = r.tenant_id
 *     AND s.route_id = r.id
 *   ORDER BY s.sequence
 *   LIMIT 1
 * ) origin ON true
 * JOIN LATERAL (
 *   SELECT
 *     CASE s.operation_type
 *       WHEN 'PICKUP' THEN shipment.pickup_city
 *       ELSE shipment.delivery_city
 *     END AS city
 *   FROM operational_workspace.route_stops s
 *   JOIN operational_workspace.shipments shipment
 *     ON shipment.tenant_id = s.tenant_id
 *     AND shipment.id = s.shipment_id
 *   WHERE s.tenant_id = r.tenant_id
 *     AND s.route_id = r.id
 *   ORDER BY s.sequence DESC
 *   LIMIT 1
 * ) destination ON true
 * WHERE r.tenant_id = :tenantId!
 *   AND r.id = ANY(:routeIds!::uuid[])
 * ```
 */
export const listRoutesByIds = new PreparedQuery<IListRoutesByIdsParams,IListRoutesByIdsResult>(listRoutesByIdsIR);
