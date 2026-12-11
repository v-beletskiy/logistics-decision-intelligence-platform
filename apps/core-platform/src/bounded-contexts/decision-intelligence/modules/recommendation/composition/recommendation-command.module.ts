import { Module } from "@nestjs/common";

import { OptimizationPersistenceModule } from "../../optimization/infra/persistence/optimization-persistence.module.js";
import { AcceptRecommendationHandler } from "../app/commands/accept-recommendation/accept-recommendation.handler.js";
import { RejectRecommendationHandler } from "../app/commands/reject-recommendation/reject-recommendation.handler.js";
import { RecommendationPersistenceModule } from "../infra/persistence/recommendation-persistence.module.js";

@Module({
  imports: [RecommendationPersistenceModule, OptimizationPersistenceModule],
  providers: [AcceptRecommendationHandler, RejectRecommendationHandler],
  exports: [AcceptRecommendationHandler, RejectRecommendationHandler],
})
export class RecommendationCommandModule {}
