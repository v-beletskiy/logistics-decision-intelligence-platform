/* @name LockShipmentsByIdsForShare
   @param ids -> (...) */
SELECT count(*)::integer AS "lockedCount!"
FROM (
  SELECT id
  FROM operational_workspace.shipments
  WHERE tenant_id = :tenantId!
    AND id IN :ids
  ORDER BY id
  FOR SHARE
) AS locked_shipments;
