import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from "@nestjs/common";

import type { UseCaseContext } from "../../../../../../shared/modules/access-control/app/execution/use-case-context.js";
import { CurrentUseCaseContext } from "../../../../../../shared/modules/access-control/infra/authentication/current-use-case-context.decorator.js";
import { AcceptRecommendationCommand } from "../../app/commands/accept-recommendation/accept-recommendation.command.js";
import { AcceptRecommendationHandler } from "../../app/commands/accept-recommendation/accept-recommendation.handler.js";
import { RejectRecommendationCommand } from "../../app/commands/reject-recommendation/reject-recommendation.command.js";
import { RejectRecommendationHandler } from "../../app/commands/reject-recommendation/reject-recommendation.handler.js";
import { SearchRecommendationsHandler } from "../../app/queries/search-recommendations/search-recommendations.handler.js";
import { SearchRecommendationsQuery } from "../../app/queries/search-recommendations/search-recommendations.query.js";
import type {
  RecommendationParams,
  SearchRecommendationsRequest,
  SearchRecommendationsResponse,
} from "./recommendation.http-contracts.js";
import {
  recommendationParamsPipe,
  searchRecommendationsRequestPipe,
} from "./schemas/index.js";

@Controller({ path: "recommendations", version: "1" })
export class RecommendationController {
  constructor(
    private readonly searchRecommendationsHandler: SearchRecommendationsHandler,
    private readonly acceptRecommendationHandler: AcceptRecommendationHandler,
    private readonly rejectRecommendationHandler: RejectRecommendationHandler,
  ) {}

  @Get()
  search(
    @CurrentUseCaseContext() context: UseCaseContext,
    @Query(searchRecommendationsRequestPipe)
    request: SearchRecommendationsRequest,
  ): Promise<SearchRecommendationsResponse> {
    return this.searchRecommendationsHandler.exec({
      context,
      input: new SearchRecommendationsQuery(request),
    });
  }

  @Put(":recommendationId/acceptance")
  @HttpCode(HttpStatus.NO_CONTENT)
  accept(
    @CurrentUseCaseContext() context: UseCaseContext,
    @Param(recommendationParamsPipe) params: RecommendationParams,
  ): Promise<void> {
    return this.acceptRecommendationHandler.exec({
      context,
      input: new AcceptRecommendationCommand(params.recommendationId),
    });
  }

  @Put(":recommendationId/rejection")
  @HttpCode(HttpStatus.NO_CONTENT)
  reject(
    @CurrentUseCaseContext() context: UseCaseContext,
    @Param(recommendationParamsPipe) params: RecommendationParams,
  ): Promise<void> {
    return this.rejectRecommendationHandler.exec({
      context,
      input: new RejectRecommendationCommand(params.recommendationId),
    });
  }
}
