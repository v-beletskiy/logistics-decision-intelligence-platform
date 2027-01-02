/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/vehicle/infra/persistence/read-store/queries/vehicle.search.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type NumberOrString = number | string;

/** 'SearchVehiclesPage' parameters type */
export interface ISearchVehiclesPageParams {
  limit: NumberOrString;
  offset: NumberOrString;
  status?: string | null | void;
  tenantId: string;
}

/** 'SearchVehiclesPage' return type */
export interface ISearchVehiclesPageResult {
  compartments: Json;
  id: string | null;
  name: string | null;
  registration_number: string;
  status: string;
  totalItems: number;
}

/** 'SearchVehiclesPage' query type */
export interface ISearchVehiclesPageQuery {
  params: ISearchVehiclesPageParams;
  result: ISearchVehiclesPageResult;
}

const searchVehiclesPageIR: any = {"usedParamSet":{"tenantId":true,"status":true,"offset":true,"limit":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":158,"b":167}]},{"name":"status","required":false,"transform":{"type":"scalar"},"locs":[{"a":178,"b":184},{"a":214,"b":220}]},{"name":"offset","required":true,"transform":{"type":"scalar"},"locs":[{"a":324,"b":331}]},{"name":"limit","required":true,"transform":{"type":"scalar"},"locs":[{"a":341,"b":347}]}],"statement":"WITH filtered_vehicles AS (\n  SELECT v.tenant_id, v.id, v.registration_number, v.name, v.status\n  FROM operational_workspace.vehicles v\n  WHERE v.tenant_id = :tenantId!\n    AND (:status::text IS NULL OR v.status = :status)\n),\nvehicle_page AS (\n  SELECT *\n  FROM filtered_vehicles\n  ORDER BY registration_number, id\n  OFFSET :offset!\n  LIMIT :limit!\n)\nSELECT\n  v.id AS \"id?\",\n  v.registration_number,\n  v.name,\n  v.status,\n  COALESCE(compartments.items, '[]'::jsonb) AS \"compartments!\",\n  total.total_items AS \"totalItems!\"\nFROM (SELECT count(*)::integer AS total_items FROM filtered_vehicles) total\nLEFT JOIN vehicle_page v ON true\nLEFT JOIN LATERAL (\n  SELECT jsonb_agg(\n    jsonb_build_object(\n      'maxWeight', c.max_weight,\n      'maxWeightUnit', c.max_weight_unit,\n      'maxVolume', c.max_volume,\n      'maxVolumeUnit', c.max_volume_unit\n    )\n    ORDER BY c.id\n  ) AS items\n  FROM operational_workspace.vehicle_compartments c\n  WHERE c.tenant_id = v.tenant_id\n    AND c.vehicle_id = v.id\n) compartments ON true\nORDER BY v.registration_number, v.id"};

/**
 * Query generated from SQL:
 * ```
 * WITH filtered_vehicles AS (
 *   SELECT v.tenant_id, v.id, v.registration_number, v.name, v.status
 *   FROM operational_workspace.vehicles v
 *   WHERE v.tenant_id = :tenantId!
 *     AND (:status::text IS NULL OR v.status = :status)
 * ),
 * vehicle_page AS (
 *   SELECT *
 *   FROM filtered_vehicles
 *   ORDER BY registration_number, id
 *   OFFSET :offset!
 *   LIMIT :limit!
 * )
 * SELECT
 *   v.id AS "id?",
 *   v.registration_number,
 *   v.name,
 *   v.status,
 *   COALESCE(compartments.items, '[]'::jsonb) AS "compartments!",
 *   total.total_items AS "totalItems!"
 * FROM (SELECT count(*)::integer AS total_items FROM filtered_vehicles) total
 * LEFT JOIN vehicle_page v ON true
 * LEFT JOIN LATERAL (
 *   SELECT jsonb_agg(
 *     jsonb_build_object(
 *       'maxWeight', c.max_weight,
 *       'maxWeightUnit', c.max_weight_unit,
 *       'maxVolume', c.max_volume,
 *       'maxVolumeUnit', c.max_volume_unit
 *     )
 *     ORDER BY c.id
 *   ) AS items
 *   FROM operational_workspace.vehicle_compartments c
 *   WHERE c.tenant_id = v.tenant_id
 *     AND c.vehicle_id = v.id
 * ) compartments ON true
 * ORDER BY v.registration_number, v.id
 * ```
 */
export const searchVehiclesPage = new PreparedQuery<ISearchVehiclesPageParams,ISearchVehiclesPageResult>(searchVehiclesPageIR);
