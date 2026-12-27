import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { createQueryClient } from "../query-client";
import { createAppRouter } from "./router";

function renderAt(path: string) {
  const router = createAppRouter(createQueryClient());
  router.update({
    ...router.options,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
}

it("opens on the decision inbox", async () => {
  renderAt("/");

  expect(
    await screen.findByRole("heading", { name: "Decision inbox" }),
  ).toBeInTheDocument();
});

it("explains when a page does not exist", async () => {
  renderAt("/missing");

  expect(
    await screen.findByRole("heading", { name: "Page not found" }),
  ).toBeInTheDocument();
});
