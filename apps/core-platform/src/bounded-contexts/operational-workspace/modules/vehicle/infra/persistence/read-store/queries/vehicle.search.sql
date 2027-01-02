/* @name SearchVehiclesPage */
WITH filtered_vehicles AS (
  SELECT v.tenant_id, v.id, v.registration_number, v.name, v.status
  FROM operational_workspace.vehicles v
  WHERE v.tenant_id = :tenantId!
    AND (:status::text IS NULL OR v.status = :status)
),
vehicle_page AS (
  SELECT *
  FROM filtered_vehicles
  ORDER BY registration_number, id
  OFFSET :offset!
  LIMIT :limit!
)
SELECT
  v.id AS "id?",
  v.registration_number,
  v.name,
  v.status,
  COALESCE(compartments.items, '[]'::jsonb) AS "compartments!",
  total.total_items AS "totalItems!"
FROM (SELECT count(*)::integer AS total_items FROM filtered_vehicles) total
LEFT JOIN vehicle_page v ON true
LEFT JOIN LATERAL (
  SELECT jsonb_agg(
    jsonb_build_object(
      'maxWeight', c.max_weight,
      'maxWeightUnit', c.max_weight_unit,
      'maxVolume', c.max_volume,
      'maxVolumeUnit', c.max_volume_unit
    )
    ORDER BY c.id
  ) AS items
  FROM operational_workspace.vehicle_compartments c
  WHERE c.tenant_id = v.tenant_id
    AND c.vehicle_id = v.id
) compartments ON true
ORDER BY v.registration_number, v.id;
