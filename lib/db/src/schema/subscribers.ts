import { index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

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
}).enableRLS();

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

export type Subscriber = typeof subscribersTable.$inferSelect;
