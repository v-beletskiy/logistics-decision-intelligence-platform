/* @name FindRouteDetailsById */
SELECT
  r.id AS route_id,
  r.reference AS route_reference,
  r.status AS route_status,
  crew.registration_number AS "vehicle_registration_number?",
  crew.first_name AS "driver_first_name?",
  crew.last_name AS "driver_last_name?",
  s.id AS stop_id,
  s.sequence,
  s.operation_type,
  s.status AS stop_status,
  s.planned_arrival_at,
  s.planned_departure_at,
  shipment.id AS shipment_id,
  shipment.reference AS shipment_reference,
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_country
    ELSE shipment.delivery_country
  END AS "country!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_city
    ELSE shipment.delivery_city
  END AS "city!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_street
    ELSE shipment.delivery_street
  END AS "street!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_building_number
    ELSE shipment.delivery_building_number
  END AS "building_number!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_postal_code
    ELSE shipment.delivery_postal_code
  END AS "postal_code!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_latitude
    ELSE shipment.delivery_latitude
  END AS "latitude!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_longitude
    ELSE shipment.delivery_longitude
  END AS "longitude!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_start_at
    ELSE shipment.delivery_start_at
  END AS "time_window_start_at!",
  CASE s.operation_type
    WHEN 'PICKUP' THEN shipment.pickup_end_at
    ELSE shipment.delivery_end_at
  END AS "time_window_end_at!"
FROM operational_workspace.routes r
JOIN operational_workspace.route_stops s
  ON s.tenant_id = r.tenant_id
  AND s.route_id = r.id
JOIN operational_workspace.shipments shipment
  ON shipment.tenant_id = s.tenant_id
  AND shipment.id = s.shipment_id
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
  WHERE a.tenant_id = r.tenant_id
    AND a.route_id = r.id
    AND a.status <> 'CANCELLED'
  ORDER BY a.assigned_at DESC
  LIMIT 1
) crew ON true
WHERE r.tenant_id = :tenantId!
  AND r.id = :routeId!
ORDER BY s.sequence;
