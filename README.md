# HTracker

Track anything — time, money, counts, measurements, occurrences, events, ratings and fuel — with custom properties, notes, goals and beautiful charts. A mobile- and iPad-first single-page app that uses the full width on desktop. Dark mode by default.

> The previous app lives in [`legacy/`](legacy/) for reference. It is excluded from builds, linting and the Docker image.

## Features

- **Tracker kinds**: Timer (live start/stop), Duration, Counter (one-tap +step), Amount (currency), Measurement (any unit), Occurrence, Event, Rating (1–5 / 1–10), Fuel log (full-to-full efficiency, cost per distance).
- **Custom properties** per group (shared by every tracker in it) and per tracker: text, long text, number + unit, single/multi choice, yes/no, date, rating, link. Plus a note and tags on every entry.
- **Goals** (at least / at most per day, week or month), streaks, progress rings.
- **Charts**: trend (7D–All with auto day/week/month buckets), 12-month heatmap, weekday and time-of-day patterns, fuel economy, cross-tracker comparison.
- **Auth**: email or username + password, TOTP two-factor with backup codes, passkeys (WebAuthn), session management. The first account becomes the admin.
- **Admin**: registration closed / allow-list (domains and emails) / open; manage users (roles, ban, create, delete).
- **API keys** (read or read+write, optional expiry) so other apps can push entries — trackers are addressed by id, slug or name.
- **Import / export**: full JSON backup, CSV with `prop.<key>` columns; imports de-duplicate.
- PWA manifest and icons, ⌘K quick-log palette, `n` for a new tracker.

## Stack

Next.js 16 (App Router, standalone output) · React 19 · Tailwind CSS 4 · MongoDB via Mongoose 9 · Better Auth (username, two-factor, passkey, admin plugins) · TanStack Query · Recharts · Motion · Radix UI · Vaul.

## Development

```bash
cp .env.example .env.local
docker compose -f docker-compose.dev.yml up -d   # MongoDB on 127.0.0.1:27017
npm install
npm run dev
```

Open http://localhost:3000 — the first visit asks you to create the admin account.

| Script | |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` · `npm run typecheck` · `npm test` | Quality checks |
| `npm run icons` | Regenerate PNG icons from `public/icons/icon.svg` |

## Production (Docker)

```bash
cp .env.example .env   # set MONGO_USER, MONGO_PASSWORD, BETTER_AUTH_SECRET, BETTER_AUTH_URL
docker compose up -d
```

`BETTER_AUTH_URL` must be the public URL users open (passkeys are bound to its hostname); serve it over HTTPS behind your reverse proxy. MongoDB runs standalone with authentication and is not exposed to the host. If you use a replica set, set `MONGODB_TRANSACTIONS=true`.

### Image publishing

`.github/workflows/docker-publish.yml` lints, type-checks and tests, then builds `ghcr.io/<owner>/<repo>`:

- on pushes to `main` (`latest`, `main`, `sha-…` tags) and `v*.*.*` tags (`1.2.3`, `1.2`); pull requests build without pushing;
- **arm64 is opt-in**: run the workflow manually with the `arm64` input, or set the repository variable `BUILD_ARM64=true` to include it on pushes;
- no provenance/SBOM attestations are attached.

## API

Authenticate with `Authorization: Bearer htk_…` or `x-api-key: htk_…` (create keys in **Settings → API keys**). Browser sessions work too.

```bash
# one entry
curl -X POST https://track.example.com/api/v1/entries \
  -H "Authorization: Bearer htk_..." -H "Content-Type: application/json" \
  -d '{"tracker":"coffee","value":4.5,"note":"oat flat white","props":{"category":"Food"}}'

# batch (up to 500)
curl -X POST https://track.example.com/api/v1/entries -H "x-api-key: htk_..." -H "Content-Type: application/json" \
  -d '[{"tracker":"water"},{"tracker":"weight","value":78.4,"timestamp":"2026-12-01T07:00:00Z"}]'
```

| Method | Path | Notes |
| --- | --- | --- |
| GET/POST | `/api/v1/trackers` | `?archived=1`, `?groupId=`, `?summary=0` |
| GET/PATCH/DELETE | `/api/v1/trackers/:id` | |
| GET/POST | `/api/v1/trackers/:id/entries` | `?page&limit&from&to&q` |
| PATCH/DELETE | `/api/v1/trackers/:id/entries/:entryId` | |
| POST | `/api/v1/trackers/:id/timer` | `{"action":"start"|"stop"|"toggle"}` |
| GET | `/api/v1/trackers/:id/stats` | `?range=7d|30d|90d|1y|all&tz=Area/City` |
| GET/POST | `/api/v1/entries` | POST takes `tracker` (id, slug or name); single or array |
| GET/PATCH/DELETE | `/api/v1/entries/:id` | |
| GET/POST | `/api/v1/groups`, GET/PATCH/DELETE `/api/v1/groups/:id` | `DELETE ?trackers=delete` also removes trackers |
| GET | `/api/v1/stats/overview` | |
| GET | `/api/v1/export` | `?format=json|csv&trackerId&from&to` |
| POST | `/api/v1/import` | `{"format":"json","data":{…}}` or `{"format":"csv","data":"…"}` |
| GET/POST/DELETE | `/api/v1/api-keys` | browser session only |
| GET/PATCH | `/api/v1/admin/settings` | admin session only |

Errors are JSON `{ "error": string, "details"?: … }` with 401/403/404/409/422 status codes.


### Deploy Github Secrets
```sh
gh secret set DEPLOYMENT_APP_UUID --body "wggk00o******"
gh secret set -f ~/.ssh/.coolify.env
```