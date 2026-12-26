import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { APP_CONFIG, type ApiAppConfig } from "../../infra/config/app-config.js";
import { AccessManager } from "./app/authorization/access-manager.js";
import { CaslAccessManager } from "./infra/casl/casl-access-manager.js";
import { JwtAuthGuard } from "./infra/authentication/jwt-auth.guard.js";
import { AccessTokenIssuer } from "./app/authentication/access-token-issuer.js";
import { IdentityTokenVerifier } from "./app/authentication/identity-token-verifier.js";
import { SERVICE_CLIENT_GRANTS } from "./app/authentication/service-client-grants.js";
import { ServiceTokenAuthorizer } from "./app/authentication/service-token-authorizer.js";
import { ServiceTokenIssuer } from "./app/authentication/service-token-issuer.js";
import { JoseAccessTokenService } from "./infra/jwt/jose-access-token.service.js";

@Global()
@Module({
  providers: [
    {
      provide: JoseAccessTokenService,
      inject: [APP_CONFIG],
      useFactory: (config: ApiAppConfig) => {
        const { aiServiceClientSecret } = config.authentication;
        const clients = aiServiceClientSecret
          ? [
              {
                ...SERVICE_CLIENT_GRANTS.aiPlatform,
                secret: aiServiceClientSecret,
              },
            ]
          : [];
        return new JoseAccessTokenService(config, clients);
      },
    },
    { provide: ServiceTokenIssuer, useExisting: JoseAccessTokenService },
    { provide: ServiceTokenAuthorizer, useExisting: JoseAccessTokenService },
    {
      provide: AccessTokenIssuer,
      useExisting: JoseAccessTokenService,
    },
    {
      provide: IdentityTokenVerifier,
      useExisting: JoseAccessTokenService,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: AccessManager,
      useClass: CaslAccessManager,
    },
  ],
  exports: [
    AccessManager,
    AccessTokenIssuer,
    IdentityTokenVerifier,
    ServiceTokenIssuer,
    ServiceTokenAuthorizer,
  ],
})
export class AccessControlModule {}
