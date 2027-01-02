/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/route/infra/persistence/repository/queries/route.insert.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

/** 'InsertRoute' parameters type */
export interface IInsertRouteParams {
  activeStopSequence?: number | null | void;
  id: string;
  nextPermittedStopSequence: number;
  plannedStopCount: number;
  status: string;
  tenantId: string;
}

/** 'InsertRoute' return type */
export type IInsertRouteResult = void;

/** 'InsertRoute' query type */
export interface IInsertRouteQuery {
  params: IInsertRouteParams;
  result: IInsertRouteResult;
}

const insertRouteIR: any = {"usedParamSet":{"tenantId":true,"id":true,"status":true,"plannedStopCount":true,"nextPermittedStopSequence":true,"activeStopSequence":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":136,"b":145},{"a":442,"b":451}]},{"name":"id","required":true,"transform":{"type":"scalar"},"locs":[{"a":456,"b":459}]},{"name":"status","required":true,"transform":{"type":"scalar"},"locs":[{"a":517,"b":524}]},{"name":"plannedStopCount","required":true,"transform":{"type":"scalar"},"locs":[{"a":529,"b":546}]},{"name":"nextPermittedStopSequence","required":true,"transform":{"type":"scalar"},"locs":[{"a":551,"b":577}]},{"name":"activeStopSequence","required":false,"transform":{"type":"scalar"},"locs":[{"a":582,"b":600}]}],"statement":"WITH next_reference AS (\n  INSERT INTO operational_workspace.reference_counters AS counter (tenant_id, resource, last_number)\n  VALUES (:tenantId!, 'ROUTE', 1001)\n  ON CONFLICT (tenant_id, resource) DO UPDATE SET last_number = counter.last_number + 1\n  RETURNING last_number\n)\nINSERT INTO operational_workspace.routes (\n  tenant_id,\n  id,\n  reference,\n  status,\n  planned_stop_count,\n  next_stop_sequence,\n  active_stop_sequence\n)\nVALUES (\n  :tenantId!,\n  :id!,\n  (SELECT 'RT-' || last_number FROM next_reference),\n  :status!,\n  :plannedStopCount!,\n  :nextPermittedStopSequence!,\n  :activeStopSequence\n)"};

/**
 * Query generated from SQL:
 * ```
 * WITH next_reference AS (
 *   INSERT INTO operational_workspace.reference_counters AS counter (tenant_id, resource, last_number)
 *   VALUES (:tenantId!, 'ROUTE', 1001)
 *   ON CONFLICT (tenant_id, resource) DO UPDATE SET last_number = counter.last_number + 1
 *   RETURNING last_number
 * )
 * INSERT INTO operational_workspace.routes (
 *   tenant_id,
 *   id,
 *   reference,
 *   status,
 *   planned_stop_count,
 *   next_stop_sequence,
 *   active_stop_sequence
 * )
 * VALUES (
 *   :tenantId!,
 *   :id!,
 *   (SELECT 'RT-' || last_number FROM next_reference),
 *   :status!,
 *   :plannedStopCount!,
 *   :nextPermittedStopSequence!,
 *   :activeStopSequence
 * )
 * ```
 */
export const insertRoute = new PreparedQuery<IInsertRouteParams,IInsertRouteResult>(insertRouteIR);
