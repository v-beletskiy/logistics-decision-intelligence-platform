# ADR-0002 — Web App Code Structure and Dependency Rules

## Decision

### Source Structure

```text
src/
├── main.tsx             # entry point
├── app/                 # app shell, router, query client, design tokens
├── routes/              # file-based routes
├── features/<feature>/  # one product area, such as routes
│   ├── pages/           # what a route renders, one per URL path
│   ├── components/      # parts of the pages
│   ├── api/             # writes to Core Platform
│   ├── hooks/           # state, effects, and combined queries
│   └── domain/          # types and rules in plain TypeScript
├── shared/
│   ├── domain/<resource>/  # types, reads, rules, and components of a resource
│   ├── layout/          # frame, header, and back link of a page
│   ├── ui/              # generic components with no logistics knowledge
│   ├── api/             # the Core Platform client
│   ├── auth/            # the session: access token, user, and expiry
│   └── lib/             # small helpers
├── mocks/               # mocked Core Platform endpoints
└── testing/             # test setup
```

Directories are optional and exist only when they contain real code.

### Dependencies

```text
routes ──► features ──► shared/domain ──► shared/{layout,ui,api,auth,lib}
```

- A layer may import any layer to its right, never one to its left.
- Features never import each other. Code that two features need moves to
  `shared`.
- Feature `domain/` does not import React, queries, writes, components, or
  pages, so its rules run and test without them.
- ESLint enforces these three rules.

### Ownership

- `routes/` maps URLs to pages, checks the session, and starts loading data. It
  holds no business logic.
- A feature owns its pages, components, writes, and the rules only it needs.
- `shared/domain/<resource>/` owns the types and reads of a resource, even when
  one feature uses them. Its rules and components start in a feature and move
  here when a second feature needs them.
- Components in `shared/domain` take props. They never fetch or change data.
- Layout arranges a screen, and `shared/ui` fills it. `app/app-shell.tsx` is the
  frame around every signed-in page, with the main navigation. `shared/layout`
  holds the parts that pages use to frame themselves. A page starts with `Page`
  and does not set its own width.
- A large UI library that could be replaced, such as MapLibre, is used by one
  component in `shared/ui`. Its props say what to show and do not expose the
  library. ESLint keeps other code from importing it.

### Splitting Features

A feature is a product area, named with a noun:

| Feature           | Contains                                |
| ----------------- | --------------------------------------- |
| `auth`            | login                                   |
| `recommendations` | decision inbox, route review, decisions |
| `routes`          | list of routes, creating a route        |
| `shipments`       | list of shipments                       |

- A feature holds all pages and actions of its area. An action, such as creating
  or editing a route, is a folder in its `components/`, not a feature.
- A page belongs to the feature whose decisions it supports, not to the one in
  its URL. The route review has a route's URL but belongs to `recommendations`,
  because its content is about the proposal.
- A feature starts another feature's action through the URL. "Create route" is a
  link that sets `dialog=create-route`, and `routes/` renders the dialog.
- Split a feature when its parts change for different reasons and share little,
  not because it is large. Two features that keep needing each other's code are
  one feature.

### Inside a Resource

Every folder in `shared/domain` has the same layout:

```text
shared/domain/route/
├── components/        # shared components that show the resource
├── route.ts           # types and business rules
└── route-queries.ts   # cache keys and reads
```

- `<resource>.ts` is plain TypeScript. It does not import React or fetch data.
- A rule sits beside the type it works on, such as `isWaitingForRoute` in
  `shipment.ts`. Once it is large or has its own test, it moves to a file named
  after what it does.
- There is no `utils/` folder. A helper that would make sense in an app without
  logistics, such as `formatDistance`, belongs in `shared/lib`. Any other helper
  belongs to its resource, or to the feature if only one uses it.
- Wording for the screen is not a business rule, so it has its own file, such as
  `format-route-metric`.
- A formatter's name says what goes in: `formatRouteMetricChange`, not
  `formatChange`.

### Data Access

A read belongs to the resource it returns. A write belongs to the feature that
performs it.

| What                                     | Where                                     |
| ---------------------------------------- | ----------------------------------------- |
| Types and rules of a resource            | `shared/domain/route/route.ts`            |
| Cache keys, reads, filters, and wrappers | `shared/domain/route/route-queries.ts`    |
| A write and its input                    | `features/routes/api/use-create-route.ts` |
| Requests, token, and errors              | `shared/api/`                             |
| Defaults for retries and cache time      | `app/query-client.ts`                     |

- A read is a function that returns `queryOptions`, so pages and route loaders
  share it. It is not a hook.
- A read takes filters that match the endpoint, such as
  `driversQuery({ status: "AVAILABLE" })`. There is no read per filter value. A
  read gets its own name when it returns different data, such as
  `pendingRecommendationsQuery()`.
- The cache key holds every parameter that the request sends.
- Cache keys are defined once per resource, above its reads. A write refreshes
  the reads it affects through them: `routeKeys.all` covers every route read and
  `routeKeys.detail(id)` covers one route.
- A write is a hook around `useMutation`. It refreshes affected reads itself, so
  its callers do not have to.
- Reads pass the `signal` from TanStack Query to the client, which cancels
  requests that are no longer needed. Writes do not.
- Fixed values from Core Platform are string-literal unions, not enums. A union
  that is also needed at runtime comes from an `as const` array.
- Responses are used as they arrive, without separate transport types. A
  resource gets them, mapped inside its read, once the two shapes differ.

### Files and Naming

- Files use kebab-case. Import a file directly; there are no `index.ts` barrels.
- A single file stays flat. Once it has a test, story, or helper, it moves with
  them into a folder of the same name, such as `shared/ui/button/`.
- Files in `routes/` stay flat because their paths define the URLs.

| What       | Name                                      | File                    |
| ---------- | ----------------------------------------- | ----------------------- |
| Reads      | `driversQuery(filters)`, `routeQuery(id)` | `<resource>-queries.ts` |
| Cache keys | `routeKeys`                               | `<resource>-queries.ts` |
| Write      | `useCreateRoute`                          | `use-<verb>-<noun>.ts`  |

## Consequences

- Pages, loaders, and writes share one definition of each read and its key.
- A resource's reads are easy to find, but its writes are spread over the
  features that perform them.
- Reads used by one feature still live in `shared`, so a feature folder does not
  show everything the feature loads.
- Response types are written by hand and not checked at runtime. Generating them
  from a Core Platform contract would replace the types in `shared/domain`, not
  the structure.
