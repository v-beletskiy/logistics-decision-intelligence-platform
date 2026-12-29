import {
  createFileRoute,
  lazyRouteComponent,
  Outlet,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { Suspense } from "react";
import { z } from "zod";

import { AppShell } from "@/app/app-shell";
import { getSession } from "@/shared/auth/session";

export const Route = createFileRoute("/_authenticated")({
  validateSearch: z.object({
    // In the URL, so a dialog opens over any page and the back button closes it.
    dialog: z.enum(["create-route"]).optional().catch(undefined),
  }),
  beforeLoad: ({ location }) => {
    if (!getSession()) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
  },
  component: AuthenticatedLayout,
});

// Loaded when it is first opened, because the form is large.
const CreateRouteDialog = lazyRouteComponent(
  () =>
    import("@/features/routes/components/create-route/create-route-dialog/create-route-dialog"),
  "CreateRouteDialog",
);

function AuthenticatedLayout() {
  const { dialog } = Route.useSearch();
  const navigate = useNavigate();

  function closeDialog() {
    void navigate({
      to: ".",
      search: (search) => ({ ...search, dialog: undefined }),
      replace: true,
    });
  }

  return (
    <>
      <AppShell>
        <Outlet />
      </AppShell>
      {dialog === "create-route" && (
        <Suspense>
          <CreateRouteDialog onClose={closeDialog} />
        </Suspense>
      )}
    </>
  );
}
