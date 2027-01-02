import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Pagination } from "./pagination";

const meta = { title: "shared/ui/Pagination" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Default() {
    const [page, setPage] = useState(2);
    return (
      <Pagination
        label="Pages of routes"
        page={page}
        totalPages={6}
        onChange={setPage}
      />
    );
  },
};
