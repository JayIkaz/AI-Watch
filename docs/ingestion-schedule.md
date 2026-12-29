# Ingestion schedule

Ingestion runs on GitHub (`.github/workflows/ingest.yml`). Three things start it:

1. **Vercel Cron**, at 40 minutes past every second hour. It calls
   `/api/cron/ingestion`, which asks GitHub to start the workflow. It does
   nothing if a vendor run started in the past hour.
2. **GitHub's own schedule**, at 17 minutes past every second hour. This is the
   backup. GitHub delays and skips scheduled runs: from 15 to 29 December 2026 it
   started 39, about 2.8 a day against 4 planned.
3. **The admin buttons** in the sidebar and on News & Gossip. Each one starts
   only its own part, vendors or news.

The work stays on GitHub because it is free there and has no 800-second limit.
Vercel has no `ANTHROPIC_API_KEY`, so the API must never run ingestion itself: it
would fall back to simple rules and publish poor summaries and labels.

## The token
`GITHUB_DISPATCH_TOKEN` is set on the `ai-watch-api-server` project in Vercel,
for Production only. It is a fine-grained personal access token:

- Resource owner `JayIkaz`, repository access `AI-Watch` only
- Repository permission **Actions: Read and write**, and nothing else
- An expiry date. Put a reminder in a calendar for the week before

To replace it, create a new token, change the value in Vercel, redeploy, then
delete the old token in GitHub.

If the job cannot be started, `BRIEF_REVIEW_TO` gets an email, at most once a day.
