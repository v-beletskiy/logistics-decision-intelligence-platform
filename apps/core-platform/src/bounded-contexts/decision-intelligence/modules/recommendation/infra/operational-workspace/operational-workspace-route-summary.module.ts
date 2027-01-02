import { Module } from "@nestjs/common";

import { OperationalWorkspacePublicApiModule } from "../../../../../operational-workspace/composition/operational-workspace-public-api.module.js";
import { RouteSummaryQuery } from "../../app/ports/route-summary.query.js";
import { RouteSummaryQueryAdapter } from "./route-summary.query-adapter.js";

@Module({
  imports: [OperationalWorkspacePublicApiModule],
  providers: [
    { provide: RouteSummaryQuery, useClass: RouteSummaryQueryAdapter },
  ],
  exports: [RouteSummaryQuery],
})
export class OperationalWorkspaceRouteSummaryModule {}
