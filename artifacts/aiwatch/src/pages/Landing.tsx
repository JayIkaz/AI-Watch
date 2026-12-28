import { useEffect, useState } from "react";
import { Link, Redirect, useSearch } from "wouter";
import { ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { useListUpdates } from "@workspace/api-client-react";
import { AnimatedBrand } from "@/components/AnimatedBrand";
import { BriefSignup } from "@/components/BriefSignup";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabaseClient";

// The feed was at "/" until 1.11.0, so older links can carry its filters.
const FEED_PARAMS = ["q", "vendors", "cats", "qf"];

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function LatestUpdates() {
  const { data, isLoading } = useListUpdates({ highImpact: true, limit: 3 });
  const updates = data?.updates ?? [];
  if (!isLoading && updates.length === 0) return null;

  return (
    <section aria-labelledby="latest-title" className="mt-14 md:mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 mb-4">
        <h2 id="latest-title" className="text-2xl font-display font-bold">Latest high-impact updates</h2>
        <Link href="/feed" className={`inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-primary underline underline-offset-4 rounded ${FOCUS}`}>
          See all updates <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
      <ul aria-busy={isLoading} className="bg-card border border-border rounded-2xl divide-y divide-border">
        {isLoading
          ? [0, 1, 2].map(i => <li key={i} className="h-28 p-5"><div className="h-4 w-2/3 rounded bg-muted animate-pulse motion-reduce:animate-none" /></li>)
          : updates.map(update => (
            <li key={update.id} className="p-5">
              <p className="text-sm text-muted-foreground">
                {update.vendor.name}, {format(new Date(update.publishedAt ?? update.detectedAt), "d MMMM yyyy")}
              </p>
              <h3 className="mt-1 text-lg font-semibold leading-snug break-words">{update.title}</h3>
              {(update.whyItMatters || update.summary) && (
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed line-clamp-2 max-w-3xl">{update.whyItMatters || update.summary}</p>
              )}
            </li>
          ))}
      </ul>
    </section>
  );
}

export default function Landing() {
  const { signIn } = useAuth();
  const search = useSearch();
  // GitHub sign-in returns here, so wait for the session before showing anything.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession()
      .then(({ data }) => { if (active) setSignedIn(!!data.session); })
      .catch(() => { if (active) setSignedIn(false); });
    return () => { active = false; };
  }, []);

  const params = new URLSearchParams(search);
  if (FEED_PARAMS.some(name => params.has(name))) return <Redirect to={`/feed?${params}`} replace />;
  if (signedIn) return <Redirect to="/feed" replace />;
  if (signedIn === null) return null;

  return (
    <div className="min-h-screen text-foreground">
      <header className="max-w-6xl mx-auto">
        <AnimatedBrand />
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-6 md:pt-14 pb-16">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold leading-[1.1] text-balance">Know what changed at your AI vendors</h1>
            <p className="mt-5 text-lg text-muted-foreground leading-relaxed max-w-xl">
              Aukizan tracks model releases, API changes, pricing and regulation, and explains why each one matters.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button type="button" onClick={() => signIn()} className={`h-12 px-6 rounded-lg bg-foreground text-background font-semibold hover:bg-foreground/90 ${FOCUS}`}>
                Sign in with GitHub
              </button>
              <Link href="/feed" className={`h-12 px-6 rounded-lg border border-foreground/60 bg-card font-semibold inline-flex items-center justify-center hover:border-foreground ${FOCUS}`}>
                Read without an account
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Sign in to save updates and keep your settings.</p>
          </div>
          <BriefSignup className="md:p-7" />
        </div>
        <LatestUpdates />
      </main>

      <footer className="max-w-6xl mx-auto px-4 md:px-6 pb-6 text-sm text-muted-foreground">
        <div className="pt-6 border-t border-border flex flex-wrap justify-between gap-x-6 gap-y-1">
          <span className="py-2">Aukizan is a trading name of Auvane Limited</span>
          <Link href="/privacy" className={`py-2 underline underline-offset-2 hover:text-foreground rounded ${FOCUS}`}>Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
