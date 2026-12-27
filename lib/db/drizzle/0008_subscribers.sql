-- Tables for the weekly brief signup. Safe to run twice.
-- Row Level Security is on with no policy, and direct access is revoked, so
-- the public API keys cannot read or write them. Only the API server can.

CREATE TABLE IF NOT EXISTS "subscribers" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"token" text NOT NULL,
	"source" text,
	"campaign" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmation_sent_at" timestamp with time zone,
	"confirmed_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	CONSTRAINT "subscribers_email_unique" UNIQUE("email"),
	CONSTRAINT "subscribers_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "subscriber_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event_name" text NOT NULL,
	"subscriber_id" integer NOT NULL,
	"properties" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "subscriber_events_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscriber_events_subscriber_idx" ON "subscriber_events" USING btree ("subscriber_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscriber_events_name_time_idx" ON "subscriber_events" USING btree ("event_name","occurred_at");--> statement-breakpoint
ALTER TABLE "subscribers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "subscriber_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON "subscribers", "subscriber_events" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON SEQUENCE "subscribers_id_seq", "subscriber_events_id_seq" FROM anon, authenticated;
