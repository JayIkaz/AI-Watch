# Page titles, link previews and search engines

Every page has its own title, description and share preview, and every update
has its own address, such as `/updates/363-the-next-evolution-of-the-agents-sdk`.

## How it works
- **Wording:** `artifacts/aiwatch/src/lib/pageMeta.ts` holds all of it.
- **Fixed pages** (feed, pricing, privacy and so on): the build writes an HTML
  file for each entry in `PAGES`. Vercel serves the files directly.
- **Vendor pages, update pages and `/sitemap.xml`:** a function in the frontend
  project (`artifacts/aiwatch/src/server/pages.ts`) reads the public API and
  fills in the page. Vercel's CDN keeps an update page for an hour, a vendor page
  for five minutes and the sitemap for six hours.
- **Any other address** gets a "page not found" page with status 404.

If the API is down, vendor and update pages answer 503, which tells search
engines to come back later. Visitors still get the site.

## Adding a page
Add its route in `App.tsx` and an entry in `PAGES`. A test fails if the entry is
missing, because a direct visit would get a 404. Set `index` to false for pages
that are private or only reached from an email.

## Which updates search engines are offered
Only those with a summary of 80 characters or more and a "why it matters" note,
and not flagged for review. Large numbers of thin pages can lower a whole site's
ranking. Other updates still have a page, marked `noindex`, and join the sitemap
if they gain the missing text. The rule is in `worthIndexing` in `pageMeta.ts`
and in the query in `artifacts/api-server/src/routes/sitemap.ts`. Change both.

## Update addresses
The number identifies the update. The words come from the title. If a title
changes, the old address redirects to the new one.
