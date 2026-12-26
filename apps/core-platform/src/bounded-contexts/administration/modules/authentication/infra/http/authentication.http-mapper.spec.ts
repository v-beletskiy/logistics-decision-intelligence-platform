import * as assert from "node:assert/strict";
import { test } from "node:test";
import { BadRequestException } from "@nestjs/common";

import { AuthenticationException } from "../../../../../../shared/modules/access-control/app/authentication/authentication.exceptions.js";
import { AuthenticationHttpMapper } from "./authentication.http-mapper.js";

test("AuthenticationHttpMapper maps the application token to its public response", () => {
  assert.deepEqual(
    AuthenticationHttpMapper.toAccessTokenResponse({
      accessToken: "token",
      tokenType: "Bearer",
      expiresIn: 900,
    }),
    {
      accessToken: "token",
      tokenType: "Bearer",
      expiresIn: 900,
    },
  );
});

test("maps the client credentials grant to a transport-independent command", () => {
  const credentials = Buffer.from("client:secret:with-colon").toString("base64");
  const command = AuthenticationHttpMapper.toServiceCommand(
    `Basic ${credentials}`,
    { grant_type: "client_credentials" },
  );
  assert.equal(command.clientId, "client");
  assert.equal(command.clientSecret, "secret:with-colon");
});

test("rejects unsupported grants and missing Basic credentials at the HTTP boundary", () => {
  assert.throws(
    () => AuthenticationHttpMapper.toServiceCommand(undefined, {}),
    BadRequestException,
  );
  assert.throws(
    () =>
      AuthenticationHttpMapper.toServiceCommand("Bearer token", {
        grant_type: "client_credentials",
      }),
    AuthenticationException,
  );
});
