import { parse, type HTMLElement } from "node-html-parser";
import type { FeedItem } from "./rss";

const USER_AGENT = "AIWatch/1.0";
const TIMEOUT_MS = 15000;
const MAX_HTML_CHARS = 3_000_000;
const MAX_ARTICLE_CHARS = 6000;
const MIN_POST_CHARS = 500;

/** Below this, there is too little text to summarise without inventing detail. */
export const MIN_SUMMARY_CHARS = 200;
/** Above this, the feed's own text is enough and the page is not fetched. */
const ENOUGH_FEED_CHARS = 1000;

// See PageResponse in listing.ts for why the global Response type is not used.
interface TextResponse {
  ok: boolean;
  status: number;
  url: string;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
}

async function get(url: string): Promise<TextResponse> {
  return (await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })) as unknown as TextResponse;
}

function pathMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`).test(path);
}

/** Applies robots.txt: our own group if there is one, otherwise "*". The longest matching rule wins, and Allow wins a tie. */
export function isAllowedByRobots(robotsTxt: string, path: string): boolean {
  const groups = new Map<string, Array<{ allow: boolean; pattern: string }>>();
  let agents: string[] = [];
  let readingRules = false;

  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const match = rawLine.replace(/#.*/, "").match(/^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const field = match[1].toLowerCase();
    const value = match[2];

    if (field === "user-agent") {
      if (readingRules) agents = [];
      readingRules = false;
      const agent = value.toLowerCase();
      agents.push(agent);
      if (!groups.has(agent)) groups.set(agent, []);
    } else if (field === "allow" || field === "disallow") {
      readingRules = true;
      if (!value) continue;
      for (const agent of agents) groups.get(agent)?.push({ allow: field === "allow", pattern: value });
    }
  }

  const rules = groups.get("aiwatch") ?? groups.get("*") ?? [];
  let best: { allow: boolean; pattern: string } | null = null;
  for (const rule of rules) {
    if (!pathMatches(rule.pattern, path)) continue;
    if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) {
      best = rule;
    }
  }
  return best?.allow ?? true;
}

const robotsCache = new Map<string, Promise<string | null>>();

/** The site's robots.txt, "" if it has none, or null if it could not be read. */
export function robotsFor(origin: string): Promise<string | null> {
  let cached = robotsCache.get(origin);
  if (!cached) {
    cached = get(`${origin}/robots.txt`)
      .then(async (res) => (res.ok ? await res.text() : res.status === 404 ? "" : null))
      .catch(() => null);
    robotsCache.set(origin, cached);
  }
  return cached;
}

const TEXT_TAGS = "h2, h3, p, li";

/** Elements holding a sentence or more directly, for pages that put paragraphs in plain <div>s. */
function proseBlocks(container: HTMLElement): HTMLElement[] {
  return container.querySelectorAll("div, span, section, h2, h3, p, li").filter((node) =>
    node.childNodes.some((child) => child.nodeType === 3 && child.text.trim().length >= 40),
  );
}

function readContainer(container: HTMLElement): string {
  const tagged = joinText(container.querySelectorAll(TEXT_TAGS));
  return tagged.length >= MIN_POST_CHARS ? tagged : [tagged, joinText(proseBlocks(container))].reduce((a, b) => (b.length > a.length ? b : a));
}

function joinText(nodes: HTMLElement[]): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  let length = 0;
  for (const node of nodes) {
    const text = node.text.replace(/\s+/g, " ").trim();
    // Pages often repeat a block for mobile and desktop.
    if (!text || seen.has(text)) continue;
    seen.add(text);
    parts.push(text);
    length += text.length + 1;
    if (length >= MAX_ARTICLE_CHARS) break;
  }
  return parts.join("\n").slice(0, MAX_ARTICLE_CHARS);
}

export function extractArticleText(html: string): string {
  const root = parse(html);
  for (const node of root.querySelectorAll("script, style, noscript, nav, header, footer, aside, form")) node.remove();

  // <article> is also used for link cards, so take the longest one, and only if
  // it is long enough to be the post. Otherwise try <main>, then the whole page:
  // some sites mark up neither.
  const longest = (selector: string) =>
    root.querySelectorAll(selector).map(readContainer).reduce((a, b) => (b.length > a.length ? b : a), "");
  let best = "";
  for (const selector of ["article", "main", "body"]) {
    const text = longest(selector);
    if (text.length >= MIN_POST_CHARS) return text;
    if (text.length > best.length) best = text;
  }
  return best;
}

/** The post's own title, without the site's name on the end. */
export function extractTitle(html: string, url: string): string | null {
  const root = parse(html);
  const meta = root.querySelector('meta[property="og:title"]')?.getAttribute("content");
  const title = (meta || root.querySelector("h1")?.text || "").replace(/\s+/g, " ").trim();
  if (!title.includes(" ")) return null;

  // "Introducing North Code | Cohere": drop the last part if it names the site.
  const ending = title.match(/^(.+) [|\\\-–—·•] ([^|\\]{2,40})$/);
  const site = new URL(url).hostname.split(".").at(-2)?.slice(0, 5) ?? "";
  const namesSite = ending && ending[2].toLowerCase().replace(/[^a-z0-9]/g, "").includes(site);
  return ending && namesSite && ending[1].includes(" ") ? ending[1] : title;
}

/** The one-line description a site gives search engines and link previews. */
export function extractDescription(html: string): string {
  const root = parse(html);
  const meta = root.querySelector('meta[property="og:description"]') ?? root.querySelector('meta[name="description"]');
  return (meta?.getAttribute("content") ?? "").replace(/\s+/g, " ").trim();
}

async function readPage(url: string): Promise<string | null> {
  try {
    const { protocol, origin, pathname, search } = new URL(url);
    if (protocol !== "https:") return null;

    const robots = await robotsFor(origin);
    if (robots === null || !isAllowedByRobots(robots, pathname + search)) return null;

    const res = await get(url);
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html")) return null;
    const html = await res.text();
    return html.length > MAX_HTML_CHARS ? null : html;
  } catch (err) {
    console.warn("[ingestion] could not read article, using feed text:", String(err).substring(0, 80));
    return null;
  }
}

/**
 * The title and text to classify and summarise a vendor's own post from. Feeds
 * often carry one sentence or nothing, so the page itself is read when the site
 * allows it. Falls back to what the feed gave. Not used for news publishers.
 */
export async function getSource(item: FeedItem): Promise<{ title: string; text: string; teaser: string }> {
  const given = { title: item.title, text: item.content, teaser: teaser(item.content) };
  if (item.content.length >= ENOUGH_FEED_CHARS && !item.titleIsGuess) return given;

  const html = await readPage(item.sourceUrl);
  if (!html) return given;
  const article = extractArticleText(html);
  return {
    title: (item.titleIsGuess && extractTitle(html, item.sourceUrl)) || item.title,
    text: article.length > item.content.length ? article : item.content,
    teaser: given.teaser || extractDescription(html),
  };
}

/** The feed's own words, tidied, for when there is too little to summarise. Can be empty. */
export function teaser(feedText: string): string {
  return feedText.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
