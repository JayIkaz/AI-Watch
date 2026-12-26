import { useId, useState } from "react";
import { Link } from "wouter";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { createSubscriber } from "@workspace/api-client-react";
import { signupSource } from "@/lib/signupSource";
import { cn } from "@/lib/utils";

const FALLBACK_ERROR = "Signup did not work. Check your connection and try again.";

function errorMessage(err: unknown): string {
  const data = (err as { data?: { message?: unknown } } | null)?.data;
  return typeof data?.message === "string" ? data.message : FALLBACK_ERROR;
}

export function BriefSignup({ className }: { className?: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Enter an email address, for example name@company.com.");
      return;
    }
    setError("");
    setState("sending");
    try {
      await createSubscriber({ email: address, website, ...signupSource });
      setState("sent");
    } catch (err) {
      setError(errorMessage(err));
      setState("idle");
    }
  };

  return (
    <section aria-labelledby={`${id}-title`} className={cn("bg-card border border-primary/30 rounded-2xl p-5", className)}>
      {state === "sent" ? (
        <div role="status" className="flex items-start gap-3">
          <MailCheck className="w-5 h-5 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="text-base font-display font-bold text-foreground">Check your inbox</h2>
            <p className="text-sm text-muted-foreground mt-1 break-words">
              If {email.trim()} is new to the list, a confirmation link is on its way. Check the spam folder if it does not arrive.
            </p>
            <button type="button" onClick={() => setState("idle")} className="mt-2 py-1 text-sm font-medium text-primary underline underline-offset-2">
              Use a different address
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 id={`${id}-title`} className="text-base font-display font-bold text-foreground">Get the weekly AI vendor brief</h2>
              <p className="text-sm text-muted-foreground mt-1">
                What changed at the AI vendors your company uses, what it affects and what to do. One email a week.
              </p>
            </div>
          </div>
          <form onSubmit={handleSubmit} noValidate className="mt-4">
            <label htmlFor={`${id}-email`} className="block text-sm font-medium text-foreground mb-1.5">Work email</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id={`${id}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(""); }}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : `${id}-note`}
                className="w-full sm:w-auto sm:flex-1 min-w-0 h-11 shrink-0 sm:shrink px-3 rounded-lg bg-background border border-border text-base sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                aria-disabled={state === "sending"}
                className="h-11 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-card"
              >
                {state === "sending" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {state === "sending" ? "Sending" : "Get the brief"}
              </button>
            </div>
            {/* Hidden from people and screen readers. Only bots fill it in. */}
            <div aria-hidden="true" className="absolute w-px h-px overflow-hidden opacity-0 pointer-events-none">
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
            </div>
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-raspberry">{error}</p>}
            <p id={`${id}-note`} className="mt-2 text-xs text-muted-foreground">
              Unsubscribe at any time. Read the <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">privacy page</Link>.
            </p>
          </form>
        </>
      )}
    </section>
  );
}
