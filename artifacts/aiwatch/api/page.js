// Vercel runs any file under api/ as a function. Plain JS that loads the built
// output, for the reason given in artifacts/api-server/api/index.js.
// The source is src/server/pages.ts.
export { default } from "../dist/server/pages.mjs";
