-- Tenants created by "Try the demo". expires_at marks when their data may be deleted.
CREATE TABLE administration.demo_tenants (
  tenant_id uuid PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  CONSTRAINT demo_tenants_lifetime_check CHECK (expires_at > created_at)
);

CREATE INDEX demo_tenants_expires_at_idx ON administration.demo_tenants (expires_at);
