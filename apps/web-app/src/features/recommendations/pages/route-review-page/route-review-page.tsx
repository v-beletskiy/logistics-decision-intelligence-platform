import { useQuery } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";

import type { Recommendation } from "@/shared/domain/recommendation/recommendation";
import { routeProposalsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { RoutePath } from "@/shared/domain/route/components/route-path";
import { RouteStatusBadge } from "@/shared/domain/route/components/route-status-badge";
import type { RouteDetails } from "@/shared/domain/route/route";
import { routeQuery } from "@/shared/domain/route/route-queries";
import { BackLink } from "@/shared/layout/back-link";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { formatDateTime } from "@/shared/lib/format/format";
import { Card } from "@/shared/ui/card";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";

import { useDecideProposal } from "../../api/use-decide-proposal";
import { AnalysisCard } from "../../components/route-review/analysis-card/analysis-card";
import { DecisionMessage } from "../../components/route-review/decision-message";
import { ProposalCard } from "../../components/route-review/proposal-card";
import { StopPlanCard } from "../../components/route-review/stop-plan-card";
import { findProposal } from "../../domain/route-plan/route-plan";

export function RouteReviewPage({ routeId }: { readonly routeId: string }) {
  const route = useQuery(routeQuery(routeId));
  const proposals = useQuery(routeProposalsQuery(routeId));
  const failed = [route, proposals].find(({ data, error }) =>
    Boolean(error && !data),
  );

  return (
    <Page>
      <BackLink fallback={{ label: "Routes", to: "/routes" }} />
      {route.data && proposals.data && (
        <RouteReview
          key={routeId}
          route={route.data}
          proposals={proposals.data.items}
          now={new Date(route.dataUpdatedAt)}
        />
      )}
      {failed?.error && (
        <LoadFailed
          title="The route could not be loaded"
          error={failed.error}
          isRetrying={failed.isFetching}
          onRetry={() => void failed.refetch()}
        />
      )}
      {!failed && (route.isPending || proposals.isPending) && (
        <RouteReviewSkeleton />
      )}
    </Page>
  );
}

interface RouteReviewProps {
  readonly route: RouteDetails;
  readonly proposals: readonly Recommendation[];
  readonly now: Date;
}

function RouteReview({ route, proposals, now }: RouteReviewProps) {
  // Kept here because the card disappears once its proposal is decided.
  const decide = useDecideProposal();
  const { reference, status, stops, assignment } = route;
  const proposal = findProposal(proposals);
  const isDecidingProposal =
    proposal !== undefined &&
    decide.variables?.recommendationId === proposal.id;
  const [origin] = stops;
  const destination = stops.at(-1);
  if (!origin || !destination) return null;

  return (
    <>
      <PageHeader
        title={
          <RoutePath from={origin.address.city} to={destination.address.city} />
        }
        description={[
          reference,
          `starts ${formatDateTime(new Date(origin.plannedArrivalAt), now, { midSentence: true })}`,
          assignment?.vehicleRegistrationNumber ?? "No vehicle yet",
          assignment?.driverName ?? "No driver yet",
        ].join(" · ")}
        actions={<RouteStatusBadge status={status} />}
      />
      {decide.isSuccess && !proposal && (
        <DecisionMessage decision={decide.variables.decision} />
      )}
      {decide.isError && !isDecidingProposal && (
        <p role="alert" className="text-destructive">
          That proposal is no longer open, so your decision was not saved. The
          route may have changed.
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <aside
          aria-label="Proposal"
          className="space-y-6 lg:col-start-3 lg:row-start-1"
        >
          {proposal ? (
            <>
              <ProposalCard
                key={proposal.id}
                proposal={proposal}
                pendingDecision={
                  isDecidingProposal && decide.isPending
                    ? decide.variables.decision
                    : undefined
                }
                error={isDecidingProposal ? decide.error : undefined}
                onDecide={(decision) =>
                  decide.mutate({ recommendationId: proposal.id, decision })
                }
              />
              <AnalysisCard proposal={proposal} />
            </>
          ) : (
            <Card>
              <StateMessage
                icon={<CircleCheck className="size-5" />}
                title="No proposal to review"
                description="It appears here if a better stop order is found."
              />
            </Card>
          )}
        </aside>
        <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1">
          <StopPlanCard stops={stops} proposal={proposal} now={now} />
        </div>
      </div>
    </>
  );
}

function RouteReviewSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading route</span>
      <Skeleton className="h-12 w-72" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-150 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
