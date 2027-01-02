export class FailRecommendationAnalysisCommand {
  constructor(
    readonly tenantId: string,
    readonly recommendationId: string,
    readonly requestEventId: string,
  ) {}
}
