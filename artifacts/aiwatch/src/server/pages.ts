// Serves the pages whose content is in the database: one for each update and
// vendor, plus the sitemap. Each is the normal site (index.html) with its own
// title, description and share preview, and its text already in the page, so
// that search engines and link previews do not depend on running the site.
//
// Built by vite.server.config.ts into dist/server/pages.mjs and run by
// api/page.js on Vercel. vercel.json sends the addresses here.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Update, Vendor } from "@workspace/api-client-react";
import template from "../../dist/public/index.html?raw";
import { decodeHtml } from "../lib/utils.ts";
import { NOT_FOUND, PAGES, SITE_URL, updateIdFrom, updateMeta, updatePath, vendorMeta, type PageMeta } from "../lib/pageMeta.ts";
import { escapeHtml, withMeta } from "./html.ts";

const API = import.meta.env.VITE_API_ORIGIN || "https://ai-watch-api-server-aukizan.vercel.app";

export interface Reply { status: number; headers: Record<string, string>; body: string }

// Vercel's CDN keeps each page, so repeat visits reach neither this function
// nor the database.
const cached = (seconds: number) => `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=86400`;

const html = (status: number, body: string, cache: string): Reply =>
  ({ status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": cache }, body });

/** The answer from the API, or undefined if there is no such thing. Throws if the API fails. */
async function read<T>(path: string): Promise<T | undefined> {
  const answer = await fetch(API + path, { signal: AbortSignal.timeout(8_000) });
  if (answer.status === 404) return undefined;
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  return (await answer.json()) as T;
}

const notFound = () => html(404, withMeta(template, NOT_FOUND), cached(60));

/** `data` goes to the site as the API's answer for `key`, so it need not ask again. */
function filled(meta: PageMeta, key: string, data: unknown, text: string): string {
  // "<" is escaped so that nothing in the data can close the script tag.
  const json = JSON.stringify({ key, data }).replace(/</g, "\\u003c");
  return withMeta(template, meta).replace('<div id="root"></div>', () =>
    `<div id="root">${text}</div>\n    <script type="application/json" id="page-data">${json}</script>`);
}

async function updatePage(slug: string, query: URLSearchParams): Promise<Reply> {
  const id = updateIdFrom(slug);
  const key = `/api/v1/updates/${id}`;
  const update = id ? await read<Update>(key) : undefined;
  if (!update) return notFound();

  const path = updatePath(update);
  if (`/updates/${slug}` !== path) {
    // Keep the labels that say which post a visitor came from.
    const labels = new URLSearchParams([...query].filter(([name]) => /^(ref|post|utm_\w+)$/.test(name))).toString();
    return { status: 308, headers: { Location: path + (labels ? `?${labels}` : ""), "Cache-Control": cached(3600) }, body: "" };
  }
  const safe = (text: string | null | undefined) => escapeHtml(decodeHtml(text));
  const source = /^https?:\/\//.test(update.sourceUrl ?? "") ? update.sourceUrl! : undefined;
  return html(200, filled(updateMeta(update), key, update, [
    `<main><p><a href="/vendors/${escapeHtml(update.vendor.slug)}">${safe(update.vendor.name)}</a> ${safe(update.category.name)}</p>`,
    `<h1>${safe(update.title)}</h1><p>${safe(update.summary)}</p>`,
    update.whyItMatters ? `<h2>Why it matters</h2><p>${safe(update.whyItMatters)}</p>` : "",
    source ? `<p><a href="${escapeHtml(source)}" rel="noopener noreferrer">Read the source</a></p>` : "",
    `</main>`,
  ].join("")), cached(3600));
}

async function vendorPage(slug: string): Promise<Reply> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return notFound();
  const key = `/api/v1/vendors/${slug}`;
  const vendor = await read<Vendor>(key);
  if (!vendor) return notFound();
  const text = `<main><h1>${escapeHtml(vendor.name)}</h1><p>${escapeHtml(vendor.description ?? "")}</p></main>`;
  return html(200, filled(vendorMeta(vendor), key, vendor, text), cached(300));
}

interface SitemapData {
  updates: { id: number; title: string; detectedAt: string }[];
  vendors: { slug: string; lastUpdateAt: string | null }[];
}

async function sitemap(): Promise<Reply> {
  const data = await read<SitemapData>("/api/sitemap");
  if (!data) throw new Error("The API has no sitemap data");
  const entry = (path: string, changed?: string | null) =>
    `  <url><loc>${escapeHtml(SITE_URL + path)}</loc>${changed ? `<lastmod>${changed.slice(0, 10)}</lastmod>` : ""}</url>`;
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PAGES.filter((p) => p.index).map((p) => entry(p.path)),
    ...data.vendors.map((v) => entry(`/vendors/${v.slug}`, v.lastUpdateAt)),
    ...data.updates.map((u) => entry(updatePath(u), u.detectedAt)),
    "</urlset>",
    "",
  ].join("\n");
  return { status: 200, headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": cached(21_600) }, body };
}

export async function reply(address: string): Promise<Reply> {
  const url = new URL(address, SITE_URL);
  try {
    if (url.pathname === "/sitemap.xml") return await sitemap();
    const [, kind, slug = "", ...rest] = url.pathname.replace(/\/$/, "").split("/");
    if (rest.length > 0) return notFound();
    if (kind === "updates") return await updatePage(slug, url.searchParams);
    if (kind === "vendors") return await vendorPage(slug);
    return notFound();
  } catch (err) {
    // The site still opens and can try the API itself. The 503 tells search
    // engines to come back later instead of recording an empty page.
    console.error("Page function failed", err instanceof Error ? err.message : "unknown");
    return html(503, template, "no-store");
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { status, headers, body } = await reply(req.url ?? "/");
  res.writeHead(status, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}
