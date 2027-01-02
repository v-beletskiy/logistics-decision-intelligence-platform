import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { expect, it } from "vitest";

import { pendingRecommendations } from "@/mocks/database";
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
        <DecisionInboxPage page={1} onPageChange={() => {}} />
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

function pageOf(items: readonly unknown[], totalItems = items.length) {
  const totalPages = Math.ceil(totalItems / 100);
  return { items, page: 1, pageSize: 100, totalItems, totalPages };
}

async function findRow(name: RegExp) {
  return within(await screen.findByRole("row", { name }));
}

it("asks Core Platform for pending recommendations", async () => {
  let status: string | null = null;
  server.use(
    http.get(RECOMMENDATIONS_URL, ({ request }) => {
      status = new URL(request.url).searchParams.get("statuses");
      return HttpResponse.json(pageOf([]));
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

it("does not promise an analysis that failed", async () => {
  const [recommendation] = pendingRecommendations();
  server.use(
    http.get(RECOMMENDATIONS_URL, () =>
      HttpResponse.json(
        pageOf([
          {
            ...recommendation,
            analysis: undefined,
            analysisStatus: "FAILED",
          },
        ]),
      ),
    ),
  );
  renderPage();

  const row = await findRow(/RT-1042/);
  expect(row.getByText("Not available")).toBeInTheDocument();
  expect(row.getByText("You can still decide")).toBeInTheDocument();
  expect(row.getByText("Not rated")).toBeInTheDocument();
});

it("adds up the savings", async () => {
  renderPage();

  expect(await screen.findByText("6 proposals")).toBeInTheDocument();
  expect(screen.getByText("441 km less")).toBeInTheDocument();
  expect(screen.getByText("5 h 32 min less")).toBeInTheDocument();
});

it("says when there are more proposals than on this page", async () => {
  server.use(
    http.get(RECOMMENDATIONS_URL, () =>
      HttpResponse.json(pageOf(pendingRecommendations(), 130)),
    ),
  );
  renderPage();

  expect(
    await screen.findByText("130 proposals, 6 on this page"),
  ).toBeInTheDocument();
  expect(screen.getByText("If you accept this page")).toBeInTheDocument();
  expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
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
