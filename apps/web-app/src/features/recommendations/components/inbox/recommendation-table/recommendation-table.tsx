import { Link } from "@tanstack/react-router";
import { ChevronRight, Sparkles } from "lucide-react";

import { formatRouteMetricChange } from "@/shared/domain/recommendation/format-route-metric/format-route-metric";
import {
  type PendingRecommendation,
  routeMetricChange,
} from "@/shared/domain/recommendation/recommendation";
import { RoutePath } from "@/shared/domain/route/components/route-path";
import { formatDateTime, formatRelativeTime } from "@/shared/lib/format/format";
import { Badge } from "@/shared/ui/badge/badge";
import {
  CellDetail,
  rowLinkClassName,
  Table,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

import { ConfidenceMeter } from "../../confidence-meter";
import type { GroupedRecommendations } from "../../../domain/group-recommendations/group-recommendations";

interface RecommendationTableProps extends GroupedRecommendations {
  readonly now: Date;
}

export function RecommendationTable({
  departingSoon,
  departingLater,
  now,
}: RecommendationTableProps) {
  return (
    <Table caption="Route proposals to review">
      <TableHeader>
        <th scope="col" className="w-[23%]">
          Route
        </th>
        <th scope="col" className="w-[16%]">
          Departure
        </th>
        <th scope="col" className="w-[13%]">
          Change
        </th>
        <th scope="col" className="w-[16%]">
          <span className="flex items-center gap-1.5">
            <Sparkles aria-hidden className="size-3.5 text-ai" />
            AI analysis
          </span>
        </th>
        <th scope="col" className="w-[14%]">
          AI confidence
        </th>
        <th scope="col">Proposed</th>
        <th className="w-10">
          <span className="sr-only">Open</span>
        </th>
      </TableHeader>
      <RecommendationGroup
        title="Departing soon"
        hint="Within 24 hours, so decide these first"
        recommendations={departingSoon}
        now={now}
        isUrgent
      />
      <RecommendationGroup
        title="Departing later"
        hint="Biggest saving first"
        recommendations={departingLater}
        now={now}
      />
    </Table>
  );
}

interface RecommendationGroupProps {
  readonly title: string;
  readonly hint: string;
  readonly recommendations: readonly PendingRecommendation[];
  readonly now: Date;
  readonly isUrgent?: boolean;
}

function RecommendationGroup({
  title,
  hint,
  recommendations,
  now,
  isUrgent = false,
}: RecommendationGroupProps) {
  if (recommendations.length === 0) return null;
  return (
    <tbody>
      <tr>
        <th
          scope="rowgroup"
          colSpan={7}
          className="px-6 pt-6 pb-2.5 font-normal"
        >
          <span className="mr-3 font-mono text-xs uppercase">
            {title} · {recommendations.length}
          </span>
          <span className="text-xs text-muted-foreground">{hint}</span>
        </th>
      </tr>
      {recommendations.map((recommendation) => (
        <RecommendationRow
          key={recommendation.id}
          recommendation={recommendation}
          now={now}
          isUrgent={isUrgent}
        />
      ))}
    </tbody>
  );
}

interface RecommendationRowProps {
  readonly recommendation: PendingRecommendation;
  readonly now: Date;
  readonly isUrgent: boolean;
}

function RecommendationRow({
  recommendation,
  now,
  isUrgent,
}: RecommendationRowProps) {
  const { route } = recommendation;
  const startsAt = new Date(route.startsAt);
  const startsIn = formatRelativeTime(startsAt, now);
  const distanceChange = routeMetricChange(recommendation, "TOTAL_DISTANCE");

  return (
    <TableRow>
      <td>
        {/* The link covers the whole row. */}
        <Link
          to="/routes/$routeId"
          params={{ routeId: route.id }}
          state={{ origin: { label: "Decision inbox", to: "/" } }}
          className={rowLinkClassName}
        >
          <RoutePath from={route.originCity} to={route.destinationCity} />
        </Link>
        <CellDetail>
          {route.reference} · {route.stopCount} stops
        </CellDetail>
      </td>
      <td>
        <p>{formatDateTime(startsAt, now)}</p>
        {isUrgent ? (
          <Badge variant="warning">{startsIn}</Badge>
        ) : (
          <CellDetail>{startsIn}</CellDetail>
        )}
      </td>
      <td className="tabular-nums">
        <p
          className={
            distanceChange < 0
              ? "font-medium text-success-foreground"
              : "font-medium"
          }
        >
          {formatRouteMetricChange("TOTAL_DISTANCE", distanceChange)}
        </p>
        <CellDetail>
          {formatRouteMetricChange(
            "TOTAL_DURATION",
            routeMetricChange(recommendation, "TOTAL_DURATION"),
          )}
        </CellDetail>
      </td>
      <td>
        <AnalysisCell recommendation={recommendation} />
      </td>
      <td>
        <ConfidenceCell recommendation={recommendation} />
      </td>
      <td className="text-muted-foreground">
        {formatRelativeTime(new Date(recommendation.createdAt), now)}
      </td>
      <td>
        <ChevronRight
          aria-hidden
          className="ml-auto size-4 text-muted-foreground"
        />
      </td>
    </TableRow>
  );
}

function AnalysisCell({
  recommendation: { analysis, analysisStatus },
}: {
  readonly recommendation: PendingRecommendation;
}) {
  if (!analysis) {
    const hasFailed = analysisStatus === "FAILED";
    return (
      <>
        <p>{hasFailed ? "Not available" : "In progress"}</p>
        <CellDetail>
          {hasFailed ? "You can still decide" : "You can already decide"}
        </CellDetail>
      </>
    );
  }
  const risks = analysis.findings.filter(({ category }) => category === "RISK");
  return (
    <p>
      {risks.length === 0
        ? "No risks found"
        : `${risks.length} ${risks.length === 1 ? "risk" : "risks"} to check`}
    </p>
  );
}

function ConfidenceCell({
  recommendation: { analysis, analysisStatus },
}: {
  readonly recommendation: PendingRecommendation;
}) {
  if (!analysis) {
    return (
      <CellDetail>
        {analysisStatus === "FAILED" ? "Not rated" : "Not rated yet"}
      </CellDetail>
    );
  }
  return <ConfidenceMeter confidence={analysis.confidence} />;
}
