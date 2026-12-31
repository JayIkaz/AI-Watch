import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { emailSettings } from "./email";
import { logger } from "./logger";
import { weekOf } from "./schedule";

// What the monitor reads (docs/monitoring.md). This is public, so a problem says
// what has stopped working and nothing about why. Keep times and counts out of
// problem texts: a text that changes sends another email.
export interface Check { name: string; ok: boolean; problem?: string; note?: string }
type Result = { problem?: string; note?: string } | undefined;

const first = async (query: ReturnType<typeof sql>) => ((await db.execute(query)).rows[0] ?? {}) as Record<string, unknown>;

// Runs every two hours, so this allows for two missed runs.
async function ingestion(): Promise<Result> {
  const row = await first(sql`select count(*)::int as n from ingestion_runs
    where status = 'completed' and started_at > now() - interval '6 hours'`);
  return row.n ? undefined : { problem: "No check for new updates has finished in the past 6 hours, so the feed is going out of date." };
}

async function sources(): Promise<Result> {
  const row = await first(sql`with s as (
      select url as name, last_success_at from ingestion_sources where active
      union all select name, last_success_at from news_sources where active)
    select count(*)::int as total,
      count(*) filter (where last_success_at is null or last_success_at < now() - interval '24 hours')::int as quiet,
      string_agg(name, ', ' order by name) filter (where last_success_at is null or last_success_at < now() - interval '24 hours') as names
    from s`);
  const quiet = Number(row.quiet);
  if (quiet * 3 >= Number(row.total)) return { problem: "At least a third of the sources have not been read for 24 hours." };
  return quiet ? { note: `Not read for 24 hours: ${String(row.names)}.` } : undefined;
}

// When Claude does not answer, ingestion publishes with simple rules instead and
// reports success. Those stories carry this exact reason (see
// ruleBasedClassifyNews in lib/ingestion/src/newsIngestion.ts).
async function ai(): Promise<Result> {
  const row = await first(sql`select count(*)::int as total,
      count(*) filter (where credibility_reason = 'Source: ' || source_name || ' (' || source_type::text || ')')::int as basic
    from news_items where detected_at > now() - interval '12 hours'`);
  const basic = Number(row.basic);
  return basic >= 3 && basic * 2 >= Number(row.total)
    ? { problem: "Claude is not answering, so stories are being published with basic summaries and labels. Check the API key and credit." }
    : undefined;
}

async function brief(now: Date): Promise<Result> {
  const row = await first(sql`select
      count(*) filter (where next_send_at < now() - interval '2 hours')::int as late,
      min(next_send_at) filter (where next_send_at < now() + interval '24 hours') as next
    from subscribers where status = 'confirmed'`);
  if (row.next) {
    const week = weekOf(new Date(Math.max(new Date(row.next as string).getTime(), now.getTime())));
    const issue = await first(sql`select count(*)::int as n from brief_issues where status = 'approved' and week_of = ${week}`);
    if (!issue.n) return { problem: "The weekly brief is due within 24 hours or overdue, and no issue is approved." };
  }
  return row.late ? { problem: "Subscribers have waited more than 2 hours past their time for the weekly brief." } : undefined;
}

// The address is saved before the confirmation email goes out, so an address
// with no sending time is a signup that got an error.
async function signup(): Promise<Result> {
  if (!emailSettings()) return { problem: "Email is not set up, so signups and the weekly brief are off." };
  const row = await first(sql`select count(*)::int as n from subscribers
    where status = 'pending' and confirmation_sent_at is null
      and created_at between now() - interval '24 hours' and now() - interval '5 minutes'`);
  return row.n ? { problem: "Someone tried to sign up for the weekly brief and their confirmation email could not be sent." } : undefined;
}

async function signIn(): Promise<Result> {
  const problem = "The sign-in service is not answering, so nobody can sign in.";
  if (!process.env.SUPABASE_URL) return { problem };
  try {
    const response = (await fetch(`${process.env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`, {
      signal: AbortSignal.timeout(5_000),
    })) as unknown as { ok: boolean };
    return response.ok ? undefined : { problem };
  } catch {
    return { problem };
  }
}

async function run(name: string, check: () => Promise<Result>): Promise<Check> {
  try {
    const result = await check();
    return { name, ok: !result?.problem, ...result };
  } catch (err) {
    logger.error({ check: name, reason: err instanceof Error ? err.message : "unknown" }, "Health check could not run");
    return { name, ok: false, problem: `The ${name} check could not run.` };
  }
}

export async function healthReport(now = new Date()): Promise<Check[]> {
  const signInCheck = run("sign-in", signIn);
  const database = await run("database", async () => {
    try {
      await first(sql`select 1`);
      return undefined;
    } catch (err) {
      logger.error({ reason: err instanceof Error ? err.message : "unknown" }, "Database is not answering");
      return { problem: "The database is not answering." };
    }
  });
  // Without the database the other checks would only repeat the same fault.
  const rest = database.ok
    ? [await run("ingestion", ingestion), await run("sources", sources), await run("ai", ai), await run("brief", () => brief(now)), await run("signup", signup)]
    : [];
  return [database, ...rest, await signInCheck];
}
