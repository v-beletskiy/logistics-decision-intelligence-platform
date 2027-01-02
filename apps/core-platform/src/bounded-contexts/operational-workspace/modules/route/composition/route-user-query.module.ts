import { Module } from "@nestjs/common";

import { GetRouteDetailsHandler } from "../app/queries/get-route-details/get-route-details.handler.js";
import { SearchRoutesHandler } from "../app/queries/search-routes/search-routes.handler.js";
import { RoutePersistenceModule } from "../infra/persistence/route-persistence.module.js";

/**
 * Queries that authorize a caller. They are separate from RouteQueryModule,
 * which the worker also loads, because the worker has no access control.
 */
@Module({
  imports: [RoutePersistenceModule],
  providers: [GetRouteDetailsHandler, SearchRoutesHandler],
  exports: [GetRouteDetailsHandler, SearchRoutesHandler],
})
export class RouteUserQueryModule {}
