import type { Preview } from "@storybook/react-vite";

import "../src/app/styles.css";

export default {
  parameters: { a11y: { test: "error" } },
} satisfies Preview;
