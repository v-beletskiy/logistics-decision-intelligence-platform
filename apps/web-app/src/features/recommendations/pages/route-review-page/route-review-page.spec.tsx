import { fireEvent, screen, within } from "@testing-library/react";
import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { beforeEach, expect, it } from "vitest";

import { mockId } from "@/mocks/database";
import { server } from "@/mocks/server";
import { renderApp, signIn } from "@/testing/render-app";

const openRoute = (number: number) =>
  renderApp(`/routes/${mockId("route", number)}`);

const stopsInOrder = () =>
  screen
    .getAllByRole("listitem")
    .filter(({ textContent }) => /Pick up|Deliver/.test(textContent))
    .map(
      (item) =>
        /^\d([\p{L}-]+?)(was|Pick|Deliver)/u.exec(item.textContent)?.[1],
    );

const CURRENT_ORDER = [
  "Gennevilliers",
  "Compiègne",
  "Beauvais",
  "Arras",
  "Amiens",
  "Lille",
];
const PROPOSED_ORDER = [
  "Gennevilliers",
  "Compiègne",
  "Beauvais",
  "Amiens",
  "Arras",
  "Lille",
];

beforeEach(signIn);

it("compares the proposed stop order with the current one", async () => {
  openRoute(1042);

  expect(await screen.findByText("137 km less")).toBeInTheDocument();
  expect(
    screen.getByText("Distance: 478 km now, 341 km proposed"),
  ).toBeInTheDocument();
  expect(stopsInOrder()).toEqual(PROPOSED_ORDER);
  expect(screen.getByText("was stop 5")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Current order" }));

  expect(stopsInOrder()).toEqual(CURRENT_ORDER);
});

it("shows the AI analysis with its risks and confidence", async () => {
  openRoute(1042);

  const proposal = within(
    await screen.findByRole("complementary", { name: "Proposal" }),
  );
  expect(
    proposal.getByText("Tight delivery window in Arras"),
  ).toBeInTheDocument();
  expect(proposal.getByText("91%")).toBeInTheDocument();
});

it("allows a decision while the analysis is still running", async () => {
  openRoute(1047);

  expect(await screen.findByText("Still in progress")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Accept" })).toBeEnabled();
});

it("applies the new order after accepting", async () => {
  openRoute(1042);

  fireEvent.click(await screen.findByRole("button", { name: "Accept" }));

  const message = await screen.findByText(/^Proposal accepted/);
  expect(message).toHaveFocus();
  expect(screen.getByText("No proposal to review")).toBeInTheDocument();
  expect(stopsInOrder()).toEqual(PROPOSED_ORDER);
});

it("confirms the decision when the route reloads after its proposals", async () => {
  openRoute(1042);
  const accept = await screen.findByRole("button", { name: "Accept" });
  server.use(
    // Returns nothing, so the usual handler answers after the delay.
    http.get("*/api/v1/routes/:id", async () => {
      await delay(300);
    }),
  );

  fireEvent.click(accept);

  expect(await screen.findByText(/^Proposal accepted/)).toHaveFocus();
});

it("keeps the current order after rejecting", async () => {
  openRoute(1042);

  fireEvent.click(await screen.findByRole("button", { name: "Reject" }));

  expect(await screen.findByText(/^Proposal rejected/)).toBeInTheDocument();
  expect(stopsInOrder()).toEqual(CURRENT_ORDER);
});

it("explains when the route changed after the proposal", async () => {
  openRoute(1053);

  fireEvent.click(await screen.findByRole("button", { name: "Accept" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "The route changed after this proposal was made",
  );
  expect(screen.getByRole("button", { name: "Reject" })).toBeEnabled();
});

it("shows a route that has no proposal", async () => {
  openRoute(1058);

  expect(await screen.findByText("No proposal to review")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
});

it("explains when the route cannot be loaded", async () => {
  server.use(
    http.get("*/api/v1/routes/:id", () =>
      HttpResponse.json(
        {
          type: "urn:problem:logistics:application.aggregate-not-found",
          title: "Not found",
          status: 404,
          detail: "Route not found.",
        },
        {
          status: 404,
          headers: { "content-type": "application/problem+json" },
        },
      ),
    ),
  );
  openRoute(1);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Route not found.",
  );
});
