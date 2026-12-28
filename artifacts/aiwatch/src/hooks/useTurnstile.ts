import { useCallback, useEffect, useRef } from "react";
import { useTheme } from "@/contexts/ThemeContext";

// Cloudflare Turnstile checks that a sign-in code is requested by a person.
// Supabase verifies the token. Setup is in docs/sign-in.md.
const SITE_KEY: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (container: HTMLElement, options: Record<string, unknown>) => string | undefined;
  execute: (widget: string) => void;
  reset: (widget: string) => void;
  remove: (widget: string) => void;
}
const api = () => (window as { turnstile?: TurnstileApi }).turnstile;

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      // Lets the next attempt load the script again.
      loading = null;
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const turnstile = api();
      if (turnstile) resolve(turnstile);
      else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * Put `container` on an empty element: the check appears there if Cloudflare
 * needs the visitor to do something. `getToken` runs the check and returns a
 * token that works once. It returns undefined when no site key is set, and
 * throws when the check cannot run.
 */
export function useTurnstile() {
  const { resolvedTheme } = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const pending = useRef<{ resolve: (token: string) => void; reject: (error: Error) => void } | null>(null);

  useEffect(() => {
    if (SITE_KEY) loadTurnstile().catch(() => { /* reported when a code is requested */ });
    return () => {
      if (widget.current) api()?.remove(widget.current);
      widget.current = undefined;
      pending.current?.reject(new Error("The page was closed"));
      pending.current = null;
    };
  }, []);

  const getToken = useCallback(async (): Promise<string | undefined> => {
    if (!SITE_KEY) return undefined;
    const turnstile = await loadTurnstile();
    const element = container.current;
    if (!element) throw new Error("Turnstile has nowhere to appear");

    const fail = () => {
      pending.current?.reject(new Error("The check failed"));
      pending.current = null;
      return true;
    };
    if (widget.current) {
      turnstile.reset(widget.current);
    } else {
      widget.current = turnstile.render(element, {
        sitekey: SITE_KEY,
        action: "sign-in",
        theme: resolvedTheme,
        // The normal size is 300px wide, which small phones do not have.
        size: element.clientWidth < 300 ? "compact" : "normal",
        appearance: "interaction-only",
        execution: "execute",
        retry: "never",
        "response-field": false,
        callback: (token: string) => {
          pending.current?.resolve(token);
          pending.current = null;
        },
        "error-callback": fail,
        "timeout-callback": fail,
        "unsupported-callback": fail,
      });
    }
    const id = widget.current;
    if (!id) throw new Error("Turnstile did not start");

    return new Promise<string>((resolve, reject) => {
      pending.current = { resolve, reject };
      turnstile.execute(id);
    });
  }, [resolvedTheme]);

  return { container, getToken };
}
