/* @name SearchRoutesPage */
WITH filtered_routes AS (
  SELECT
    r.tenant_id,
    r.id,
    r.reference,
    r.status,
    r.planned_stop_count,
    first_stop.planned_arrival_at AS starts_at
  FROM operational_workspace.routes r
  JOIN LATERAL (
    SELECT s.planned_arrival_at
    FROM operational_workspace.route_stops s
    WHERE s.tenant_id = r.tenant_id
      AND s.route_id = r.id
    ORDER BY s.sequence
    LIMIT 1
  ) first_stop ON true
  WHERE r.tenant_id = :tenantId!
    AND (:statuses::text[] IS NULL OR r.status = ANY(:statuses::text[]))
),
route_page AS (
  SELECT
    r.*,
    row_number() OVER (
      ORDER BY
        CASE WHEN :direction! = 'asc' THEN r.starts_at END ASC,
        CASE WHEN :direction! = 'desc' THEN r.starts_at END DESC,
        r.id
    ) AS row_order
  FROM filtered_routes r
  ORDER BY row_order
  OFFSET :offset!
  LIMIT :limit!
)
SELECT
  page.id AS "id?",
  page.reference,
  page.status,
  page.planned_stop_count AS stop_count,
  origin.city AS "origin_city!",
  destination.city AS "destination_city!",
  page.starts_at,
  crew.registration_number AS "vehicle_registration_number?",
  crew.first_name AS "driver_first_name?",
  crew.last_name AS "driver_last_name?",
  total.total_items AS "totalItems!"
FROM (SELECT count(*)::integer AS total_items FROM filtered_routes) total
LEFT JOIN route_page page ON true
LEFT JOIN LATERAL (
  SELECT
    CASE s.operation_type
      WHEN 'PICKUP' THEN shipment.pickup_city
      ELSE shipment.delivery_city
    END AS city
  FROM operational_workspace.route_stops s
  JOIN operational_workspace.shipments shipment
    ON shipment.tenant_id = s.tenant_id
    AND shipment.id = s.shipment_id
  WHERE s.tenant_id = page.tenant_id
    AND s.route_id = page.id
  ORDER BY s.sequence
  LIMIT 1
) origin ON true
LEFT JOIN LATERAL (
  SELECT
    CASE s.operation_type
      WHEN 'PICKUP' THEN shipment.pickup_city
      ELSE shipment.delivery_city
    END AS city
  FROM operational_workspace.route_stops s
  JOIN operational_workspace.shipments shipment
    ON shipment.tenant_id = s.tenant_id
    AND shipment.id = s.shipment_id
  WHERE s.tenant_id = page.tenant_id
    AND s.route_id = page.id
  ORDER BY s.sequence DESC
  LIMIT 1
) destination ON true
LEFT JOIN LATERAL (
  SELECT
    vehicle.registration_number,
    driver.first_name,
    driver.last_name
  FROM operational_workspace.assignments a
  JOIN operational_workspace.vehicles vehicle
    ON vehicle.tenant_id = a.tenant_id
    AND vehicle.id = a.vehicle_id
  JOIN operational_workspace.drivers driver
    ON driver.tenant_id = a.tenant_id
    AND driver.id = a.driver_id
  WHERE a.tenant_id = page.tenant_id
    AND a.route_id = page.id
    AND a.status <> 'CANCELLED'
  ORDER BY a.assigned_at DESC
  LIMIT 1
) crew ON true
ORDER BY page.row_order;
