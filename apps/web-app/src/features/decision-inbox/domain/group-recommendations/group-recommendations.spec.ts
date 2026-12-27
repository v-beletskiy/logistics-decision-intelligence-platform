import { expect, it } from "vitest";

import { pendingRecommendations } from "@/mocks/recommendations";

import { groupRecommendations } from "./group-recommendations";

const now = new Date("2026-12-27T16:00:00Z");
const [template] = pendingRecommendations(now);

function recommendation(id: string, startsAt: string, score = 10) {
  return { ...template!, id, score, route: { ...template!.route, startsAt } };
}

it("treats routes starting within 24 hours, or already late, as soon", () => {
  const groups = groupRecommendations(
    [
      recommendation("late", "2026-12-27T15:00:00Z"),
      recommendation("in-24-hours", "2026-12-28T16:00:00Z"),
      recommendation("after-24-hours", "2026-12-28T16:01:00Z"),
    ],
    now,
  );

  expect(groups.departingSoon.map(({ id }) => id)).toEqual([
    "late",
    "in-24-hours",
  ]);
  expect(groups.departingLater.map(({ id }) => id)).toEqual(["after-24-hours"]);
});

it("puts the biggest saving first", () => {
  const { departingSoon } = groupRecommendations(
    [
      recommendation("small", "2026-12-27T18:00:00Z", 5),
      recommendation("big", "2026-12-27T20:00:00Z", 15),
    ],
    now,
  );

  expect(departingSoon.map(({ id }) => id)).toEqual(["big", "small"]);
});
