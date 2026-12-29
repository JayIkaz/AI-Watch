import { formatDistanceToNow } from "date-fns";

const MAX_AGE_MS = 12 * 60 * 60 * 1000;

/**
 * "5 minutes ago", or null when there is no recent check. An older time is
 * left out for visitors, because it says more about the schedule than the news.
 */
export function lastChecked(at: string | null | undefined): string | null {
  if (!at) return null;
  const date = new Date(at);
  const age = Date.now() - date.getTime();
  return age < MAX_AGE_MS ? formatDistanceToNow(date, { addSuffix: true }) : null;
}

/** Shown to an admin when a run they started fails or passes the time limit. */
export const RUN_FAILED = {
  title: "The run did not finish",
  description: "It failed or reached the time limit. Check the status in a few minutes, then try again.",
};
