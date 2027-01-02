import * as assert from "node:assert/strict";
import { test } from "node:test";

import {
  composePagination,
  createPageResult,
  InvalidPaginationError,
  MAX_CURSOR_LENGTH,
} from "./pagination.js";

test("composePagination applies bounded defaults to page and cursor input", () => {
  assert.deepEqual(composePagination({ mode: "page" }), {
    mode: "page",
    page: 1,
    pageSize: 25,
  });
  assert.deepEqual(composePagination({ mode: "cursor", cursor: "  " }), {
    mode: "cursor",
    pageSize: 25,
    cursor: undefined,
  });
});

test("composePagination rejects abusive page sizes and offsets", () => {
  assert.throws(
    () => composePagination({ mode: "page", pageSize: 101 }),
    /Page size/,
  );
  assert.throws(
    () => composePagination({ mode: "page", page: 10_001 }),
    /Page must/,
  );
  assert.throws(
    () =>
      composePagination({
        mode: "cursor",
        cursor: "x".repeat(MAX_CURSOR_LENGTH + 1),
      }),
    /Cursor must not exceed/,
  );
});

test("InvalidPaginationError owns its stable machine code", () => {
  assert.equal(
    new InvalidPaginationError("Invalid pagination.").code,
    "query.pagination-invalid",
  );
});

test("createPageResult counts the last, partly filled page", () => {
  const pagination = composePagination({ mode: "page", page: 2, pageSize: 2 });

  assert.deepEqual(createPageResult(pagination, ["c", "d"], 5), {
    mode: "page",
    items: ["c", "d"],
    page: 2,
    pageSize: 2,
    totalItems: 5,
    totalPages: 3,
  });
  assert.equal(createPageResult(pagination, [], 0).totalPages, 0);
});
