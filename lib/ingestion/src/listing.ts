import { parse, type HTMLElement } from "node-html-parser";
import type { FeedItem } from "./rss";
import { isAllowedByRobots, robotsFor } from "./article";

// Some vendors publish no RSS feed. For those, read the list of posts on their
// news page instead. To add a vendor: add its hostname here, check it with
// scripts/src/check-listing.ts, then set its ingestion_sources row to
// source_type = 'listing' with the page's URL. robots.txt is checked on every run.

/** For a page whose markup identifies each post. */
interface RowLayout {
  /** One element per post. The other selectors are looked up inside it; the first match is used. */
  row: string;
  link: string;
  title: string;
  summary: string;
  date: string;
}

/** For any other page: posts are links with this path, each near a date. */
interface LinkLayout {
  postPath: RegExp;
}

const LAYOUTS: Record<string, RowLayout | LinkLayout> = {
  // Launch posts sit outside /news/ (for example /conjectures), so rows are
  // matched by the list markup and not by URL.
  "www.anthropic.com": {
    row: "li[data-listing-row]",
    link: "a[href]",
    title: "h3",
    summary: "p",
    date: "time",
  },
  // xAI became SpaceX Super Intelligence in 2026; x.ai redirects here.
  "spacexsi.com": { postPath: /^\/news\/[^/]+\/?$/ },
  "ai.meta.com": { postPath: /^\/blog\/[^/]+\/?$/ },
  // The list of releases is the menu on any of the news pages.
  "api-docs.deepseek.com": { postPath: /^\/news\/news\d+\/?$/ },
  "cohere.com": { postPath: /^\/blog\/[^/]+\/?$/ },
  "cursor.com": { postPath: /^\/blog\/[^/]+\/?$/ },
  "groq.com": { postPath: /^\/(?:blog|newsroom)\/[^/]+\/?$/ },
  "www.together.ai": { postPath: /^\/blog\/[^/]+\/?$/ },
  "www.perplexity.ai": { postPath: /^\/hub\/blog\/[^/]+\/?$/ },
  "replit.com": { postPath: /^\/blog\/[^/]+\/?$/ },
};

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const DATE_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}.])(?:${MONTH} \\d{1,2},? 20\\d{2}|\\d{1,2} ${MONTH},? 20\\d{2}|20\\d{2}[-/]\\d{1,2}[-/]\\d{1,2})(?!\\d)`,
  "iu",
);
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function cleanText(value: string | undefined): string {
  // \s covers non-breaking spaces, which vendors use inside product names.
  return (value ?? "").replace(/\s+/g, " ").trim();
}

/** The first full date in the text, as midnight UTC so the day does not depend on where ingestion runs. */
export function findDate(text: string): Date | null {
  const found = text.match(DATE_PATTERN)?.[0];
  if (!found) return null;
  const numbers = (found.match(/\d+/g) ?? []).map(Number);
  let year: number, month: number, day: number;
  if (/^20\d{2}[-/]/.test(found)) {
    [year, month, day] = numbers;
  } else {
    month = MONTHS.indexOf((found.match(/[a-z]+/i)?.[0] ?? "").slice(0, 3).toLowerCase()) + 1;
    [day, year] = numbers;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

/** Text of an element's innermost parts, so labels, dates and titles stay apart. */
function leafTexts(node: HTMLElement): string[] {
  const texts: string[] = [];
  const visit = (el: HTMLElement) => {
    if (["SCRIPT", "STYLE", "NOSCRIPT", "SVG"].includes(el.tagName)) return;
    // Neighbouring text belongs together: some sites split "Dec 21, 2026".
    let run = "";
    const endRun = () => {
      const text = cleanText(run);
      if (text) texts.push(text);
      run = "";
    };
    for (const child of el.childNodes) {
      if (child.nodeType === 1) {
        endRun();
        visit(child as HTMLElement);
      } else if (child.nodeType === 3) run += child.text;
    }
    endRun();
  };
  visit(node);
  return texts;
}

/** Reads each part on its own: joined up, "Grok 4.6" and "Aug 2026" would give 6 August. */
function dateIn(node: HTMLElement): Date | null {
  for (const text of leafTexts(node)) {
    const date = findDate(text);
    if (date) return date;
  }
  return null;
}

const withoutDate = (text: string) => cleanText(text.replace(DATE_PATTERN, " "));
const longest = (texts: string[]) => texts.reduce((a, b) => (b.length > a.length ? b : a), "");

/** An absolute post URL on the same site without anything that can vary, or null. It is the deduplication key. */
function postUrl(href: string | undefined, pageUrl: string): URL | null {
  if (!href || !URL.canParse(href, pageUrl)) return null;
  const url = new URL(href, pageUrl);
  if (url.protocol !== "https:" || url.hostname !== new URL(pageUrl).hostname) return null;
  url.search = "";
  url.hash = "";
  return url;
}

function readRows(root: HTMLElement, pageUrl: string, layout: RowLayout): FeedItem[] {
  return root.querySelectorAll(layout.row).flatMap((row) => {
    const title = cleanText(row.querySelector(layout.title)?.text);
    const url = postUrl(row.querySelector(layout.link)?.getAttribute("href"), pageUrl);
    const publishedAt = findDate(cleanText(row.querySelector(layout.date)?.text));
    if (!title || !url || !publishedAt) return [];
    return [{ title, content: cleanText(row.querySelector(layout.summary)?.text), sourceUrl: url.href, publishedAt }];
  });
}

function readLinks(root: HTMLElement, pageUrl: string, layout: LinkLayout): FeedItem[] {
  const postOf = (link: HTMLElement) => {
    const url = postUrl(link.getAttribute("href"), pageUrl);
    return url && layout.postPath.test(url.pathname) ? url.href : null;
  };

  return root.querySelectorAll("a[href]").flatMap((link) => {
    const sourceUrl = postOf(link);
    if (!sourceUrl) return [];

    // Widen from the link until a date is in view, stopping before the block
    // takes in another post, whose date and title would be the wrong ones.
    let block: HTMLElement = link;
    let publishedAt = dateIn(block);
    while (!publishedAt && block.parentNode) {
      const parent: HTMLElement = block.parentNode;
      if (parent.querySelectorAll("a[href]").some((a) => (postOf(a) ?? sourceUrl) !== sourceUrl)) break;
      block = parent;
      publishedAt = dateIn(block);
    }
    if (!publishedAt) return [];

    const heading = block.querySelector("h1, h2, h3, h4");
    const headingText = cleanText(heading?.text);
    // One word is a label such as "FEATURED", not a title.
    const title = headingText.includes(" ") ? headingText : longest(leafTexts(block).map(withoutDate));
    if (title.length < 4) return [];
    const summary = block.querySelectorAll("p").map((p) => cleanText(p.text)).find((t) => t.length > 40 && t !== title);
    return [{ title, content: summary ?? "", sourceUrl, publishedAt, titleIsGuess: true }];
  });
}

export function parseListing(html: string, pageUrl: string, maxItems = 20): FeedItem[] {
  const { hostname } = new URL(pageUrl);
  const layout = LAYOUTS[hostname];
  if (!layout) throw new Error(`No listing layout for ${hostname}`);

  const root = parse(html);
  const found = "row" in layout ? readRows(root, pageUrl, layout) : readLinks(root, pageUrl, layout);

  const byUrl = new Map<string, FeedItem>();
  for (const item of found) if (!byUrl.has(item.sourceUrl)) byUrl.set(item.sourceUrl, item);

  // An empty result means the page changed, not that there is no news. Fail so
  // it is recorded in last_error instead of looking like a quiet week.
  if (byUrl.size === 0) throw new Error(`No posts found on ${pageUrl}: the page layout may have changed`);

  // Featured posts come first on some pages, so put the newest first before cutting.
  return [...byUrl.values()]
    .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
    .slice(0, maxItems);
}

// Vercel type-checks this file with settings that leave the global Response type
// empty, so its build fails on response.ok even though CI passes. Name the parts
// used here instead of relying on that type.
interface PageResponse {
  ok: boolean;
  status: number;
  url: string;
  text(): Promise<string>;
}

export async function fetchListingPage(url: string): Promise<{ html: string; finalUrl: string }> {
  const { origin, pathname, search } = new URL(url);
  const robots = await robotsFor(origin);
  if (robots === null) throw new Error("robots.txt could not be read");
  if (!isAllowedByRobots(robots, pathname + search)) throw new Error("Not allowed by robots.txt");

  const response = (await fetch(url, {
    headers: { "User-Agent": "AIWatch/1.0", Accept: "text/html" },
    signal: AbortSignal.timeout(30000),
  })) as unknown as PageResponse;
  if (!response.ok) throw new Error(`Status code ${response.status}`);
  return { html: await response.text(), finalUrl: response.url || url };
}

export async function fetchListingItems(url: string, opts?: { maxItems?: number }): Promise<FeedItem[]> {
  const { html, finalUrl } = await fetchListingPage(url);
  return parseListing(html, finalUrl, opts?.maxItems ?? 20);
}
