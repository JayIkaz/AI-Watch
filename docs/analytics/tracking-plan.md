# Tracking plan

## Weekly brief signup

| Question | Metric | Source |
|---|---|---|
| How many people subscribe? | Subscribers with status `confirmed` | `subscribers` |
| Which channels bring them? | Confirmed subscribers by `source` and `campaign` | `subscribers` |
| How many confirm? | `subscription_confirmed` divided by `confirmation_sent`, per subscriber | `subscriber_events` |
| Which days and times are popular? | Confirmed subscribers by `send_day` and `send_hour`, and `delivery_time_changed` | `subscribers`, `subscriber_events` |
| Is each issue delivered? | Rows with `sent_at`, per issue | `brief_deliveries` |
| How many leave? | `subscription_ended` per week | `subscriber_events` |

Events are added by `artifacts/api-server/src/routes/subscribers.ts` and never
changed. They hold no email addresses.

`source` comes from `ref` on the link, then `utm_source`, then the referring
website. `campaign` comes from `post`, then `utm_campaign`. Links in posts should
carry `ref` and `post`, because some browsers and extensions remove `utm_`
labels. For example `https://www.aukizan.com/?ref=linkedin&post=ico-test`.
Use letters, numbers, dots, hyphens and underscores only, up to 60 characters.

## Accounts

| Question | Metric | Source |
|---|---|---|
| How many people have an account? | Users with `email_confirmed_at` set | `auth.users` |
| Do they use email or GitHub? | Users by `provider` | `auth.identities` |

No events are recorded for sign-in. An unconfirmed user asked for a code and
never entered it.

## Page views
Vercel Web Analytics, without cookies. Page paths only.
From 1.11.0, `/` is the landing page and `/feed` is the main feed. Before that,
`/` was the main feed, so do not compare the two periods for `/`.
From 1.15.0, paths that start with `/updates/` show which updates people open.

## How long data is kept
Unconfirmed addresses and their events are deleted after 30 days, the next time
somebody signs up. Other rows are kept until the person asks for deletion.
