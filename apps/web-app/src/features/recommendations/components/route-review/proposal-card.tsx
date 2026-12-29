import { ApiError } from "@/shared/api/api-client/api-client";
import {
  formatRouteMetric,
  formatRouteMetricChange,
} from "@/shared/domain/recommendation/format-route-metric/format-route-metric";
import {
  type Recommendation,
  type RouteMetric,
  routeMetricChange,
} from "@/shared/domain/recommendation/recommendation";
import { Button } from "@/shared/ui/button/button";
import { Card } from "@/shared/ui/card";

import type { ProposalDecision } from "../../api/use-decide-proposal";

const ROUTE_CHANGED = "operational-workspace.route.planning-input-changed";

interface ProposalCardProps {
  readonly proposal: Recommendation;
  /** The decision that is being saved. */
  readonly pendingDecision?: ProposalDecision;
  readonly error?: Error | null;
  readonly onDecide: (decision: ProposalDecision) => void;
}

export function ProposalCard({
  proposal,
  pendingDecision,
  error,
  onDecide,
}: ProposalCardProps) {
  const isPending = pendingDecision !== undefined;

  return (
    <Card>
      <h2 className="font-mono text-xs text-muted-foreground uppercase">
        Proposed change
      </h2>
      <dl className="mt-1 space-y-3">
        <Comparison
          label="Distance"
          proposal={proposal}
          metric="TOTAL_DISTANCE"
        />
        <Comparison
          label="Driving time"
          proposal={proposal}
          metric="TOTAL_DURATION"
        />
      </dl>
      <div className="mt-5 flex gap-2">
        <Button
          className="flex-1"
          disabled={isPending}
          onClick={() => onDecide("acceptance")}
        >
          {pendingDecision === "acceptance" ? "Accepting…" : "Accept"}
        </Button>
        <Button
          className="flex-1"
          variant="secondary"
          disabled={isPending}
          onClick={() => onDecide("rejection")}
        >
          {pendingDecision === "rejection" ? "Rejecting…" : "Reject"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-destructive">
          {explain(error)}
        </p>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Accepting changes the stop order and arrival times.
        </p>
      )}
    </Card>
  );
}

interface ComparisonProps {
  readonly label: string;
  readonly proposal: Recommendation;
  readonly metric: RouteMetric;
}

function Comparison({ label, proposal, metric }: ComparisonProps) {
  const fact = proposal.facts.find((candidate) => candidate.metric === metric);
  if (!fact) return null;
  const change = routeMetricChange(proposal, metric);
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <p
          className={`text-xl font-medium tracking-tight ${change < 0 ? "text-success-foreground" : ""}`}
        >
          {formatRouteMetricChange(metric, change)}
        </p>
        <p className="text-muted-foreground">
          {label}: {formatRouteMetric(metric, fact.baselineValue)} now,{" "}
          {formatRouteMetric(metric, fact.recommendedValue)} proposed
        </p>
      </dd>
    </div>
  );
}

function explain(error: Error): string {
  return error instanceof ApiError && error.code === ROUTE_CHANGED
    ? "The route changed after this proposal was made, so it can no longer be accepted. Reject it to clear it from your inbox."
    : `Your decision was not saved. ${error.message}`;
}
