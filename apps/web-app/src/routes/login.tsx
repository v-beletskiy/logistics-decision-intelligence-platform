import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { LoginPage } from "@/features/auth/pages/login-page/login-page";
import { getSession, isDemo } from "@/shared/auth/session";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({
    // Only paths in this app, so a crafted link cannot send users elsewhere.
    redirect: z
      .string()
      .regex(/^\/(?![/\\])/)
      .optional()
      .catch(undefined),
  }),
  beforeLoad: ({ search }) => {
    const session = getSession();
    if (!session) return;
    // The requested page may belong to an earlier demo, which had other data.
    const href = isDemo(session) ? "/" : (search.redirect ?? "/");
    throw redirect({ href });
  },
  // Every way to lose a session leads here, so no data outlives it.
  onEnter: ({ context: { queryClient } }) => queryClient.clear(),
  component: LoginPage,
});
