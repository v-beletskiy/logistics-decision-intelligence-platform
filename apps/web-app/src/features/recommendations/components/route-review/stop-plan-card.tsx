import { useMemo, useState } from "react";

import type { Recommendation } from "@/shared/domain/recommendation/recommendation";
import type { RouteStop } from "@/shared/domain/route/route";
import { Card } from "@/shared/ui/card";
import { FilterTabs } from "@/shared/ui/filter-tabs/filter-tabs";

import {
  currentPlan,
  type PlannedStop,
  proposedPlan,
} from "../../domain/route-plan/route-plan";
import { RouteMap } from "./route-map";
import { StopList } from "./stop-list/stop-list";

const NO_STOPS: readonly PlannedStop[] = [];

interface StopPlanCardProps {
  readonly stops: readonly RouteStop[];
  readonly proposal?: Recommendation;
  readonly now: Date;
}

/** Shows the stops on a map and in a list, in the current or proposed order. */
export function StopPlanCard({ stops, proposal, now }: StopPlanCardProps) {
  const [view, setView] = useState<"proposed" | "current">("proposed");
  const plans = useMemo(() => {
    const current = currentPlan(stops);
    const proposed =
      proposal?.proposedRouteStops &&
      proposedPlan(stops, proposal.proposedRouteStops);
    return { current, proposed: proposed ?? current };
  }, [stops, proposal]);
  const shownView = proposal ? view : "current";
  const otherView = shownView === "current" ? "proposed" : "current";

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium">{stops.length} stops</h2>
        {proposal && (
          <FilterTabs
            label="Stop order"
            options={[
              { value: "proposed", label: "Proposed order" },
              { value: "current", label: "Current order" },
            ]}
            value={view}
            onChange={setView}
          />
        )}
      </div>
      <RouteMap
        stops={plans[shownView]}
        otherStops={proposal ? plans[otherView] : NO_STOPS}
      />
      <p className="text-xs text-muted-foreground">
        Lines show the stop order, not the exact roads.
        {proposal && ` The dashed line is the ${otherView} order.`}
      </p>
      <StopList plan={plans[shownView]} now={now} />
    </Card>
  );
}
