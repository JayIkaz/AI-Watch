import { Router, type IRouter } from "express";
import { db, ingestionRunsTable, ingestionSourcesTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";
import { isLockHeld, VENDOR_INGESTION_LOCK_KEY } from "@workspace/ingestion";
import { requireAdmin } from "../middlewares/requireAdmin";
import { adminTriggerRateLimit } from "../middlewares/rateLimit";
import { requireCron } from "../middlewares/requireCron";
import { dispatchIngestion, startIngestion } from "../lib/startIngestion";

const router: IRouter = Router();

router.post("/v1/ingestion/trigger", requireAdmin, adminTriggerRateLimit, async (req, res) => {
  if (await isLockHeld(VENDOR_INGESTION_LOCK_KEY)) {
    res.json({ started: false, message: "Ingestion already running" });
    return;
  }
  const problem = await dispatchIngestion("vendors");
  if (problem) {
    req.log.error({ problem }, "Ingestion could not be started");
    res.status(502).json({ error: "not_started", message: problem });
    return;
  }
  res.json({ started: true, message: "Ingestion requested" });
});

// GET /cron/ingestion — called every two hours by Vercel Cron.
router.get("/cron/ingestion", requireCron, async (req, res) => {
  try {
    const result = await startIngestion();
    req.log.info({ result }, "Ingestion start");
    res.status(result === "failed" ? 502 : 200).json({ result });
  } catch (err) {
    req.log.error({ reason: err instanceof Error ? err.message : "unknown" }, "Ingestion start failed");
    res.status(500).json({ error: "failed" });
  }
});

router.get("/v1/ingestion/status", async (req, res) => {
  try {
    const [lastRun] = await db
      .select()
      .from(ingestionRunsTable)
      .orderBy(desc(ingestionRunsTable.startedAt))
      .limit(1);

    const [queuedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(ingestionSourcesTable)
      .where(eq(ingestionSourcesTable.active, true));

    res.json({
      isRunning: await isLockHeld(VENDOR_INGESTION_LOCK_KEY),
      lastRunAt: lastRun?.startedAt ?? null,
      lastRunItemsProcessed: lastRun?.itemsProcessed ?? 0,
      lastRunErrors: lastRun?.errors ?? 0,
      queuedVendors: queuedCount?.count ?? 0,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "internal_error", message: "Failed to get status" });
  }
});

export default router;
