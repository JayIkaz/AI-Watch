import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";

// Sends the page path only. The query string can hold a visitor's search
// terms, and the part after "#" can hold a sign-in token.
export function removeQueryAndHash(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={removeQueryAndHash} />;
}
