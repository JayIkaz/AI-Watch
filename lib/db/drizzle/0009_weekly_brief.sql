-- Delivery times and issues for the weekly brief. Safe to run twice.
-- Row Level Security is on with no policy, and direct access is revoked, so the
-- public API keys cannot read or write these tables. Only the API server can.

ALTER TABLE "subscribers" ADD COLUMN IF NOT EXISTS "send_day" smallint DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN IF NOT EXISTS "send_hour" smallint DEFAULT 8 NOT NULL;--> statement-breakpoint
ALTER TABLE "subscribers" ADD COLUMN IF NOT EXISTS "next_send_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscribers_next_send_idx" ON "subscribers" USING btree ("next_send_at");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "brief_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"week_of" date NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"subject" text NOT NULL,
	"content" jsonb NOT NULL,
	"approval_token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"preview_sent_at" timestamp with time zone,
	"approved_at" timestamp with time zone,
	CONSTRAINT "brief_issues_week_of_unique" UNIQUE("week_of"),
	CONSTRAINT "brief_issues_approval_token_unique" UNIQUE("approval_token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "brief_deliveries" (
	"id" serial PRIMARY KEY NOT NULL,
	"issue_id" integer NOT NULL,
	"subscriber_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone,
	CONSTRAINT "brief_deliveries_issue_subscriber_unique" UNIQUE("issue_id","subscriber_id"),
	CONSTRAINT "brief_deliveries_issue_id_brief_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."brief_issues"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "brief_deliveries_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
ALTER TABLE "brief_issues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "brief_deliveries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON "brief_issues", "brief_deliveries" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON SEQUENCE "brief_issues_id_seq", "brief_deliveries_id_seq" FROM anon, authenticated;--> statement-breakpoint
-- People who confirmed before delivery times existed get the first issue at the
-- default time, Tuesday 5 January 2027 at 8am. The API server sets this for
-- everyone who confirms later.
UPDATE "subscribers" SET "next_send_at" = '2027-01-05 08:00:00+00' WHERE "status" = 'confirmed' AND "next_send_at" IS NULL;
