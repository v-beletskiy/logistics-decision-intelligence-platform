import assert from "node:assert/strict";
import test from "node:test";

import { searchRecommendationsRequestPipe } from "./index.js";

const routeId = "00000000-0000-4000-8000-000000000020";

test("reads the page and filters given once", () => {
  assert.deepEqual(
    searchRecommendationsRequestPipe.transform({
      statuses: "PENDING",
      routeIds: routeId,
      page: "2",
    }),
    { statuses: ["PENDING"], routeIds: [routeId], page: 2 },
  );
});

test("combines filters freely and needs none of them", () => {
  for (const request of [
    {},
    { routeIds: [routeId] },
    { statuses: ["ACCEPTED", "REJECTED"] },
  ]) {
    assert.deepEqual(
      searchRecommendationsRequestPipe.transform(request),
      request,
    );
  }
});

test("rejects unknown statuses, parameters and too many routes", () => {
  for (const request of [
    { statuses: ["UNKNOWN"] },
    { routeId },
    {
      routeIds: Array.from(
        { length: 101 },
        (_, index) =>
          `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
      ),
    },
  ]) {
    assert.throws(() => searchRecommendationsRequestPipe.transform(request));
  }
});
