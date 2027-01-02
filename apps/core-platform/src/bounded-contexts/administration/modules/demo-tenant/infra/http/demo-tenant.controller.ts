import {
  Controller,
  Header,
  Inject,
  NotFoundException,
  Post,
} from "@nestjs/common";

import {
  APP_CONFIG,
  type ApiAppConfig,
} from "../../../../../../shared/infra/config/app-config.js";
import { PublicRoute } from "../../../../../../shared/modules/access-control/infra/authentication/public-route.decorator.js";
import { CreateDemoTenantHandler } from "../../app/commands/create-demo-tenant/create-demo-tenant.handler.js";
import type { DemoTenantResponse } from "./demo-tenant.http-contracts.js";

@Controller({ path: "demo-tenants", version: "1" })
export class DemoTenantController {
  constructor(
    private readonly createDemoTenantHandler: CreateDemoTenantHandler,
    @Inject(APP_CONFIG) private readonly config: ApiAppConfig,
  ) {}

  @Post()
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  async create(): Promise<DemoTenantResponse> {
    if (!this.config.demoTenants.enabled) throw new NotFoundException();
    const { accessToken, tokenType, expiresIn } =
      await this.createDemoTenantHandler.exec();
    return { accessToken, tokenType, expiresIn };
  }
}
