import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockId } from "@/mocks/database";
import { server } from "@/mocks/server";
import { startSession } from "@/shared/auth/session";
import { renderApp, signIn } from "@/testing/render-app";

function submitLogin(password: string) {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "dispatcher@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("signed out", () => {
  it("returns to the requested page after signing in", async () => {
    const router = renderApp("/shipments?view=closed");

    await screen.findByRole("heading", { name: "Sign in" });
    submitLogin("any password");

    await screen.findByRole("heading", { name: "Shipments" });
    expect(router.state.location.href).toBe("/shipments?view=closed");
  });

  it("explains a wrong password", async () => {
    renderApp("/login");

    await screen.findByRole("heading", { name: "Sign in" });
    submitLogin("wrong");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The email or password is wrong.",
    );
  });

  it("asks for missing credentials", async () => {
    renderApp("/login");

    fireEvent.click(await screen.findByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Enter your email address."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInvalid();
  });

  it.each(["//evil.example", "https://evil.example", "/\\evil.example"])(
    "ignores the outside address %s after signing in",
    async (address) => {
      const router = renderApp(
        `/login?redirect=${encodeURIComponent(address)}`,
      );

      await screen.findByRole("heading", { name: "Sign in" });
      submitLogin("any password");

      await screen.findByRole("heading", { name: "Decision inbox" });
      expect(router.state.location.href).toBe("/");
    },
  );
});

describe("demo", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is not offered by default", async () => {
    renderApp("/login");

    await screen.findByRole("heading", { name: "Sign in" });
    expect(screen.queryByRole("button", { name: "Try the demo" })).toBeNull();
  });

  it("opens the inbox of a new sample company", async () => {
    vi.stubEnv("VITE_DEMO_ENABLED", "true");
    const router = renderApp("/routes/route-of-an-earlier-demo");

    fireEvent.click(
      await screen.findByRole("button", { name: "Try the demo" }),
    );

    expect(
      await screen.findByRole("button", { name: "Preparing your demo…" }),
    ).toBeDisabled();
    await screen.findByRole("heading", { name: "Decision inbox" });
    expect(router.state.location.href).toBe("/");
    expect(
      screen.getByRole("button", { name: "End demo" }),
    ).toBeInTheDocument();
  });

  it("explains when the demo cannot be started", async () => {
    vi.stubEnv("VITE_DEMO_ENABLED", "true");
    server.use(
      http.post(
        "*/api/v1/demo-tenants",
        () => new HttpResponse(null, { status: 503 }),
      ),
    );
    renderApp("/login");

    fireEvent.click(
      await screen.findByRole("button", { name: "Try the demo" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The demo could not be started.",
    );
    expect(screen.getByRole("button", { name: "Try the demo" })).toBeEnabled();
  });

  it("says when its time is up", async () => {
    vi.stubEnv("VITE_DEMO_ENABLED", "true");
    startSession({ accessToken: "old-demo", expiresAt: Date.now() - 1 });
    renderApp("/");

    expect(
      await screen.findByText("Your demo has ended. You can start a new one."),
    ).toBeInTheDocument();
  });
});

describe("signed in", () => {
  it("opens on the decision inbox", async () => {
    signIn();
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "Decision inbox" }),
    ).toBeInTheDocument();
  });

  it("opens the route review from a proposal", async () => {
    signIn();
    renderApp("/");

    fireEvent.click(await screen.findByRole("link", { name: /Lille/ }));

    expect(
      await screen.findByRole("heading", { name: "Gennevilliers to Lille" }),
    ).toBeInTheDocument();
  });

  it.each([
    { from: "/", link: /Lille/, label: "Decision inbox" },
    { from: "/routes?view=all", link: /Lille/, label: "Routes" },
    { from: "/shipments?view=on-route", link: /^RT-1042$/, label: "Shipments" },
  ])("returns from a route to $from", async ({ from, link, label }) => {
    signIn();
    const router = renderApp(from);
    const [routeLink] = await screen.findAllByRole("link", { name: link });
    fireEvent.click(routeLink!);
    const main = within(screen.getByRole("main"));

    fireEvent.click(await main.findByRole("link", { name: label }));

    await screen.findByRole("heading", { name: label });
    expect(router.state.location.href).toBe(from);
  });

  it("leads from a route to all routes when it was opened directly", async () => {
    signIn();
    renderApp(`/routes/${mockId("route", 1042)}`);
    const main = within(await screen.findByRole("main"));

    expect(await main.findByRole("link", { name: "Routes" })).toHaveAttribute(
      "href",
      "/routes",
    );
  });

  it.each([
    { from: "/shipments", link: "Inbox", path: "/api/v1/recommendations" },
    { from: "/", link: "Routes", path: "/api/v1/routes" },
    { from: "/", link: "Shipments", path: "/api/v1/shipments" },
  ])("loads $link when its link is hovered", async ({ from, link, path }) => {
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => {
      requests.push(new URL(request.url).pathname);
    });
    signIn();
    renderApp(from);
    const menuLink = await screen.findByRole("link", { name: link });
    expect(requests).not.toContain(path);

    fireEvent.mouseEnter(menuLink);

    await waitFor(() => expect(requests).toContain(path));
    server.events.removeAllListeners();
  });

  it("goes to the login page after signing out", async () => {
    signIn();
    renderApp("/");

    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  it("forgets loaded data after signing out", async () => {
    signIn();
    const router = renderApp("/shipments");
    const { queryClient } = router.options.context;
    await screen.findByRole("heading", { name: "Shipments" });
    await waitFor(() =>
      expect(queryClient.getQueryCache().getAll()).not.toHaveLength(0),
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await screen.findByRole("heading", { name: "Sign in" });
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
  });

  it("goes to the login page when the API no longer accepts the token", async () => {
    server.use(
      http.get(
        "*/api/v1/shipments",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    signIn();
    renderApp("/shipments");

    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
  });
});

it("explains when a page does not exist", async () => {
  renderApp("/missing");

  expect(
    await screen.findByRole("heading", { name: "Page not found" }),
  ).toBeInTheDocument();
});
