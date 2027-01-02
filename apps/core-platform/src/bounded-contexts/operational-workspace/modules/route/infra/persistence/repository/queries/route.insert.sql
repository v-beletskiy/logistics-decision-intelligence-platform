/* @name InsertRoute */
WITH next_reference AS (
  INSERT INTO operational_workspace.reference_counters AS counter (tenant_id, resource, last_number)
  VALUES (:tenantId!, 'ROUTE', 1001)
  ON CONFLICT (tenant_id, resource) DO UPDATE SET last_number = counter.last_number + 1
  RETURNING last_number
)
INSERT INTO operational_workspace.routes (
  tenant_id,
  id,
  reference,
  status,
  planned_stop_count,
  next_stop_sequence,
  active_stop_sequence
)
VALUES (
  :tenantId!,
  :id!,
  (SELECT 'RT-' || last_number FROM next_reference),
  :status!,
  :plannedStopCount!,
  :nextPermittedStopSequence!,
  :activeStopSequence
);
