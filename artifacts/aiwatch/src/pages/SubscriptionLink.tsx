import { useState } from "react";
import { Link, useSearchParams } from "wouter";
import { Loader2 } from "lucide-react";
import { approveBriefIssue, confirmSubscriber, unsubscribe, type SubscriberStatus } from "@workspace/api-client-react";
import { DeliveryPreferences } from "@/components/DeliveryPreferences";
import { Layout } from "@/components/Layout";

const COPY = {
  confirm: {
    title: "Confirm your email address",
    text: "Select the button to start getting the Aukizan Weekly Brief.",
    button: "Confirm my email address",
    doneTitle: "You're all set!",
    doneText: "Welcome to the Aukizan Weekly Brief. You can change the day and time whenever you like.",
    call: confirmSubscriber,
  },
  unsubscribe: {
    title: "Unsubscribe from the weekly brief",
    text: "Select the button to stop the Aukizan Weekly Brief.",
    button: "Unsubscribe",
    doneTitle: "You are unsubscribed",
    doneText: "No more weekly briefs will be sent to you.",
    call: unsubscribe,
  },
  approve: {
    title: "Approve this week's brief",
    text: "Select the button to approve the issue in the email. It goes to each subscriber at the day and time they chose.",
    button: "Approve and send",
    doneTitle: "Approved",
    doneText: "The brief will go out at each subscriber's chosen time.",
    call: approveBriefIssue,
  },
} as const;

type Outcome = "ready" | "sending" | "done" | "invalid" | "expired" | "failed";

// Both links open a page with a button. Mail scanners open links by
// themselves, so opening one must not change anything.
function SubscriptionLink({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [outcome, setOutcome] = useState<Outcome>(token ? "ready" : "invalid");
  const [subscriber, setSubscriber] = useState<SubscriberStatus | null>(null);

  const run = async () => {
    if (outcome === "sending") return;
    setOutcome("sending");
    try {
      const result = await copy.call({ token });
      if (result.status === "confirmed") setSubscriber(result);
      setOutcome("done");
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      setOutcome(status === 404 ? "invalid" : status === 410 ? "expired" : "failed");
    }
  };

  const title = outcome === "done" ? copy.doneTitle
    : outcome === "invalid" ? "This link does not work"
    : outcome === "expired" ? "This link has expired"
    : copy.title;
  const text = outcome === "done" ? copy.doneText
    : outcome === "invalid" ? "Copy the whole link from the email and try again, or email brief@aukizan.com."
    : outcome === "expired" ? "Confirmation links work for 7 days. Enter your email address on the Daily Brief page to get a new one."
    : copy.text;
  const showButton = outcome === "ready" || outcome === "sending" || outcome === "failed";

  return (
    <Layout>
      <div className="max-w-xl">
        <div aria-live="polite">
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">{title}</h1>
          <p className="text-muted-foreground">{text}</p>
          {outcome === "failed" && <p role="alert" className="mt-3 text-sm font-medium text-raspberry">That did not work. Check your connection and try again.</p>}
        </div>
        {subscriber && <DeliveryPreferences token={token} current={subscriber} />}
        {showButton ? (
          <button
            type="button"
            onClick={run}
            aria-disabled={outcome === "sending"}
            className="mt-6 h-11 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            {outcome === "sending" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {copy.button}
          </button>
        ) : (
          <Link href="/daily-brief" className="mt-6 inline-block py-2 text-sm font-semibold text-primary underline underline-offset-2">Read the latest updates</Link>
        )}
      </div>
    </Layout>
  );
}

export const ConfirmSubscription = () => <SubscriptionLink kind="confirm" />;
export const ApproveBrief = () => <SubscriptionLink kind="approve" />;
export const Unsubscribe = () => <SubscriptionLink kind="unsubscribe" />;
