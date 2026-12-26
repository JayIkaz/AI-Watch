import { parse } from "node-html-parser";
import type { FeedItem } from "./rss";

// Some vendors publish no RSS feed. For those, read the list of posts on their
// newsroom page instead. To add a vendor: add its hostname here, then set its
// ingestion_sources row to source_type = 'listing' with the page's URL. Check
// the site's robots.txt first.
interface ListingLayout {
  /** One element per post. */
  row: string;
  /** Selectors below are looked up inside each row; the first match is used. */
  link: string;
  title: string;
  summary: string;
  date: string;
}

const LAYOUTS: Record<string, ListingLayout> = {
  // Launch posts sit outside /news/ (for example /conjectures), so rows are
  // matched by the list markup and not by URL.
  "www.anthropic.com": {
    row: "li[data-listing-row]",
    link: "a[href]",
    title: "h3",
    summary: "p",
    date: "time",
  },
};

function cleanText(value: string | undefined): string {
  // \s covers non-breaking spaces, which vendors use inside product names.
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function parseDate(value: string): Date | null {
  // Listings show a date without a time zone ("Dec 21, 2026"). Read it as UTC
  // so the stored day does not depend on where ingestion runs.
  if (!/^[A-Z][a-z]{2,8} \d{1,2}, \d{4}$/.test(value)) return null;
  const date = new Date(`${value} UTC`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseListing(html: string, pageUrl: string, maxItems = 20): FeedItem[] {
  const { hostname } = new URL(pageUrl);
  const layout = LAYOUTS[hostname];
  if (!layout) throw new Error(`No listing layout for ${hostname}`);

  const items: FeedItem[] = [];
  const seen = new Set<string>();

  for (const row of parse(html).querySelectorAll(layout.row)) {
    const title = cleanText(row.querySelector(layout.title)?.text);
    const href = row.querySelector(layout.link)?.getAttribute("href");
    const publishedAt = parseDate(cleanText(row.querySelector(layout.date)?.text));
    if (!title || !href || !publishedAt || !URL.canParse(href, pageUrl)) continue;

    const url = new URL(href, pageUrl);
    if (url.protocol !== "https:" || url.hostname !== hostname) continue;
    // The URL is the deduplication key, so drop anything that can vary.
    const sourceUrl = `${url.origin}${url.pathname}`;
    if (seen.has(sourceUrl)) continue;
    seen.add(sourceUrl);

    items.push({
      title,
      content: cleanText(row.querySelector(layout.summary)?.text),
      sourceUrl,
      publishedAt,
    });
    if (items.length >= maxItems) break;
  }

  // An empty result means the page changed, not that there is no news. Fail so
  // it is recorded in last_error instead of looking like a quiet week.
  if (items.length === 0) throw new Error(`No posts found on ${pageUrl}: the page layout may have changed`);
  return items;
}

// Vercel type-checks this file with settings that leave the global Response type
// empty, so its build fails on response.ok even though CI passes. Name the parts
// used here instead of relying on that type.
interface PageResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

export async function fetchListingItems(url: string, opts?: { maxItems?: number }): Promise<FeedItem[]> {
  const response = (await fetch(url, {
    headers: { "User-Agent": "AIWatch/1.0", Accept: "text/html" },
    signal: AbortSignal.timeout(30000),
  })) as unknown as PageResponse;
  if (!response.ok) throw new Error(`Status code ${response.status}`);
  return parseListing(await response.text(), url, opts?.maxItems ?? 20);
}
