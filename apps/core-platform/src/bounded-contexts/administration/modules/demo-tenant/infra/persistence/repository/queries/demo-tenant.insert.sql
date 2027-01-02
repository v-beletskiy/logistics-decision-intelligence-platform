/* @name InsertDemoTenant */
INSERT INTO administration.demo_tenants (
  tenant_id,
  user_id,
  created_at,
  expires_at
)
VALUES (
  :tenantId!,
  :userId!,
  :createdAt!,
  :expiresAt!
);
