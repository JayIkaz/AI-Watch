# Failure alerts

Aukizan, African News Feed, Product Discovery and Horizon Tuition are watched
from this repository, so that the owner hears about a failure before visitors
report it.

## How it works

| Part | Where | Runs | Tells the owner by |
|---|---|---|---|
| Monitor | `/api/cron/monitor`, started by Vercel Cron | Every 10 minutes | Email through Resend |
| Backup | `.github/workflows/monitor.yml` | Every few hours, when GitHub starts it | GitHub's own "run failed" email |
| Health reports | `/api/health` in each app | When the monitor asks | The monitor |
| Customer errors | Product Discovery only | As they happen | Email through Resend |

Both monitors run the same checks, in `lib/monitor/src/index.ts`. The backup
needs neither Vercel nor Resend, so it still works when either is down. The
monitor in turn reports a backup that has not run for 48 hours, because GitHub
switches off schedules in public repositories that are quiet for 60 days.

A check has to fail three times in a row, five seconds apart, before it is
reported. A lasting fault sends one email a day. A new fault sends its own email
straight away. Nothing is sent when a fault is fixed.

Every Monday at 9am the owner gets a short email saying that all is well, with
anything minor, such as one news feed that has gone quiet. **If that email does
not come and no alert has come either, the alerts themselves have stopped.**

Emails go to `ALERT_TO`, or to `BRIEF_REVIEW_TO` if that is not set.

## What is checked and what to do

| Alert | First thing to do |
|---|---|
| A website, page or form did not answer or gave an error | Open it. If it is down, look at the latest deployment in Vercel (GitHub Pages for Horizon Tuition) and go back to the previous one |
| A page loaded without its usual content | The same. For Horizon Tuition's forms, check that the page still sends to Web3Forms |
| Aukizan: the vendor and update pages gave an error or loaded without their usual content | The frontend project's function logs in Vercel, then `docs/search-pages.md` |
| The database is not answering | Supabase dashboard: is the project paused, restarting or over a limit? |
| The sign-in service is not answering | status.supabase.com, then the Supabase dashboard |
| Aukizan: no check for new updates in 6 hours | The Ingestion workflow in GitHub Actions, then `docs/ingestion-schedule.md` |
| Aukizan: stories published with basic summaries | Credit and the key in the Claude Console, then `ANTHROPIC_API_KEY` in this repository's GitHub secrets |
| Aukizan: the brief is due and nothing is approved | Approve the issue from its review email, or ignore the alert if there is no brief that week |
| Aukizan: subscribers are waiting, or a confirmation email failed | The API's logs in Vercel, then the Resend log |
| News Feed: no publisher read for 14 hours, or no new story for 24 | The Ingestion workflow in that repository |
| News Feed: a quarter of the publishers not read for 48 hours | The log of the latest Ingestion run says what each publisher answered |
| News Feed: the database is near the free limit | Delete old stories or pay for the plan (that repository's `docs/open-items.md`) |
| News Feed: anything about Resend | The Resend dashboard. The account is shared, so this can affect every site |
| News Feed: translation | The DeepL account's usage page |
| Product Discovery: the AI has stopped or is failing | The email names the cause: credit, key, time limit or Claude itself |
| Product Discovery: a page is failing | The runtime logs of `prd-tool` in Vercel, at the time of the email |
| The backup monitor has not run for 48 hours | GitHub > Actions > Monitor: switch it on again |

## What is not covered
- **Whether an enquiry reaches Horizon Tuition's inbox.** The checks see that the
  forms are on the page and that Web3Forms answers. They do not send a test
  enquiry, because the centre would receive it.
- **Single publishers.** One quiet feed is in the Monday email, not an alert.
- **Slow pages.** Only a page that takes more than 10 seconds counts as down.
- **Vercel and Resend down together.** The backup reports it, but hours later.

## Testing it
- **Backup:** GitHub > Actions > Monitor > Run workflow, and tick "Fail on
  purpose". GitHub should email within a few minutes. If not, turn on Actions
  notifications at https://github.com/settings/notifications.
- **On your own computer:** `node lib/monitor/src/run.ts` runs every check and
  prints the result.

## Adding a check
Add an entry to `TARGETS`, or a check to an app's health report. Health reports
are public: say what has stopped, never why, and keep times and counts out of the
text, because a text that changes sends another email.
