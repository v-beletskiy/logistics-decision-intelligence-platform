import { Injectable } from "@nestjs/common";

import type { IssuedAccessToken } from "../../../../../../../shared/modules/access-control/app/authentication/access-token-issuer.js";
import { ServiceTokenIssuer } from "../../../../../../../shared/modules/access-control/app/authentication/service-token-issuer.js";
import type { AuthenticateServiceCommand } from "./authenticate-service.command.js";

@Injectable()
export class AuthenticateServiceHandler {
  constructor(private readonly tokens: ServiceTokenIssuer) {}

  exec(command: AuthenticateServiceCommand): Promise<IssuedAccessToken> {
    return this.tokens.issueForClient(command.clientId, command.clientSecret);
  }
}
