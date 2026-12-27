import type { Meta, StoryObj } from "@storybook/react-vite";

import { pendingRecommendations } from "@/mocks/recommendations";
import { Card } from "@/shared/ui/card";
import { TestRouter } from "@/testing/test-router";

import { groupRecommendations } from "../../domain/group-recommendations/group-recommendations";
import { RecommendationTable } from "./recommendation-table";

const now = new Date("2026-12-27T14:00:00Z");
const groups = groupRecommendations(pendingRecommendations(now), now);

const meta = {
  component: RecommendationTable,
  args: { ...groups, now },
  decorators: [
    (Story) => (
      <TestRouter>
        <Card className="px-3">
          <Story />
        </Card>
      </TestRouter>
    ),
  ],
} satisfies Meta<typeof RecommendationTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NothingUrgent: Story = { args: { departingSoon: [] } };
