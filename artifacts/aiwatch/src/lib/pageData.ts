import type { QueryClient } from "@tanstack/react-query";

/**
 * Vendor and update pages arrive with their API answer in the HTML (see
 * src/server/pages.ts). Hand it to React Query so the page shows at once.
 */
export function loadPageData(client: QueryClient): void {
  const text = document.getElementById("page-data")?.textContent;
  if (!text) return;
  const { key, data } = JSON.parse(text) as { key: string; data: unknown };
  client.setQueryData([key], data);
}
