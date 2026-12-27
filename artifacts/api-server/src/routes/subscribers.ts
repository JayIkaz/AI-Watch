import { randomBytes } from "node:crypto";
import { Router, type IRouter } from "express";
import { db, subscribersTable, subscriberEventsTable } from "@workspace/db";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod/v4";
import { confirmationEmail, emailSettings, sendEmail } from "../lib/email";
import { logger } from "../lib/logger";
import { signupRateLimit } from "../middlewares/rateLimit";

const router: IRouter = Router();

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const RESEND_AFTER = 10 * MINUTE;
const LINK_VALID_FOR = 7 * DAY;
const KEEP_UNCONFIRMED_FOR = 30 * DAY;
// The email account is shared with other sites and has a daily limit. This
// stops the signup form from using all of it.
const dailyEmailLimit = () => Number(process.env.SIGNUP_DAILY_EMAIL_LIMIT) || 50;

const label = z
  .string()
  .transform((v) => v.toLowerCase())
  .pipe(z.string().regex(/^[a-z0-9._-]{1,60}$/))
  .nullish()
  .catch(null);

const signupSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  source: label,
  campaign: label,
  // Hidden from people. Only bots fill it in.
  website: z.string().optional(),
});
const tokenSchema = z.string().regex(/^[a-f0-9]{48}$/);

type Tx = Pick<typeof db, "insert">;
const record = (tx: Tx, subscriberId: number, eventName: string, properties: Record<string, string | null> = {}) =>
  tx.insert(subscriberEventsTable).values({ subscriberId, eventName, properties });

// POST /v1/subscribers — ask for the weekly brief. The answer is the same
// whether or not the address is already on the list, so the form cannot be used
// to find out who subscribes.
router.post("/v1/subscribers", signupRateLimit, async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid_email", message: "Enter a valid email address." });
    return;
  }
  const { email, website } = parsed.data;
  const source = parsed.data.source ?? null;
  const campaign = parsed.data.campaign ?? null;
  if (website) {
    res.status(202).json({ status: "check_inbox" });
    return;
  }
  if (!emailSettings()) {
    logger.error("Signup is not set up: RESEND_API_KEY and EMAIL_FROM are required");
    res.status(503).json({ error: "unavailable", message: "Signup is not available at the moment. Try again later." });
    return;
  }

  try {
    const now = Date.now();
    await db.delete(subscribersTable).where(and(
      eq(subscribersTable.status, "pending"),
      lt(subscribersTable.createdAt, new Date(now - KEEP_UNCONFIRMED_FOR)),
      sql`coalesce(${subscribersTable.confirmationSentAt}, ${subscribersTable.createdAt}) < ${new Date(now - KEEP_UNCONFIRMED_FOR)}`,
    ));

    await db.insert(subscribersTable)
      .values({ email, token: randomBytes(24).toString("hex"), source, campaign })
      .onConflictDoNothing({ target: subscribersTable.email });
    const [subscriber] = await db.select().from(subscribersTable).where(eq(subscribersTable.email, email));
    if (!subscriber) throw new Error("Subscriber was not saved");

    const lastSent = subscriber.confirmationSentAt?.getTime() ?? 0;
    const waiting = subscriber.status === "pending" && now - lastSent < RESEND_AFTER;
    if (subscriber.status === "confirmed" || waiting) {
      res.status(202).json({ status: "check_inbox" });
      return;
    }

    const [{ sent } = { sent: 0 }] = await db
      .select({ sent: sql<number>`count(*)::int` })
      .from(subscriberEventsTable)
      .where(and(eq(subscriberEventsTable.eventName, "confirmation_sent"), gt(subscriberEventsTable.occurredAt, new Date(now - DAY))));
    if (sent >= dailyEmailLimit()) {
      logger.warn({ sent }, "Signup email limit reached");
      res.status(503).json({ error: "busy", message: "Signup is busy. Try again tomorrow." });
      return;
    }

    const key = `confirm-${subscriber.id}-${Math.floor(now / RESEND_AFTER)}`;
    if (!(await sendEmail(email, confirmationEmail(subscriber.token), key))) {
      res.status(502).json({ error: "not_sent", message: "The confirmation email could not be sent. Try again in a few minutes." });
      return;
    }

    await db.transaction(async (tx) => {
      await tx.update(subscribersTable)
        .set({ status: "pending", confirmationSentAt: new Date(), ...(subscriber.status === "unsubscribed" ? { source, campaign } : {}) })
        .where(and(eq(subscribersTable.id, subscriber.id), sql`${subscribersTable.status} <> 'confirmed'`));
      await record(tx, subscriber.id, "confirmation_sent", { source, campaign });
    });
    res.status(202).json({ status: "check_inbox" });
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.name : "unknown" }, "Signup failed");
    res.status(500).json({ error: "failed", message: "Signup did not work. Try again in a few minutes." });
  }
});

// POST /v1/subscribers/confirm — a POST from a button, not a GET, because mail
// scanners open links and would confirm addresses by themselves.
router.post("/v1/subscribers/confirm", async (req, res) => {
  const token = tokenSchema.safeParse(req.body?.token);
  if (!token.success) {
    res.status(404).json({ error: "invalid_link" });
    return;
  }
  try {
    const [subscriber] = await db.select().from(subscribersTable).where(eq(subscribersTable.token, token.data));
    if (!subscriber || subscriber.status === "unsubscribed") {
      res.status(404).json({ error: "invalid_link" });
      return;
    }
    if (subscriber.status === "pending") {
      if (Date.now() - (subscriber.confirmationSentAt?.getTime() ?? 0) > LINK_VALID_FOR) {
        res.status(410).json({ error: "expired_link" });
        return;
      }
      await db.transaction(async (tx) => {
        const changed = await tx.update(subscribersTable)
          .set({ status: "confirmed", confirmedAt: new Date(), unsubscribedAt: null })
          .where(and(eq(subscribersTable.id, subscriber.id), eq(subscribersTable.status, "pending")))
          .returning({ id: subscribersTable.id });
        if (changed.length) await record(tx, subscriber.id, "subscription_confirmed", { source: subscriber.source, campaign: subscriber.campaign });
      });
    }
    res.json({ status: "confirmed" });
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.name : "unknown" }, "Confirming a subscription failed");
    res.status(500).json({ error: "failed" });
  }
});

// POST /v1/subscribers/unsubscribe — the token may be in the query string,
// because mail apps send one-click unsubscribe requests to a fixed address.
router.post("/v1/subscribers/unsubscribe", async (req, res) => {
  const token = tokenSchema.safeParse(req.body?.token ?? req.query.token);
  if (!token.success) {
    res.status(404).json({ error: "invalid_link" });
    return;
  }
  try {
    const found = await db.transaction(async (tx) => {
      const [subscriber] = await tx.select().from(subscribersTable).where(eq(subscribersTable.token, token.data));
      if (!subscriber) return false;
      const changed = await tx.update(subscribersTable)
        .set({ status: "unsubscribed", unsubscribedAt: new Date() })
        .where(and(eq(subscribersTable.id, subscriber.id), sql`${subscribersTable.status} <> 'unsubscribed'`))
        .returning({ id: subscribersTable.id });
      if (changed.length) await record(tx, subscriber.id, "subscription_ended");
      return true;
    });
    if (!found) {
      res.status(404).json({ error: "invalid_link" });
      return;
    }
    res.json({ status: "unsubscribed" });
  } catch (err) {
    logger.error({ reason: err instanceof Error ? err.name : "unknown" }, "Unsubscribing failed");
    res.status(500).json({ error: "failed" });
  }
});

export default router;
