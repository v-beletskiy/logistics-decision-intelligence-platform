import type { ReactNode } from "react";

import { formatRouteMetricChange } from "@/shared/domain/recommendation/format-route-metric/format-route-metric";
import {
  type RouteMetric,
  routeMetricChange,
} from "@/shared/domain/recommendation/recommendation";
import { Card } from "@/shared/ui/card";

import type { GroupedRecommendations } from "../../domain/group-recommendations/group-recommendations";

interface InboxOverviewProps extends GroupedRecommendations {
  /** Proposals on every page. The groups hold only those of this page. */
  readonly totalItems: number;
}

export function InboxOverview({
  departingSoon,
  departingLater,
  totalItems,
}: InboxOverviewProps) {
  const recommendations = [...departingSoon, ...departingLater];
  const hasMorePages = recommendations.length < totalItems;
  const totalChange = (metric: RouteMetric) =>
    recommendations.reduce(
      (sum, item) => sum + routeMetricChange(item, metric),
      0,
    );

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <OverviewLabel>Waiting for you</OverviewLabel>
        <OverviewFigure>
          {totalItems} {totalItems === 1 ? "proposal" : "proposals"}
          {hasMorePages && `, ${recommendations.length} on this page`}
        </OverviewFigure>
        <div aria-hidden className="mt-4 flex h-6 gap-1">
          {recommendations.map(({ id }, index) => (
            <div
              key={id}
              className={`flex-1 rounded-sm ${
                index < departingSoon.length ? "bg-warning" : "bg-border"
              }`}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          <LegendItem color="bg-warning">
            {departingSoon.length} departing within 24 hours
          </LegendItem>
          <LegendItem color="bg-border">
            {departingLater.length} departing later
          </LegendItem>
        </div>
      </Card>
      <Card>
        <OverviewLabel>
          {hasMorePages ? "If you accept this page" : "If you accept all"}
        </OverviewLabel>
        <OverviewFigure>
          {formatRouteMetricChange(
            "TOTAL_DISTANCE",
            totalChange("TOTAL_DISTANCE"),
          )}
        </OverviewFigure>
        <p className="mt-4 text-xl font-medium tracking-tight">
          {formatRouteMetricChange(
            "TOTAL_DURATION",
            totalChange("TOTAL_DURATION"),
          )}
        </p>
        <p className="text-muted-foreground">Driving distance and time</p>
      </Card>
    </div>
  );
}

function OverviewLabel({ children }: { readonly children: string }) {
  return (
    <h2 className="font-mono text-xs text-muted-foreground uppercase">
      {children}
    </h2>
  );
}

function OverviewFigure({ children }: { readonly children: ReactNode }) {
  return <p className="text-xl font-medium tracking-tight">{children}</p>;
}

function LegendItem({
  color,
  children,
}: {
  readonly color: string;
  readonly children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={`size-2.5 rounded-[3px] ${color}`} />
      <span>{children}</span>
    </span>
  );
}
