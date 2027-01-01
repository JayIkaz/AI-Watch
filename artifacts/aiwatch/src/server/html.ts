import type { PageMeta } from "../lib/pageMeta.ts";
import { SITE_URL } from "../lib/pageMeta.ts";

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Puts a page's own title, description, address and share preview into index.html. */
export function withMeta(template: string, meta: PageMeta): string {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const url = escapeHtml(SITE_URL + meta.path);
  const swap = (html: string, pattern: RegExp, value: string): string => {
    if (!pattern.test(html)) throw new Error(`index.html no longer matches ${pattern}`);
    // A function, so that "$" in a title is not read as a pattern.
    return html.replace(pattern, () => value);
  };
  let html = swap(template, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = swap(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${description}" />`);
  html = swap(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${title}" />`);
  html = swap(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${description}" />`);
  // A private or missing page gets no address of its own, and is not indexed.
  html = swap(html, /<link rel="canonical"[^>]*>/, meta.index ? `<link rel="canonical" href="${url}" />` : `<meta name="robots" content="noindex" />`);
  return swap(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
}
