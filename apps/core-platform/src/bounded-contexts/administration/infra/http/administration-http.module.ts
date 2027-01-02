import { Module } from "@nestjs/common";

import { AuthenticationCommandModule } from "../../modules/authentication/composition/authentication-command.module.js";
import { AuthenticationController, ServiceAuthenticationController } from "../../modules/authentication/infra/http/authentication.controller.js";
import { DemoTenantCommandModule } from "../../modules/demo-tenant/composition/demo-tenant-command.module.js";
import { DemoTenantController } from "../../modules/demo-tenant/infra/http/demo-tenant.controller.js";

@Module({
  imports: [AuthenticationCommandModule, DemoTenantCommandModule],
  controllers: [
    AuthenticationController,
    ServiceAuthenticationController,
    DemoTenantController,
  ],
})
export class AdministrationHttpModule {}
