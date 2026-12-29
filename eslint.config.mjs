import { join } from "node:path";

import eslint from "@eslint/js";
import tanstackQuery from "@tanstack/eslint-plugin-query";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const webAppRoot = join(import.meta.dirname, "apps/web-app");

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/storybook-static/**",
      "**/node_modules/**",
      "apps/web-app/src/routeTree.gen.ts",
    ],
  },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "no-nested-ternary": "error",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["**/*.queries.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: ["apps/core-platform/src/**/app/**/*.ts"],
    ignores: ["**/*.module.ts", "**/*.module.spec.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/infra/**"],
              message:
                "Application code must depend on inward-facing ports, not infrastructure adapters.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/core-platform/src/**/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/app/**", "**/infra/**", "**/public-api/**"],
              message:
                "Domain code must not depend on application, infrastructure, or public transport contracts.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web-app/src/features/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react-dom",
                "@tanstack/*",
                "@/shared/ui/**",
                "**/components/**",
                "**/api/**",
                "**/*-queries",
                "**/hooks/**",
                "**/pages/**",
              ],
              message:
                "Feature domain code must stay plain TypeScript, without React, queries, components, or pages.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web-app/src/**/*.{ts,tsx}"],
    ignores: ["apps/web-app/src/shared/ui/map-view/**"],
    rules: {
      // Unlike `no-restricted-imports`, this also covers `import()`.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            ":matches(ImportDeclaration, ImportExpression)[source.value=/^maplibre-gl/]",
          message: "Use MapView, so that the map library stays replaceable.",
        },
      ],
    },
  },
  {
    files: ["apps/web-app/src/**/*.{ts,tsx}"],
    extends: [
      reactHooks.configs.flat.recommended,
      tanstackQuery.configs["flat/recommended-strict"],
    ],
    plugins: { boundaries },
    settings: {
      "boundaries/root-path": webAppRoot,
      "boundaries/elements": [
        { type: "feature", pattern: "src/features/*", capture: ["name"] },
        { type: "shared-domain", pattern: "src/shared/domain" },
        { type: "shared", pattern: "src/shared/*" },
        { type: "routes", pattern: "src/routes" },
        { type: "app", pattern: "src/app" },
      ],
      "import/resolver": {
        typescript: { project: `${webAppRoot}/tsconfig.json` },
      },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          policies: [
            {
              from: { element: { type: "feature" } },
              disallow: {
                to: { element: { types: ["feature", "routes", "app"] } },
              },
              message:
                "Features must not import each other, routes, or app wiring. Move shared code to src/shared.",
            },
            {
              from: { element: { type: "shared-domain" } },
              disallow: {
                to: { element: { types: ["feature", "routes", "app"] } },
              },
              message: "Shared domain components must not depend on features.",
            },
            {
              from: { element: { type: "shared" } },
              disallow: {
                to: {
                  element: {
                    types: ["shared-domain", "feature", "routes", "app"],
                  },
                },
              },
              message: "Generic shared code must not know about logistics.",
            },
          ],
        },
      ],
    },
  },
);
