// Where this visitor came from, sent with a signup so we can see which posts
// and newsletters bring subscribers. Kept in memory only: nothing is stored on
// the visitor's device.
const clean = (value: string | null): string | undefined => {
  const text = value?.trim().toLowerCase();
  return text && /^[a-z0-9._-]{1,60}$/.test(text) ? text : undefined;
};

function read(): { source?: string; campaign?: string } {
  const params = new URLSearchParams(window.location.search);
  let referrer: string | undefined;
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
    if (host && host !== window.location.hostname.replace(/^www\./, "")) referrer = clean(host);
  } catch {
    // An unreadable referrer is treated as none.
  }
  // Some browsers and extensions remove utm_ labels from links, so our own links
  // use "ref" and "post" instead. The utm_ ones still work.
  return {
    source: clean(params.get("ref")) ?? clean(params.get("utm_source")) ?? referrer,
    campaign: clean(params.get("post")) ?? clean(params.get("utm_campaign")),
  };
}

// Read once, when the site first loads.
export const signupSource = read();
