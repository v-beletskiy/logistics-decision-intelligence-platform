-- Short references people use to talk about routes and shipments, numbered per tenant.
CREATE TABLE operational_workspace.reference_counters (
  tenant_id uuid NOT NULL,
  resource text NOT NULL CHECK (resource IN ('ROUTE', 'SHIPMENT')),
  last_number integer NOT NULL CHECK (last_number > 0),
  PRIMARY KEY (tenant_id, resource)
);

ALTER TABLE operational_workspace.routes ADD COLUMN reference text;
ALTER TABLE operational_workspace.shipments ADD COLUMN reference text;

UPDATE operational_workspace.routes AS route
SET reference = 'RT-' || numbered.number
FROM (
  SELECT id, 1000 + row_number() OVER (PARTITION BY tenant_id ORDER BY created_at, id) AS number
  FROM operational_workspace.routes
) AS numbered
WHERE route.id = numbered.id;

UPDATE operational_workspace.shipments AS shipment
SET reference = 'SH-' || numbered.number
FROM (
  SELECT id, 1000 + row_number() OVER (PARTITION BY tenant_id ORDER BY created_at, id) AS number
  FROM operational_workspace.shipments
) AS numbered
WHERE shipment.id = numbered.id;

INSERT INTO operational_workspace.reference_counters (tenant_id, resource, last_number)
SELECT tenant_id, 'ROUTE', 1000 + count(*) FROM operational_workspace.routes GROUP BY tenant_id
UNION ALL
SELECT tenant_id, 'SHIPMENT', 1000 + count(*) FROM operational_workspace.shipments GROUP BY tenant_id;

ALTER TABLE operational_workspace.routes
  ALTER COLUMN reference SET NOT NULL,
  ADD CONSTRAINT routes_tenant_reference_unique UNIQUE (tenant_id, reference);

ALTER TABLE operational_workspace.shipments
  ALTER COLUMN reference SET NOT NULL,
  ADD CONSTRAINT shipments_tenant_reference_unique UNIQUE (tenant_id, reference);
