/** Types generated for queries found in "src/bounded-contexts/decision-intelligence/modules/recommendation/infra/persistence/repository/queries/recommendation.add-route-plan-stops.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type DateOrString = Date | string;

/** 'AddRecommendationRoutePlanStops' parameters type */
export interface IAddRecommendationRoutePlanStopsParams {
  rows: readonly ({
    tenantId: string,
    recommendationId: string,
    routeStopId: string,
    sequence: number,
    plannedArrivalAt: DateOrString | null | void,
    plannedDepartureAt: DateOrString | null | void,
    serviceDurationSeconds: number | null | void
  })[];
}

/** 'AddRecommendationRoutePlanStops' return type */
export type IAddRecommendationRoutePlanStopsResult = void;

/** 'AddRecommendationRoutePlanStops' query type */
export interface IAddRecommendationRoutePlanStopsQuery {
  params: IAddRecommendationRoutePlanStopsParams;
  result: IAddRecommendationRoutePlanStopsResult;
}

const addRecommendationRoutePlanStopsIR: any = {"usedParamSet":{"rows":true},"params":[{"name":"rows","required":false,"transform":{"type":"pick_array_spread","keys":[{"name":"tenantId","required":true},{"name":"recommendationId","required":true},{"name":"routeStopId","required":true},{"name":"sequence","required":true},{"name":"plannedArrivalAt","required":false},{"name":"plannedDepartureAt","required":false},{"name":"serviceDurationSeconds","required":false}]},"locs":[{"a":213,"b":217}]}],"statement":"INSERT INTO decision_intelligence.recommendation_route_plan_stops (\n  tenant_id,\n  recommendation_id,\n  route_stop_id,\n  sequence,\n  planned_arrival_at,\n  planned_departure_at,\n  service_duration_seconds\n)\nVALUES :rows\nON CONFLICT (tenant_id, recommendation_id, route_stop_id) DO NOTHING"};

/**
 * Query generated from SQL:
 * ```
 * INSERT INTO decision_intelligence.recommendation_route_plan_stops (
 *   tenant_id,
 *   recommendation_id,
 *   route_stop_id,
 *   sequence,
 *   planned_arrival_at,
 *   planned_departure_at,
 *   service_duration_seconds
 * )
 * VALUES :rows
 * ON CONFLICT (tenant_id, recommendation_id, route_stop_id) DO NOTHING
 * ```
 */
export const addRecommendationRoutePlanStops = new PreparedQuery<IAddRecommendationRoutePlanStopsParams,IAddRecommendationRoutePlanStopsResult>(addRecommendationRoutePlanStopsIR);
