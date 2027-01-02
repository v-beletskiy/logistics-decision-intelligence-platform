import { Module } from "@nestjs/common";

import { GetRecommendationAnalysisContextHandler } from "../app/queries/get-recommendation-analysis-context/get-recommendation-analysis-context.handler.js";
import { SearchRecommendationsHandler } from "../app/queries/search-recommendations/search-recommendations.handler.js";
import { OperationalWorkspaceRouteSummaryModule } from "../infra/operational-workspace/operational-workspace-route-summary.module.js";
import { RecommendationPersistenceModule } from "../infra/persistence/recommendation-persistence.module.js";

@Module({
  imports: [
    RecommendationPersistenceModule,
    OperationalWorkspaceRouteSummaryModule,
  ],
  providers: [
    GetRecommendationAnalysisContextHandler,
    SearchRecommendationsHandler,
  ],
  exports: [
    GetRecommendationAnalysisContextHandler,
    SearchRecommendationsHandler,
  ],
})
export class RecommendationQueryModule {}
