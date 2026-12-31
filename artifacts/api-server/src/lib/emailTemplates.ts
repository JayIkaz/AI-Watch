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

const INK = "#120E22";
const MUTED = "#443D57";
const PURPLE = "#4B35BD";
const LILAC = "#ECE8FD";
const PAPER = "#FAF7EF";
const SANS = "font-family:Arial,Helvetica,sans-serif;";
const SERIF = "font-family:Georgia,'Times New Roman',serif;";

const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Escapes text, and keeps model names such as GPT-4o on one line.
const copy = (value: string) => esc(value).replace(/\bGPT-[\w.]*\w/g, `<span style="white-space:nowrap;">$&</span>`);
const table = (rows: string, style = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"${style ? ` style="${style}"` : ""}>${rows}</table>`;
const para = (html: string, size = 16, colour = INK, gap = 14) =>
  `<p style="margin:0 0 ${gap}px;${SANS}font-size:${size}px;line-height:1.55;color:${colour};">${html}</p>`;
const heading = (tag: "h1" | "h2", text: string, size: number, gap: number, colour = INK) =>
  `<${tag} style="margin:0 0 ${gap}px;${SERIF}font-size:${size}px;font-weight:700;line-height:1.22;color:${colour};">${copy(text)}</${tag}>`;
const link = (href: string, text: string, colour = PURPLE) => `<a href="${esc(href)}" style="color:${colour};">${esc(text)}</a>`;
const button = (href: string, text: string) =>
  `<p style="margin:8px 0 24px;"><a href="${esc(href)}" style="display:inline-block;background:${PURPLE};color:#FFFFFF;${SANS}font-size:16px;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:8px;">${esc(text)}</a></p>`;
const panel = (html: string) =>
  table(`<tr><td bgcolor="${LILAC}" style="background:${LILAC};border-radius:6px;padding:16px 18px;">${html}</td></tr>`);
const section = (html: string, padding = "30px 24px 28px") =>
  `<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;padding:${padding};">${html}</td></tr>`;
const lastSection = (html: string) =>
  `<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:0 0 12px 12px;padding:26px 24px;">${html}</td></tr>`;
const gap = `<tr><td height="8" style="height:8px;font-size:0;line-height:0;">&nbsp;</td></tr>`;

// The body is a list of table rows, made with section() and lastSection(). The
// logo is decoration, because the name beside it is text and still shows when
// images are blocked.
function layout(title: string, preview: string, rows: string, footer: string, aside = ""): string {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${PAPER}" style="background:${PAPER};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td bgcolor="${INK}" style="background:${INK};border-radius:12px 12px 0 0;padding:18px 24px;">
${table(`<tr>
<td width="58" valign="middle"><img src="${esc(siteUrl())}/images/email-logo.png" width="48" height="48" alt="" style="display:block;border:0;"></td>
<td valign="middle" style="${SERIF}font-size:24px;font-weight:700;color:#FFFFFF;">Aukizan</td>
<td valign="middle" align="right" style="${SANS}font-size:13px;line-height:1.4;color:#E4DFF5;">${aside}</td>
</tr>`)}
</td></tr>
${rows}
<tr><td style="padding:18px 4px 0;">
${para(`${footer}<br><br>${COMPANY.map(esc).join("<br>")}`, 12, MUTED, 0)}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

const QUESTION = "Which AI tools does your business use?";
const REPLY = "Reply and tell us. We read every reply, and it helps us decide what to cover.";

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
  const title = "Please confirm your email address";
  const thanks = "Thanks for signing up to the Aukizan Weekly Brief.";
  const what = "Once a week, we'll tell you what changed at the big AI vendors, what it means for your business and whether you need to do anything about it.";
  const start = "Confirm your address and we'll get started.";
  const small = "The link works for 7 days. If you didn't sign up, ignore this email and you won't hear from us again.";
  return {
    subject: title,
    text: `${title}

${thanks}

${what}

${start}
${url}

${small}

The Aukizan Team

Privacy: ${privacy}

${COMPANY.join("\n")}
`,
    html: layout(title, start,
      lastSection(heading("h1", title, 30, 16) + para(thanks) + para(what) + para(start)
        + button(url, "Confirm my email address")
        + para(small, 14, MUTED, 18) + para("The Aukizan Team", 16, INK, 0)),
      link(privacy, "Privacy", MUTED)),
  };
}

export function welcomeEmail(token: string, firstSend: Date): EmailMessage {
  const when = describeSlot(firstSend);
  const { preferences } = links(token);
  const thanks = "Thanks for joining the Aukizan Weekly Brief.";
  const change = "If another day or time suits you better, change it whenever you like.";
  const expect: [string, string][] = [
    ["Three to five updates from the big AI vendors.", "What changed, what it means for your business and what to do about it."],
    ["One UK rule or policy worth knowing about.", "With any dates you need to keep in mind."],
    ["A link to every original source.", "So you can check our work."],
  ];
  return {
    subject: "Welcome to the Aukizan Weekly Brief",
    text: `You're all set!

${thanks}

Your first one arrives on ${when}. ${change}
${preferences}

WHAT YOU'LL GET EACH WEEK

${expect.map(([title, body]) => `${title} ${body}`).join("\n\n")}

${QUESTION.toUpperCase()}

${REPLY}

The Aukizan Team

${subscriberFooterText(token)}`,
    html: layout("Welcome to the Aukizan Weekly Brief", `Your first brief arrives on ${when}.`,
      section(heading("h1", "You're all set!", 30, 16) + para(thanks)
        + para(`Your first one arrives on <strong>${esc(when)}</strong>. ${change}`)
        + button(preferences, "Change my delivery preferences")
        + heading("h2", "What you'll get each week", 22, 12)
        + expect.map(([title, body]) => para(`<strong>${esc(title)}</strong> ${esc(body)}`)).join(""), "30px 24px 14px")
      + gap
      + lastSection(heading("h2", QUESTION, 22, 10) + para(REPLY, 16, INK, 18) + para("The Aukizan Team", 16, INK, 0)),
      subscriberFooter(token)),
  };
}

// "14 January" becomes a calendar tile. Any other wording is shown as written.
function dateRow({ date, text }: BriefContent["dates"][number]): string {
  const [, day, month] = /^(\d{1,2}) ([A-Z][a-z]{2,})$/.exec(date) ?? [];
  const label = day && month
    ? `<span style="${SERIF}font-size:22px;color:${INK};">${day}</span><br>${month.slice(0, 3)}`
    : copy(date);
  const tile = table(`<tr><td align="center" bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:6px;padding:7px 4px;${SANS}font-size:12px;font-weight:700;line-height:1.2;color:${PURPLE};">${label}</td></tr>`);
  return `<tr><td width="64" valign="top" style="padding:0 0 10px;">${tile}</td><td valign="middle" style="padding:0 0 10px 14px;">${para(copy(text), 15, "#FFFFFF", 0)}</td></tr>`;
}

export function briefEmail(subject: string, content: BriefContent, sentOn: Date, token: string): EmailMessage {
  const day = (style: "long" | "short") => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: style, day: "numeric", month: style, year: "numeric" }).format(sentOn).replace(",", "");
  const summary = table(content.summary.map((text, i) =>
    `<tr><td width="34" valign="top" style="${SERIF}font-size:24px;font-weight:700;line-height:1.1;color:${PURPLE};padding:0 0 14px;">${i + 1}</td><td style="padding:0 0 14px;">${para(copy(text), 16, INK, 0)}</td></tr>`).join(""));
  const items = content.items.map((item) => gap + section(
    para(`<strong>${esc(item.label)}</strong>`, 14, PURPLE, 4)
    + heading("h2", item.title, 24, 14)
    + panel(para("<strong>Do this</strong>", 15, PURPLE, 4) + para(copy(item.action), 16, INK, 0))
    + `<div style="height:16px;font-size:0;line-height:0;">&nbsp;</div>`
    + para(`<strong>Why it matters.</strong> ${copy(item.means)}`)
    + para(`<strong>What changed.</strong> ${copy(item.changed)}`)
    + para(link(item.sourceUrl, `Read the source: ${item.sourceName}`), 14, INK, 0))).join("");
  const dates = content.dates.length
    ? `<tr><td bgcolor="${INK}" style="background:${INK};padding:26px 24px 16px;">${heading("h2", "Dates for your diary", 22, 16, "#FFFFFF")}${table(content.dates.map(dateRow).join(""))}</td></tr>`
    : gap;
  return {
    subject,
    text: `AUKIZAN WEEKLY BRIEF
${day("long")}

${content.headline}

${content.summary.map((s, i) => `${i + 1}. ${s}`).join("\n")}

${content.items.map((item) => `----------------------------------------
${item.label}
${item.title}

Do this: ${item.action}

Why it matters: ${item.means}

What changed: ${item.changed}

Source: ${item.sourceUrl}`).join("\n\n")}
${content.dates.length ? `\n----------------------------------------\nDATES FOR YOUR DIARY\n${content.dates.map((d) => `${d.date}: ${d.text}`).join("\n")}\n` : ""}
${QUESTION} ${REPLY}

AI moves quickly. We help you keep up with what matters.
The Aukizan Team

${subscriberFooterText(token)}`,
    html: layout(subject, content.summary[0]!,
      section(heading("h1", content.headline, 34, 20) + summary, "30px 24px 16px")
      + items + dates
      + lastSection(para(`<strong>${QUESTION}</strong><br>${REPLY}`, 16, INK, 20)
        + para("AI moves quickly. We help you keep up with what matters.<br>The Aukizan Team", 16, INK, 0)),
      subscriberFooter(token), `Weekly Brief<br>${esc(day("short"))}`),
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

// Goes to the owner when Vercel cannot start the ingestion job on GitHub.
export function ingestionAlertEmail(problem: string, lastRun: Date | null): EmailMessage {
  const subject = "Aukizan could not start its update check";
  const when = lastRun
    ? `The last check started on ${new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", dateStyle: "long", timeStyle: "short" }).format(lastRun)}.`
    : "No earlier check is recorded.";
  const lines = [
    `${problem}.`,
    when,
    "GitHub's own schedule still runs, but it can be hours late. The steps to replace the token are in docs/ingestion-schedule.md in the repository.",
    "This email is sent at most once a day.",
  ];
  return {
    subject,
    text: lines.join("\n\n"),
    html: layout(subject, problem, lastSection(heading("h1", "The update check did not start", 26, 16) + lines.map(line => para(esc(line))).join("")), "Sent to the owner of Aukizan."),
  };
}

// The wording must be the same every time for the same faults: see monitor.ts.
export function monitorAlertEmail(problems: { site: string; text: string }[]): EmailMessage {
  const sites = [...new Set(problems.map((p) => p.site))];
  const subject = `Alert: problem at ${sites.join(" and ")}`;
  const lines = problems.map((p) => `${p.site}: ${p.text}`);
  const after = "This was checked three times before you were told. You get one email a day while it lasts, and another if something else fails. There is no email when it is fixed. What to do for each fault is in docs/monitoring.md in the AI-Watch repository.";
  return {
    subject,
    text: [...lines, after].join("\n\n"),
    html: layout(subject, lines[0] ?? "", lastSection(heading("h1", subject, 26, 16) + lines.map((line) => para(esc(line))).join("") + para(esc(after), 14, MUTED)), "Sent to the owner of the four sites."),
  };
}

export function monitorSummaryEmail(checked: number, notes: { site: string; text: string }[]): EmailMessage {
  const subject = "Weekly check: all four sites are working";
  const lines = [`All ${checked} checks passed this morning.`, ...notes.map((n) => `${n.site}: ${n.text}`)];
  const after = "This email comes every Monday at 9am. If it does not arrive, either a site has a problem or the alerts have stopped.";
  return {
    subject,
    text: [...lines, after].join("\n\n"),
    html: layout(subject, lines[0] ?? "", lastSection(heading("h1", subject, 26, 16) + lines.map((line) => para(esc(line))).join("") + para(esc(after), 14, MUTED)), "Sent to the owner of the four sites."),
  };
}
