# Weekly brief

One issue a week. It goes to each subscriber once, at the day and time they
chose. Nothing is sent until the owner approves the issue.

## Each week
1. Add a draft to `brief_issues`. `week_of` is the Monday of the week it goes out.
   `content` must match `briefContentSchema` in
   `artifacts/api-server/src/lib/emailTemplates.ts`. `approval_token` is 48
   random hexadecimal characters.
2. Within an hour, the draft is emailed to `BRIEF_REVIEW_TO` with an approval link.
3. To change a draft, edit the row and set `preview_sent_at` to null. The new
   version is emailed within the hour.
4. Approve it before 8am on the Monday. The first subscribers are due then.

## How sending works
- Vercel Cron calls `/api/cron/brief` every hour, with `CRON_SECRET`.
- `subscribers.next_send_at` says when each person is next due. Times are UK
  times, so they follow the clock changes.
- Only the approved issue for the current week is sent. An old issue never goes out.
- If there is no approved issue at somebody's time, they get it later the same day
  once it is approved. After that they wait for the following week.
- A row in `brief_deliveries` is claimed before each email, so nobody gets an
  issue twice. A failed email is tried again an hour later.
- A row with an empty `sent_at` means the job stopped part-way. The person may or
  may not have received the email. It is not sent again automatically.
- `BRIEF_DAILY_EMAIL_LIMIT` protects the Resend allowance, which other sites
  share. Anyone over the limit is sent to when there is room, in the same week.
