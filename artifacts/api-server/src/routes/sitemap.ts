import { Router, type IRouter } from "express";
import { db, updatesTable, vendorsTable } from "@workspace/db";
import { and, desc, eq, isNotNull, max, notLike, sql } from "drizzle-orm";

const router: IRouter = Router();

// GET /sitemap — what the site's sitemap.xml lists. For the site only, so it is
// not part of the public /v1 API. The site turns it into XML, because it owns
// the page addresses (artifacts/aiwatch/src/server/pages.ts).
router.get("/sitemap", async (req, res) => {
  try {
    const [updates, vendors] = await Promise.all([
      db
        .select({ id: updatesTable.id, title: updatesTable.title, detectedAt: updatesTable.detectedAt })
        .from(updatesTable)
        // Keep in step with worthIndexing in artifacts/aiwatch/src/lib/pageMeta.ts.
        .where(and(
          eq(updatesTable.flaggedForReview, false),
          sql`length(${updatesTable.summary}) >= 80`,
          isNotNull(updatesTable.whyItMatters),
          sql`${updatesTable.whyItMatters} <> ''`,
          notLike(updatesTable.whyItMatters, "This is a significant update from%"),
        ))
        .orderBy(desc(updatesTable.detectedAt))
        // A sitemap may hold 50,000 addresses. This leaves room for the rest.
        .limit(45_000),
      db
        .select({ slug: vendorsTable.slug, lastUpdateAt: max(updatesTable.detectedAt) })
        .from(vendorsTable)
        .leftJoin(updatesTable, eq(updatesTable.vendorId, vendorsTable.id))
        .where(eq(vendorsTable.active, true))
        .groupBy(vendorsTable.slug)
        .orderBy(vendorsTable.slug),
    ]);
    res.json({ updates, vendors });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "internal_error", message: "Failed to list pages" });
  }
});

export default router;
