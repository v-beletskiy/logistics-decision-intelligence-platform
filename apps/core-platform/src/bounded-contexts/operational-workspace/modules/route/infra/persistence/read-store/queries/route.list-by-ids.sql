/* @name ListRoutesByIds */
SELECT
  r.id,
  r.reference,
  r.planned_stop_count AS stop_count,
  origin.city AS "origin_city!",
  destination.city AS "destination_city!",
  origin.planned_arrival_at AS starts_at
FROM operational_workspace.routes r
JOIN LATERAL (
  SELECT
    CASE s.operation_type
      WHEN 'PICKUP' THEN shipment.pickup_city
      ELSE shipment.delivery_city
    END AS city,
    s.planned_arrival_at
  FROM operational_workspace.route_stops s
  JOIN operational_workspace.shipments shipment
    ON shipment.tenant_id = s.tenant_id
    AND shipment.id = s.shipment_id
  WHERE s.tenant_id = r.tenant_id
    AND s.route_id = r.id
  ORDER BY s.sequence
  LIMIT 1
) origin ON true
JOIN LATERAL (
  SELECT
    CASE s.operation_type
      WHEN 'PICKUP' THEN shipment.pickup_city
      ELSE shipment.delivery_city
    END AS city
  FROM operational_workspace.route_stops s
  JOIN operational_workspace.shipments shipment
    ON shipment.tenant_id = s.tenant_id
    AND shipment.id = s.shipment_id
  WHERE s.tenant_id = r.tenant_id
    AND s.route_id = r.id
  ORDER BY s.sequence DESC
  LIMIT 1
) destination ON true
WHERE r.tenant_id = :tenantId!
  AND r.id = ANY(:routeIds!::uuid[]);
