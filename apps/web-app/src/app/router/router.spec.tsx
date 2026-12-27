import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { createQueryClient } from "../query-client";
import { createAppRouter } from "./router";

function renderAt(path: string) {
  const queryClient = createQueryClient();
  const router = createAppRouter(queryClient);
  router.update({
    ...router.options,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

it("opens on the decision inbox", async () => {
  renderAt("/");

  expect(
    await screen.findByRole("heading", { name: "Decision inbox" }),
  ).toBeInTheDocument();
});

it("opens the route review from a proposal", async () => {
  renderAt("/");

  fireEvent.click(await screen.findByRole("link", { name: /Lille/ }));

  expect(
    await screen.findByRole("heading", { name: "Route review" }),
  ).toBeInTheDocument();
});

it("explains when a page does not exist", async () => {
  renderAt("/missing");

  expect(
    await screen.findByRole("heading", { name: "Page not found" }),
  ).toBeInTheDocument();
});
