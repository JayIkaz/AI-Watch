import { useEffect } from "react";
import { SITE_URL, type PageMeta } from "@/lib/pageMeta";

/**
 * Keeps the browser tab, bookmarks and the phone's share button right as people
 * move between pages. The first page's details are already in its HTML.
 */
export function usePageMeta(meta: PageMeta | undefined): void {
  const title = meta?.title;
  const path = meta?.index ? meta.path : undefined;
  useEffect(() => {
    if (!title) return;
    document.title = title;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!path) {
      link?.remove();
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.append(link);
    }
    link.href = SITE_URL + path;
  }, [title, path]);
}
