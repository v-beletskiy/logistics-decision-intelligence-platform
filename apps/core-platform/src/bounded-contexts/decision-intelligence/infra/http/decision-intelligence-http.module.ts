import { Module } from "@nestjs/common";

import { RecommendationCommandModule } from "../../modules/recommendation/composition/recommendation-command.module.js";
import { RecommendationQueryModule } from "../../modules/recommendation/composition/recommendation-query.module.js";
import { RecommendationController } from "../../modules/recommendation/infra/http/recommendation.controller.js";

@Module({
  imports: [RecommendationQueryModule, RecommendationCommandModule],
  controllers: [RecommendationController],
})
export class DecisionIntelligenceHttpModule {}
