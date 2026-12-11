import type { OptimizationStop } from "../../domain/optimization-stop.js";
import type { CostMatrix } from "../../domain/cost-matrix.js";
import type { RouteMetrics } from "../../domain/route-metrics.js";

export interface RouteOptimizationProblem {
  /** A fixed stop anchoring the route; it is never submitted as a VROOM job. */
  readonly fixedOrigin: OptimizationStop;
  readonly stops: readonly OptimizationStop[];
  readonly matrix: CostMatrix;
}

export interface ScheduledOptimizationStop {
  /** Index into `[fixedOrigin, ...stops]`. */
  readonly stopIndex: number;
  readonly plannedArrivalAt: Date;
  readonly plannedDepartureAt: Date;
  readonly serviceDurationSeconds: number;
}

/** Neutral solver output, free of recommendation semantics. */
export interface RouteOptimizationSolution {
  readonly orderedStops: readonly ScheduledOptimizationStop[];
  readonly metrics: RouteMetrics;
}

/** Optimizes a route problem with an external solver. */
export abstract class RouteOptimizer {
  abstract optimize(
    problem: RouteOptimizationProblem,
  ): Promise<RouteOptimizationSolution>;
}
