/** Query parameters of an endpoint with page pagination. */
export const pagePaginationProperties = {
  page: { type: "integer", minimum: 1, maximum: 10_000 },
  pageSize: { type: "integer", minimum: 1, maximum: 100 },
} as const;
