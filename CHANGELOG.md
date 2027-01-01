# Changelog

What each release changed for users. The format follows
[Keep a Changelog](https://keepachangelog.com/en/2.0.0/). Version numbers and
the release process are set out in `docs/release-standard.md`. GitHub releases
are generated from this file.

## [Unreleased]

## [1.15.0] - 2027-01-01

### Added
- Every update has its own page, with its full summary, why it matters, the
  source and more from the same vendor. Use "View update" on any card. You can
  now share a link to a single update.
- Every page has its own title and description in browser tabs, search results
  and link previews. Before, every page showed the same ones.
- The sitemap lists updates and adds new ones by itself.

### Fixed
- An address that does not exist now says so to search engines, and the "page
  not found" page links to the latest updates.

## [1.14.2] - 2026-12-30

### Fixed
- Opening the API's bare address takes you to aukizan.com instead of showing a
  server error.

## [1.14.1] - 2026-12-30

### Fixed
- Removed the "More like this" and "Less like this" buttons on updates and
  regulations. They said your preference was noted, but nothing was saved and
  the feed did not change.
- Removed the "Add to watchlist" button on news, and wording that mentioned a
  watchlist. There was never a watchlist. The heart button saves items.

## [1.14.0] - 2026-12-30

### Changed
- Links to the Alerts page now open the Daily Brief, where you can sign up for
  the weekly brief by email.

### Deprecated
- The API key routes (`/api/v1/apikeys`) and the account preferences routes
  (`/api/v1/users/preferences`) will be deleted in the next major version. No
  route ever checked a key, and the public API works without one.

### Removed
- The digest and email alert settings, the Alerts page and the bell buttons on
  updates, news and regulations. They never sent anything.
- The API Keys tab in Settings. The keys it created had no effect.

## [1.13.1] - 2026-12-30

### Fixed
- The API runs in London, next to its database, instead of Washington DC. Pages
  that are not already cached load faster.

## [1.13.0] - 2026-12-29

### Added
- Vercel starts the ingestion job on GitHub every two hours, because GitHub's own
  schedule delays and skips runs. The owner gets an email if it cannot.

### Changed
- The admin buttons that start a run now start it on GitHub.

### Fixed
- Runs started from the site no longer publish updates without AI summaries.

## [1.12.1] - 2026-12-29

### Fixed
- The labels under the four figures on the feed are no longer cut short on
  medium-sized windows.

## [1.12.0] - 2026-12-29

### Changed
- Vendor and news sources are checked every two hours instead of every six.
- The sidebar shows when Aukizan last checked for updates. The run status and the
  button that starts a run are shown to admins only.
- Pages no longer ask the server for the run status every 10 seconds.

### Fixed
- A run started from the site has 300 seconds to finish instead of 60, and one
  that fails or takes too long now shows a message.
- Empty pages no longer tell visitors to start a scan, which only admins can do.

## [1.11.0] - 2026-12-28

### Added
- A landing page at aukizan.com, with sign-in, the weekly brief signup and the
  latest high-impact updates. Anyone already signed in goes straight to the feed.
- Sign-in by email, using a code instead of a password. GitHub sign-in stays.
  Cloudflare Turnstile keeps bots from requesting codes.

### Changed
- The main feed has moved to aukizan.com/feed. Older links to a search or a
  filtered feed still work.

### Fixed
- Saving an update, story or regulation works again, and the Saved page loads.
  A failed save now shows a message.
- The heading on the login page can be read in the light theme.

## [1.10.0] - 2026-12-28

### Changed
- The weekly brief has a new design. Each update starts with what to do, and
  dates appear as calendar tiles.
- All emails have darker text and larger headings.
- The confirmation and welcome emails are shorter.

## [1.9.0] - 2026-12-27

### Added
- The weekly brief is sent by email, starting in the week of 4 January 2027.
- Subscribers can choose the day, Monday to Friday, and the time: 8am, 12 noon
  or 5pm in the UK. The default is Tuesday at 8am.
- A welcome email, with the date of the first brief.
- The Aukizan logo on every email, and an unsubscribe button in mail apps that
  support it.

### Changed
- The confirmation email has a new design and clearer wording.

## [1.8.0] - 2026-12-26

### Added
- Signup for a weekly AI vendor brief, on the main feed and the Daily Brief.
  New subscribers confirm their address from an email before they are added.
- Pages to confirm an address and to unsubscribe.
- A privacy page, linked from the menu and the signup form.

### Changed
- The main feed is headed "Latest AI vendor updates" instead of "Today's AI
  Intelligence", because it also shows older updates.

## [1.7.1] - 2026-12-26

### Fixed
- Security incidents that some customers must act on are now marked high
  impact. The rule left them out.
- The feed and the Daily Brief now show when a vendor published an update. They
  showed when Aukizan collected it, so older posts could look new.
- The Daily Brief no longer says its updates are from today.

## [1.7.0] - 2026-12-26

### Added
- Regulation & Policy covers the UK: automated decisions, AI agents and
  consumer law, chatbots and online safety, and copyright.
- An "In effect" status for rules that apply without active enforcement. The
  public API returns it as `in_effect` in the `urgency` field.

### Fixed
- Regulation summaries were cut off after three lines, with no way to read the
  rest.

## [1.6.3] - 2026-12-26

### Fixed
- AWS announcements that are not about AI, such as database updates and new
  server types, no longer fill the feed and the Daily Brief.

## [1.6.2] - 2026-12-26

### Fixed
- Some vendor posts showed the wrong day, because a version number such as
  "Grok 4.6" next to a month was read as part of the date.
- An existing model reaching another platform is no longer marked high impact.

## [1.6.1] - 2026-12-26

### Fixed
- Posts from Meta AI and SpaceX Super Intelligence (Grok) appeared without a
  summary, because the text on their pages was not recognised.

## [1.6.0] - 2026-12-26

### Added
- Announcements from Cohere, Cursor, DeepSeek, Groq, Meta AI, Replit and xAI
  (now SpaceX Super Intelligence). They have no working RSS feed, so posts are
  read from their news pages.

### Deprecated
- `rawContent` in the public API is now always null, and will be removed in the
  next major version. It held the source's own text, which is not ours to
  republish. Use `sourceUrl` to reach the original.

### Fixed
- Stories from general outlets that mention AI only in passing, such as gift
  guides, are no longer added.

## [1.5.0] - 2026-12-26

### Added
- The News Scan panel shows real figures: sources switched on, and items added,
  high interest and unverified in the last 24 hours. The public API returns the
  same figures from `/api/v1/news/status`.

### Removed
- The "Next scan" countdown. It did not match when scans run.

### Fixed
- News is sorted by publication date, so older stories from a newly added
  source no longer appear as new.
- Stories from general outlets are kept only when they mention AI. The check
  matched parts of words, so many unrelated stories were included.
- "Last scan" shows when sources were last checked, not when the last new story
  was found.

## [1.4.0] - 2026-12-26

### Added
- News & Gossip can be filtered by source type: Major Outlet, Tech Blog and
  Newsletter. The public API accepts the same filter as `sourceType` on
  `/api/v1/news`.

### Removed
- Social Media and Community Forum no longer appear as source types, because
  nothing is collected from them.

## [1.3.1] - 2026-12-26

### Fixed
- AI summaries no longer add details that the source did not give. Summaries of
  vendor posts are now written from the full post where the site allows it, and
  where there is too little text the source's own words are shown instead.
- "High impact" is now kept for new models, price changes, breaking changes and
  policy changes that customers must act on. Most posts were being marked.

## [1.3.0] - 2026-12-26

### Added
- Anthropic's own announcements now appear in the feed and on its vendor page.
  Anthropic has no RSS feed, so posts are read from its newsroom page.

## [1.2.0] - 2026-12-24

### Added
- The Aukizan owl wears a Santa hat from 1 December to 6 January each year, in
  the sidebar, the phone header and on the login page.

### Changed
- The "Falling snow" switch under Settings, Appearance is now "Festive
  decorations" and controls both the snow and the hat. Anyone who had turned
  the snow off keeps both off.

## [1.1.0] - 2026-12-24

### Added
- Snow falls behind every page from 1 December to 6 January each year, in both
  the light and dark themes. It can be turned off under Settings, Appearance,
  and stays off on devices set to reduce motion.

## [1.0.3] - 2026-12-20

### Fixed
- The API was unavailable for about 35 minutes on 20 December after an update
  to the Anthropic SDK: every request failed until the previous deployment was
  restored. The API build now includes the tracing library the new SDK needs,
  and the checks now load the built API, so this kind of failure is caught
  before it reaches production.

## [1.0.2] - 2026-12-20

### Security
- Zod updated from 3 to 4.6.6. This closes a memory exhaustion issue when
  validating oversized collections. The API's validation and the account
  settings form now run on Zod 4. Error responses from the API are unchanged.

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

[Unreleased]: https://github.com/JayIkaz/AI-Watch/compare/v1.14.0...HEAD
[1.15.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.14.2...v1.15.0
[1.14.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.13.1...v1.14.0
[1.13.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.13.0...v1.13.1
[1.13.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.12.1...v1.13.0
[1.12.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.12.0...v1.12.1
[1.12.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.7.1...v1.8.0
[1.7.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.6.3...v1.7.0
[1.6.3]: https://github.com/JayIkaz/AI-Watch/compare/v1.6.2...v1.6.3
[1.6.2]: https://github.com/JayIkaz/AI-Watch/compare/v1.6.1...v1.6.2
[1.6.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.3...v1.1.0
[1.0.3]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/JayIkaz/AI-Watch/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JayIkaz/AI-Watch/releases/tag/v1.0.0
