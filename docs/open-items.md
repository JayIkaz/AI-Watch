# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2026-12-24.

## Sign-in
- **Sign-out after inactivity.** Signed-in people stay signed in until they
  sign out. The owner's build standard asks for sign-out after 30 minutes
  without activity (15 for admins).
- **Bot protection for sign-in codes.** Anybody can ask for a code to be sent
  to any address, and the Resend allowance of 100 emails a day is shared with
  the weekly brief and African News Feed. The Supabase hourly limit is the only
  guard. Add Cloudflare Turnstile through Supabase before promoting the site.

## Checks
- **Lint.** No linter is set up, so the checks cover type check and build only.
- **Tests.** There are no automated tests. Start with the public API
  (`/api/v1`), since other people's code depends on it.
- **Design mockups do not build without settings.** `artifacts/mockup-sandbox`
  needs `PORT` and `BASE_PATH`, so `pnpm run build` from the root fails. The
  checks build only the API and the frontend.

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


## Weekly brief
- **Bounces and complaints.** Handle these with Resend webhooks before the
  list grows.
- **Writing the brief.** Drafts are added to `brief_issues` by hand. See
  `docs/weekly-brief.md`.
