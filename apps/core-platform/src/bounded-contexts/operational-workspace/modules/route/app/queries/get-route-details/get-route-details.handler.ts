import { Injectable } from "@nestjs/common";

import { AggregateNotFoundException } from "../../../../../../../shared/app/app.exceptions.js";
import { Authorized } from "../../../../../../../shared/modules/access-control/app/authorization/authorized.decorator.js";
import type { UseCaseRequest } from "../../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { Permission } from "../../../../../../../shared/modules/access-control/app/permissions/permission.enum.js";
import {
  RouteReadStore,
  type RouteDetailsItem,
} from "../../ports/route-read-store.js";
import type { GetRouteDetailsQuery } from "./get-route-details.query.js";

@Injectable()
export class GetRouteDetailsHandler {
  constructor(private readonly readStore: RouteReadStore) {}

  @Authorized(Permission.RouteRead)
  async exec(
    request: UseCaseRequest<GetRouteDetailsQuery>,
  ): Promise<RouteDetailsItem> {
    const route = await this.readStore.getDetails(
      request.context.tenantId,
      request.input.routeId,
    );
    if (!route) throw new AggregateNotFoundException("Route");
    return route;
  }
}
