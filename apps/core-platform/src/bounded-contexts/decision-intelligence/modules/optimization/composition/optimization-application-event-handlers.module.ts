import { Module } from "@nestjs/common";

import { RecommendationPersistenceModule } from "../../recommendation/infra/persistence/recommendation-persistence.module.js";
import { CloseRouteOptimizationHandler } from "../app/commands/close-route-optimization/close-route-optimization.handler.js";
import { QueueOptimizationHandler } from "../app/commands/queue-optimization/queue-optimization.handler.js";
import { RouteInputChangedHandler } from "../app/event-handlers/route-input-changed/route-input-changed.handler.js";
import { RoutePlanningClosedHandler } from "../app/event-handlers/route-planning-closed/route-planning-closed.handler.js";
import { OptimizationTriggerPolicy } from "../domain/optimization-trigger.policy.js";
import { RouteOptimizationTriggerPolicy } from "../domain/route-optimization-trigger.policy.js";
import { OperationalWorkspaceRouteInputModule } from "../infra/operational-workspace/operational-workspace-route-input.module.js";
import { OptimizationPersistenceModule } from "../infra/persistence/optimization-persistence.module.js";

@Module({
  imports: [
    OptimizationPersistenceModule,
    RecommendationPersistenceModule,
    OperationalWorkspaceRouteInputModule,
  ],
  providers: [
    QueueOptimizationHandler,
    RouteInputChangedHandler,
    CloseRouteOptimizationHandler,
    RoutePlanningClosedHandler,
    {
      provide: OptimizationTriggerPolicy,
      useClass: RouteOptimizationTriggerPolicy,
    },
  ],
})
export class OptimizationApplicationEventHandlersModule {}
