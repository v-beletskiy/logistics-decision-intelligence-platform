import { Injectable } from "@nestjs/common";
import {
  composePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import {
  RouteReadStore,
  type RouteListItem,
} from "../../ports/route-read-store.js";
import type { SearchRoutesQuery } from "./search-routes.query.js";

@Injectable()
export class SearchRoutesHandler {
  constructor(private readonly readStore: RouteReadStore) {}

  @Authorized(Permission.RouteRead)
  async exec({
    context: { tenantId },
    input: query,
  }: UseCaseRequest<SearchRoutesQuery>): Promise<PageResult<RouteListItem>> {
    const { statuses, page, pageSize, direction = "asc" } = query.input;
    return this.readStore.search(
      { tenantId, statuses },
      {
        ...composePagination({ mode: "page", page, pageSize }),
        direction,
      },
    );
  }
}
