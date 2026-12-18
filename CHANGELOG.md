# Changelog

What each release changed for users. The format follows
[Keep a Changelog](https://keepachangelog.com/en/2.0.0/). Version numbers and
the release process are set out in `docs/release-standard.md`. GitHub releases
are generated from this file.

## [Unreleased]

## [1.0.1] - 2026-12-18

### Security
- The API's request handling (Express and its body-parser, qs and proxy-addr
  dependencies) updated to fixed versions. This closes a request-body denial
  of service and query-string denial-of-service issues. The proxy-addr IP
  spoofing issue needs a subnet-based proxy trust setting, which the API does
  not use.
- The API code generator (Orval) and the build tools updated to fixed
  versions. These never run on the live site.
- Zod is not updated: the fixed release is Zod 4 and the API uses Zod 3.
  Recorded in `docs/open-items.md`.

## [1.0.0] - 2026-12-17

### Added
- First numbered release, covering the service as it runs at aukizan.com
  today: the vendor update feed with Claude classification and summaries, the
  news feed and ticker, the AI regulation tracker, saved items, account
  preferences, and API keys for the public API (`/api/v1`).
- Releases are numbered from here on. Earlier changes are in the merged pull
  requests (#1 to #14).

[Unreleased]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JayIkaz/AI-Watch/releases/tag/v1.0.0
