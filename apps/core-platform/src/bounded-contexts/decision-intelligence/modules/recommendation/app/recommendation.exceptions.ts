import {
  ApplicationConflictException,
  ApplicationInvariantViolationException,
} from "../../../../../shared/app/app.exceptions.js";

export class RecommendationProposalScheduleRequiredException extends ApplicationConflictException {
  constructor() {
    super(
      "Accepting this recommendation requires a fresh route proposal with a complete schedule.",
      "decision-intelligence.recommendation.proposal-schedule-required",
    );
  }
}

export class InvalidRecommendationOptimizationException extends ApplicationInvariantViolationException {
  constructor() {
    super(
      "The route recommendation must reference a completed optimization for the same route.",
    );
  }
}
