import type { Meta, StoryObj } from "@storybook/react-vite";

import { pendingRecommendations } from "@/mocks/database";

import { AnalysisCard } from "./analysis-card";

const [recommendation] = pendingRecommendations();

const meta = {
  component: AnalysisCard,
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AnalysisCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completed: Story = {
  args: { analysis: recommendation?.analysis },
};

export const InProgress: Story = {};
