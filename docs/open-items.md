# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2026-12-17.

## Checks
- **Lint.** No linter is set up, so the checks cover type check and build only.
- **Tests.** There are no automated tests. Start with the public API
  (`/api/v1`), since other people's code depends on it.
- **Design mockups do not build without settings.** `artifacts/mockup-sandbox`
  needs `PORT` and `BASE_PATH`, so `pnpm run build` from the root fails. The
  checks build only the API and the frontend.

## Security
- **Zod 3 to Zod 4.** Zod 3.25.76 has a high-severity memory exhaustion issue
  when validating oversized collections, fixed only in Zod 4.6.6. The API
  validates requests with Zod 3, through the catalog in
  `pnpm-workspace.yaml`, the Orval-generated schemas and drizzle-zod. Moving
  to Zod 4 means regenerating the schemas and checking every route. Express
  limits JSON bodies to 100 KB by default, which bounds the exposure.
- **Orval output.** Orval moved from 8.5 to 8.22 in 1.0.1. The generated
  client and schemas were not regenerated; the next run of `codegen` will
  change them, and should be its own pull request.

## Ingestion schedule
- **Move ingestion from GitHub Actions to Vercel Cron.** Agreed 2026-12-18.
  `.github/workflows/ingest.yml` is scheduled every six hours, but GitHub runs
  it late or skips it when busy: on 17 and 18 December it ran at 13:05,
  22:05 and 05:23, and some days have one run only. Vercel Cron runs on time,
  so the news and vendor feeds stay fresh. Check before moving: the run time
  against the Vercel function time limit (runs take one to three minutes),
  where the secrets live, and that the manual trigger is still available. Keep
  the GitHub workflow for manual runs until the Vercel schedule has run
  reliably for a week.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.

## Tidy-up
- **Replit leftovers.** `replit.md`, `.replit`, `.replitignore` and
  `scripts/post-merge.sh` describe the old Replit set-up (Replit Auth,
  `db push` after every merge).
- **`db push` in the README.** Getting started tells people to push the schema.
  Migrations in `lib/db/drizzle/` include hand-written RLS policies, which a
  push can remove.
