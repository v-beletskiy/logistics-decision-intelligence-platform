import assert from "node:assert/strict";
import test from "node:test";

import { NotFoundException } from "@nestjs/common";

import type { ApiAppConfig } from "../../../../../../shared/infra/config/app-config.js";
import type { CreateDemoTenantHandler } from "../../app/commands/create-demo-tenant/create-demo-tenant.handler.js";
import { DemoTenantController } from "./demo-tenant.controller.js";

function setUp(enabled: boolean) {
  const calls = { count: 0 };
  const handler: Pick<CreateDemoTenantHandler, "exec"> = {
    exec: async () => {
      calls.count += 1;
      return { accessToken: "token", tokenType: "Bearer", expiresIn: 900 };
    },
  };
  const controller = new DemoTenantController(
    handler as CreateDemoTenantHandler,
    { demoTenants: { enabled } } as ApiAppConfig,
  );
  return { controller, calls };
}

test("returns the visitor's access token", async () => {
  const { controller } = setUp(true);

  assert.deepEqual(await controller.create(), {
    accessToken: "token",
    tokenType: "Bearer",
    expiresIn: 900,
  });
});

test("creates nothing while demo tenants are off", async () => {
  const { controller, calls } = setUp(false);

  await assert.rejects(controller.create(), NotFoundException);
  assert.equal(calls.count, 0);
});
