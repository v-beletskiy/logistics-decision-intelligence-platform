import { Module } from "@nestjs/common";

import { RoutePlanningSnapshotQuery } from "../public-api/queries/route-planning-snapshot.query.js";
import { RouteSummariesQuery } from "../public-api/queries/route-summaries.query.js";
import { RoutePlanningSnapshotHandler } from "../modules/route/app/queries/route-planning-snapshot/route-planning-snapshot.handler.js";
import { RouteSummariesHandler } from "../modules/route/app/queries/route-summaries/route-summaries.handler.js";
import { RouteQueryModule } from "../modules/route/composition/route-query.module.js";

@Module({
  imports: [RouteQueryModule],
  providers: [
    {
      provide: RoutePlanningSnapshotQuery,
      useClass: RoutePlanningSnapshotHandler,
    },
    {
      provide: RouteSummariesQuery,
      useExisting: RouteSummariesHandler,
    },
  ],
  exports: [RoutePlanningSnapshotQuery, RouteSummariesQuery],
})
export class OperationalWorkspacePublicApiModule {}
