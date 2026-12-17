# Working rules for this repository
- Follow `docs/release-standard.md` for every change.
- `master` deploys the frontend and the API to production. All changes reach
  it through a squash-merged pull request.
- Run `pnpm run typecheck` from the root before opening a pull request.
- No AI attribution lines, co-author trailers or session links in commits or
  pull request descriptions.
- Known gaps go in `docs/open-items.md`.
- `replit.md` and `.replit` describe the old Replit set-up and are out of
  date. `README.md` is correct where they disagree.
