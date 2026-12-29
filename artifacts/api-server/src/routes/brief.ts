import { Router, type IRouter } from "express";
import { db, briefIssuesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { runBrief } from "../lib/brief";
import { logger } from "../lib/logger";
import { requireCron } from "../middlewares/requireCron";
import { tokenSchema } from "./subscribers";

const router: IRouter = Router();

// GET /cron/brief — called every hour by Vercel Cron.
router.get("/cron/brief", requireCron, async (_req, res) => {
  try {
    const result = await runBrief();
    logger.info(result, "Weekly brief run");
    res.json(result);
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.message : "unknown" }, "Weekly brief run failed");
    res.status(500).json({ error: "failed" });
  }
});

// POST /v1/brief-issues/approve — a POST from a button, because mail scanners
// open links by themselves.
router.post("/v1/brief-issues/approve", async (req, res) => {
  const token = tokenSchema.safeParse(req.body?.token);
  if (!token.success) {
    res.status(404).json({ error: "invalid_link" });
    return;
  }
  try {
    const [issue] = await db.select().from(briefIssuesTable).where(eq(briefIssuesTable.approvalToken, token.data));
    if (!issue) {
      res.status(404).json({ error: "invalid_link" });
      return;
    }
    if (issue.status === "draft") {
      await db.update(briefIssuesTable).set({ status: "approved", approvedAt: new Date() }).where(eq(briefIssuesTable.id, issue.id));
    }
    res.json({ status: "approved", weekOf: issue.weekOf });
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.name : "unknown" }, "Approving a brief failed");
    res.status(500).json({ error: "failed" });
  }
});

export default router;
