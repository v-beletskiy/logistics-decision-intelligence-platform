/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/shipment/infra/persistence/read-store/queries/shipment.search.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type NumberOrString = number | string;

/** 'SearchShipmentsPage' parameters type */
export interface ISearchShipmentsPageParams {
  direction: string;
  limit: NumberOrString;
  offset: NumberOrString;
  stage?: string | null | void;
  tenantId: string;
}

/** 'SearchShipmentsPage' return type */
export interface ISearchShipmentsPageResult {
  delivery_building_number: string;
  delivery_city: string;
  delivery_country: string;
  delivery_end_at: Date;
  delivery_latitude: number;
  delivery_longitude: number;
  delivery_postal_code: string;
  delivery_start_at: Date;
  delivery_street: string;
  dimension_unit: string;
  height: number;
  id: string | null;
  length: number;
  pickup_building_number: string;
  pickup_city: string;
  pickup_country: string;
  pickup_end_at: Date;
  pickup_latitude: number;
  pickup_longitude: number;
  pickup_postal_code: string;
  pickup_start_at: Date;
  pickup_street: string;
  reference: string;
  route_id: string | null;
  route_reference: string | null;
  status: string;
  totalItems: number;
  weight_unit: string;
  weight_value: number;
  width: number;
}

/** 'SearchShipmentsPage' query type */
export interface ISearchShipmentsPageQuery {
  params: ISearchShipmentsPageParams;
  result: ISearchShipmentsPageResult;
}

