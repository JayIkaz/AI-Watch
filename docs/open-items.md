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
