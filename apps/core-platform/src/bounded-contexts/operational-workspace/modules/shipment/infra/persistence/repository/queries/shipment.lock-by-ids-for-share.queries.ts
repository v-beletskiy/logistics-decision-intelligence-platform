/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/shipment/infra/persistence/repository/queries/shipment.lock-by-ids-for-share.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

/** 'LockShipmentsByIdsForShare' parameters type */
export interface ILockShipmentsByIdsForShareParams {
  ids: readonly (string | null | void)[];
  tenantId: string;
}

/** 'LockShipmentsByIdsForShare' return type */
export interface ILockShipmentsByIdsForShareResult {
  lockedCount: number;
}

/** 'LockShipmentsByIdsForShare' query type */
export interface ILockShipmentsByIdsForShareQuery {
  params: ILockShipmentsByIdsForShareParams;
  result: ILockShipmentsByIdsForShareResult;
}

const lockShipmentsByIdsForShareIR: any = {"usedParamSet":{"tenantId":true,"ids":true},"params":[{"name":"ids","required":false,"transform":{"type":"array_spread"},"locs":[{"a":146,"b":149}]},{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":121,"b":130}]}],"statement":"SELECT count(*)::integer AS \"lockedCount!\"\nFROM (\n  SELECT id\n  FROM operational_workspace.shipments\n  WHERE tenant_id = :tenantId!\n    AND id IN :ids\n  ORDER BY id\n  FOR SHARE\n) AS locked_shipments"};

/**
 * Query generated from SQL:
 * ```
 * SELECT count(*)::integer AS "lockedCount!"
 * FROM (
 *   SELECT id
 *   FROM operational_workspace.shipments
 *   WHERE tenant_id = :tenantId!
 *     AND id IN :ids
 *   ORDER BY id
 *   FOR SHARE
 * ) AS locked_shipments
 * ```
 */
export const lockShipmentsByIdsForShare = new PreparedQuery<ILockShipmentsByIdsForShareParams,ILockShipmentsByIdsForShareResult>(lockShipmentsByIdsForShareIR);


