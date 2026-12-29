import { useMutation } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { startSession } from "@/shared/auth/session";

interface Credentials {
  readonly email: string;
  readonly password: string;
}

interface AccessTokenResponse {
  readonly accessToken: string;
  /** In seconds. */
  readonly expiresIn: number;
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
