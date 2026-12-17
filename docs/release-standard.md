# Release standard

How versions are numbered, recorded, checked and released. Adopted 2026-12-17
and shared by all of the owner's repositories. In this repository the
production branch is `master`.

## 1. Version numbers
Versions follow the `MAJOR.MINOR.PATCH` format and ordering of Semantic Versioning, with the meaning set for applications rather than libraries.

| Type | When | Example |
|---|---|---|
| Patch | Fixes only, including security fixes | 1.3.1 to 1.3.2 |
| Minor | Something users would notice | 1.3.2 to 1.4.0 |
| Major | A redesign, a platform move or a breaking API change | 1.4.0 to 2.0.0 |

- The largest change in the release decides the type. A minor resets patch to 0. A major resets both.
- A fix is a patch even when users notice it.
- "Redesign" means users have to relearn the product. A restyled page is a minor. "Platform move" means a change of hosting, framework or data platform that carries migration risk.
- A breaking change to anything other systems depend on (API, webhook, export format, public URL) is always a major. Announce it as deprecated in an earlier minor first, unless security prevents that.
- No user-visible effect (documents, tests, workflows, tidying, routine dependency updates) means no version change and no release. A dependency update that fixes a vulnerability affecting the app is a patch.
- 0.x means not launched. Launch is 1.0.0.
- Roadmap names such as "version 2" never decide the number.
- A major needs the owner's explicit agreement.

## 2. A released version is permanent
Never move, delete or reuse a published version or tag. Correct a bad release with a new patch. Mark the bad one `[YANKED]` in the changelog and say why.

## 3. The changelog
`CHANGELOG.md` in the repository root is the only source of release notes. GitHub releases are generated from it. It follows Keep a Changelog.

- Newest first, each version headed exactly `## [1.4.0] - YYYY-MM-DD`, with `## [Unreleased]` above them.
- Entries sit under these headings only: `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security`.
- Fixed: the old behaviour was a bug. Changed: the old behaviour was intended. Security: a vulnerability.
- Start a breaking entry with `**Breaking:**` and say what to do about it.
- Write for users, in plain British English. Do not paste commit messages. Claude drafts and the owner approves by merging.
- Comparison links between versions go at the bottom of the file.

## 4. One source for the version
The version lives in the root `package.json`. The API contract version (`info.version` in `lib/api-spec/openapi.yaml`) is kept the same, and the checks fail if they differ. The workspace packages stay at 0.0.0; they are not released on their own. The tag (`v1.4.0`), the GitHub release and the version the app reports all come from it. A deployed app exposes its version and commit, for example at `/api/version`, and includes both in error reports.

## 5. Pull requests
- All changes reach `master` through a pull request: one change each, squash-merged, with branches living days rather than weeks.
- A change that deserves a release carries its version change and changelog entry in the same pull request.
- The description covers: what to run before merging, what it does, the release type and reason, decisions made on the owner's behalf, and what was and was not checked.
- No AI attribution lines, co-author trailers or session links.
- Merge only on the owner's "merge" or "merge and deploy".

## 6. Automated checks
Every pull request runs type check, lint, tests, a production build and the release check. The release check rejects:
- a version that skips a number, goes backwards or is already tagged;
- a version with no changelog entry;
- a type that contradicts the entry, such as a patch that lists something under Added.

After a merge, the same checks run on `master`. Only if they pass are the tag and GitHub release published. Never create either by hand.

## 7. Workflow security
- Pin every action to a full commit SHA, with the version in a comment. Dependabot proposes updates.
- The default workflow token is read-only. Only the release job can write.
- Pass values into scripts through `env`, not by writing `${{ }}` inside `run`.
- No real secrets in checks.

## 8. Releasing
1. Checks pass.
2. Test on the Vercel preview deployments of the pull request (frontend and API). There is no staging environment.
3. Database migrations are safe to run twice and work with both the old and the new code: add first, switch over, remove in a later release. The owner runs them and confirms before the merge.
4. Public pages describe what the release does, with nothing shipped still shown as "coming soon".
5. The owner says merge.
6. Confirm production is running the new version, check the changed screens, and look at the error logs.
7. Confirm the tag and GitHub release exist.

## 9. When a release goes wrong
1. Promote the previous deployment in Vercel first, in whichever project is affected (frontend, API or both).
2. Put the fix on a branch from `main`, and release it as a patch through the same checks. There is no shortcut for urgent fixes.
3. Add a test that would have caught it.

## 10. The public API
Users hold API keys, so other people's code may call `/api/v1`. Removing or
renaming a route, field or parameter there, or changing what one means, is a
breaking change and a major release. Adding a route or an optional field is a
minor release.
