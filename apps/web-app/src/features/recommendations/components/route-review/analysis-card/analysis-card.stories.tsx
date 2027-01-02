import type { Meta, StoryObj } from "@storybook/react-vite";

import { pendingRecommendations } from "@/mocks/database";

import { AnalysisCard } from "./analysis-card";

const [recommendation] = pendingRecommendations();

const meta = {
  component: AnalysisCard,
  args: { proposal: recommendation! },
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

export const Completed: Story = {};

export const InProgress: Story = {
  args: { proposal: { analysisStatus: "PENDING" } },
};

export const Failed: Story = {
  args: { proposal: { analysisStatus: "FAILED" } },
};
