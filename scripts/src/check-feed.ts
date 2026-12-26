// Shows what an RSS feed returns to this app's reader. Read-only: it needs no
// database or API key and saves nothing. Pass one or more feed URLs.
//   tsx ./src/check-feed.ts https://example.com/feed/
import { fetchFeedItems } from "@workspace/ingestion/rss";

for (const url of process.argv.slice(2)) {
  try {
    const items = await fetchFeedItems(url, { maxItems: 15 });
    const average = Math.round(items.reduce((sum, i) => sum + i.content.length, 0) / (items.length || 1));
    console.log(`\nOK    ${url}\n      ${items.length} items, ${average} characters of text on average`);
    for (const item of items.slice(0, 3)) {
      console.log(`      ${item.publishedAt?.toISOString().slice(0, 10) ?? "no date"}  ${item.title}`);
    }
  } catch (err) {
    console.log(`\nFAIL  ${url}\n      ${String(err).split("\n")[0]}`);
  }
}
