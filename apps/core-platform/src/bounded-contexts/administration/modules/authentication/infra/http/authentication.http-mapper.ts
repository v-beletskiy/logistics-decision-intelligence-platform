import { BadRequestException } from "@nestjs/common";

import type { IssuedAccessToken } from "../../../../../../shared/modules/access-control/app/authentication/access-token-issuer.js";
import { AuthenticationException } from "../../../../../../shared/modules/access-control/app/authentication/authentication.exceptions.js";
import { AuthenticateServiceCommand } from "../../app/commands/authenticate-service/authenticate-service.command.js";
import type { AccessTokenResponse, ServiceTokenResponse } from "./authentication.http-contracts.js";

export class AuthenticationHttpMapper {
  static toAccessTokenResponse(token: IssuedAccessToken): AccessTokenResponse {
    return {
      accessToken: token.accessToken,
      tokenType: token.tokenType,
      expiresIn: token.expiresIn,
    };
  }

  static toServiceCommand(
    authorization: string | undefined,
    body: unknown,
  ): AuthenticateServiceCommand {
    if (
      typeof body !== "object" ||
      body === null ||
      !("grant_type" in body) ||
      body.grant_type !== "client_credentials"
    ) {
      throw new BadRequestException("Expected the client_credentials grant.");
    }

    const credentials = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization ?? "");
    if (!credentials?.[1] || credentials[1].length > 4096) {
      throw new AuthenticationException();
    }
    const decoded = Buffer.from(credentials[1], "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    if (separator <= 0) {
      throw new AuthenticationException();
    }
    return new AuthenticateServiceCommand(
      decoded.slice(0, separator),
      decoded.slice(separator + 1),
    );
  }

  static toServiceTokenResponse(token: IssuedAccessToken): ServiceTokenResponse {
    return {
      access_token: token.accessToken,
      token_type: token.tokenType,
      expires_in: token.expiresIn,
    };
  }
}
