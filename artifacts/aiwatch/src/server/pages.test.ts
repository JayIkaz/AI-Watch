import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PAGES, updateIdFrom, updateMeta, updatePath, vendorMeta, worthIndexing } from "../lib/pageMeta.ts";
import { withMeta } from "./html.ts";

const template = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const update = {
  id: 363,
  title: "The next evolution of the Agents SDK &amp; more",
  summary: "OpenAI has released an updated Agents SDK with native sandbox execution and a model-native harness.",
  whyItMatters: "Agents are safer to run.",
  flaggedForReview: false,
  vendor: { name: "OpenAI" },
  category: { name: "Product" },
};

test("no two pages share a title, description or address", () => {
  for (const field of ["title", "description", "path"] as const) {
    assert.equal(new Set(PAGES.map((p) => p[field])).size, PAGES.length, field);
  }
});

test("every fixed route has an entry, so a direct visit does not get a 404", () => {
  const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  const routes = [...app.matchAll(/<Route path="([^":]+)"/g)].map((m) => m[1]!).filter((p) => p !== "/alerts");
  assert.ok(routes.length > 10);
  assert.deepEqual(routes.filter((r) => !PAGES.some((p) => p.path === r)), []);
});

test("an update's address is readable and leads back to its number", () => {
  assert.equal(updatePath(update), "/updates/363-the-next-evolution-of-the-agents-sdk-more");
  assert.equal(updatePath({ id: 5, title: "你好" }), "/updates/5");
  assert.ok(updatePath({ id: 5, title: "word ".repeat(60) }).length < 85);
  assert.equal(updateIdFrom("363-the-next"), 363);
  for (const bad of ["abc", "363abc", "", undefined, "99999999999"]) assert.equal(updateIdFrom(bad), undefined);
});

test("an update's title names the vendor once", () => {
  assert.equal(updateMeta(update).title, "OpenAI: The next evolution of the Agents SDK & more | Aukizan");
  assert.equal(updateMeta({ ...update, title: "OpenAI ships v2" }).title, "OpenAI ships v2 | Aukizan");
});

test("thin, flagged and stock updates stay out of search engines", () => {
  assert.equal(worthIndexing(update), true);
  assert.equal(worthIndexing({ ...update, flaggedForReview: true }), false);
  assert.equal(worthIndexing({ ...update, summary: "Short." }), false);
  assert.equal(worthIndexing({ ...update, whyItMatters: null }), false);
  assert.equal(worthIndexing({ ...update, whyItMatters: "This is a significant update from the AI vendor that" }), false);
});

test("index.html itself carries the home page's details", () => {
  assert.equal(withMeta(template, PAGES[0]!), template);
});

test("a page's details are escaped and put in once", () => {
  const html = withMeta(template, vendorMeta({ slug: "x", name: 'A"<script>$&', description: null }));
  assert.ok(!html.includes('A"<script>'));
  assert.ok(html.includes("<title>A&quot;&lt;script&gt;$&amp; updates"));
  assert.equal(html.match(/<title>/g)?.length, 1);
  assert.equal(html.match(/rel="canonical" href="https:\/\/www\.aukizan\.com\/vendors\/x"/g)?.length, 1);
  assert.ok(!html.includes("noindex"));
  const login = withMeta(template, PAGES.find((p) => p.path === "/login")!);
  assert.ok(login.includes('content="noindex"') && !login.includes("canonical"));
});
