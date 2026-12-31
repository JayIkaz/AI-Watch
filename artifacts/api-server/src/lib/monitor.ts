import { createHash } from "node:crypto";
import { runMonitor, type MonitorResult } from "@workspace/monitor";
import { sendEmail } from "./email";
import { monitorAlertEmail, monitorSummaryEmail } from "./emailTemplates";
import { logger } from "./logger";
import { ukDate, ukHour, weekOf } from "./schedule";

const RUNS = "/repos/JayIkaz/AI-Watch/actions/workflows/monitor.yml/runs?per_page=1";

// GitHub stops scheduled workflows in a public repository that is quiet for 60
// days, so the backup needs watching too. If GitHub itself cannot be asked,
// that is logged and not reported: it says nothing about the four sites.
async function backupHasStopped(now: Date): Promise<boolean> {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  try {
    const response = (await fetch(`${process.env.GITHUB_API_URL || "https://api.github.com"}${RUNS}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "aukizan-api", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(10_000),
    })) as unknown as { ok: boolean; status: number; json(): Promise<unknown> };
    if (!response.ok) {
      logger.warn({ status: response.status }, "Could not check the backup monitor");
      return false;
    }
    const { workflow_runs: runs } = (await response.json()) as { workflow_runs: { created_at: string }[] };
    return !runs[0] || now.getTime() - Date.parse(runs[0].created_at) > 48 * 60 * 60 * 1000;
  } catch {
    logger.warn("Could not check the backup monitor");
    return false;
  }
}

export async function monitor(now = new Date(), check: () => Promise<MonitorResult> = runMonitor) {
  const [result, stopped] = await Promise.all([check(), backupHasStopped(now)]);
  const problems = [...result.problems];
  if (stopped) problems.push({ id: "backup", site: "Monitoring", text: "The backup monitor on GitHub has not run for 48 hours." });

  const to = process.env.ALERT_TO || process.env.BRIEF_REVIEW_TO;
  const summary = { problems: problems.map((p) => p.id), emailed: false };
  if (problems.length > 0) {
    // Resend ignores a repeated key for 24 hours. The key is the day and the
    // message, so a lasting fault sends one email a day, and a new one sends
    // its own straight away.
    const message = monitorAlertEmail(problems);
    const key = createHash("sha256").update(message.text).digest("hex").slice(0, 16);
    logger.error(summary, "Monitor found problems");
    if (to) summary.emailed = await sendEmail(to, message, `monitor-${ukDate(now)}-${key}`);
  } else if (to && ukDate(now) === weekOf(now) && ukHour(now) === 9) {
    // Monday, 9am: proof that alerts still work. If it does not come, they do not.
    summary.emailed = await sendEmail(to, monitorSummaryEmail(result.checked, result.notes), `monitor-weekly-${ukDate(now)}`);
  }
  if (!to) logger.error("Monitor has nobody to email: set ALERT_TO or BRIEF_REVIEW_TO");
  return summary;
}
