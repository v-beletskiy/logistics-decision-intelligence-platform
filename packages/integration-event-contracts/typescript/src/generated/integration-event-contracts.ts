/* This file is generated from JSON Schema. Do not edit it manually. */
import { defineContract } from "../contract.js";

import recommendationAnalysisCompletedV1Schema from "../../../schemas/ai-platform/recommendation-analysis/completed/v1.schema.json" with { type: "json" };
import type { RecommendationAnalysisCompletedV1Payload } from "./ai-platform/recommendation-analysis/completed/v1.js";
export type { RecommendationAnalysisCompletedV1Payload } from "./ai-platform/recommendation-analysis/completed/v1.js";

export const recommendationAnalysisCompletedV1 = defineContract<RecommendationAnalysisCompletedV1Payload>()(
  "recommendation-analysis.completed.v1",
  recommendationAnalysisCompletedV1Schema,
);

import recommendationAnalysisCompletedV2Schema from "../../../schemas/ai-platform/recommendation-analysis/completed/v2.schema.json" with { type: "json" };
import type { RecommendationAnalysisCompletedV2Payload } from "./ai-platform/recommendation-analysis/completed/v2.js";
export type { RecommendationAnalysisCompletedV2Payload } from "./ai-platform/recommendation-analysis/completed/v2.js";

export const recommendationAnalysisCompletedV2 = defineContract<RecommendationAnalysisCompletedV2Payload>()(
  "recommendation-analysis.completed.v2",
  recommendationAnalysisCompletedV2Schema,
);

import recommendationAnalysisFailedV1Schema from "../../../schemas/ai-platform/recommendation-analysis/failed/v1.schema.json" with { type: "json" };
import type { RecommendationAnalysisFailedV1Payload } from "./ai-platform/recommendation-analysis/failed/v1.js";
export type { RecommendationAnalysisFailedV1Payload } from "./ai-platform/recommendation-analysis/failed/v1.js";

export const recommendationAnalysisFailedV1 = defineContract<RecommendationAnalysisFailedV1Payload>()(
  "recommendation-analysis.failed.v1",
  recommendationAnalysisFailedV1Schema,
);

import optimizationJobEnqueuedV1Schema from "../../../schemas/core-platform/decision-intelligence/optimization-job-enqueued/v1.schema.json" with { type: "json" };
import type { OptimizationJobEnqueuedV1Payload } from "./core-platform/decision-intelligence/optimization-job-enqueued/v1.js";
export type { OptimizationJobEnqueuedV1Payload } from "./core-platform/decision-intelligence/optimization-job-enqueued/v1.js";

export const optimizationJobEnqueuedV1 = defineContract<OptimizationJobEnqueuedV1Payload>()(
  "decision-intelligence.optimization-job-enqueued.v1",
  optimizationJobEnqueuedV1Schema,
);

import recommendationAnalysisRequestedV1Schema from "../../../schemas/core-platform/decision-intelligence/recommendation-analysis-requested/v1.schema.json" with { type: "json" };
import type { RecommendationAnalysisRequestedV1Payload } from "./core-platform/decision-intelligence/recommendation-analysis-requested/v1.js";
export type { RecommendationAnalysisRequestedV1Payload } from "./core-platform/decision-intelligence/recommendation-analysis-requested/v1.js";

export const recommendationAnalysisRequestedV1 = defineContract<RecommendationAnalysisRequestedV1Payload>()(
  "decision-intelligence.recommendation-analysis-requested.v1",
  recommendationAnalysisRequestedV1Schema,
);
