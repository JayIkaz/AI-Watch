// Checks the owner's four sites from the outside. Used by the API (Vercel Cron,
// every 10 minutes) and by the backup on GitHub (.github/workflows/monitor.yml).
// No dependencies, so the backup runs with nothing but Node. See docs/monitoring.md.

export interface Target {
  // Never change an id: the once-a-day limit on alerts is based on it.
  id: string;
  site: string;
  // What stops working for visitors, in a few words.
  what: string;
  url: string;
  // Text the page must contain. Catches a page that loads but is empty or wrong.
  contains?: string;
  // A health report made by the app itself: { checks: [{ name, ok, problem?, note? }] }.
  report?: boolean;
  // Any answer below 500 counts as working.
  anyAnswer?: boolean;
}

export interface Problem { id: string; site: string; text: string }
export interface MonitorResult { problems: Problem[]; notes: { site: string; text: string }[]; checked: number }

const AUKIZAN_API = "https://ai-watch-api-server-aukizan.vercel.app";
const NEWS_API = "https://african-news-feed-api-server.vercel.app";
const HORIZON = "https://horizontuitionredbridge.co.uk";
const FORM = 'action="https://api.web3forms.com/submit"';

export const TARGETS: Target[] = [
  { id: "aukizan-site", site: "Aukizan", what: "The website", url: "https://www.aukizan.com/", contains: 'id="root"' },
  { id: "aukizan-updates", site: "Aukizan", what: "The updates feed", url: `${AUKIZAN_API}/api/v1/updates?limit=1` },
  { id: "aukizan-pages", site: "Aukizan", what: "The vendor and update pages", url: "https://www.aukizan.com/vendors/openai", contains: "<title>OpenAI updates" },
  { id: "aukizan-health", site: "Aukizan", what: "The health report", url: `${AUKIZAN_API}/api/health`, report: true },

  { id: "news-site", site: "African News Feed", what: "The website", url: "https://www.africannewsfeed.news/", contains: 'id="root"' },
  { id: "news-stories", site: "African News Feed", what: "The story list", url: `${NEWS_API}/api/articles?limit=1`, contains: '"title"' },
  { id: "news-search", site: "African News Feed", what: "Search", url: `${NEWS_API}/api/search?q=lesotho&limit=1`, contains: '"title"' },
  { id: "news-health", site: "African News Feed", what: "The health report", url: `${NEWS_API}/api/health`, report: true },

  { id: "prd-site", site: "Product Discovery", what: "The sign-in page", url: "https://bpmngenie.com/login", contains: "Product Discovery" },
  { id: "prd-health", site: "Product Discovery", what: "The health report", url: "https://bpmngenie.com/api/health", report: true },

  { id: "horizon-site", site: "Horizon Tuition", what: "The website", url: `${HORIZON}/`, contains: "Horizon Tuition" },
  { id: "horizon-enquiry", site: "Horizon Tuition", what: "The enquiry form", url: `${HORIZON}/contact/`, contains: FORM },
  { id: "horizon-register", site: "Horizon Tuition", what: "The registration form", url: `${HORIZON}/registration/`, contains: FORM },
  { id: "horizon-forms", site: "Horizon Tuition", what: "Web3Forms, which delivers the enquiries,", url: "https://api.web3forms.com/submit", anyAnswer: true },
];

interface Answer { status: number; ok: boolean; text(): Promise<string> }
type Fetch = (url: string, init: { headers: Record<string, string>; signal: AbortSignal }) => Promise<Answer>;
interface Options { targets?: Target[]; fetch?: Fetch; attempts?: number; pauseMs?: number; timeoutMs?: number }
type Outcome = Pick<MonitorResult, "problems" | "notes">;

// Problem texts hold no times or counts: the same fault must give the same text,
// or every check would send another email.
async function look(target: Target, fetcher: Fetch, timeoutMs: number): Promise<Outcome> {
  const fail = (text: string, id = target.id): Problem => ({ id, site: target.site, text });
  let answer: Answer;
  let body: string;
  try {
    answer = await fetcher(target.url, {
      headers: { "User-Agent": "aukizan-monitor", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    body = await answer.text();
  } catch {
    return { problems: [fail(`${target.what} did not answer.`)], notes: [] };
  }

  if (target.report) {
    let checks: { name: string; ok: boolean; problem?: string; note?: string }[] | undefined;
    try {
      checks = (JSON.parse(body) as { checks?: typeof checks }).checks;
    } catch {
      // Not a report: handled below.
    }
    if (!Array.isArray(checks) || checks.length === 0) return { problems: [fail(`${target.what} could not be read (status ${answer.status}).`)], notes: [] };
    return {
      problems: checks.filter((c) => !c.ok).map((c) => fail(c.problem ?? `The ${c.name} check failed.`, `${target.id}-${c.name}`)),
      notes: checks.flatMap((c) => (c.ok && c.note ? [{ site: target.site, text: c.note }] : [])),
    };
  }

  if (target.anyAnswer ? answer.status >= 500 : !answer.ok) {
    return { problems: [fail(`${target.what} answered with error ${answer.status}.`)], notes: [] };
  }
  if (target.contains && !body.includes(target.contains)) {
    return { problems: [fail(`${target.what} loaded without its usual content.`)], notes: [] };
  }
  return { problems: [], notes: [] };
}

// A target is reported only if it fails every attempt, so a short blip is not.
export async function runMonitor(options: Options = {}): Promise<MonitorResult> {
  const { targets = TARGETS, attempts = 3, pauseMs = 5_000, timeoutMs = 10_000 } = options;
  const fetcher = options.fetch ?? (fetch as unknown as Fetch);
  const outcomes = await Promise.all(targets.map(async (target) => {
    let outcome = await look(target, fetcher, timeoutMs);
    for (let tries = 1; outcome.problems.length > 0 && tries < attempts; tries++) {
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
      outcome = await look(target, fetcher, timeoutMs);
    }
    return outcome;
  }));
  return { problems: outcomes.flatMap((o) => o.problems), notes: outcomes.flatMap((o) => o.notes), checked: targets.length };
}
