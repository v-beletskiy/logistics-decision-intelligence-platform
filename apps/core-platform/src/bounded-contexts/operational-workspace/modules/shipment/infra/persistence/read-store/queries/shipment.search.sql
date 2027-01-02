/* @name SearchShipmentsPage */
WITH filtered_shipments AS (
  SELECT
    s.id,
    s.pickup_start_at,
    route.id AS route_id,
    route.reference AS route_reference
  FROM operational_workspace.shipments s
  LEFT JOIN LATERAL (
    SELECT r.id, r.reference
    FROM operational_workspace.route_stops stop
    JOIN operational_workspace.routes r
      ON r.tenant_id = stop.tenant_id
      AND r.id = stop.route_id
    WHERE stop.tenant_id = s.tenant_id
      AND stop.shipment_id = s.id
      AND r.status <> 'CANCELLED'
    -- A shipment can be on several routes. Prefer the one still open, then the newest.
    ORDER BY (r.status = 'COMPLETED'), r.id DESC
    LIMIT 1
  ) route ON true
  WHERE s.tenant_id = :tenantId!
    AND CASE :stage::text
      WHEN 'WAITING_FOR_ROUTE' THEN s.status = 'CREATED' AND route.id IS NULL
      WHEN 'ON_ROUTE' THEN s.status IN ('PLANNED', 'IN_PROGRESS')
        OR (s.status = 'CREATED' AND route.id IS NOT NULL)
      WHEN 'CLOSED' THEN s.status IN ('COMPLETED', 'CANCELLED')
      ELSE true
    END
),
shipment_page AS (
  SELECT
    s.*,
    row_number() OVER (
      ORDER BY
        CASE WHEN :direction! = 'asc' THEN s.pickup_start_at END ASC,
        CASE WHEN :direction! = 'desc' THEN s.pickup_start_at END DESC,
        s.id
    ) AS row_order
  FROM filtered_shipments s
  ORDER BY row_order
  OFFSET :offset!
  LIMIT :limit!
)
SELECT
  s.id AS "id?",
  s.reference,
  s.status,
  s.pickup_country,
  s.pickup_city,
  s.pickup_street,
  s.pickup_building_number,
  s.pickup_postal_code,
  s.pickup_latitude,
  s.pickup_longitude,
  s.pickup_start_at,
  s.pickup_end_at,
  s.delivery_country,
  s.delivery_city,
  s.delivery_street,
  s.delivery_building_number,
  s.delivery_postal_code,
  s.delivery_latitude,
  s.delivery_longitude,
  s.delivery_start_at,
  s.delivery_end_at,
  s.weight_value,
  s.weight_unit,
  s.length,
  s.width,
  s.height,
  s.dimension_unit,
  page.route_id AS "route_id?",
  page.route_reference AS "route_reference?",
  total.total_items AS "totalItems!"
FROM (SELECT count(*)::integer AS total_items FROM filtered_shipments) total
LEFT JOIN shipment_page page ON true
LEFT JOIN operational_workspace.shipments s
  ON s.tenant_id = :tenantId!
  AND s.id = page.id
ORDER BY page.row_order;
