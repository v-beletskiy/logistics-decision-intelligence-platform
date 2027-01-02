import { Module } from "@nestjs/common";

import { CompleteRecommendationAnalysisHandler } from "../app/commands/complete-recommendation-analysis/complete-recommendation-analysis.handler.js";
import { FailRecommendationAnalysisHandler } from "../app/commands/fail-recommendation-analysis/fail-recommendation-analysis.handler.js";
import { RecommendationPersistenceModule } from "../infra/persistence/recommendation-persistence.module.js";

@Module({
  imports: [RecommendationPersistenceModule],
  providers: [
    CompleteRecommendationAnalysisHandler,
    FailRecommendationAnalysisHandler,
  ],
  exports: [
    CompleteRecommendationAnalysisHandler,
    FailRecommendationAnalysisHandler,
  ],
})
export class RecommendationWorkerModule {}
