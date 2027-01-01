// Builds the page function (src/server/pages.ts). Runs after the site's own
// build, because the function carries a copy of dist/public/index.html.
import { defineConfig } from "vite";
import path from "path";

export default defineConfig({
  root: path.resolve(import.meta.dirname),
  // Vercel's functions cannot resolve packages from dist/, so bundle them all.
  ssr: { noExternal: true },
  build: {
    ssr: "src/server/pages.ts",
    outDir: path.resolve(import.meta.dirname, "dist/server"),
    emptyOutDir: true,
    copyPublicDir: false,
    rollupOptions: { output: { entryFileNames: "pages.mjs" } },
  },
});
