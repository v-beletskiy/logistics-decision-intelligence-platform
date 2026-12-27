import type { Meta, StoryObj } from "@storybook/react-vite";
import { CircleAlert, CircleCheck } from "lucide-react";

import { Button } from "../button/button";
import { StateMessage } from "./state-message";

const meta = { component: StateMessage } satisfies Meta<typeof StateMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    icon: <CircleCheck className="size-5" />,
    title: "You're all caught up",
    description: "New proposals appear here when a better route is found.",
  },
};

export const Failed: Story = {
  args: {
    icon: <CircleAlert className="size-5" />,
    title: "Proposals could not be loaded",
    description: "The request failed with status 502.",
    action: <Button variant="secondary">Try again</Button>,
  },
};
