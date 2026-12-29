import type { Meta, StoryObj } from "@storybook/react-vite";

import { createDatabase } from "@/mocks/database";
import { Card } from "@/shared/ui/card";

import {
  currentPlan,
  proposedPlan,
} from "../../../domain/route-plan/route-plan";
import { StopList } from "./stop-list";

const now = new Date("2026-12-27T14:00:00Z");
const { routes, recommendations } = createDatabase(now);
const stops = routes[0]!.stops;
const plan = proposedPlan(stops, recommendations[0]!.proposedRouteStops!);

const meta = {
  component: StopList,
  args: { now, plan },
  decorators: [
    (Story) => (
      <Card className="max-w-2xl">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<typeof StopList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Proposed: Story = {};

export const Current: Story = { args: { plan: currentPlan(stops) } };

export const LateArrival: Story = {
  args: {
    plan: plan.map((stop) => ({ ...stop, isLate: stop.position === 5 })),
  },
};
