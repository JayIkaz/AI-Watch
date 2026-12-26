import { logger } from "./logger";

// Sender details are settings, so the sending domain can change without a code
// change. EMAIL_FROM is the full sender, for example
// "Aukizan <brief@aukizan.com>". Its domain must be verified in Resend.
export function emailSettings() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return null;
  return { apiKey, from, replyTo: process.env.EMAIL_REPLY_TO || undefined };
}

export const siteUrl = () => (process.env.SITE_URL || "https://www.aukizan.com").replace(/\/+$/, "");

const COMPANY =
  "Auvane Limited, trading as Aukizan. Registered in England and Wales, company number 13726607. Registered office: 61 Bridge Street, Kington, United Kingdom, HR5 3DJ.";

export function confirmationEmail(token: string) {
  const link = `${siteUrl()}/subscribe/confirm?token=${token}`;
  const privacy = `${siteUrl()}/privacy`;
  const subject = "Confirm your email for the Aukizan weekly brief";
  const text = `Confirm your email address to get the Aukizan weekly brief:

${link}

The brief covers what changed at the major AI vendors, what it affects and what to do about it. One email a week.

The link works for 7 days. If you did not ask for this, ignore this email and nothing more will be sent.

Privacy: ${privacy}

${COMPANY}
`;
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const html = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#FAF7EF;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7EF;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #DDD3BC;border-radius:12px;">
<tr><td style="padding:32px;">
<p style="margin:0 0 24px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#211A35;">Aukizan</p>
<h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#211A35;">Confirm your email address</h1>
<p style="margin:0 0 24px;${font}font-size:16px;line-height:1.6;color:#211A35;">The weekly brief covers what changed at the major AI vendors, what it affects and what to do about it. One email a week.</p>
<p style="margin:0 0 24px;"><a href="${link}" style="display:inline-block;background:#5B45C9;color:#FFFFFF;${font}font-size:16px;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:8px;">Confirm email address</a></p>
<p style="margin:0 0 8px;${font}font-size:14px;line-height:1.6;color:#575066;">If the button does not work, copy this link into your browser:</p>
<p style="margin:0 0 24px;${font}font-size:14px;line-height:1.6;word-break:break-all;"><a href="${link}" style="color:#5B45C9;">${link}</a></p>
<p style="margin:0;${font}font-size:14px;line-height:1.6;color:#575066;">The link works for 7 days. If you did not ask for this, ignore this email and nothing more will be sent.</p>
</td></tr>
</table>
<p style="max-width:560px;margin:20px auto 0;${font}font-size:12px;line-height:1.6;color:#575066;"><a href="${privacy}" style="color:#575066;">Privacy</a><br>${COMPANY}</p>
</td></tr>
</table>
</body>
</html>`;
  return { subject, text, html };
}

// Returns true if Resend accepted the email. Never logs the address.
export async function sendEmail(
  to: string,
  message: { subject: string; text: string; html: string },
  idempotencyKey: string,
): Promise<boolean> {
  const settings = emailSettings();
  if (!settings) return false;
  try {
    // Vercel type-checks this file with settings in which the global Response
    // type is empty, so name the parts that are used.
    const response = (await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: settings.from, to: [to], reply_to: settings.replyTo, ...message }),
      signal: AbortSignal.timeout(10_000),
    })) as unknown as { ok: boolean; status: number; json(): Promise<unknown> };
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { name?: string } | null;
      logger.error({ status: response.status, reason: body?.name }, "Email was not accepted");
      return false;
    }
    return true;
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.name : "unknown" }, "Email could not be sent");
    return false;
  }
}
