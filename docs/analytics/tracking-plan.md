# Tracking plan

## Weekly brief signup

| Question | Metric | Source |
|---|---|---|
| How many people subscribe? | Subscribers with status `confirmed` | `subscribers` |
| Which channels bring them? | Confirmed subscribers by `source` and `campaign` | `subscribers` |
| How many confirm? | `subscription_confirmed` divided by `confirmation_sent`, per subscriber | `subscriber_events` |
| How many leave? | `subscription_ended` per week | `subscriber_events` |

Events are added by `artifacts/api-server/src/routes/subscribers.ts` and never
changed. They hold no email addresses.

`source` comes from `utm_source` on the link, or the referring website.
`campaign` comes from `utm_campaign`. Links in posts should carry both, for
example `https://www.aukizan.com/?utm_source=linkedin&utm_campaign=ico-test`.

## Page views
Vercel Web Analytics, without cookies. Page paths only.

## How long data is kept
Unconfirmed addresses and their events are deleted after 30 days, the next time
somebody signs up. Other rows are kept until the person asks for deletion.
