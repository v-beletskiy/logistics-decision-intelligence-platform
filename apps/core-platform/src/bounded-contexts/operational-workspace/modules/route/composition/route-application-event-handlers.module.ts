import { Module } from "@nestjs/common";

import { OperationalWorkspacePublicApiModule } from "../../../composition/operational-workspace-public-api.module.js";
import { ApplyRoutePlanHandler } from "../app/commands/apply-route-plan/apply-route-plan.handler.js";
import { RecommendationAcceptedHandler } from "../app/event-handlers/recommendation-accepted/recommendation-accepted.handler.js";
import { RoutePlanningPolicy } from "../domain/route-planning.policy.js";
import { RoutePersistenceModule } from "../infra/persistence/route-persistence.module.js";

@Module({
  imports: [OperationalWorkspacePublicApiModule, RoutePersistenceModule],
  providers: [
    RecommendationAcceptedHandler,
    ApplyRoutePlanHandler,
    RoutePlanningPolicy,
  ],
})
export class RouteApplicationEventHandlersModule {}
