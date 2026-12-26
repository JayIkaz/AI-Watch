// Shows what the listing collector reads from vendors' news pages. Read-only:
// it needs no database or API key and saves nothing. Pass one or more URLs.
//   tsx ./src/check-listing.ts https://www.anthropic.com/news
import { getSource } from "@workspace/ingestion/article";
import { fetchListingPage, parseListing } from "@workspace/ingestion/listing";

const urls = process.argv.length > 2 ? process.argv.slice(2) : ["https://www.anthropic.com/news"];
for (const url of urls) {
  let page: { html: string; finalUrl: string } | undefined;
  try {
    page = await fetchListingPage(url);
    const items = parseListing(page.html, page.finalUrl);
    console.log(`\nOK    ${items.length} posts  ${page.finalUrl}`);
    for (const item of items.slice(0, 4)) {
      const { title, text } = item.titleIsGuess ? await getSource(item) : { title: item.title, text: item.content };
      console.log(`      ${item.publishedAt?.toISOString().slice(0, 10)}  ${title.slice(0, 100)}\n                  ${item.sourceUrl}  (${text.length} characters of text)`);
    }
  } catch (err) {
    console.log(`\nFAIL  ${url}\n      ${String(err).split("\n")[0]}`);
    if (page) {
      // Enough of the page's shape to see why nothing matched.
      const links = [...new Set([...page.html.matchAll(/href="([^"]*\/(?:blog|news|newsroom|hub)\/[^"]+)"/g)].map((m) => m[1]))];
      const dates = [...page.html.matchAll(/.{0,40}\b20(?:25|26)\b.{0,20}/g)].map((m) => m[0]);
      console.log(`      page ${page.html.length} characters, ${links.length} post links, ${dates.length} dates`);
      console.log(`      links: ${links.slice(0, 3).join("  ")}\n      dates: ${dates.slice(0, 2).join("  |  ")}`);
    }
  }
}
