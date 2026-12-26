import type { OnModuleInit } from "@nestjs/common";
import { createHash, randomUUIDv7, timingSafeEqual } from "node:crypto";
import {
  type IdentifiedSchema,
  JSON_SCHEMA_DRAFT_07,
  SchemaRegistry,
} from "@logistics-decision-intelligence/validation/json-schema";

import {
  AppConfigurationError,
  type ApiAppConfig,
} from "../../../../infra/config/app-config.js";
import { corePlatformSchemaId } from "../../../../infra/validation/schema-id.js";
import { AuthenticationException } from "../../app/authentication/authentication.exceptions.js";
import type { Identity, UserIdentity } from "../../app/identity/identity.js";
import { IdentityType } from "../../app/identity/identity-type.enum.js";
import { Role } from "../../domain/role.js";
import {
  AccessTokenIssuer,
  type IssuedAccessToken,
} from "../../app/authentication/access-token-issuer.js";
import { IdentityTokenVerifier } from "../../app/authentication/identity-token-verifier.js";

import type { ServiceTokenAuthorizer } from "../../app/authentication/service-token-authorizer.js";
import type { ServiceTokenIssuer } from "../../app/authentication/service-token-issuer.js";
import { AuthorizationDeniedException } from "../../app/authorization/authorization.exceptions.js";
import type { ServiceScope } from "../../app/scopes/service-scope.enum.js";

const ALGORITHM = "ES256";
const SERVICE_TOKEN_AUDIENCE = "core-platform";
const SERVICE_TOKEN_TTL_SECONDS = 300;
const TOKEN_TYPE = "at+jwt";
const userAccessTokenClaimsSchema = {
  $schema: JSON_SCHEMA_DRAFT_07,
  $id: corePlatformSchemaId(
    "access-control",
    "jwt",
    "user-access-token-claims",
    "v1",
  ),
  type: "object",
  additionalProperties: true,
  required: [
    "sub",
    "tenantId",
    "roles",
    "type",
    "iss",
    "aud",
    "iat",
    "exp",
    "jti",
  ],
  properties: {
    sub: { type: "string", format: "uuid" },
    tenantId: { type: "string", format: "uuid" },
    roles: {
      type: "array",
      minItems: 1,
      uniqueItems: true,
      items: { enum: Object.values(Role) },
    },
    type: { const: IdentityType.User },
    iss: { type: "string", minLength: 1 },
    aud: { type: "string", minLength: 1 },
    iat: { type: "integer", minimum: 0 },
    exp: { type: "integer", minimum: 0 },
    jti: { type: "string", format: "uuid" },
  },
} satisfies IdentifiedSchema;

interface UserAccessTokenClaims {
  readonly sub: string;
  readonly tenantId: string;
  readonly roles: readonly Role[];
  readonly type: IdentityType.User;
}

interface ServiceClientRegistration {
  readonly id: string;
  readonly secret: string;
  readonly scopes: readonly ServiceScope[];
}

const claimsRegistry = new SchemaRegistry([userAccessTokenClaimsSchema]);

