# Aukizan (AI Watch)

Aukizan tracks what the major AI vendors announce and puts it in one feed: model releases, API changes, pricing, safety, research and product news, plus AI regulation. Each item is classified and summarised by Claude, with a short note on why it matters.

Live at [aukizan.com](https://aukizan.com).

## What's in the repo

A pnpm workspace monorepo, written in TypeScript.

```text
artifacts/
  aiwatch/                 React + Vite frontend
  api-server/              Express 5 API (deployed to Vercel as a single function)
  mockup-sandbox/          Design mockups
lib/
  api-spec/                OpenAPI spec and Orval codegen config
  api-client-react/        Generated React Query hooks and fetch client
  api-zod/                 Generated Zod schemas
  db/                      Drizzle ORM schema, migrations and runbooks
  ingestion/               Vendor and news ingestion (RSS and API sources)
  monitor/                 Checks that the owner's four sites are working
  integrations-anthropic-ai/  Claude client used for classification and summaries
scripts/                   Seed, ingest and backfill scripts
.github/workflows/         Checks and releases (ci.yml), scheduled ingestion, backup monitor, logo backfill
docs/                      Release standard and open items
```

## Stack

- **Frontend:** React, Vite, React Query, Tailwind CSS
- **API:** Express 5, validated with Zod, client and schemas generated from `lib/api-spec/openapi.yaml`
- **Database:** PostgreSQL (Supabase) with Drizzle ORM
- **Auth:** Supabase Auth, with the API verifying the Supabase JWT
- **AI:** Anthropic Claude for classification and summarisation
- **Hosting:** Vercel (frontend and API as separate projects)
- **Tooling:** pnpm 10, Node.js 24, TypeScript 5.9, esbuild

## Getting started

Requires Node.js 24 and pnpm. The repo refuses `npm` and `yarn` installs.

```bash
pnpm install
pnpm run typecheck
```

Copy the environment variables below into your shell or an `.env` file, then:

```bash
# Push the database schema (only for a brand-new, empty local database --
# migrations in lib/db/drizzle/ include hand-written RLS policies that a
# push can remove from a database that already has them)
pnpm --filter @workspace/db run push

# Seed vendors, categories and sample updates
pnpm --filter @workspace/scripts run seed

# Run the API (builds, then starts)
pnpm --filter @workspace/api-server run dev

# Run the frontend
pnpm --filter @workspace/aiwatch run dev
```

### Useful scripts

| Command | What it does |
| --- | --- |
| `pnpm run build` | Typecheck, then build every package |
| `pnpm run typecheck` | Typecheck the whole workspace from the root |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate the API client and Zod schemas after editing the OpenAPI spec |
| `pnpm --filter @workspace/db run generate` | Generate a Drizzle migration |
| `pnpm --filter @workspace/scripts run ingest` | Run ingestion manually |
| `pnpm --filter @workspace/scripts run seed-regulations` | Seed regulation entries |
| `pnpm --filter @workspace/scripts run backfill-logos` | Backfill vendor logos |

Page titles, link previews, update pages and the sitemap are explained in [`docs/search-pages.md`](docs/search-pages.md).

Always typecheck from the root. Every package extends `tsconfig.base.json` and uses project references.

## Environment variables

### API server

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Vercel previews should use a read-only login. See [`docs/preview-database.md`](docs/preview-database.md) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_JWT_SECRET` | Used to verify Supabase-issued JWTs |
| `ANTHROPIC_API_KEY` | Claude API key for classification and summaries. The ingestion workflow on GitHub uses it. The API on Vercel does not need it |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |
| `ADMIN_EMAILS` | Emails treated as admins |
| `DATABASE_POOL_URL` | Optional. The same Supabase pooler in transaction mode (port 6543), used for ordinary queries so they stop counting against the session-mode connection cap. Falls back to `DATABASE_URL` when unset |
| `DATABASE_POOL_MAX` | Optional. Maximum database connections per instance |
| `LOG_LEVEL` | Optional. Log verbosity |
| `RESEND_API_KEY` | Resend key with sending access, used for signup emails |
| `EMAIL_FROM` | Full sender, for example `Aukizan <brief@aukizan.com>`. The domain must be verified in Resend. Signup is unavailable until this and `RESEND_API_KEY` are set |
| `EMAIL_REPLY_TO` | Optional. Address that receives replies |
| `CRON_SECRET` | Protects the jobs that Vercel Cron calls: sending the weekly brief, starting ingestion and checking the four sites. Vercel Cron sends it. Without it, none of them runs |
| `GITHUB_DISPATCH_TOKEN` | GitHub token that starts the ingestion workflow. See [`docs/ingestion-schedule.md`](docs/ingestion-schedule.md) |
| `BRIEF_REVIEW_TO` | Address that receives each draft brief with its approval link, and a warning when ingestion cannot be started |
| `ALERT_TO` | Optional. Address that receives failure alerts for all four sites. Defaults to `BRIEF_REVIEW_TO`. See [`docs/monitoring.md`](docs/monitoring.md) |
| `BRIEF_DAILY_EMAIL_LIMIT` | Optional. Most briefs sent in 24 hours. Defaults to 80 |
| `PUBLIC_API_URL` | Optional. API address for one-click unsubscribe. Defaults to the production API |
| `SITE_URL` | Optional. Used in email links. Defaults to `https://www.aukizan.com` |
| `SIGNUP_DAILY_EMAIL_LIMIT` | Optional. Most confirmation emails sent in 24 hours. Defaults to 50 |

### Frontend (build time)

| Variable | Purpose |
| --- | --- |
| `VITE_API_ORIGIN` | Base URL of the API |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (public). Leave it out to sign in without the bot check, which only works while CAPTCHA protection is off in Supabase |

Never commit real values. Keep secrets in Vercel, GitHub Actions secrets or a local `.env` that is git-ignored.

## API

All routes are mounted under `/api`. The full contract is in [`lib/api-spec/openapi.yaml`](lib/api-spec/openapi.yaml).

| Route | Description |
| --- | --- |
| `GET /api/healthz` | Whether the API is running |
| `GET /api/health` | Whether everything the site depends on is working. Read by the monitor |
| `GET /api/sitemap` | What the site's sitemap lists. For the site only, and may change |
| `GET /api/v1/updates` | Paginated feed, filterable by vendor, category and search |
| `GET /api/v1/updates/:id` | Single update |
| `GET /api/v1/vendors`, `/vendors/:slug`, `/vendors/counts` | Vendor directory, detail and counts |
| `GET /api/v1/categories` | Categories with update counts |
| `GET /api/v1/news` | News items |
| `GET /api/v1/regulations` | AI regulation tracker |
| `GET /api/v1/ingestion/status`, `/news/status` | Ingestion pipeline status |
| `POST /api/v1/subscribers`, `/subscribers/confirm`, `/subscribers/preferences`, `/subscribers/unsubscribe` | Weekly brief signup and delivery times |

People sign in with an emailed code or GitHub. The Supabase settings this needs are in [`docs/sign-in.md`](docs/sign-in.md).

The public read routes need no key. The API key and account preferences routes (`/api/v1/apikeys`, `/api/v1/users/preferences`) are deprecated, and the site does not use them. Public read routes are edge-cached.

## Ingestion

A GitHub Actions workflow (`.github/workflows/ingest.yml`) runs ingestion about every two hours. Vercel Cron starts it at 40 minutes past every second hour, and GitHub's own schedule, at 17 minutes past, is the backup. See [`docs/ingestion-schedule.md`](docs/ingestion-schedule.md). It can also be started by hand from the Actions tab, with the target set to `vendors`, `news` or both. Runs are serialised so two never overlap.

## Monitoring

Vercel Cron checks Aukizan, African News Feed, Product Discovery and Horizon Tuition every 10 minutes and emails the owner when something stops working. A GitHub Actions workflow is the backup. See [`docs/monitoring.md`](docs/monitoring.md).

## Deployment

The frontend and the API are deployed as separate Vercel projects from the same repository. Merging to `master` deploys to production. The API runs as a single serverless function (`artifacts/api-server/api/index.js`) with all paths rewritten to it, in London (`lhr1`), the same region as the database.

The frontend project also runs one function, `artifacts/aiwatch/api/page.js`, for vendor pages, update pages and the sitemap.

The frontend uses Vercel Web Analytics, which must be switched on in the frontend project. It records page paths only, without query strings (see `artifacts/aiwatch/src/components/SiteAnalytics.tsx`).

## Contributing

Open a pull request against `master`. Run `pnpm run typecheck` first. Versions, the changelog, checks and releases follow [`docs/release-standard.md`](docs/release-standard.md). What each version changed is in [`CHANGELOG.md`](CHANGELOG.md). Known gaps are in [`docs/open-items.md`](docs/open-items.md).

## Licence

Copyright (c) Aukizan. All rights reserved. No licence is granted to use, copy, modify or distribute this code without written permission.
