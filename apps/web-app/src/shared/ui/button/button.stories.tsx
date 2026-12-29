import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pencil } from "lucide-react";

import { Button } from "./button";

const meta = {
  component: Button,
  args: { children: "Accept proposal" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Destructive: Story = { args: { variant: "destructive" } };
export const Small: Story = { args: { size: "sm" } };
export const Icon: Story = {
  args: {
    variant: "ghost",
    size: "icon",
    "aria-label": "Edit",
    children: <Pencil aria-hidden className="size-4" />,
  },
};
export const Disabled: Story = { args: { disabled: true } };

/** How the variants look side by side. */
export const Group: Story = {
  render: () => (
    <div className="flex gap-2">
      <Button>Accept</Button>
      <Button variant="secondary">Reject</Button>
      <Button variant="ghost">Skip</Button>
    </div>
  ),
};
