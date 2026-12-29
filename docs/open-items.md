# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2026-12-24.

## Sign-in
- **Sign-out after inactivity.** Signed-in people stay signed in until they
  sign out. The owner's build standard asks for sign-out after 30 minutes
  without activity (15 for admins).
- **Shared email allowance.** Sign-in codes, the weekly brief and African News
  Feed share the Resend allowance of 100 emails a day.

## Checks
- **Lint.** No linter is set up, so the checks cover type check and build only.
- **Tests.** There are no automated tests. Start with the public API
  (`/api/v1`), since other people's code depends on it.
- **Design mockups do not build without settings.** `artifacts/mockup-sandbox`
  needs `PORT` and `BASE_PATH`, so `pnpm run build` from the root fails. The
  checks build only the API and the frontend.

## Ingestion schedule
- **Check the two-hourly schedule.** `.github/workflows/ingest.yml` went from
  every six hours to every two in 1.12.0, because GitHub delays or skips some
  runs. In the week after release, check the gaps between runs in
  `ingestion_runs`, and Supabase egress. If gaps are still too long, have Vercel
  Cron start the workflow through the GitHub API. This replaces the plan of
  2026-12-18 to run ingestion on Vercel: a vendor run has taken nearly ten
  minutes, against a function limit of 800 seconds.
- **Runs started from the site.** The API function stops after 300 seconds
  (`artifacts/api-server/vercel.json`). An average vendor run takes about 60,
  but one has taken 579. Use the workflow's manual run in GitHub for a long one.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.


## Weekly brief
- **Bounces and complaints.** Handle these with Resend webhooks before the
  list grows.
- **Writing the brief.** Drafts are added to `brief_issues` by hand. See
  `docs/weekly-brief.md`.
