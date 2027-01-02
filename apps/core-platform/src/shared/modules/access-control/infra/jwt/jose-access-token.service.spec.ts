import * as assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";

import type { ApiAppConfig } from "../../../../infra/config/app-config.js";
import { AuthenticationException } from "../../app/authentication/authentication.exceptions.js";
import { SERVICE_CLIENT_GRANTS } from "../../app/authentication/service-client-grants.js";
import { IdentityType } from "../../app/identity/identity-type.enum.js";
import { AuthorizationDeniedException } from "../../app/authorization/authorization.exceptions.js";
import { ServiceScope } from "../../app/scopes/service-scope.enum.js";
import { Role } from "../../domain/role.js";
import { JoseAccessTokenService } from "./jose-access-token.service.js";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function config(audience = "core-platform"): ApiAppConfig {
  return {
    processRole: "api",
    http: { host: "127.0.0.1", port: 3000 },
    schemaBaseUri: "https://schemas.example.com",
    database: { url: "postgres://unused", maxConnections: 1 },
    grpc: { host: "127.0.0.1", port: 50051 },
    authentication: {
      issuer: "test-issuer",
      audience,
      accessTokenTtlSeconds: 900,
      privateKeyPem: privateKey,
      publicKeyPem: publicKey,
    },
    demoTenants: { enabled: false },
    messaging: {
      rabbitMqUrl: "amqp://unused",
      reconnectDelayMs: 1,
      retryBaseDelayMs: 1,
      maxDeliveryAttempts: 1,
      maxIncomingMessageBytes: 1024,
      maxOutgoingMessageBytes: 1024,
      outboxPollIntervalMs: 1,
      outboxBatchSize: 1,
      outboxMaxBatchesPerDrain: 1,
      outboxProcessingLeaseMs: 1,
    },
  };
}

test("issues and verifies a strictly typed user access token", async () => {
  const tokens = new JoseAccessTokenService(config(), []);
  const identity = {
    id: "00000000-0000-4000-8000-000000000001",
    tenantId: "00000000-0000-4000-8000-000000000010",
    roles: [Role.Planner],
    type: IdentityType.User as const,
  };

  const issued = await tokens.issue(identity);

  assert.equal(issued.tokenType, "Bearer");
  assert.equal(issued.expiresIn, 900);
  assert.deepEqual(await tokens.verify(issued.accessToken), identity);
});

test("rejects a token minted for another audience", async () => {
  const issued = await new JoseAccessTokenService(config("other-api"), []).issue({
    id: "00000000-0000-4000-8000-000000000001",
    tenantId: "00000000-0000-4000-8000-000000000010",
    roles: [Role.Planner],
    type: IdentityType.User,
  });

  await assert.rejects(
    new JoseAccessTokenService(config(), []).verify(issued.accessToken),
    AuthenticationException,
  );
});

const aiSecret = "test-service-secret-0123456789-abcdef";
const aiClient = {
  ...SERVICE_CLIENT_GRANTS.aiPlatform,
  secret: aiSecret,
};

test("issues an AI service token for both analysis RPC scopes", async () => {
  const tokens = new JoseAccessTokenService(config(), [aiClient]);
  await assert.rejects(tokens.issueForClient("ai-platform", "wrong"), AuthenticationException);
  await assert.rejects(tokens.issueForClient("another-service", aiSecret), AuthenticationException);
  const { accessToken } = await tokens.issueForClient("ai-platform", aiSecret);
  await tokens.authorize(accessToken, ServiceScope.RecommendationAnalysisRead);
  await tokens.authorize(accessToken, ServiceScope.RouteAnalysisRead);
  await assert.rejects(tokens.verify(accessToken), AuthenticationException);
});

test("isolates credentials and scopes across registered service clients", async () => {
  const second = {
    id: "route-reader",
    secret: "test-route-reader-secret-0123456789",
    scopes: [ServiceScope.RouteAnalysisRead],
  };
  const tokens = new JoseAccessTokenService(config(), [aiClient, second]);
  await assert.rejects(
    tokens.issueForClient(second.id, aiSecret),
    AuthenticationException,
  );
  const { accessToken } = await tokens.issueForClient(second.id, second.secret);
  await tokens.authorize(accessToken, ServiceScope.RouteAnalysisRead);
  await assert.rejects(
    tokens.authorize(accessToken, ServiceScope.RecommendationAnalysisRead),
    AuthorizationDeniedException,
  );
  await assert.rejects(
    new JoseAccessTokenService(config(), [aiClient]).authorize(
      accessToken,
      ServiceScope.RouteAnalysisRead,
    ),
    AuthenticationException,
  );
});

test("rejects user, expired, wrong-audience and under-scoped tokens for analysis", async () => {
  const fixtures = config();
  const tokens = new JoseAccessTokenService(fixtures, [aiClient]);
  const userToken = await tokens.issue({
    id: "00000000-0000-4000-8000-000000000001",
    tenantId: "00000000-0000-4000-8000-000000000010",
    roles: [Role.Planner],
    type: IdentityType.User,
  });
  const { SignJWT, importPKCS8 } = await import("jose");
  const key = await importPKCS8(privateKey, "ES256");
  const serviceToken = (audience: string, expiry: number | string) =>
    new SignJWT({
      type: IdentityType.Service,
      scopes: [ServiceScope.RouteAnalysisRead],
    })
      .setProtectedHeader({ alg: "ES256", typ: "at+jwt" })
      .setSubject("ai-platform")
      .setIssuer(fixtures.authentication.issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setJti("00000000-0000-4000-8000-000000000001")
      .setExpirationTime(expiry)
      .sign(key);

  await assert.rejects(
    tokens.authorize(userToken.accessToken, ServiceScope.RouteAnalysisRead),
    AuthenticationException,
  );
  for (const token of [
    await serviceToken("another-api", "5m"),
    await serviceToken("core-platform", 0),
  ]) {
    await assert.rejects(
      tokens.authorize(token, ServiceScope.RouteAnalysisRead),
      AuthenticationException,
    );
  }
  await assert.rejects(
    tokens.authorize(
      await serviceToken("core-platform", "5m"),
      ServiceScope.RecommendationAnalysisRead,
    ),
    AuthorizationDeniedException,
  );
});
