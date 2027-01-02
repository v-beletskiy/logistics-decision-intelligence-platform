import { useMutation } from "@tanstack/react-query";

import { apiRequest } from "@/shared/api/api-client/api-client";
import { startSession } from "@/shared/auth/session";

import type { AccessTokenResponse } from "./access-token-response";

const MAX_CHECKS = 10;
const CHECK_INTERVAL_MS = 1_000;

/** Creates a sample company for this visitor and opens it. */
export function useStartDemo() {
  return useMutation({
    mutationFn: async () => {
      const token = await apiRequest<AccessTokenResponse>("/demo-tenants", {
        method: "POST",
      });
      const expiresAt = Date.now() + token.expiresIn * 1000;
      await waitForProposals(token.accessToken);
      return { accessToken: token.accessToken, expiresAt };
    },
    onSuccess: startSession,
  });
}

/**
 * The optimizer needs a few seconds, and the demo would open on an empty inbox.
 * The inbox keeps refreshing, so the demo also opens when this takes too long.
 */
async function waitForProposals(accessToken: string): Promise<void> {
  try {
    for (let check = 0; check < MAX_CHECKS; check += 1) {
      const { items } = await apiRequest<{ readonly items: readonly unknown[] }>(
        "/recommendations",
        { params: { statuses: ["PENDING"] }, accessToken },
      );
      if (items.length > 0) return;
      await new Promise((resolve) => setTimeout(resolve, CHECK_INTERVAL_MS));
    }
  } catch {
    // The inbox shows its own error.
  }
}
