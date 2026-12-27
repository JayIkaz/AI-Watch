import { z } from "zod/v4";
import { siteUrl } from "./email";
import { describeSlot } from "./schedule";

const COMPANY = [
  "Auvane Limited, trading as Aukizan. Registered in England and Wales, company number 13726607.",
  "Registered office: 61 Bridge Street, Kington, United Kingdom, HR5 3DJ.",
];

const https = z.url({ protocol: /^https$/ });
export const briefContentSchema = z.object({
  headline: z.string().min(1),
  summary: z.array(z.string().min(1)).min(1).max(6),
  items: z.array(z.object({
    label: z.string().min(1),
    title: z.string().min(1),
    changed: z.string().min(1),
    means: z.string().min(1),
    action: z.string().min(1),
    sourceName: z.string().min(1),
    sourceUrl: https,
  })).min(1).max(7),
  dates: z.array(z.object({ date: z.string().min(1), text: z.string().min(1) })).max(6).default([]),
});
export type BriefContent = z.infer<typeof briefContentSchema>;
export interface EmailMessage { subject: string; text: string; html: string }

const INK = "#211A35";
const MUTED = "#575066";
const PURPLE = "#5B45C9";
const LINE = "#DDD3BC";
const PAPER = "#FAF7EF";
const SANS = "font-family:Arial,Helvetica,sans-serif;";
const SERIF = "font-family:Georgia,'Times New Roman',serif;";

const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const para = (html: string, size = 16, colour = INK, gap = 16) =>
  `<p style="margin:0 0 ${gap}px;${SANS}font-size:${size}px;line-height:1.6;color:${colour};">${html}</p>`;
const h1 = (text: string) => `<h1 style="margin:0 0 14px;${SERIF}font-size:27px;line-height:1.25;color:${INK};">${esc(text)}</h1>`;
const h2 = (text: string) => `<h2 style="margin:0 0 12px;${SERIF}font-size:20px;line-height:1.3;color:${INK};">${esc(text)}</h2>`;
const rule = `<div style="border-top:1px solid ${LINE};margin:22px 0;font-size:0;line-height:0;">&nbsp;</div>`;
const link = (href: string, text: string, colour = PURPLE) => `<a href="${esc(href)}" style="color:${colour};">${esc(text)}</a>`;
const button = (href: string, text: string) =>
  `<p style="margin:8px 0 24px;"><a href="${esc(href)}" style="display:inline-block;background:${PURPLE};color:#FFFFFF;${SANS}font-size:16px;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:8px;">${esc(text)}</a></p>`;
