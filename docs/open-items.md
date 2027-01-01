# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2026-12-24.

## Sign-in
- **Sign-out after inactivity.** Signed-in people stay signed in until they
  sign out. The owner's build standard asks for sign-out after 30 minutes
  without activity (15 for admins).
- **Shared email allowance.** Aukizan, African News Feed and PRD-Tool share the
  Resend allowance of 100 emails a day. The weekly brief can use up to 80 of it
  (`BRIEF_DAILY_EMAIL_LIMIT`) and signup confirmations up to 50
  (`SIGNUP_DAILY_EMAIL_LIMIT`), so a busy day can stop sign-in codes and the
  other two projects' emails.

## Checks
- **Lint.** No linter is set up, so the checks cover type check and build only.
- **Tests.** Only the monitor and the page titles and addresses have tests. Start with the public API
  (`/api/v1`), since other people's code depends on it.
- **Design mockups do not build without settings.** `artifacts/mockup-sandbox`
  needs `PORT` and `BASE_PATH`, so `pnpm run build` from the root fails. The
  checks build only the API and the frontend.

## Previews
- **Read-only login for API previews.** The script and steps are in
  `docs/preview-database.md`. The owner has to run them. Until then, API
  previews use the live database login.
- **Website previews use the live API.** Before switching on Vercel's deployment
  protection for the API, check that it does not cover the address in
  `VITE_API_ORIGIN`, which the live site calls.

## Hosting
- **Unused second function.** The API project uses Vercel's Express preset, which
  also builds `src/app.ts` as a function for `/`. That build cannot load, so
  `artifacts/api-server/vercel.json` redirects `/` to the site. Switching the
  preset to "Other" should remove the function. Test it on a preview first,
  because it changes how the live API is built.

## Next major version
- **Delete the unused account routes.** `/api/v1/apikeys` and
  `/api/v1/users/preferences` are deprecated since 1.14.0. Remove the routes and
  their schemas in `lib/api-spec/openapi.yaml` and, in a later release, the
  `api_keys` and `user_preferences` tables.

## Ingestion schedule
- **Check the gaps between runs.** Since 1.13.0 Vercel Cron starts the GitHub
  job. A week after release, check the gaps in `ingestion_runs`, and Supabase
  egress. See `docs/ingestion-schedule.md`.
- **Old updates with a stock reason.** 17 high-impact updates from before
  2026-12-29 say "This is a significant update from the AI vendor that may affect
  your workflows", from runs without the AI key. Redo their summaries and labels.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.


## Weekly brief
- **Bounces and complaints.** Handle these with Resend webhooks before the
  list grows.
- **Writing the brief.** Drafts are added to `brief_issues` by hand. See
  `docs/weekly-brief.md`.
