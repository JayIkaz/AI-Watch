import { Router, type IRouter } from "express";
import { db, newsItemsTable, newsSourcesTable } from "@workspace/db";
import { desc, eq, and, or, ilike, inArray, count, max, getTableColumns, sql, SQL } from "drizzle-orm";
import { isLockHeld, NEWS_INGESTION_LOCK_KEY } from "@workspace/ingestion";
import { requireAdmin } from "../middlewares/requireAdmin";
import { adminTriggerRateLimit } from "../middlewares/rateLimit";
import { dispatchIngestion } from "../lib/startIngestion";

const router: IRouter = Router();

type NewsSourceType = (typeof newsItemsTable.sourceType.enumValues)[number];
// The publisher's own text is stored to write summaries from. It is theirs, so
// it is never sent out.
const { rawContent: _rawContent, ...PUBLIC_COLUMNS } = getTableColumns(newsItemsTable);

const SOURCE_TYPES: readonly string[] = newsItemsTable.sourceType.enumValues;

router.get("/v1/news", async (req, res) => {
  try {
    const { credibility, sourceType, vendor, highInterest, keyword } = req.query as Record<string, string>;
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const offset = Number(req.query.offset) || 0;

    const conditions: SQL[] = [];

    if (credibility) {
      const ratings = credibility.split(",").map(r => r.trim()) as Array<"verified" | "likely" | "unverified" | "gossip">;
      if (ratings.length === 1) {
        conditions.push(eq(newsItemsTable.credibilityRating, ratings[0]));
      } else if (ratings.length > 1) {
        conditions.push(or(...ratings.map(r => eq(newsItemsTable.credibilityRating, r)))!);
      }
    }

    if (sourceType) {
      const types = String(sourceType).split(",").map((t) => t.trim()).filter(Boolean);
      const unknown = types.filter((t) => !SOURCE_TYPES.includes(t));
      if (unknown.length > 0) {
        res.status(400).json({
          error: "bad_request",
          message: `Unknown sourceType. Use one or more of: ${SOURCE_TYPES.join(", ")}`,
        });
        return;
      }
      if (types.length > 0) conditions.push(inArray(newsItemsTable.sourceType, types as NewsSourceType[]));
    }

    if (vendor) {
      // Case-insensitive containment: does any element of mentionedVendors
      // match the requested vendor? (mentionedVendors routinely has multiple
      // entries, so array-equality here would never match in practice.)
      conditions.push(
        sql`EXISTS (SELECT 1 FROM unnest(${newsItemsTable.mentionedVendors}) v WHERE v ILIKE ${vendor})`
      );
    }

    if (highInterest !== undefined) {
      conditions.push(eq(newsItemsTable.highInterest, highInterest === "true"));
    }

    if (keyword) {
      const term = `%${keyword}%`;
      conditions.push(
        or(
          ilike(newsItemsTable.title, term),
          ilike(newsItemsTable.summary, term),
          ilike(newsItemsTable.sourceName, term),
        )!
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db.select(PUBLIC_COLUMNS)
      .from(newsItemsTable)
      .where(where)
      // By publication date, so older stories from a newly added source do not
      // appear as new. LEAST guards against a future date pinning a story to the
      // top, and ignores a missing one. The id keeps paging stable on ties.
      .orderBy(desc(sql`LEAST(${newsItemsTable.publishedAt}, ${newsItemsTable.detectedAt})`), desc(newsItemsTable.id))
      .limit(limit)
      .offset(offset);

    // rawContent is deprecated and always null: see openapi.yaml.
    res.json({ news: rows.map((row) => ({ ...row, rawContent: null })), total: rows.length });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "internal_error", message: "Failed to fetch news" });
  }
});

router.post("/v1/news/trigger", requireAdmin, adminTriggerRateLimit, async (req, res) => {
  if (await isLockHeld(NEWS_INGESTION_LOCK_KEY)) {
    res.json({ started: false, message: "News ingestion already running" });
    return;
  }
  const problem = await dispatchIngestion("news");
  if (problem) {
    req.log.error({ problem }, "News ingestion could not be started");
    res.status(502).json({ error: "not_started", message: problem });
    return;
  }
  res.json({ started: true, message: "News ingestion requested" });
});

router.get("/v1/news/status", async (req, res) => {
  try {
    const [sources] = await db
      .select({ active: count(), lastRunAt: max(newsSourcesTable.lastCheckedAt) })
      .from(newsSourcesTable)
      .where(eq(newsSourcesTable.active, true));

    // detected_at is stored in UTC without a time zone.
    const recent = sql`${newsItemsTable.detectedAt} > (now() AT TIME ZONE 'utc') - interval '24 hours'`;
    const [items] = await db
      .select({
        total: count(),
        added: sql<number>`count(*) FILTER (WHERE ${recent})`.mapWith(Number),
        highInterest: sql<number>`count(*) FILTER (WHERE ${recent} AND ${newsItemsTable.highInterest})`.mapWith(Number),
        lowConfidence: sql<number>`count(*) FILTER (WHERE ${recent} AND ${newsItemsTable.credibilityRating} IN ('unverified', 'gossip'))`.mapWith(Number),
      })
      .from(newsItemsTable);

    res.json({
      isRunning: await isLockHeld(NEWS_INGESTION_LOCK_KEY),
      lastRunAt: sources.lastRunAt ?? null,
      totalItems: items.total,
      activeSources: sources.active,
      last24Hours: {
        added: items.added,
        highInterest: items.highInterest,
        lowConfidence: items.lowConfidence,
      },
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "internal_error", message: "Failed to get news status" });
  }
});

export default router;
