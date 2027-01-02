/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/read-store/queries/route-details.find-by-id.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

/** 'FindRouteDetailsById' parameters type */
export interface IFindRouteDetailsByIdParams {
  routeId: string;
  tenantId: string;
}

/** 'FindRouteDetailsById' return type */
export interface IFindRouteDetailsByIdResult {
  building_number: string;
  city: string;
  country: string;
  driver_first_name: string | null;
  driver_last_name: string | null;
  latitude: number;
  longitude: number;
  operation_type: string;
  planned_arrival_at: Date;
  planned_departure_at: Date;
  postal_code: string;
  route_id: string;
  route_reference: string;
  route_status: string;
  sequence: number;
  shipment_id: string;
  shipment_reference: string;
  stop_id: string;
  stop_status: string;
  street: string;
  time_window_end_at: Date;
  time_window_start_at: Date;
  vehicle_registration_number: string | null;
}

/** 'FindRouteDetailsById' query type */
export interface IFindRouteDetailsByIdQuery {
  params: IFindRouteDetailsByIdParams;
  result: IFindRouteDetailsByIdResult;
}

const findRouteDetailsByIdIR: any = {"usedParamSet":{"tenantId":true,"routeId":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":2437,"b":2446}]},{"name":"routeId","required":true,"transform":{"type":"scalar"},"locs":[{"a":2461,"b":2469}]}],"statement":"SELECT\n  r.id AS route_id,\n  r.reference AS route_reference,\n  r.status AS route_status,\n  crew.registration_number AS \"vehicle_registration_number?\",\n  crew.first_name AS \"driver_first_name?\",\n  crew.last_name AS \"driver_last_name?\",\n  s.id AS stop_id,\n  s.sequence,\n  s.operation_type,\n  s.status AS stop_status,\n  s.planned_arrival_at,\n  s.planned_departure_at,\n  shipment.id AS shipment_id,\n  shipment.reference AS shipment_reference,\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_country\n    ELSE shipment.delivery_country\n  END AS \"country!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_city\n    ELSE shipment.delivery_city\n  END AS \"city!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_street\n    ELSE shipment.delivery_street\n  END AS \"street!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_building_number\n    ELSE shipment.delivery_building_number\n  END AS \"building_number!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_postal_code\n    ELSE shipment.delivery_postal_code\n  END AS \"postal_code!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_latitude\n    ELSE shipment.delivery_latitude\n  END AS \"latitude!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_longitude\n    ELSE shipment.delivery_longitude\n  END AS \"longitude!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_start_at\n    ELSE shipment.delivery_start_at\n  END AS \"time_window_start_at!\",\n  CASE s.operation_type\n    WHEN 'PICKUP' THEN shipment.pickup_end_at\n    ELSE shipment.delivery_end_at\n  END AS \"time_window_end_at!\"\nFROM operational_workspace.routes r\nJOIN operational_workspace.route_stops s\n  ON s.tenant_id = r.tenant_id\n  AND s.route_id = r.id\nJOIN operational_workspace.shipments shipment\n  ON shipment.tenant_id = s.tenant_id\n  AND shipment.id = s.shipment_id\nLEFT JOIN LATERAL (\n  SELECT\n    vehicle.registration_number,\n    driver.first_name,\n    driver.last_name\n  FROM operational_workspace.assignments a\n  JOIN operational_workspace.vehicles vehicle\n    ON vehicle.tenant_id = a.tenant_id\n    AND vehicle.id = a.vehicle_id\n  JOIN operational_workspace.drivers driver\n    ON driver.tenant_id = a.tenant_id\n    AND driver.id = a.driver_id\n  WHERE a.tenant_id = r.tenant_id\n    AND a.route_id = r.id\n    AND a.status <> 'CANCELLED'\n  ORDER BY a.assigned_at DESC\n  LIMIT 1\n) crew ON true\nWHERE r.tenant_id = :tenantId!\n  AND r.id = :routeId!\nORDER BY s.sequence"};

/**
 * Query generated from SQL:
 * ```
 * SELECT
 *   r.id AS route_id,
 *   r.reference AS route_reference,
 *   r.status AS route_status,
 *   crew.registration_number AS "vehicle_registration_number?",
 *   crew.first_name AS "driver_first_name?",
 *   crew.last_name AS "driver_last_name?",
 *   s.id AS stop_id,
 *   s.sequence,
 *   s.operation_type,
 *   s.status AS stop_status,
 *   s.planned_arrival_at,
 *   s.planned_departure_at,
 *   shipment.id AS shipment_id,
 *   shipment.reference AS shipment_reference,
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_country
 *     ELSE shipment.delivery_country
 *   END AS "country!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_city
 *     ELSE shipment.delivery_city
 *   END AS "city!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_street
 *     ELSE shipment.delivery_street
 *   END AS "street!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_building_number
 *     ELSE shipment.delivery_building_number
 *   END AS "building_number!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_postal_code
 *     ELSE shipment.delivery_postal_code
 *   END AS "postal_code!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_latitude
 *     ELSE shipment.delivery_latitude
 *   END AS "latitude!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_longitude
 *     ELSE shipment.delivery_longitude
 *   END AS "longitude!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_start_at
 *     ELSE shipment.delivery_start_at
 *   END AS "time_window_start_at!",
 *   CASE s.operation_type
 *     WHEN 'PICKUP' THEN shipment.pickup_end_at
 *     ELSE shipment.delivery_end_at
 *   END AS "time_window_end_at!"
 * FROM operational_workspace.routes r
 * JOIN operational_workspace.route_stops s
 *   ON s.tenant_id = r.tenant_id
 *   AND s.route_id = r.id
 * JOIN operational_workspace.shipments shipment
 *   ON shipment.tenant_id = s.tenant_id
 *   AND shipment.id = s.shipment_id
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
 *   WHERE a.tenant_id = r.tenant_id
 *     AND a.route_id = r.id
 *     AND a.status <> 'CANCELLED'
 *   ORDER BY a.assigned_at DESC
 *   LIMIT 1
 * ) crew ON true
 * WHERE r.tenant_id = :tenantId!
 *   AND r.id = :routeId!
 * ORDER BY s.sequence
 * ```
 */
export const findRouteDetailsById = new PreparedQuery<IFindRouteDetailsByIdParams,IFindRouteDetailsByIdResult>(findRouteDetailsByIdIR);
