import { http, HttpResponse } from "msw/http";
import { expect, it } from "vitest";

import { server } from "@/mocks/server";
import { signIn } from "@/testing/render-app";

import { apiRequest } from "./api-client";

const ACCEPTANCE_URL = "*/api/v1/recommendations/1/acceptance";

it("sends a JSON body and returns the JSON response", async () => {
  server.use(
    http.post("*/api/v1/routes", async ({ request }) =>
      HttpResponse.json({ received: await request.json() }, { status: 201 }),
    ),
  );

  await expect(
    apiRequest("/routes", { method: "POST", body: { stops: [] } }),
  ).resolves.toEqual({ received: { stops: [] } });
});

it("resolves without a value for 204 responses", async () => {
  server.use(
    http.put(ACCEPTANCE_URL, () => new HttpResponse(null, { status: 204 })),
  );

  await expect(
    apiRequest("/recommendations/1/acceptance", { method: "PUT" }),
  ).resolves.toBeUndefined();
});

it("exposes the backend error code and detail", async () => {
  server.use(
    http.put(ACCEPTANCE_URL, () =>
      HttpResponse.json(
        {
          type: "urn:problem:logistics:operational-workspace.route.planning-input-changed",
          title: "Request conflicts with current resource state.",
          status: 409,
          detail: "The route planning inputs changed.",
        },
        {
          status: 409,
          headers: { "content-type": "application/problem+json" },
        },
      ),
    ),
  );

  await expect(
    apiRequest("/recommendations/1/acceptance", { method: "PUT" }),
  ).rejects.toMatchObject({
    status: 409,
    code: "operational-workspace.route.planning-input-changed",
    message: "The route planning inputs changed.",
  });
});

it("reports the status when a failure is not a problem document", async () => {
  server.use(
    http.get("*/api/v1/routes", () =>
      HttpResponse.text("Bad gateway", { status: 502 }),
    ),
  );

  await expect(apiRequest("/routes")).rejects.toMatchObject({
    status: 502,
    code: undefined,
    message: "The request failed with status 502.",
  });
});

it("sends the signed-in user's token", async () => {
  let authorization: string | null = null;
  server.use(
    http.get("*/api/v1/routes", ({ request }) => {
      authorization = request.headers.get("authorization");
      return HttpResponse.json({ items: [] });
    }),
  );
  signIn();

  await apiRequest("/routes");

  expect(authorization).toBe("Bearer test-token");
});

it("sends query parameters and leaves out undefined ones", async () => {
  let search = "";
  server.use(
    http.get("*/api/v1/drivers", ({ request }) => {
      ({ search } = new URL(request.url));
      return HttpResponse.json({ items: [] });
    }),
  );

  await apiRequest("/drivers", {
    params: { status: undefined, lastNamePrefix: "O'Neil & Co", pageSize: 100 },
  });

  expect(search).toBe("?lastNamePrefix=O%27Neil+%26+Co&pageSize=100");
});
