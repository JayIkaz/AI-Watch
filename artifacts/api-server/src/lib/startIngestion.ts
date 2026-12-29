import { db, ingestionRunsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { sendEmail } from "./email";
import { ingestionAlertEmail } from "./emailTemplates";
import { logger } from "./logger";
import { ukDate } from "./schedule";

// Ingestion runs on GitHub, never here: the workflow has the AI key and no short
// time limit. Vercel Cron and the admin buttons start it through the GitHub API,
// because GitHub's own schedule delays or skips runs.
const WORKFLOW = "/repos/JayIkaz/AI-Watch/actions/workflows/ingest.yml/dispatches";
const RECENT = 60 * 60 * 1000;

// Returns null when GitHub accepted the request, or the reason it did not.
export async function dispatchIngestion(target: "both" | "vendors" | "news"): Promise<string | null> {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) return "GITHUB_DISPATCH_TOKEN is not set in Vercel";
  try {
    // Vercel type-checks this file with settings in which the global Response
    // type is empty, so name the parts that are used.
    const response = (await fetch(`${process.env.GITHUB_API_URL || "https://api.github.com"}${WORKFLOW}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "aukizan-api",
      },
      body: JSON.stringify({ ref: "master", inputs: { target } }),
      signal: AbortSignal.timeout(10_000),
    })) as unknown as { ok: boolean; status: number };
    if (response.ok) return null;
    if (response.status === 401) return "GitHub refused the token. It has probably expired";
    if (response.status === 403 || response.status === 404) return "The GitHub token is not allowed to start this workflow";
    return `GitHub answered with error ${response.status}`;
  } catch {
    return "GitHub did not answer";
  }
}

export async function startIngestion(now = new Date()): Promise<"started" | "recent" | "failed"> {
  const [lastRun] = await db
    .select({ startedAt: ingestionRunsTable.startedAt })
    .from(ingestionRunsTable)
    .orderBy(desc(ingestionRunsTable.startedAt))
    .limit(1);
  if (lastRun && now.getTime() - lastRun.startedAt.getTime() < RECENT) return "recent";

  const problem = await dispatchIngestion("both");
  if (!problem) return "started";

  logger.error({ problem }, "Ingestion could not be started");
  const to = process.env.BRIEF_REVIEW_TO;
  // Resend ignores a repeated key for 24 hours, so this is one email a day.
  if (to) await sendEmail(to, ingestionAlertEmail(problem, lastRun?.startedAt ?? null), `ingestion-alert-${ukDate(now)}`);
  return "failed";
}
