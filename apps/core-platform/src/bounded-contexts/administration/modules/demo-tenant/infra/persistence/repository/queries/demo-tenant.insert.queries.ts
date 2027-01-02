/** Types generated for queries found in "src/bounded-contexts/administration/modules/demo-tenant/infra/persistence/repository/queries/demo-tenant.insert.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type DateOrString = Date | string;

/** 'InsertDemoTenant' parameters type */
export interface IInsertDemoTenantParams {
  createdAt: DateOrString;
  expiresAt: DateOrString;
  tenantId: string;
  userId: string;
}

/** 'InsertDemoTenant' return type */
export type IInsertDemoTenantResult = void;

/** 'InsertDemoTenant' query type */
export interface IInsertDemoTenantQuery {
  params: IInsertDemoTenantParams;
  result: IInsertDemoTenantResult;
}

const insertDemoTenantIR: any = {"usedParamSet":{"tenantId":true,"userId":true,"createdAt":true,"expiresAt":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":106,"b":115}]},{"name":"userId","required":true,"transform":{"type":"scalar"},"locs":[{"a":120,"b":127}]},{"name":"createdAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":132,"b":142}]},{"name":"expiresAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":147,"b":157}]}],"statement":"INSERT INTO administration.demo_tenants (\n  tenant_id,\n  user_id,\n  created_at,\n  expires_at\n)\nVALUES (\n  :tenantId!,\n  :userId!,\n  :createdAt!,\n  :expiresAt!\n)"};

/**
 * Query generated from SQL:
 * ```
 * INSERT INTO administration.demo_tenants (
 *   tenant_id,
 *   user_id,
 *   created_at,
 *   expires_at
 * )
 * VALUES (
 *   :tenantId!,
 *   :userId!,
 *   :createdAt!,
 *   :expiresAt!
 * )
 * ```
 */
export const insertDemoTenant = new PreparedQuery<IInsertDemoTenantParams,IInsertDemoTenantResult>(insertDemoTenantIR);
