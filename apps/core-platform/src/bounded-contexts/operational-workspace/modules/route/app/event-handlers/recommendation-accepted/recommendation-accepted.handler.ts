import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";

import {
  recommendationAccepted,
  type RecommendationAcceptedApplicationEvent,
} from "../../../../../../decision-intelligence/public-api/events/recommendation-accepted.application-event.js";
import { ApplyRoutePlanCommand } from "../../commands/apply-route-plan/apply-route-plan.command.js";
import { ApplyRoutePlanHandler } from "../../commands/apply-route-plan/apply-route-plan.handler.js";

@Injectable()
export class RecommendationAcceptedHandler {
  constructor(private readonly applyRoutePlan: ApplyRoutePlanHandler) {}

  @OnEvent(recommendationAccepted.type, { suppressErrors: false })
  async exec(event: RecommendationAcceptedApplicationEvent): Promise<void> {
    const { tenantId, routeId, inputVersion, orderedStops } = event.payload;
    await this.applyRoutePlan.exec(
      new ApplyRoutePlanCommand(tenantId, routeId, inputVersion, orderedStops),
    );
  }
}
