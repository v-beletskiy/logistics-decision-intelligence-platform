import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";

import { mockId } from "@/mocks/database";
import { server } from "@/mocks/server";
import { renderApp, signIn } from "@/testing/render-app";

beforeEach(signIn);

it("shows active routes with their crew and proposal", async () => {
  renderApp("/routes");

  const row = within(await screen.findByRole("row", { name: /RT-1042/ }));
  expect(row.getByText("Planned")).toBeInTheDocument();
  expect(row.getByText("Inès Roussel")).toBeInTheDocument();
  expect(await row.findByText("137 km less")).toBeInTheDocument();
  expect(screen.queryByRole("row", { name: /RT-1035/ })).toBeNull();
});

it("keeps the chosen view in the address", async () => {
  const router = renderApp("/routes");

  fireEvent.click(await screen.findByRole("button", { name: /Completed/ }));

  expect(await screen.findByRole("row", { name: /RT-1035/ })).toBeVisible();
  expect(router.state.location.search).toEqual({ view: "completed" });
});

it("falls back to active routes for an unknown view", async () => {
  renderApp("/routes?view=unknown");

  expect(await screen.findByRole("button", { name: /Active/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

it("asks only for the proposals of the routes on the page", async () => {
  const requested: string[][] = [];
  server.events.on("request:start", ({ request }) => {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname.endsWith("/recommendations")) {
      requested.push(searchParams.getAll("routeIds"));
    }
  });
  renderApp("/routes?view=active");

  await screen.findByText("137 km less");

  expect(requested).toHaveLength(1);
  expect(requested[0]).toContain(mockId("route", 1042));
  expect(requested[0]).not.toContain(mockId("route", 1035));
  server.events.removeAllListeners();
});
