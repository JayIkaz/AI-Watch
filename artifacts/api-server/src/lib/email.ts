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

// The website does not pass /api requests on, so mail apps call the API itself.
const apiUrl = () => (process.env.PUBLIC_API_URL || "https://ai-watch-api-server.vercel.app").replace(/\/+$/, "");

// Lets mail apps show their own unsubscribe button. Goes on every email to a
// confirmed subscriber.
export const unsubscribeHeaders = (token: string) => ({
  "List-Unsubscribe": `<${apiUrl()}/api/v1/subscribers/unsubscribe?token=${token}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

// Returns true if Resend accepted the email. Never logs the address.
export async function sendEmail(
  to: string,
  message: { subject: string; text: string; html: string },
  idempotencyKey: string,
  headers?: Record<string, string>,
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
      body: JSON.stringify({ from: settings.from, to: [to], reply_to: settings.replyTo, headers, ...message }),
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