export class JoseAccessTokenService
  extends IdentityTokenVerifier
  implements AccessTokenIssuer, ServiceTokenIssuer, ServiceTokenAuthorizer, OnModuleInit
{
  private readonly issuer: string;
  private readonly serviceClients: ReadonlyMap<string, ServiceClientRegistration>;
  private readonly audience: string;
  private readonly expiresIn: number;
  private readonly privateKeyPem?: string;
  private readonly publicKeyPem?: string;
  private readonly validateKeysOnInit: boolean;
  private privateKey?: Promise<CryptoKey>;
  private publicKey?: Promise<CryptoKey>;

  constructor(
    config: ApiAppConfig,
    clients: readonly ServiceClientRegistration[],
  ) {
    super();
    this.issuer = config.authentication.issuer;
    this.serviceClients = new Map(clients.map((client) => [client.id, client]));
    if (this.serviceClients.size !== clients.length) {
      throw new AppConfigurationError("Service client IDs must be unique.");
    }
    this.audience = config.authentication.audience;
    this.expiresIn = config.authentication.accessTokenTtlSeconds;
    this.privateKeyPem = config.authentication.privateKeyPem;
    this.publicKeyPem = config.authentication.publicKeyPem;
    this.validateKeysOnInit = true;
  }

  async onModuleInit(): Promise<void> {
    if (this.validateKeysOnInit) {
      await Promise.all([this.getPrivateKey(), this.getPublicKey()]);
    }
  }

  async issue(identity: UserIdentity): Promise<IssuedAccessToken> {
    const { SignJWT } = await import("jose");
    const key = await this.getPrivateKey();
    const accessToken = await new SignJWT({
      tenantId: identity.tenantId,
      roles: identity.roles,
      type: identity.type,
    })
      .setProtectedHeader({ alg: ALGORITHM, typ: TOKEN_TYPE })
      .setSubject(identity.id)
      .setIssuer(this.issuer)
      .setAudience(this.audience)
      .setIssuedAt()
      .setJti(randomUUIDv7())
      .setExpirationTime(`${this.expiresIn}s`)
      .sign(key);

    return { accessToken, tokenType: "Bearer", expiresIn: this.expiresIn };
  }

  async issueForClient(
    clientId: string,
    secret: string,
  ): Promise<IssuedAccessToken> {
    const client = this.serviceClients.get(clientId);
    if (
      !client ||
      !timingSafeEqual(secretDigest(secret), secretDigest(client.secret))
    ) {
      throw new AuthenticationException();
    }

    const { SignJWT } = await import("jose");
    const accessToken = await new SignJWT({
      scopes: client.scopes,
      type: IdentityType.Service,
    })
      .setProtectedHeader({ alg: ALGORITHM, typ: TOKEN_TYPE })
      .setSubject(client.id)
      .setIssuer(this.issuer)
      .setAudience(SERVICE_TOKEN_AUDIENCE)
      .setIssuedAt()
      .setJti(randomUUIDv7())
      .setExpirationTime(`${SERVICE_TOKEN_TTL_SECONDS}s`)
      .sign(await this.getPrivateKey());

    return {
      accessToken,
      tokenType: "Bearer",
      expiresIn: SERVICE_TOKEN_TTL_SECONDS,
    };
  }

  async authorize(token: string, scope: ServiceScope): Promise<void> {
    const scopes = await this.verifyServiceToken(token);
    if (!scopes.includes(scope)) {
      throw new AuthorizationDeniedException("Service scope is required.");
    }
  }

  private async verifyServiceToken(token: string): Promise<readonly unknown[]> {
    try {
      const { jwtVerify } = await import("jose");
      const { payload } = await jwtVerify(token, await this.getPublicKey(), {
        algorithms: [ALGORITHM],
        audience: SERVICE_TOKEN_AUDIENCE,
        issuer: this.issuer,
        requiredClaims: ["sub", "iat", "exp", "jti"],
        typ: TOKEN_TYPE,
        maxTokenAge: SERVICE_TOKEN_TTL_SECONDS,
      });
      const client =
        typeof payload.sub === "string"
          ? this.serviceClients.get(payload.sub)
          : undefined;
      if (
        !client ||
        payload.type !== IdentityType.Service ||
        !Array.isArray(payload.scopes) ||
        !payload.scopes.every((value: unknown) =>
          client.scopes.some((scope) => scope === value),
        )
      ) {
        throw new AuthenticationException();
      }
      return payload.scopes;
    } catch {
      throw new AuthenticationException();
    }
  }

  async verify(token: string): Promise<Identity> {
    try {
      const { jwtVerify } = await import("jose");
      const key = await this.getPublicKey();
      const { payload } = await jwtVerify(token, key, {
        algorithms: [ALGORITHM],
        audience: this.audience,
        issuer: this.issuer,
        requiredClaims: ["iat", "exp", "jti"],
        typ: TOKEN_TYPE,
      });
      const claims = claimsRegistry.assert<UserAccessTokenClaims>(
        userAccessTokenClaimsSchema.$id,
        payload,
      );
      return {
        id: claims.sub,
        tenantId: claims.tenantId,
        roles: claims.roles,
        type: IdentityType.User,
      };
    } catch {
      throw new AuthenticationException();
    }
  }

  private async getPrivateKey(): Promise<CryptoKey> {
    const { importPKCS8 } = await import("jose");
    return (this.privateKey ??= importPKCS8(
      requireKey(this.privateKeyPem, "JWT_PRIVATE_KEY"),
      ALGORITHM,
    ));
  }

  private async getPublicKey(): Promise<CryptoKey> {
    const { importSPKI } = await import("jose");
    return (this.publicKey ??= importSPKI(
      requireKey(this.publicKeyPem, "JWT_PUBLIC_KEY"),
      ALGORITHM,
    ));
  }
}

function requireKey(value: string | undefined, variableName: string): string {
  if (value === undefined) {
    throw new AppConfigurationError(
      `${variableName} must be configured for the API process.`,
    );
  }
  return value;
}

function secretDigest(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}
