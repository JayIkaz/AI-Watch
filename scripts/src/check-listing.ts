// Shows what the listing collector reads from a newsroom page. Read-only: it
// needs no database or API key and saves nothing.
//   tsx ./src/check-listing.ts https://www.anthropic.com/news
import { fetchListingItems } from "@workspace/ingestion/listing";

const url = process.argv[2] ?? "https://www.anthropic.com/news";
const items = await fetchListingItems(url);
for (const item of items) {
  console.log(`${item.publishedAt?.toISOString().slice(0, 10)}  ${item.title}\n            ${item.sourceUrl}`);
}
console.log(`\n${items.length} posts read from ${url}`);
