// The title, description and address of every page. Used in three places: the
// build writes an HTML file for each fixed page (vite.config.ts), the page
// function fills in vendor and update pages (src/server/pages.ts), and the site
// itself keeps the browser tab right as people move around (usePageMeta).
import { decodeHtml } from "./utils.ts";

export const SITE_URL = "https://www.aukizan.com";

export interface PageMeta {
  title: string;
  description: string;
  /** The page's one true address, as a path. */
  path: string;
  /** False keeps the page out of search engines. */
  index: boolean;
}

const page = (path: string, title: string, description: string, index = true): PageMeta => ({
  path, title: path === "/" ? title : `${title} | Aukizan`, description, index,
});

// Every fixed route in App.tsx needs an entry. Without one, a direct visit gets
// the "page not found" status.
export const PAGES: PageMeta[] = [
  page("/", "Aukizan - AI signal, ranked by credibility", "Aukizan tracks AI model releases, API changes, pricing updates, and industry news from every major vendor, ranked by credibility and impact."),
  page("/feed", "Latest AI vendor updates", "Every new model release, API change, price change and product launch from the major AI vendors in one feed, with a short note on why each one matters."),
  page("/daily-brief", "Daily AI brief", "The latest high-impact updates from AI vendors on one page. Sign up to get the weekly brief by email."),
  page("/pricing", "AI pricing changes", "Price changes, new tiers and cost announcements from OpenAI, Anthropic, Google, AWS and other AI vendors."),
  page("/model-releases", "New AI model releases", "New AI models, capability announcements and version updates from every vendor Aukizan tracks, newest first."),
  page("/api-changes", "AI API changes and deprecations", "Breaking changes, deprecations and new endpoints in the APIs of the major AI vendors, so that you can update your integration in time."),
  page("/regulation", "AI regulation tracker", "AI laws, enforcement and standards in the EU, UK, US, China and international bodies, with their compliance deadlines."),
  page("/vendors", "AI vendors we track", "The AI vendors Aukizan follows, including OpenAI, Anthropic, Google DeepMind, AWS Bedrock and Mistral AI, with the latest updates from each."),
  page("/categories", "AI updates by category", "Browse AI vendor updates by type: model releases, API changes, pricing, safety, research and product news."),
  page("/news", "AI news and gossip", "AI industry news from major outlets, tech blogs and newsletters, rated by source quality, corroboration and confidence."),
  page("/privacy", "Privacy", "What Aukizan collects when you read the site, sign in or subscribe to the weekly brief, and how to have it deleted."),
  page("/liked", "Saved", "The updates, news and regulations you have saved.", false),
  page("/settings", "Settings", "Choose how Aukizan looks and what the feed shows.", false),
  page("/login", "Sign in", "Sign in to Aukizan with an emailed code or GitHub.", false),
  page("/subscribe/confirm", "Confirm your subscription", "Confirm your subscription to the Aukizan weekly brief.", false),
  page("/unsubscribe", "Unsubscribe", "Stop receiving the Aukizan weekly brief.", false),
  page("/preferences", "Delivery preferences", "Choose when the Aukizan weekly brief reaches you.", false),
  page("/brief/approve", "Approve the brief", "Approve an issue of the Aukizan weekly brief.", false),
];

export const NOT_FOUND: PageMeta = page("/404", "Page not found", "This page does not exist.", false);

/** Plain text on one line, cut at a word. */
function shorten(text: string | null | undefined, max: number): string {
  const plain = decodeHtml(text).replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).replace(/[\s,;:.]+$/, "")}…`;
}

export function vendorMeta(vendor: { slug: string; name: string; description?: string | null }): PageMeta {
  return page(
    `/vendors/${vendor.slug}`,
    `${vendor.name} updates: models, API and pricing`,
    shorten(`The latest ${vendor.name} model releases, API changes and pricing, and why each one matters. ${vendor.description ?? ""}`, 200),
  );
}

interface UpdateFields {
  id: number;
  title: string;
  summary?: string | null;
  whyItMatters?: string | null;
  flaggedForReview?: boolean;
  vendor: { name: string };
  category: { name: string };
}

/**
 * The number finds the update. The words are for people, and can change if the
 * title does: the page function sends old wording to the new address.
 */
export function updatePath(update: { id: number; title: string }): string {
  const words = decodeHtml(update.title).normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = words.length <= 70 ? words : words.slice(0, 71).replace(/-[^-]*$/, "");
  return `/updates/${update.id}${slug ? `-${slug}` : ""}`;
}

export function updateIdFrom(slug: string | undefined): number | undefined {
  const id = /^(\d{1,9})(-|$)/.exec(slug ?? "")?.[1];
  return id ? Number(id) : undefined;
}

/**
 * Search engines mark a site down for large numbers of thin pages, so only
 * updates with Aukizan's own summary and reason are offered to them. Keep in
 * step with the query in artifacts/api-server/src/routes/sitemap.ts.
 */
export function worthIndexing(update: UpdateFields): boolean {
  return !update.flaggedForReview
    && (update.summary?.length ?? 0) >= 80
    && !!update.whyItMatters
    && !update.whyItMatters.startsWith("This is a significant update from");
}

export function updateMeta(update: UpdateFields): PageMeta {
  const title = shorten(update.title, 110);
  const named = title.toLowerCase().includes(update.vendor.name.toLowerCase());
  return page(
    updatePath(update),
    named ? title : `${update.vendor.name}: ${title}`,
    shorten(update.summary, 200) || `${update.category.name} update from ${update.vendor.name}.`,
    worthIndexing(update),
  );
}
