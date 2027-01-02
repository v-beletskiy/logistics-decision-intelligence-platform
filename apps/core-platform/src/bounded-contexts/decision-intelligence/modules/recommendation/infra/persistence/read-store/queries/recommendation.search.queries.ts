/** Types generated for queries found in "src/bounded-contexts/decision-intelligence/modules/recommendation/infra/persistence/read-store/queries/recommendation.search.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type NumberOrString = number | string;

export type stringArray = (string)[];

/** 'SearchRecommendationsPage' parameters type */
export interface ISearchRecommendationsPageParams {
  limit: NumberOrString;
  offset: NumberOrString;
  routeIds?: stringArray | null | void;
  statuses?: stringArray | null | void;
  tenantId: string;
}

/** 'SearchRecommendationsPage' return type */
export interface ISearchRecommendationsPageResult {
  analysis_status: string;
  confidence: number | null;
  created_at: Date;
  facts: Json | null;
  findings: Json | null;
  id: string | null;
  optimization_id: string;
  proposed_route_stops: Json | null;
  route_id: string;
  score: number;
  status: string;
  summary: string | null;
  totalItems: number;
  type: string;
}

/** 'SearchRecommendationsPage' query type */
export interface ISearchRecommendationsPageQuery {
  params: ISearchRecommendationsPageParams;
  result: ISearchRecommendationsPageResult;
}

