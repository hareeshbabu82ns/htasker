# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**HTracker** — track anything (timer, duration, counter, amount, measurement, occurrence, event, rating, fuel) with per-group and per-tracker custom properties, notes, goals and charts. Mobile/iPad-first SPA, full width on desktop, dark mode by default. Single deployable Next.js app + MongoDB.

`legacy/` holds the previous app (Prisma/NextAuth). It is reference only: excluded from tsconfig, ESLint, Tailwind sources, Prettier and the Docker build context. Don't edit it or import from it.

## Commands

```bash
npm run dev            # dev server (needs MongoDB: docker compose -f docker-compose.dev.yml up -d)
npm run build          # production build (standalone)
npm run lint           # ESLint (flat config, eslint-config-next)
npm run typecheck      # tsc --noEmit
npm test               # Vitest (src/**/*.test.ts, node env)
npm run icons          # regenerate PNG icons from public/icons/icon.svg
docker compose up -d   # production stack (app image from GHCR + mongo:8)
```

## Architecture

- `src/app/(auth)/` — login (email/username + passkey), register (first user → admin), two-factor.
- `src/app/(app)/` — authenticated SPA pages: dashboard, trackers, trackers/[id], groups, insights, settings/{,security,api,data,admin}. `layout.tsx` checks the session server-side and renders `AppShell`; pages are client components fetching via TanStack Query.
- `src/app/api/auth/[...all]` — Better Auth handler. `src/app/api/v1/**` — REST API used by both the UI and external apps. `src/app/api/health` — health check.
- `src/proxy.ts` — Next 16 proxy (formerly middleware): optimistic cookie redirect only.
- `src/lib/server/` — server-only code (`import "server-only"`):
  - `auth.ts` Better Auth config (username, twoFactor, passkey, admin, nextCookies). `databaseHooks.user.create.before` makes the first user admin and enforces the registration policy from `Settings`.
  - `http.ts` `route()` wrapper: connects DB, resolves the principal (API key `htk_…` via Bearer / `x-api-key`, else session), enforces scopes (`GET`=read, else write), `apiKey:false`, `admin:true`, maps `HttpError`/`ZodError` to JSON.
  - `services/` trackers, entries (per-kind rules in `applyKindRules`, prop coercion/required checks in `normalizeProps`), groups, stats (Mongo aggregations, tz-aware), io (JSON/CSV import-export with de-dup), api-keys (sha256-hashed).
  - `mongo.ts` cached native `MongoClient` (for Better Auth) and Mongoose connection (app models).
- `src/models/index.ts` — Mongoose models with explicit doc interfaces. Always pass the interface to `new Schema<T>()`; schema type inference makes `tsc` run out of memory.
- `src/lib/` (client-safe): `types.ts` DTOs, `schemas.ts` Zod schemas shared by client and server, `kinds.ts` tracker-kind metadata/defaults, `calc.ts` pure aggregation/streak/fuel math (unit tested), `dates.ts`, `format.ts`, `api-client.ts`, `auth-client.ts`.
- `src/hooks/queries.ts` — all TanStack Query hooks + mutations; mutations invalidate tracker/entry/overview queries.
- `src/components/ui/` — in-house primitives on Radix + CVA (Button, Input/Select/Field, Modal = vaul bottom sheet on phones / dialog ≥768px, Menu, Segmented, Switch, Icon registry, ConfirmProvider).
- `src/components/app/` — shell (sidebar: full ≥1024px, icon rail 768–1023px; bottom nav + FAB on phones), shell-context (`openEntry`, `openTrackerForm`, `openQuickLog`), quick-log palette.
- `src/components/trackers/` — tracker card, quick action, entry form (per kind), tracker form, field editor, prop inputs, entry row. `src/components/charts/` — Recharts wrappers, sparkline, ring, heatmap.

## Data model

Better Auth collections: `user` (role, banned, twoFactorEnabled, username), `session`, `account`, `verification`, `twoFactor`, `passkey`. App collections: `groups` (fields[]), `trackers` (kind, config, fields[], goal, slug unique per user), `entries` (timestamp, endedAt, value, note, tags, props, fuel, running, source), `apikeys`, `settings` (singleton `_id: "app"`). Every app document carries `userId`; always filter by it.

Entry `value` semantics: seconds for timer/duration, amount for amount/fuel (total cost), count for counter/occurrence/event, score for rating. A running timer is an entry with `running: true`, excluded from stats.

## Conventions

- No `any`; prefer type guards over `as`. Handle `null` vs `undefined` explicitly.
- Validate every API input with the Zod schemas in `lib/schemas.ts`; keep client forms in sync with them.
- UI: Tailwind tokens from `globals.css` (`bg-bg`, `text-fg-muted`, `surface`, `brand-gradient`, …), Radix primitives, Lucide icons via `components/ui/icon.tsx`. 44px touch targets, mobile-first breakpoints, use full width on large screens.
- Avoid rendering time/locale/`window`-dependent text during SSR without `useSyncExternalStore` or `suppressHydrationWarning` (React #418).
- Don't call `setState` synchronously inside effects (lint rule `react-hooks/set-state-in-effect`).
