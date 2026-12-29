import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { LoginPage } from "@/features/auth/pages/login-page/login-page";
import { getSession } from "@/shared/auth/session";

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
    if (getSession()) throw redirect({ href: search.redirect ?? "/" });
  },
  // Every way to lose a session leads here, so no data outlives it.
  onEnter: ({ context: { queryClient } }) => queryClient.clear(),
  component: LoginPage,
});
