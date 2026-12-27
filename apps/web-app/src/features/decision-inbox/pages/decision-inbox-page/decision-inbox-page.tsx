import { useQuery } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";

import { Button } from "@/shared/ui/button/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";

import { InboxOverview } from "../../components/inbox-overview";
import { RecommendationTable } from "../../components/recommendation-table/recommendation-table";
import { groupRecommendations } from "../../domain/group-recommendations/group-recommendations";
import { pendingRecommendationsQuery } from "../../queries/pending-recommendations";

export function DecisionInboxPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="text-2xl font-medium tracking-tight">Decision inbox</h1>
        <p className="text-muted-foreground">
          Better stop orders for your planned routes. You decide on each one.
        </p>
      </header>
      <InboxContent />
    </div>
  );
}

function InboxContent() {
  const { data, dataUpdatedAt, error, isFetching, refetch } = useQuery(
    pendingRecommendationsQuery,
  );

  if (!data) {
    if (!error) return <InboxSkeleton />;
    return (
      <Card role="alert">
        <StateMessage
          icon={<CircleAlert className="size-5" />}
          title="Proposals could not be loaded"
          description={error.message}
          action={
            <Button
              variant="secondary"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          }
        />
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card>
        <StateMessage
          icon={<CircleCheck className="size-5" />}
          title="You're all caught up"
          description="New proposals appear here when a better route is found."
        />
      </Card>
    );
  }

  const now = new Date(dataUpdatedAt);
  const groups = groupRecommendations(data, now);
  return (
    <>
      {error && (
        <p role="status" className="text-destructive">
          The latest update failed, so this list may be out of date.
        </p>
      )}
      <InboxOverview {...groups} />
      <Card className="px-3">
        <RecommendationTable {...groups} now={now} />
      </Card>
    </>
  );
}

function InboxSkeleton() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Loading proposals</span>
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-40 rounded-xl lg:col-span-2" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
