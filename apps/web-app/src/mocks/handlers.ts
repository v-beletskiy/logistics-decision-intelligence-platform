import type { RequestHandler } from "msw";
import { http, HttpResponse } from "msw/http";

import { pendingRecommendations } from "./recommendations";

/** Mocked Core Platform endpoints, shared by the dev server and tests. */
export const handlers: RequestHandler[] = [
  http.get("*/api/v1/recommendations", () =>
    HttpResponse.json({ items: pendingRecommendations() }),
  ),
];