const searchRecommendationsPageIR: any = {"usedParamSet":{"tenantId":true,"statuses":true,"routeIds":true,"offset":true,"limit":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":117,"b":126}]},{"name":"statuses","required":false,"transform":{"type":"scalar"},"locs":[{"a":137,"b":145},{"a":181,"b":189}]},{"name":"routeIds","required":false,"transform":{"type":"scalar"},"locs":[{"a":210,"b":218},{"a":256,"b":264}]},{"name":"offset","required":true,"transform":{"type":"scalar"},"locs":[{"a":392,"b":399}]},{"name":"limit","required":true,"transform":{"type":"scalar"},"locs":[{"a":409,"b":415}]}],"statement":"WITH filtered_recommendations AS (\n  SELECT r.*\n  FROM decision_intelligence.recommendations r\n  WHERE r.tenant_id = :tenantId!\n    AND (:statuses::text[] IS NULL OR r.status = ANY(:statuses::text[]))\n    AND (:routeIds::uuid[] IS NULL OR r.route_id = ANY(:routeIds::uuid[]))\n),\nrecommendation_page AS (\n  SELECT *\n  FROM filtered_recommendations\n  ORDER BY created_at DESC, id DESC\n  OFFSET :offset!\n  LIMIT :limit!\n)\nSELECT\n  r.id AS \"id?\",\n  r.route_id,\n  r.optimization_id,\n  r.type,\n  r.status,\n  r.score,\n  r.analysis_status,\n  r.summary,\n  r.confidence,\n  r.created_at,\n  COALESCE(facts.items, '[]'::jsonb) AS facts,\n  COALESCE(findings.items, '[]'::jsonb) AS findings,\n  COALESCE(route_plan_stops.items, '[]'::jsonb) AS proposed_route_stops,\n  total.total_items AS \"totalItems!\"\nFROM (SELECT count(*)::integer AS total_items FROM filtered_recommendations) total\nLEFT JOIN recommendation_page r ON true\nLEFT JOIN LATERAL (\n  SELECT jsonb_agg(\n    jsonb_build_object(\n      'metric', f.metric,\n      'baselineValue', f.baseline_value,\n      'recommendedValue', f.recommended_value,\n      'unit', f.unit,\n      'improvement', f.improvement\n    )\n    ORDER BY f.id\n  ) AS items\n  FROM decision_intelligence.recommendation_facts f\n  WHERE f.tenant_id = r.tenant_id\n    AND f.recommendation_id = r.id\n) facts ON true\nLEFT JOIN LATERAL (\n  SELECT jsonb_agg(\n    jsonb_build_object(\n      'category', g.category,\n      'title', g.title,\n      'description', g.description\n    )\n    ORDER BY g.id\n  ) AS items\n  FROM decision_intelligence.recommendation_findings g\n  WHERE g.tenant_id = r.tenant_id\n    AND g.recommendation_id = r.id\n) findings ON true\nLEFT JOIN LATERAL (\n  SELECT jsonb_agg(\n    jsonb_build_object(\n      'routeStopId', p.route_stop_id,\n      'plannedArrivalAt', p.planned_arrival_at,\n      'plannedDepartureAt', p.planned_departure_at,\n      'serviceDurationSeconds', p.service_duration_seconds\n    ) ORDER BY p.sequence\n  ) AS items\n  FROM decision_intelligence.recommendation_route_plan_stops p\n  WHERE p.tenant_id = r.tenant_id\n    AND p.recommendation_id = r.id\n) route_plan_stops ON true\nORDER BY r.created_at DESC, r.id DESC"};

/**
 * Query generated from SQL:
 * ```
 * WITH filtered_recommendations AS (
 *   SELECT r.*
 *   FROM decision_intelligence.recommendations r
 *   WHERE r.tenant_id = :tenantId!
 *     AND (:statuses::text[] IS NULL OR r.status = ANY(:statuses::text[]))
 *     AND (:routeIds::uuid[] IS NULL OR r.route_id = ANY(:routeIds::uuid[]))
 * ),
 * recommendation_page AS (
 *   SELECT *
 *   FROM filtered_recommendations
 *   ORDER BY created_at DESC, id DESC
 *   OFFSET :offset!
 *   LIMIT :limit!
 * )
 * SELECT
 *   r.id AS "id?",
 *   r.route_id,
 *   r.optimization_id,
 *   r.type,
 *   r.status,
 *   r.score,
 *   r.analysis_status,
 *   r.summary,
 *   r.confidence,
 *   r.created_at,
 *   COALESCE(facts.items, '[]'::jsonb) AS facts,
 *   COALESCE(findings.items, '[]'::jsonb) AS findings,
 *   COALESCE(route_plan_stops.items, '[]'::jsonb) AS proposed_route_stops,
 *   total.total_items AS "totalItems!"
 * FROM (SELECT count(*)::integer AS total_items FROM filtered_recommendations) total
 * LEFT JOIN recommendation_page r ON true
 * LEFT JOIN LATERAL (
 *   SELECT jsonb_agg(
 *     jsonb_build_object(
 *       'metric', f.metric,
 *       'baselineValue', f.baseline_value,
 *       'recommendedValue', f.recommended_value,
 *       'unit', f.unit,
 *       'improvement', f.improvement
 *     )
 *     ORDER BY f.id
 *   ) AS items
 *   FROM decision_intelligence.recommendation_facts f
 *   WHERE f.tenant_id = r.tenant_id
 *     AND f.recommendation_id = r.id
 * ) facts ON true
 * LEFT JOIN LATERAL (
 *   SELECT jsonb_agg(
 *     jsonb_build_object(
 *       'category', g.category,
 *       'title', g.title,
 *       'description', g.description
 *     )
 *     ORDER BY g.id
 *   ) AS items
 *   FROM decision_intelligence.recommendation_findings g
 *   WHERE g.tenant_id = r.tenant_id
 *     AND g.recommendation_id = r.id
 * ) findings ON true
 * LEFT JOIN LATERAL (
 *   SELECT jsonb_agg(
 *     jsonb_build_object(
 *       'routeStopId', p.route_stop_id,
 *       'plannedArrivalAt', p.planned_arrival_at,
 *       'plannedDepartureAt', p.planned_departure_at,
 *       'serviceDurationSeconds', p.service_duration_seconds
 *     ) ORDER BY p.sequence
 *   ) AS items
 *   FROM decision_intelligence.recommendation_route_plan_stops p
 *   WHERE p.tenant_id = r.tenant_id
 *     AND p.recommendation_id = r.id
 * ) route_plan_stops ON true
 * ORDER BY r.created_at DESC, r.id DESC
 * ```
 */
export const searchRecommendationsPage = new PreparedQuery<ISearchRecommendationsPageParams,ISearchRecommendationsPageResult>(searchRecommendationsPageIR);
