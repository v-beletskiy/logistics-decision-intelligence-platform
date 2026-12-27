export interface RecommendationFact {
  readonly metric: "TOTAL_DISTANCE" | "TOTAL_DURATION";
  readonly baselineValue: number;
  readonly recommendedValue: number;
  readonly unit: "KILOMETERS" | "SECONDS";
}

export interface RecommendationAnalysis {
  readonly summary: string;
  /** The model's rating of its own analysis, from 0 to 100. */
  readonly confidence: number;
  readonly findings: readonly {
    readonly category: "STRENGTH" | "RISK" | "ASSUMPTION";
    readonly title: string;
    readonly description: string;
  }[];
}

export interface PendingRecommendation {
  readonly id: string;
  /** The saving in weighted distance and time, from 0 to 100. */
  readonly score: number;
  readonly createdAt: string;
  readonly facts: readonly RecommendationFact[];
  readonly analysisStatus: "PENDING" | "COMPLETED";
  readonly analysis?: RecommendationAnalysis;
  readonly route: {
    readonly id: string;
    readonly reference: string;
    readonly originCity: string;
    readonly destinationCity: string;
    readonly stopCount: number;
    readonly startsAt: string;
  };
}
