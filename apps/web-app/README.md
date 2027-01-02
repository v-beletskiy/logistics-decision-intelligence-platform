# Web App

React single-page app.

## Development

Run from the repository root after `pnpm install`:

```sh
pnpm web-app:dev        # http://localhost:5173
pnpm web-app:storybook  # UI components
```

Mock Service Worker answers API requests by default, so no backend is needed.
Sign in with any email and password. Mocked data resets when you reload.

To call Core Platform instead, set `VITE_API_MOCKING=false` in
`.env.development.local`. The dev server proxies `/api` to `CORE_API_URL`.

`VITE_DEMO_ENABLED=true` shows "Try the demo" on the login page. Core Platform
must run with `DEMO_TENANTS_ENABLED=true`, which
[ADR-0004](../../docs/architecture/adrs/core-platform/0004-demo-tenants.md)
describes.

## Code

- [ADR-0002](../../docs/architecture/adrs/web-app/0002-code-structure-and-dependency-rules.md)
  describes the folders, the import rules, and where types, reads, and writes go.
- `src/routeTree.gen.ts` is generated from `src/routes`. Commit it, but do not
  edit it.
- Design tokens are in `src/app/styles.css`. Tailwind's default colours are
  removed, so use semantic classes such as `bg-card`.
