import type { IssuedAccessToken } from "./access-token-issuer.js";

export abstract class ServiceTokenIssuer {
  abstract issueForClient(
    clientId: string,
    secret: string,
  ): Promise<IssuedAccessToken>;
}
