/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/read-store/queries/route.search.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type NumberOrString = number | string;

export type stringArray = (string)[];

/** 'SearchRoutesPage' parameters type */
export interface ISearchRoutesPageParams {
  direction: string;
  limit: NumberOrString;
  offset: NumberOrString;
  statuses?: stringArray | null | void;
  tenantId: string;
}

/** 'SearchRoutesPage' return type */
export interface ISearchRoutesPageResult {
  destination_city: string;
  driver_first_name: string | null;
  driver_last_name: string | null;
  id: string | null;
  origin_city: string;
  reference: string;
  starts_at: Date;
  status: string;
  stop_count: number;
  totalItems: number;
  vehicle_registration_number: string | null;
}

/** 'SearchRoutesPage' query type */
export interface ISearchRoutesPageQuery {
  params: ISearchRoutesPageParams;
  result: ISearchRoutesPageResult;
}

const searchRoutesPageIR: any = {"usedParamSet":{"tenantId":true,"statuses":true,"direction":true,"offset":true,"limit":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":443,"b":452}]},{"name":"statuses","required":false,"transform":{"type":"scalar"},"locs":[{"a":463,"b":471},{"a":507,"b":515}]},{"name":"direction","required":true,"transform":{"type":"scalar"},"locs":[{"a":621,"b":631},{"a":685,"b":695}]},{"name":"offset","required":true,"transform":{"type":"scalar"},"locs":[{"a":820,"b":827}]},{"name":"limit","required":true,"transform":{"type":"scalar"},"locs":[{"a":837,"b":843}]}],"statement":"WITH filtered_routes AS (\n  SELECT\n    r.tenant_id,\n    r.id,\n    r.reference,\n    r.status,\n    r.planned_stop_count,\n    first_stop.planned_arrival_at AS starts_at\n  FROM operational_workspace.routes r\n  JOIN LATERAL (\n    SELECT s.planned_arrival_at\n    FROM operational_workspace.route_stops s\n    WHERE s.tenant_id = r.tenant_id\n      AND s.route_id = r.id\n    ORDER BY s.sequence\n    LIMIT 1\n  ) first_stop ON true\n  WHERE r.tenant_id = :tenantId!\n    AND (:statuses::text[] IS NULL OR r.status = ANY(:statuses::text[]))\n),\nroute_page AS (\n  SELECT\n    r.*,\n    row_number() OVER (\n      ORDER BY\n        CASE WHEN :direction! = 'asc' THEN r.starts_at END ASC,\n        CASE WHEN :direction! = 'desc' THEN r.starts_at END DESC,\n        r.id\n    ) AS row_order\n  FROM filtered_routes r\n  ORDER BY row_order\n  OFFSET :offset!\n  LIMIT :limit!\n)\nSELECT\n  page.id AS \"id?\",\n  page.reference,\n  page.status,\n  page.planned_stop_count AS stop_count,\n  origin.city AS \"origin_city!\",\n  destination.city AS \"destination_city!\",\n  page.starts_at,\n  crew.registration_number AS \"vehicle_registration_number?\",\n  crew.first_name AS \"driver_first_name?\",\n  crew.last_name AS \"driver_last_name?\",\n  total.total_items AS \"totalItems!\"\nFROM (SELECT count(*)::integer AS total_items FROM filtered_routes) total\nLEFT JOIN route_page page ON true\nLEFT JOIN LATERAL (\n  SELECT\n    CASE s.operation_type\n      WHEN 'PICKUP' THEN shipment.pickup_city\n      ELSE shipment.delivery_city\n    END AS city\n  FROM operational_workspace.route_stops s\n  JOIN operational_workspace.shipments shipment\n    ON shipment.tenant_id = s.tenant_id\n    AND shipment.id = s.shipment_id\n  WHERE s.tenant_id = page.tenant_id\n    AND s.route_id = page.id\n  ORDER BY s.sequence\n  LIMIT 1\n) origin ON true\nLEFT JOIN LATERAL (\n  SELECT\n    CASE s.operation_type\n      WHEN 'PICKUP' THEN shipment.pickup_city\n      ELSE shipment.delivery_city\n    END AS city\n  FROM operational_workspace.route_stops s\n  JOIN operational_workspace.shipments shipment\n    ON shipment.tenant_id = s.tenant_id\n    AND shipment.id = s.shipment_id\n  WHERE s.tenant_id = page.tenant_id\n    AND s.route_id = page.id\n  ORDER BY s.sequence DESC\n  LIMIT 1\n) destination ON true\nLEFT JOIN LATERAL (\n  SELECT\n    vehicle.registration_number,\n    driver.first_name,\n    driver.last_name\n  FROM operational_workspace.assignments a\n  JOIN operational_workspace.vehicles vehicle\n    ON vehicle.tenant_id = a.tenant_id\n    AND vehicle.id = a.vehicle_id\n  JOIN operational_workspace.drivers driver\n    ON driver.tenant_id = a.tenant_id\n    AND driver.id = a.driver_id\n  WHERE a.tenant_id = page.tenant_id\n    AND a.route_id = page.id\n    AND a.status <> 'CANCELLED'\n  ORDER BY a.assigned_at DESC\n  LIMIT 1\n) crew ON true\nORDER BY page.row_order"};

/**
 * Query generated from SQL:
 * ```
 * WITH filtered_routes AS (
 *   SELECT
 *     r.tenant_id,
 *     r.id,
 *     r.reference,
 *     r.status,
 *     r.planned_stop_count,
 *     first_stop.planned_arrival_at AS starts_at
 *   FROM operational_workspace.routes r
 *   JOIN LATERAL (
 *     SELECT s.planned_arrival_at
 *     FROM operational_workspace.route_stops s
 *     WHERE s.tenant_id = r.tenant_id
 *       AND s.route_id = r.id
 *     ORDER BY s.sequence
 *     LIMIT 1
 *   ) first_stop ON true
 *   WHERE r.tenant_id = :tenantId!
 *     AND (:statuses::text[] IS NULL OR r.status = ANY(:statuses::text[]))
 * ),
 * route_page AS (
 *   SELECT
 *     r.*,
 *     row_number() OVER (
 *       ORDER BY
 *         CASE WHEN :direction! = 'asc' THEN r.starts_at END ASC,
 *         CASE WHEN :direction! = 'desc' THEN r.starts_at END DESC,
 *         r.id
 *     ) AS row_order
 *   FROM filtered_routes r
 *   ORDER BY row_order
 *   OFFSET :offset!
 *   LIMIT :limit!
 * )
 * SELECT
 *   page.id AS "id?",
 *   page.reference,
 *   page.status,
 *   page.planned_stop_count AS stop_count,
 *   origin.city AS "origin_city!",
 *   destination.city AS "destination_city!",
 *   page.starts_at,
 *   crew.registration_number AS "vehicle_registration_number?",
 *   crew.first_name AS "driver_first_name?",
 *   crew.last_name AS "driver_last_name?",
 *   total.total_items AS "totalItems!"
 * FROM (SELECT count(*)::integer AS total_items FROM filtered_routes) total
 * LEFT JOIN route_page page ON true
 * LEFT JOIN LATERAL (
 *   SELECT
 *     CASE s.operation_type
 *       WHEN 'PICKUP' THEN shipment.pickup_city
 *       ELSE shipment.delivery_city
 *     END AS city
 *   FROM operational_workspace.route_stops s
 *   JOIN operational_workspace.shipments shipment
 *     ON shipment.tenant_id = s.tenant_id
 *     AND shipment.id = s.shipment_id
 *   WHERE s.tenant_id = page.tenant_id
 *     AND s.route_id = page.id
 *   ORDER BY s.sequence
 *   LIMIT 1
 * ) origin ON true
 * LEFT JOIN LATERAL (
 *   SELECT
 *     CASE s.operation_type
 *       WHEN 'PICKUP' THEN shipment.pickup_city
 *       ELSE shipment.delivery_city
 *     END AS city
 *   FROM operational_workspace.route_stops s
 *   JOIN operational_workspace.shipments shipment
 *     ON shipment.tenant_id = s.tenant_id
 *     AND shipment.id = s.shipment_id
 *   WHERE s.tenant_id = page.tenant_id
 *     AND s.route_id = page.id
 *   ORDER BY s.sequence DESC
 *   LIMIT 1
 * ) destination ON true
 * LEFT JOIN LATERAL (
 *   SELECT
 *     vehicle.registration_number,
 *     driver.first_name,
 *     driver.last_name
 *   FROM operational_workspace.assignments a
 *   JOIN operational_workspace.vehicles vehicle
 *     ON vehicle.tenant_id = a.tenant_id
 *     AND vehicle.id = a.vehicle_id
 *   JOIN operational_workspace.drivers driver
 *     ON driver.tenant_id = a.tenant_id
 *     AND driver.id = a.driver_id
 *   WHERE a.tenant_id = page.tenant_id
 *     AND a.route_id = page.id
 *     AND a.status <> 'CANCELLED'
 *   ORDER BY a.assigned_at DESC
 *   LIMIT 1
 * ) crew ON true
 * ORDER BY page.row_order
 * ```
 */
export const searchRoutesPage = new PreparedQuery<ISearchRoutesPageParams,ISearchRoutesPageResult>(searchRoutesPageIR);
