import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

// GitHub usually starts a run within a minute or two. After this, stop waiting.
const MAX_WAIT_MS = 5 * 60 * 1000;

/**
 * Tracks a run that an admin asked for but GitHub has not started yet. `waiting`
 * is true from the request until the last run time changes.
 */
export function useRequestedRun() {
  const { toast } = useToast();
  // The last run time when the run was requested.
  const [before, setBefore] = useState<{ lastRunAt: string | null } | null>(null);

  useEffect(() => {
    if (!before) return;
    const timer = setTimeout(() => setBefore(null), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [before]);

  return {
    isWaiting: (status: { isRunning: boolean; lastRunAt?: string | null } | undefined) =>
      !!before && !status?.isRunning && (status?.lastRunAt ?? null) === before.lastRunAt,
    onRequested: (started: boolean, lastRunAt: string | null | undefined) => {
      if (started) setBefore({ lastRunAt: lastRunAt ?? null });
      toast(started
        ? { title: "Run requested", description: "GitHub starts it in a minute or two." }
        : { title: "A run is already in progress" });
    },
    onFailed: () => toast({
      title: "The run did not start",
      description: "GitHub could not be asked to run it. Check that the GitHub token in Vercel has not expired.",
    }),
  };
}
