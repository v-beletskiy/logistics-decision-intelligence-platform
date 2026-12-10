/* @name FindPlannedRoutesByShipmentIdForUpdate */
SELECT
  r.id,
  r.status,
  r.planned_stop_count,
  r.next_stop_sequence,
  r.active_stop_sequence,
  r.revision
FROM operational_workspace.routes r
WHERE r.tenant_id = :tenantId!
  AND r.status = 'PLANNED'
  AND EXISTS (
    SELECT 1
    FROM operational_workspace.route_stops s
    WHERE s.tenant_id = r.tenant_id
      AND s.route_id = r.id
      AND s.shipment_id = :shipmentId!
  )
ORDER BY r.id
FOR UPDATE OF r;
