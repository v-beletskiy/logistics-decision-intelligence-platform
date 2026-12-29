import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { expect, it } from "vitest";

import { server } from "@/mocks/server";
import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { TestRouter } from "@/testing/test-router";

import { DecisionInboxPage } from "./decision-inbox-page";

const RECOMMENDATIONS_URL = "*/api/v1/recommendations";

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <TestRouter>
        <DecisionInboxPage />
      </TestRouter>
    </QueryClientProvider>,
  );
  return queryClient;
}

function failRequests() {
  server.use(
    http.get(
      RECOMMENDATIONS_URL,
      () => new HttpResponse(null, { status: 502 }),
    ),
  );
}

async function findRow(name: RegExp) {
  return within(await screen.findByRole("row", { name }));
}

it("asks Core Platform for pending recommendations", async () => {
  let status: string | null = null;
  server.use(
    http.get(RECOMMENDATIONS_URL, ({ request }) => {
      status = new URL(request.url).searchParams.get("status");
      return HttpResponse.json({ items: [] });
    }),
  );
  renderPage();

  await screen.findByText("You're all caught up");
  expect(status).toBe("PENDING");
});

it("shows what each proposal changes and what the analysis found", async () => {
  renderPage();

  expect(await screen.findByText("Loading proposals")).toBeInTheDocument();

  const row = await findRow(/RT-1042/);
  expect(row.getByText("137 km less")).toBeInTheDocument();
  expect(row.getByText("1 h 57 min less")).toBeInTheDocument();
  expect(row.getByText("1 risk to check")).toBeInTheDocument();
  expect(row.getByText("91%")).toBeInTheDocument();
});

it("lists proposals whose analysis is still running", async () => {
  renderPage();

  const row = await findRow(/RT-1047/);
  expect(row.getByText("In progress")).toBeInTheDocument();
  expect(row.getByText("Not rated yet")).toBeInTheDocument();
});

it("adds up the savings", async () => {
  renderPage();

  expect(await screen.findByText("6 proposals")).toBeInTheDocument();
  expect(screen.getByText("441 km less")).toBeInTheDocument();
  expect(screen.getByText("5 h 32 min less")).toBeInTheDocument();
});

it("lets the dispatcher retry when loading fails", async () => {
  failRequests();
  renderPage();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Proposals could not be loaded",
  );

  server.resetHandlers();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("6 proposals")).toBeInTheDocument();
});

it("keeps the list and warns when an update fails", async () => {
  const queryClient = renderPage();
  await screen.findByText("6 proposals");

  failRequests();
  await queryClient.refetchQueries(pendingRecommendationsQuery());

  expect(await screen.findByRole("status")).toHaveTextContent(
    "this list may be out of date",
  );
  expect(screen.getByText("6 proposals")).toBeInTheDocument();
});
