import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";

import { renderApp, signIn } from "@/testing/render-app";

beforeEach(signIn);

it("starts with shipments that wait for a route", async () => {
  renderApp("/shipments");

  const row = within(await screen.findByRole("row", { name: /SH-2100/ }));
  expect(row.getByText("840 kg")).toBeInTheDocument();
  expect(row.getByText("Waiting")).toBeInTheDocument();
  expect(screen.queryByRole("row", { name: /SH-1920/ })).toBeNull();
});

it("links a planned shipment to its route", async () => {
  renderApp("/shipments");

  fireEvent.click(await screen.findByRole("button", { name: /On a route/ }));
  const row = within(await screen.findByRole("row", { name: /SH-1920/ }));
  fireEvent.click(row.getByRole("link", { name: "RT-1042" }));

  expect(
    await screen.findByRole("heading", { name: "Gennevilliers to Lille" }),
  ).toBeInTheDocument();
});

it("separates delivered and cancelled shipments", async () => {
  renderApp("/shipments?view=closed");

  expect(await screen.findAllByText("Delivered")).toHaveLength(3);
  expect(screen.getAllByText("Cancelled")).toHaveLength(1);
});
