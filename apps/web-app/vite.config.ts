import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { msw } from "msw/vite";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "");

  return {
    plugins: [
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
      react(),
      tailwindcss(),
      msw(),
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: {
      // Listen on IPv4 only. Otherwise another project's server on the same port
      // number can share "localhost" and receive some of the requests.
      host: "127.0.0.1",
      port: 5173,
      proxy: { "/api": env.CORE_API_URL || "http://localhost:3000" },
    },
    test: {
      environment: "jsdom",
      include: ["src/**/*.spec.{ts,tsx}"],
      setupFiles: ["./src/testing/test-setup.ts"],
    },
  };
});
