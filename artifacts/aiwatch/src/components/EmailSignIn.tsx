import { useEffect, useId, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTurnstile } from "@/hooks/useTurnstile";
import { supabase } from "@/lib/supabaseClient";

const RESEND_SECONDS = 60;
const CHECK_FAILED = "The security check did not finish. Turn off any content blocker for this page and try again, or continue with GitHub.";
const FIELD = "w-full h-12 px-3 rounded-lg bg-background border border-foreground/40 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary";
const TEXT_BUTTON = "py-2 text-sm font-medium text-primary underline underline-offset-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary aria-disabled:text-muted-foreground aria-disabled:no-underline";

function sendError(error: { code?: string; status?: number }): string {
  if (error.code === "captcha_failed") return CHECK_FAILED;
  if (error.code === "email_address_invalid" || error.code === "validation_failed") return "Check the email address and try again.";
  if (error.status === 429) return "Too many codes have been requested. Wait a few minutes, then try again.";
  return "The code could not be sent. Check your connection and try again.";
}

function codeError(error: { code?: string; status?: number }): string {
  if (error.code === "otp_expired" || error.status === 403) return "This code is wrong or has expired. Check it, or send a new one.";
  if (error.status === 429) return "Too many attempts. Wait a few minutes, then try again.";
  return "The code could not be checked. Check your connection and try again.";
}

/**
 * Signs in with a code sent by email. A code is used rather than a link because
 * company mail scanners open links, and a sign-in link only works once.
 * The page that shows this form moves on when the session starts.
 */
export function EmailSignIn() {
  const id = useId();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const codeInput = useRef<HTMLInputElement>(null);
  const { container, getToken } = useTurnstile();
  const address = email.trim();

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const sendCode = async () => {
    if (busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Enter an email address, for example name@company.com.");
      return;
    }
    setError("");
    setBusy(true);
    let captchaToken: string | undefined;
    try {
      captchaToken = await getToken();
    } catch {
      setBusy(false);
      setError(CHECK_FAILED);
      return;
    }
    const { error: failed } = await supabase.auth.signInWithOtp({ email: address, options: { captchaToken } });
    setBusy(false);
    if (failed) {
      setError(sendError(failed));
      return;
    }
    setCode("");
    setWait(RESEND_SECONDS);
    setStep("code");
  };

  const checkCode = async () => {
    if (busy) return;
    // The length is a Supabase setting, from 6 to 10 digits.
    if (!/^\d{6,10}$/.test(code)) {
      setError("Enter the whole code from the email.");
      return;
    }
    setError("");
    setBusy(true);
    const { error: failed } = await supabase.auth.verifyOtp({ email: address, token: code, type: "email" });
    setBusy(false);
    if (failed) setError(codeError(failed));
  };

  const describedBy = error ? `${id}-error` : undefined;
  const submit = (label: string) => (
    <button
      type="submit"
      aria-disabled={busy}
      className="mt-3 w-full h-12 px-5 rounded-lg bg-foreground text-background font-semibold inline-flex items-center justify-center gap-2 hover:bg-foreground/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card"
    >
      {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {label}
    </button>
  );
  const problem = error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-raspberry">{error}</p>;

  const emailForm = () => (
    <form noValidate onSubmit={e => { e.preventDefault(); void sendCode(); }}>
      <div className="mt-2 mb-6 space-y-2 text-muted-foreground">
        <p>Enter your email address to receive a secure sign-in code. No password required.</p>
        <p>New to Aukizan? Enter your email address and we'll create a free account.</p>
      </div>
      <label htmlFor={`${id}-email`} className="block text-sm font-medium mb-1.5">Email address</label>
      <input
        id={`${id}-email`}
        type="email"
        autoComplete="email"
        value={email}
        onChange={e => { setEmail(e.target.value); setError(""); }}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={FIELD}
      />
      {problem}
      {submit("Send sign-in code")}
    </form>
  );

  const codeForm = () => (
    <form noValidate onSubmit={e => { e.preventDefault(); void checkCode(); }}>
      <p role="status" className="mt-2 mb-6 text-sm text-muted-foreground break-words">
        A code is on its way to <span className="font-semibold text-foreground">{address}</span>. Check the spam folder if it does not arrive.
      </p>
      <label htmlFor={`${id}-code`} className="block text-sm font-medium mb-1.5">Sign-in code</label>
      <input
        ref={codeInput}
        id={`${id}-code`}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={e => { setCode(e.target.value.replace(/\D/g, "").slice(0, 10)); setError(""); }}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={`${FIELD} tracking-[0.25em] tabular-nums`}
      />
      {problem}
      {submit("Sign in")}
      <div className="mt-2 flex flex-wrap justify-between gap-x-4">
        <button type="button" aria-disabled={busy || wait > 0} onClick={() => { if (wait === 0) void sendCode(); }} className={TEXT_BUTTON}>
          {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
        </button>
        <button type="button" onClick={() => { setStep("email"); setError(""); }} className={TEXT_BUTTON}>Use a different address</button>
      </div>
    </form>
  );

  return (
    <>
      {step === "email" ? emailForm() : codeForm()}
      {/* Shared by both steps, so it stays in place while the form changes. */}
      <div ref={container} className="[&:not(:empty)]:mt-3" />
    </>
  );
}
