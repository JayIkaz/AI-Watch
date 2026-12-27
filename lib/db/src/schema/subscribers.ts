import { date, index, integer, jsonb, pgTable, serial, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";

// People who asked for the weekly brief. Row Level Security is on with no
// policy, so the public API keys cannot read these tables. Only the API server
// can.
export const subscribersTable = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  // Always stored in lower case.
  email: text("email").notNull().unique(),
  status: text("status", { enum: ["pending", "confirmed", "unsubscribed"] }).notNull().default("pending"),
  // Random value used in the confirm and unsubscribe links.
  token: text("token").notNull().unique(),
  // Where the person came from, for example "linkedin". Never personal data.
  source: text("source"),
  campaign: text("campaign"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  confirmationSentAt: timestamp("confirmation_sent_at", { withTimezone: true }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  // When this person wants the brief, in UK time. Day 1 is Monday.
  sendDay: smallint("send_day").notNull().default(2),
  sendHour: smallint("send_hour").notNull().default(8),
  // The next time they are due a brief. Set when they confirm.
  nextSendAt: timestamp("next_send_at", { withTimezone: true }),
}, (t) => [index("subscribers_next_send_idx").on(t.nextSendAt)]).enableRLS();

// Append-only history. Rows are added, never changed. They go only when the
// subscriber row is deleted.
export const subscriberEventsTable = pgTable("subscriber_events", {
  id: serial("id").primaryKey(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  eventName: text("event_name").notNull(),
  subscriberId: integer("subscriber_id").notNull().references(() => subscribersTable.id, { onDelete: "cascade" }),
  // No email addresses or other personal data.
  properties: jsonb("properties").notNull().default({}),
}, (t) => [
  index("subscriber_events_subscriber_idx").on(t.subscriberId),
  index("subscriber_events_name_time_idx").on(t.eventName, t.occurredAt),
]).enableRLS();

// One issue a week. Nothing is sent to subscribers until status is "approved".
export const briefIssuesTable = pgTable("brief_issues", {
  id: serial("id").primaryKey(),
  // The Monday of the week in which the issue goes out.
  weekOf: date("week_of", { mode: "string" }).notNull().unique(),
  status: text("status", { enum: ["draft", "approved"] }).notNull().default("draft"),
  subject: text("subject").notNull(),
  // Checked against briefContentSchema in the API server before it is used.
  content: jsonb("content").notNull(),
  // Random value used in the approval link.
  approvalToken: text("approval_token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Clear this to have the draft sent for approval again.
  previewSentAt: timestamp("preview_sent_at", { withTimezone: true }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
}).enableRLS();

// One row for each issue sent to each person, so nobody gets the same one twice.
export const briefDeliveriesTable = pgTable("brief_deliveries", {
  id: serial("id").primaryKey(),
  issueId: integer("issue_id").notNull().references(() => briefIssuesTable.id, { onDelete: "cascade" }),
  subscriberId: integer("subscriber_id").notNull().references(() => subscribersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Empty while the email is being sent.
  sentAt: timestamp("sent_at", { withTimezone: true }),
}, (t) => [unique("brief_deliveries_issue_subscriber_unique").on(t.issueId, t.subscriberId)]).enableRLS();

export type Subscriber = typeof subscribersTable.$inferSelect;
