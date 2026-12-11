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
import { ListRecommendationsByRouteHandler } from "../../app/queries/list-recommendations-by-route/list-recommendations-by-route.handler.js";
import { ListRecommendationsByRouteQuery } from "../../app/queries/list-recommendations-by-route/list-recommendations-by-route.query.js";
import type {
  ListRecommendationsRequest,
  ListRecommendationsResponse,
  RecommendationParams,
} from "./recommendation.http-contracts.js";
import { RecommendationHttpMapper } from "./recommendation.http-mapper.js";
import {
  listRecommendationsRequestPipe,
  recommendationParamsPipe,
} from "./schemas/index.js";

@Controller({ path: "recommendations", version: "1" })
export class RecommendationController {
  constructor(
    private readonly listRecommendationsByRouteHandler: ListRecommendationsByRouteHandler,
    private readonly acceptRecommendationHandler: AcceptRecommendationHandler,
    private readonly rejectRecommendationHandler: RejectRecommendationHandler,
  ) {}

  @Get()
  async list(
    @CurrentUseCaseContext() executionContext: UseCaseContext,
    @Query(listRecommendationsRequestPipe) request: ListRecommendationsRequest,
  ): Promise<ListRecommendationsResponse> {
    const recommendations = await this.listRecommendationsByRouteHandler.exec({
      context: executionContext,
      input: new ListRecommendationsByRouteQuery(request.routeId),
    });
    return RecommendationHttpMapper.toListResponse(recommendations);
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
