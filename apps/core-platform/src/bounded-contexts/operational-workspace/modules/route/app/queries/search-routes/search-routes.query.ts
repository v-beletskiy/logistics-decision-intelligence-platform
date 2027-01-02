import type { SortDirection } from "@logistics-decision-intelligence/querying";

import type { RouteStatus } from "../../../domain/route.aggregate.js";

export interface SearchRoutesQueryInput {
  readonly page?: number;
  readonly pageSize?: number;
  readonly statuses?: readonly RouteStatus[];
  readonly direction?: SortDirection;
}

export class SearchRoutesQuery {
  constructor(readonly input: SearchRoutesQueryInput) {}
}
