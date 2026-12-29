import { db, briefDeliveriesTable, briefIssuesTable, subscriberEventsTable, subscribersTable } from "@workspace/db";
import { and, asc, eq, gt, isNull, lte, sql } from "drizzle-orm";
import { sendEmail, unsubscribeHeaders } from "./email";
import { approvalEmail, briefContentSchema, briefEmail } from "./emailTemplates";
import { logger } from "./logger";
import { nextSlot, ukDate, weekOf } from "./schedule";

const DAY = 24 * 60 * 60 * 1000;
// The function may run for 300 seconds. Anyone left over is sent to an hour later.
const TIME_BUDGET = 40_000;
// The email account is shared with other sites and has a daily limit.
const dailyLimit = () => Number(process.env.BRIEF_DAILY_EMAIL_LIMIT) || 80;

// Sends each new draft to the owner once, with an approval link.
async function sendDraftsForApproval(now: Date): Promise<number> {
  const to = process.env.BRIEF_REVIEW_TO;
  if (!to) return 0;
  const drafts = await db.select().from(briefIssuesTable)
    .where(and(eq(briefIssuesTable.status, "draft"), isNull(briefIssuesTable.previewSentAt)));
  let sent = 0;
  for (const draft of drafts) {
    const content = briefContentSchema.safeParse(draft.content);
    if (!content.success) {
      logger.error({ issue: draft.id, problems: content.error.issues.map((i) => i.path.join(".")) }, "Draft brief is not valid");
      continue;
    }
    const message = approvalEmail(draft.subject, content.data, draft.weekOf, draft.approvalToken);
    if (!(await sendEmail(to, message, `brief-draft-${draft.id}-${Math.floor(now.getTime() / 3_600_000)}`))) continue;
    await db.update(briefIssuesTable).set({ previewSentAt: now }).where(eq(briefIssuesTable.id, draft.id));
    sent++;
  }
  return sent;
}

// Sends this week's approved issue to everyone whose chosen time has come.
// Runs every hour. Safe to run twice: a delivery row is claimed before each
// email is sent.
export async function runBrief(now = new Date()) {
  const started = Date.now();
  const result = { drafts: await sendDraftsForApproval(now), sent: 0, failed: 0, movedOn: 0, waiting: 0, limitReached: false };

  const [issue] = await db.select().from(briefIssuesTable)
    .where(and(eq(briefIssuesTable.weekOf, weekOf(now)), eq(briefIssuesTable.status, "approved")));
  const content = issue ? briefContentSchema.safeParse(issue.content) : undefined;
  if (issue && !content?.success) {
    logger.error({ issue: issue.id }, "Approved brief is not valid, so nothing was sent");
    return result;
  }

  const due = await db.select({ subscriber: subscribersTable, delivery: briefDeliveriesTable.id })
    .from(subscribersTable)
    .leftJoin(briefDeliveriesTable, and(
      eq(briefDeliveriesTable.subscriberId, subscribersTable.id),
      eq(briefDeliveriesTable.issueId, issue?.id ?? 0),
    ))
    .where(and(eq(subscribersTable.status, "confirmed"), lte(subscribersTable.nextSendAt, now)))
    .orderBy(asc(subscribersTable.nextSendAt), asc(subscribersTable.id))
    .limit(1000);

  const [{ used } = { used: 0 }] = await db.select({ used: sql<number>`count(*)::int` })
    .from(briefDeliveriesTable).where(gt(briefDeliveriesTable.createdAt, new Date(now.getTime() - DAY)));
  let left = dailyLimit() - used;

  const moveOn = (id: number, day: number, hour: number) => db.update(subscribersTable)
    .set({ nextSendAt: nextSlot(day, hour, now) })
    .where(and(eq(subscribersTable.id, id), lte(subscribersTable.nextSendAt, now)));

  for (const { subscriber, delivery } of due) {
    if (!issue || !content?.success || delivery) {
      // Without a new issue, wait until the end of the chosen day in case one is
      // approved late, then move to the following week.
      if (delivery || ukDate(subscriber.nextSendAt!) < ukDate(now)) {
        await moveOn(subscriber.id, subscriber.sendDay, subscriber.sendHour);
        result.movedOn++;
      } else {
        result.waiting++;
      }
      continue;
    }
    if (left <= 0 || Date.now() - started > TIME_BUDGET) {
      result.limitReached = true;
      result.waiting++;
      continue;
    }

    const [claim] = await db.insert(briefDeliveriesTable).values({ issueId: issue.id, subscriberId: subscriber.id })
      .onConflictDoNothing().returning({ id: briefDeliveriesTable.id });
    if (!claim) continue;
    left--;
    const message = briefEmail(issue.subject, content.data, now, subscriber.token);
    const ok = await sendEmail(subscriber.email, message, `brief-${issue.id}-${subscriber.id}`, unsubscribeHeaders(subscriber.token));
    if (!ok) {
      // Give the claim back, so that the next run tries again.
      await db.delete(briefDeliveriesTable).where(eq(briefDeliveriesTable.id, claim.id));
      result.failed++;
      continue;
    }
    await db.update(briefDeliveriesTable).set({ sentAt: new Date() }).where(eq(briefDeliveriesTable.id, claim.id));
    await db.insert(subscriberEventsTable).values({ subscriberId: subscriber.id, eventName: "brief_sent", properties: { issue: issue.id } });
    await moveOn(subscriber.id, subscriber.sendDay, subscriber.sendHour);
    result.sent++;
  }

  if (result.limitReached) logger.warn(result, "Some briefs are waiting for the next run");
  return result;
}
