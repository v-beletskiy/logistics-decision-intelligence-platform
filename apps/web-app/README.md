# Web App

React single-page app for dispatchers. It talks to Core Platform over REST.

## Development

Run from the repository root after `pnpm install`:

```sh
pnpm web-app:dev
```

The app opens on <http://localhost:5173>. By default, Mock Service Worker
answers API requests from `src/mocks/handlers.ts`, so no backend is needed.

To call Core Platform instead, create `.env.development.local` with
`VITE_API_MOCKING=false`. The dev server proxies `/api` to `CORE_API_URL`. The
app does not sign in yet, so protected endpoints return 401.

Run `pnpm web-app:storybook` to browse the UI components.

## Structure

```text
src/
├── main.tsx         # entry point
├── app/             # router, query client, design tokens
├── routes/          # file-based routes; compose features, hold no logic
├── features/<name>/ # one user capability: its screens, queries, components
├── mocks/           # mocked Core Platform endpoints
├── testing/         # test setup
└── shared/
    ├── domain/      # logistics components used by two or more features
    ├── ui/          # generic components with no logistics knowledge
    ├── api/         # the Core Platform client
    ├── session/     # the current user
    └── lib/         # small helpers
```

A single file stays flat, like `shared/lib/cn.ts`. Once it has a test, story, or
helper, it moves with them into a folder of the same name, like
`shared/ui/button/`. Import the file directly; there are no `index.ts` barrels.
Files in `routes/` stay flat because their paths define the URLs.

Create a directory when it has real code. `features/` and `shared/domain/` do
not exist yet.

Imports go one way: `routes` → `features` → `shared/domain` → `shared/ui`.
Features never import each other. ESLint enforces this.

Components in `shared/domain` take props and never fetch or change data. A
component starts in its feature and moves there when a second feature needs it.

`src/routeTree.gen.ts` is generated from `src/routes` by the dev server and the
build. Commit it.

## Styling

Design tokens are CSS variables in `src/app/styles.css`. Tailwind's default
palette is removed, so use semantic classes such as `bg-card` and
`text-muted-foreground`. `components.json` configures the shadcn/ui CLI to add
components to `shared/ui`. Move a component into its own folder when
you add its story or test.