const searchShipmentsPageIR: any = {"usedParamSet":{"tenantId":true,"stage":true,"direction":true,"offset":true,"limit":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":681,"b":690},{"a":2180,"b":2189}]},{"name":"stage","required":false,"transform":{"type":"scalar"},"locs":[{"a":705,"b":710}]},{"name":"direction","required":true,"transform":{"type":"scalar"},"locs":[{"a":1106,"b":1116},{"a":1176,"b":1186}]},{"name":"offset","required":true,"transform":{"type":"scalar"},"locs":[{"a":1320,"b":1327}]},{"name":"limit","required":true,"transform":{"type":"scalar"},"locs":[{"a":1337,"b":1343}]}],"statement":"WITH filtered_shipments AS (\n  SELECT\n    s.id,\n    s.pickup_start_at,\n    route.id AS route_id,\n    route.reference AS route_reference\n  FROM operational_workspace.shipments s\n  LEFT JOIN LATERAL (\n    SELECT r.id, r.reference\n    FROM operational_workspace.route_stops stop\n    JOIN operational_workspace.routes r\n      ON r.tenant_id = stop.tenant_id\n      AND r.id = stop.route_id\n    WHERE stop.tenant_id = s.tenant_id\n      AND stop.shipment_id = s.id\n      AND r.status <> 'CANCELLED'\n    -- A shipment can be on several routes. Prefer the one still open, then the newest.\n    ORDER BY (r.status = 'COMPLETED'), r.id DESC\n    LIMIT 1\n  ) route ON true\n  WHERE s.tenant_id = :tenantId!\n    AND CASE :stage::text\n      WHEN 'WAITING_FOR_ROUTE' THEN s.status = 'CREATED' AND route.id IS NULL\n      WHEN 'ON_ROUTE' THEN s.status IN ('PLANNED', 'IN_PROGRESS')\n        OR (s.status = 'CREATED' AND route.id IS NOT NULL)\n      WHEN 'CLOSED' THEN s.status IN ('COMPLETED', 'CANCELLED')\n      ELSE true\n    END\n),\nshipment_page AS (\n  SELECT\n    s.*,\n    row_number() OVER (\n      ORDER BY\n        CASE WHEN :direction! = 'asc' THEN s.pickup_start_at END ASC,\n        CASE WHEN :direction! = 'desc' THEN s.pickup_start_at END DESC,\n        s.id\n    ) AS row_order\n  FROM filtered_shipments s\n  ORDER BY row_order\n  OFFSET :offset!\n  LIMIT :limit!\n)\nSELECT\n  s.id AS \"id?\",\n  s.reference,\n  s.status,\n  s.pickup_country,\n  s.pickup_city,\n  s.pickup_street,\n  s.pickup_building_number,\n  s.pickup_postal_code,\n  s.pickup_latitude,\n  s.pickup_longitude,\n  s.pickup_start_at,\n  s.pickup_end_at,\n  s.delivery_country,\n  s.delivery_city,\n  s.delivery_street,\n  s.delivery_building_number,\n  s.delivery_postal_code,\n  s.delivery_latitude,\n  s.delivery_longitude,\n  s.delivery_start_at,\n  s.delivery_end_at,\n  s.weight_value,\n  s.weight_unit,\n  s.length,\n  s.width,\n  s.height,\n  s.dimension_unit,\n  page.route_id AS \"route_id?\",\n  page.route_reference AS \"route_reference?\",\n  total.total_items AS \"totalItems!\"\nFROM (SELECT count(*)::integer AS total_items FROM filtered_shipments) total\nLEFT JOIN shipment_page page ON true\nLEFT JOIN operational_workspace.shipments s\n  ON s.tenant_id = :tenantId!\n  AND s.id = page.id\nORDER BY page.row_order"};

/**
 * Query generated from SQL:
 * ```
 * WITH filtered_shipments AS (
 *   SELECT
 *     s.id,
 *     s.pickup_start_at,
 *     route.id AS route_id,
 *     route.reference AS route_reference
 *   FROM operational_workspace.shipments s
 *   LEFT JOIN LATERAL (
 *     SELECT r.id, r.reference
 *     FROM operational_workspace.route_stops stop
 *     JOIN operational_workspace.routes r
 *       ON r.tenant_id = stop.tenant_id
 *       AND r.id = stop.route_id
 *     WHERE stop.tenant_id = s.tenant_id
 *       AND stop.shipment_id = s.id
 *       AND r.status <> 'CANCELLED'
 *     -- A shipment can be on several routes. Prefer the one still open, then the newest.
 *     ORDER BY (r.status = 'COMPLETED'), r.id DESC
 *     LIMIT 1
 *   ) route ON true
 *   WHERE s.tenant_id = :tenantId!
 *     AND CASE :stage::text
 *       WHEN 'WAITING_FOR_ROUTE' THEN s.status = 'CREATED' AND route.id IS NULL
 *       WHEN 'ON_ROUTE' THEN s.status IN ('PLANNED', 'IN_PROGRESS')
 *         OR (s.status = 'CREATED' AND route.id IS NOT NULL)
 *       WHEN 'CLOSED' THEN s.status IN ('COMPLETED', 'CANCELLED')
 *       ELSE true
 *     END
 * ),
 * shipment_page AS (
 *   SELECT
 *     s.*,
 *     row_number() OVER (
 *       ORDER BY
 *         CASE WHEN :direction! = 'asc' THEN s.pickup_start_at END ASC,
 *         CASE WHEN :direction! = 'desc' THEN s.pickup_start_at END DESC,
 *         s.id
 *     ) AS row_order
 *   FROM filtered_shipments s
 *   ORDER BY row_order
 *   OFFSET :offset!
 *   LIMIT :limit!
 * )
 * SELECT
 *   s.id AS "id?",
 *   s.reference,
 *   s.status,
 *   s.pickup_country,
 *   s.pickup_city,
 *   s.pickup_street,
 *   s.pickup_building_number,
 *   s.pickup_postal_code,
 *   s.pickup_latitude,
 *   s.pickup_longitude,
 *   s.pickup_start_at,
 *   s.pickup_end_at,
 *   s.delivery_country,
 *   s.delivery_city,
 *   s.delivery_street,
 *   s.delivery_building_number,
 *   s.delivery_postal_code,
 *   s.delivery_latitude,
 *   s.delivery_longitude,
 *   s.delivery_start_at,
 *   s.delivery_end_at,
 *   s.weight_value,
 *   s.weight_unit,
 *   s.length,
 *   s.width,
 *   s.height,
 *   s.dimension_unit,
 *   page.route_id AS "route_id?",
 *   page.route_reference AS "route_reference?",
 *   total.total_items AS "totalItems!"
 * FROM (SELECT count(*)::integer AS total_items FROM filtered_shipments) total
 * LEFT JOIN shipment_page page ON true
 * LEFT JOIN operational_workspace.shipments s
 *   ON s.tenant_id = :tenantId!
 *   AND s.id = page.id
 * ORDER BY page.row_order
 * ```
 */
export const searchShipmentsPage = new PreparedQuery<ISearchShipmentsPageParams,ISearchShipmentsPageResult>(searchShipmentsPageIR);