const panel = (html: string, colour: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${colour};border-radius:8px;"><tr><td style="padding:16px 18px;">${html}</td></tr></table>`;

// The logo is decoration, because the name beside it is text and still shows
// when images are blocked.
function layout(title: string, preview: string, body: string, footer: string, aside = ""): string {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="padding:0 4px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="56" valign="middle"><img src="${esc(siteUrl())}/images/email-logo.png" width="48" height="48" alt="" style="display:block;border:0;"></td>
<td valign="middle" style="${SERIF}font-size:23px;font-weight:700;color:${INK};">Aukizan</td>
<td valign="middle" align="right" style="${SANS}font-size:13px;line-height:1.4;color:${MUTED};">${aside}</td>
</tr></table>
</td></tr>
<tr><td style="background:#FFFFFF;border:1px solid ${LINE};border-radius:12px;padding:28px 24px;">
${body}
</td></tr>
<tr><td style="padding:18px 4px 0;">
${para(`${footer}<br><br>${COMPANY.map(esc).join("<br>")}`, 12, MUTED, 0)}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

const links = (token: string) => ({
  preferences: `${siteUrl()}/preferences?token=${token}`,
  unsubscribe: `${siteUrl()}/unsubscribe?token=${token}`,
  privacy: `${siteUrl()}/privacy`,
});
const subscriberFooter = (token: string) => {
  const to = links(token);
  return `You're receiving this email because you signed up at aukizan.com.<br>${link(to.preferences, "Change delivery preferences", MUTED)} &nbsp;|&nbsp; ${link(to.unsubscribe, "Unsubscribe", MUTED)} &nbsp;|&nbsp; ${link(to.privacy, "Privacy", MUTED)}`;
};
const subscriberFooterText = (token: string) => {
  const to = links(token);
  return `You're receiving this email because you signed up at aukizan.com.
Change delivery preferences: ${to.preferences}
Unsubscribe: ${to.unsubscribe}
Privacy: ${to.privacy}

${COMPANY.join("\n")}
`;
};

export function confirmationEmail(token: string): EmailMessage {
  const url = `${siteUrl()}/subscribe/confirm?token=${token}`;
  const privacy = `${siteUrl()}/privacy`;
  const what = "Each week, we'll bring you the latest updates from major AI providers, explain what they mean for your business, and highlight anything worth acting on.";
  const promise = "No unnecessary jargon. No information overload. Just the updates that matter, delivered once a week.";
  const ignore = "If you didn't sign up for the Aukizan Weekly Brief, there's nothing you need to do. Simply ignore this email and you won't hear from us again.";
  return {
    subject: "Please confirm your email address",
    text: `Please confirm your email address

Thanks for signing up to the Aukizan Weekly Brief.

${what}

${promise}

To get started, please confirm your email address:
${url}

This confirmation link is valid for 7 days.

${ignore}

The Aukizan Team

Privacy: ${privacy}

${COMPANY.join("\n")}
`,
    html: layout("Please confirm your email address", "One click and your weekly AI updates are on the way.",
      h1("Please confirm your email address")
      + para("Thanks for signing up to the Aukizan Weekly Brief.")
      + para(what) + para(promise)
      + para("To get started, please confirm your email address below.")
      + button(url, "Confirm my email address")
      + para("This confirmation link is valid for 7 days.", 14, MUTED, 10)
      + para(ignore, 14, MUTED)
      + para("The Aukizan Team", 16, INK, 0),
      link(privacy, "Privacy", MUTED)),
  };
}

export function welcomeEmail(token: string, firstSend: Date): EmailMessage {
  const when = describeSlot(firstSend);
  const { preferences } = links(token);
  const expect: [string, string][] = [
    ["The latest AI developments", "A clear breakdown of 3–5 important updates from leading AI providers, including what's changed, why it matters and whether there's anything you need to do."],
    ["UK regulatory updates", "One relevant UK AI regulation or policy update, with key dates and practical implications to help you stay informed."],
    ["Reliable sources", "Links to the original sources, so you can explore the details and verify the information for yourself."],
  ];
  const why = "We know keeping up with AI developments can be time-consuming. That's why we focus on the updates that really matter to your business.";
  const read = "We read every response, and your feedback helps us focus on the developments that matter most to businesses like yours.";
  return {
    subject: "Welcome to the Aukizan Weekly Brief",
    text: `You're all set!

Welcome to the Aukizan Weekly Brief. It's great to have you with us.

Your first update will arrive on ${when}.

Would another day or time suit you better? You can change your delivery preferences whenever you like:
${preferences}

HERE'S WHAT YOU CAN EXPECT EACH WEEK

${why}

${expect.map(([title, body]) => `${title}\n${body}`).join("\n\n")}

HELP US MAKE YOUR UPDATES MORE RELEVANT

Which AI platforms or providers does your business currently use?
Simply reply to this email and let us know.

${read}

Thanks for joining us.

The Aukizan Team

${subscriberFooterText(token)}`,
    html: layout("Welcome to the Aukizan Weekly Brief", `Your first update will arrive on ${when}.`,
      h1("You're all set!")
      + para("Welcome to the Aukizan Weekly Brief. It's great to have you with us.")
      + para(`Your first update will arrive on <strong>${esc(when)}</strong>.`)
      + para("Would another day or time suit you better? You can change your delivery preferences whenever you like.")
      + button(preferences, "Change my delivery preferences")
      + h2("Here's what you can expect each week") + para(why)
      + expect.map(([title, body]) => para(`<strong>${esc(title)}</strong><br>${esc(body)}`)).join("")
      + rule + h2("Help us make your updates more relevant")
      + para("<strong>Which AI platforms or providers does your business currently use?</strong><br>Simply reply to this email and let us know.")
      + para(read) + para("Thanks for joining us.") + para("The Aukizan Team", 16, INK, 0),
      subscriberFooter(token)),
  };
}

export function briefEmail(subject: string, content: BriefContent, sentOn: Date, token: string): EmailMessage {
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(sentOn).replace(",", "");
  const field = (name: string, value: string, colour: string) =>
    para(`<strong style="font-size:13px;color:${colour};">${name}</strong><br>${esc(value)}`, 16, INK, 12);
  const items = content.items.map((item) =>
    `${rule}<p style="margin:0 0 4px;${SANS}font-size:13px;font-weight:700;color:${MUTED};">${esc(item.label)}</p>${h2(item.title)}`
    + field("What changed", item.changed, MUTED)
    + field("What this means for your business", item.means, MUTED)
    + field("What to do", item.action, PURPLE)
    + para(link(item.sourceUrl, `Read the source: ${item.sourceName}`), 14, INK, 0)).join("");
  const dates = content.dates.length
    ? rule + h2("Here's what to keep an eye on") + para(content.dates.map((d) => `<strong>${esc(d.date)}:</strong> ${esc(d.text)}`).join("<br>"), 16, INK, 0)
    : "";
  return {
    subject,
    text: `AUKIZAN WEEKLY BRIEF
${date}

${content.headline}

HERE'S WHAT YOU NEED TO KNOW
${content.summary.map((s, i) => `${i + 1}. ${s}`).join("\n")}

${content.items.map((item) => `----------------------------------------
${item.label}
${item.title}

What changed: ${item.changed}

What this means for your business: ${item.means}

What to do: ${item.action}

Source: ${item.sourceUrl}`).join("\n\n")}
${content.dates.length ? `\n----------------------------------------\nHERE'S WHAT TO KEEP AN EYE ON\n${content.dates.map((d) => `${d.date}: ${d.text}`).join("\n")}\n` : ""}
Which AI platforms or providers does your business currently use? Simply reply to this email and let us know.

AI moves quickly. We help you keep up with what matters.
The Aukizan Team

${subscriberFooterText(token)}`,
    html: layout(subject, content.summary[0]!,
      h1(content.headline)
      + panel(para("<strong>Here's what you need to know</strong>", 14, INK, 8) + para(content.summary.map((s, i) => `${i + 1}. ${esc(s)}`).join("<br>"), 16, INK, 0), PAPER)
      + items + dates
      + `<div style="height:24px;font-size:0;line-height:0;">&nbsp;</div>`
      + panel(para("<strong>Which AI platforms or providers does your business currently use?</strong> Simply reply to this email and let us know.", 16, INK, 0), "#F1EEFC")
      + para("<br>AI moves quickly. We help you keep up with what matters.<br>The Aukizan Team", 16, INK, 0),
      subscriberFooter(token), `Weekly Brief<br>${esc(date)}`),
  };
}

// The copy that goes to the owner. It is the real email with an approval link
// above it.
export function approvalEmail(subject: string, content: BriefContent, week: string, approvalToken: string): EmailMessage {
  const url = `${siteUrl()}/brief/approve?token=${approvalToken}`;
  const monday = new Date(`${week}T08:00:00Z`);
  const brief = briefEmail(subject, content, monday, "0".repeat(48));
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long" }).format(monday);
  const note = `For approval: the brief for the week of Monday ${day}. Nothing is sent until you approve it. Approve it before 8am that Monday so that nobody misses it. The preference and unsubscribe links in this copy do not work.`;
  return {
    subject: `For approval: ${subject}`,
    text: `${note}\n\nApprove: ${url}\n\n${brief.text}`,
    html: brief.html.replace(/(<body[^>]*>)/, `$1<div style="padding:20px;background:#FFFFFF;border-bottom:3px solid ${PURPLE};">${para(esc(note))}${button(url, "Review and approve")}</div>`),
  };
}
