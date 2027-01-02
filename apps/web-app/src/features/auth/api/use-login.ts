import { useMutation } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { startSession } from "@/shared/auth/session";

import type { AccessTokenResponse } from "./access-token-response";

interface Credentials {
  readonly email: string;
  readonly password: string;
}

export function useLogin() {
  return useMutation({
    mutationFn: (credentials: Credentials) =>
      apiRequest<AccessTokenResponse>("/auth/tokens", {
        method: "POST",
        body: credentials,
      }),
    onSuccess: ({ accessToken, expiresIn }, { email }) => {
      startSession({
        accessToken,
        email,
        expiresAt: Date.now() + expiresIn * 1000,
      });
    },
  });
}
