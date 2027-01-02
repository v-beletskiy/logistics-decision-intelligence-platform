import { expect, it } from "vitest";

import { fetchAllPages } from "./page";

it("loads every page in order", async () => {
  const pages = [["a", "b"], ["c", "d"], ["e"]];

  const items = await fetchAllPages((page) =>
    Promise.resolve({
      items: pages[page - 1]!,
      page,
      pageSize: 2,
      totalItems: 5,
      totalPages: 3,
    }),
  );

  expect(items).toEqual(["a", "b", "c", "d", "e"]);
});
