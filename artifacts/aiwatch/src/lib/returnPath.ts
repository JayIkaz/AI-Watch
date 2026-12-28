/**
 * The page to open after signing in. Only a path on this site is accepted, so a
 * crafted link cannot send somebody to another website.
 */
export function returnPath(search: string): string {
  const next = new URLSearchParams(search).get("next") ?? "";
  return /^\/(?![/\\])/.test(next) && !/^\/(login)?([?#]|$)/.test(next) ? next : "/feed";
}

/** A link to the login page that comes back to the page the visitor is on. */
export function loginPath(): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const here = window.location.pathname.slice(base.length) + window.location.search;
  return `/login?next=${encodeURIComponent(here)}`;
}
