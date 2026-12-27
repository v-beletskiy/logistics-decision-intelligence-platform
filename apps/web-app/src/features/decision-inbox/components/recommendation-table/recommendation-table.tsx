import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import {
  formatChange,
  formatDateTime,
  formatDistance,
  formatDuration,
  formatRelativeTime,
} from "@/shared/lib/format/format";
import { Badge } from "@/shared/ui/badge/badge";

import type { GroupedRecommendations } from "../../domain/group-recommendations/group-recommendations";
import type { PendingRecommendation } from "../../domain/recommendation";
import { routeChange } from "../../domain/route-change";

interface RecommendationTableProps extends GroupedRecommendations {
  readonly now: Date;
}

export function RecommendationTable({
  departingSoon,
  departingLater,
  now,
}: RecommendationTableProps) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-4xl text-left">
        <caption className="sr-only">Route proposals to review</caption>
        <thead className="font-mono text-xs text-muted-foreground uppercase">
          <tr className="border-b [&>th]:px-3 [&>th]:pb-2 [&>th]:font-normal">
            <th scope="col">Route</th>
            <th scope="col">Departure</th>
            <th scope="col">Change</th>
            <th scope="col">
              <span className="flex items-center gap-1.5">
                <Sparkles aria-hidden className="size-3.5 text-ai" />
                AI analysis
              </span>
            </th>
            <th scope="col">AI confidence</th>
            <th scope="col">Proposed</th>
            <th>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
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
      </table>
    </div>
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
        <th scope="rowgroup" colSpan={7} className="px-3 pt-5 pb-2 font-normal">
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
  const distanceChange = routeChange(recommendation, "TOTAL_DISTANCE");

  return (
    <tr className="relative border-b last:border-b-0 hover:bg-accent [&>td]:px-3 [&>td]:py-2.5">
      <td>
        {/* The link covers the whole row. */}
        <Link
          to="/routes/$routeId"
          params={{ routeId: route.id }}
          className="flex items-center gap-1.5 font-medium outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
        >
          {route.originCity}
          <ArrowRight aria-label="to" className="size-3.5" />
          {route.destinationCity}
        </Link>
        <Detail>
          {route.reference} · {route.stopCount} stops
        </Detail>
      </td>
      <td>
        <p>{formatDateTime(startsAt, now)}</p>
        {isUrgent ? (
          <Badge variant="warning">{startsIn}</Badge>
        ) : (
          <Detail>{startsIn}</Detail>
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
          {formatChange(distanceChange, formatDistance)}
        </p>
        <Detail>
          {formatChange(
            routeChange(recommendation, "TOTAL_DURATION"),
            formatDuration,
          )}
        </Detail>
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
    </tr>
  );
}

function AnalysisCell({
  recommendation: { analysis },
}: {
  readonly recommendation: PendingRecommendation;
}) {
  if (!analysis) {
    return (
      <>
        <p>In progress</p>
        <Detail>You can already decide</Detail>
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
  recommendation: { analysis },
}: {
  readonly recommendation: PendingRecommendation;
}) {
  if (!analysis) return <Detail>Not rated yet</Detail>;
  const confidence = `${Math.round(analysis.confidence)}%`;
  return (
    <div className="flex items-center gap-3 tabular-nums">
      <div aria-hidden className="h-1 w-20 rounded-full bg-border">
        <div
          className="h-full rounded-full bg-success-foreground"
          style={{ width: confidence }}
        />
      </div>
      {confidence}
    </div>
  );
}

function Detail({ children }: { readonly children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}
