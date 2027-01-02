import { useQuery } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";

import { pendingRecommendationsQuery } from "@/shared/domain/recommendation/recommendation-queries";
import { Page } from "@/shared/layout/page";
import { PageHeader } from "@/shared/layout/page-header";
import { Card } from "@/shared/ui/card";
import { LoadFailed } from "@/shared/ui/load-failed";
import { Pagination } from "@/shared/ui/pagination/pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { StateMessage } from "@/shared/ui/state-message/state-message";
import { TableCard } from "@/shared/ui/table";

import { InboxOverview } from "../../components/inbox/inbox-overview";
import { RecommendationTable } from "../../components/inbox/recommendation-table/recommendation-table";
import { groupRecommendations } from "../../domain/group-recommendations/group-recommendations";

interface DecisionInboxPageProps {
  readonly page: number;
  readonly onPageChange: (page: number) => void;
}

export function DecisionInboxPage(props: DecisionInboxPageProps) {
  return (
    <Page>
      <PageHeader
        title="Decision inbox"
        description="Better stop orders for your planned routes. You decide on each one."
      />
      <InboxContent {...props} />
    </Page>
  );
}

function InboxContent({ page, onPageChange }: DecisionInboxPageProps) {
  const { data, dataUpdatedAt, error, isFetching, refetch } = useQuery(
    pendingRecommendationsQuery({ page }),
  );

  if (!data) {
    if (!error) return <InboxSkeleton />;
    return (
      <LoadFailed
        title="Proposals could not be loaded"
        error={error}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  if (data.totalItems === 0) {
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
  const groups = groupRecommendations(data.items, now);
  return (
    <>
      {error && (
        <p role="status" className="text-destructive">
          The latest update failed, so this list may be out of date.
        </p>
      )}
      <InboxOverview {...groups} totalItems={data.totalItems} />
      <TableCard>
        <RecommendationTable {...groups} now={now} />
      </TableCard>
      <Pagination
        label="Pages of proposals"
        page={page}
        totalPages={data.totalPages}
        onChange={onPageChange}
      />
    </>
  );
}

function InboxSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading proposals</span>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-40 rounded-xl lg:col-span-2" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
