// Shows the text a vendor post's summary would be written from. Read-only: it
// needs no database or API key and saves nothing. Pass one or more post URLs.
//   tsx ./src/check-article.ts https://www.anthropic.com/conjectures
import { getSourceText, MIN_SUMMARY_CHARS } from "@workspace/ingestion/article";

for (const url of process.argv.slice(2)) {
  const text = await getSourceText(url, "");
  const verdict = text.length >= MIN_SUMMARY_CHARS ? "OK  " : "THIN";
  console.log(`\n${verdict}  ${text.length} characters  ${url}\n      ${text.slice(0, 160).replace(/\n/g, " ")}`);
}
