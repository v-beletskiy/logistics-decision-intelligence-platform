import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { FilterTabs } from "./filter-tabs";

const meta = { title: "shared/ui/FilterTabs" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithCounts: Story = {
  render: function WithCounts() {
    const [value, setValue] = useState<"active" | "completed">("active");
    return (
      <FilterTabs
        label="Show routes"
        options={[
          { value: "active", label: "Active", count: 8 },
          { value: "completed", label: "Completed", count: 2 },
        ]}
        value={value}
        onChange={setValue}
      />
    );
  },
};
