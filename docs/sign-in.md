# Sign-in

People sign in with a code sent by email, or with GitHub. Supabase Auth
(project `aukizan-prod`) handles both. An account is not needed to read the site.

A code is used rather than a link because company mail scanners open links, and
a sign-in link only works once.

## Supabase settings
These are set in the dashboard, not in this repository.

1. **Authentication > Emails > SMTP Settings.** Turn on custom SMTP. Without it,
   Supabase only sends to members of the project team.
   - Sender email `brief@aukizan.com`, sender name `Aukizan`
   - Host `smtp.resend.com`, port `465`, username `resend`
   - Password: a Resend API key with sending access to `aukizan.com` only
2. **Authentication > Emails > Templates.** Use the subject
   `Your Aukizan sign-in code` and the contents of
   `docs/email-templates/sign-in-code.html` for both templates:
   - **Confirm sign up**, which new addresses get
   - **Magic link or OTP**, which existing accounts get
3. **Authentication > Rate Limits.** Set emails per hour to `10`. The Resend
   allowance is 100 emails a day, shared with the weekly brief and African News Feed.
4. **Authentication > Sign In / Providers > Email.** Keep **Confirm email** on.
   Admins are recognised by email address (`ADMIN_EMAILS`), so turning it off
   would let anybody register an admin's address and use admin actions. Set the
   code to 6 digits and its expiry to 900 seconds.

5. **Authentication > Bot and Abuse Protection.** Turn on CAPTCHA protection,
   choose Turnstile and enter the widget's secret key.

## Bot check
Cloudflare Turnstile checks each request for a code. Most people never see it.
The code is in `artifacts/aiwatch/src/hooks/useTurnstile.ts`.

- The widget is in the Cloudflare dashboard, in Managed mode, with the hostname
  `aukizan.com` (this covers `www`) and the hostname of any Vercel preview used
  for testing.
- The site key is public. It goes in `VITE_TURNSTILE_SITE_KEY` on the
  `ai-watch-aiwatch` project in Vercel, for Production and Preview. Redeploy
  after changing it.
- The secret key goes in Supabase only.
- Deploy the site key before turning CAPTCHA protection on. With protection on
  and no site key, nobody can get a code. To undo it, turn protection off in
  Supabase first.

## Accounts
An email and a GitHub account with the same confirmed address are one account.
