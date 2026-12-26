// Shows the text a vendor post's summary would be written from. Read-only: it
// needs no database or API key and saves nothing. Pass one or more post URLs.
//   tsx ./src/check-article.ts https://www.anthropic.com/conjectures
import { getSource, MIN_SUMMARY_CHARS } from "@workspace/ingestion/article";

for (const url of process.argv.slice(2)) {
  const { title, text, teaser } = await getSource({ title: "(no title found)", content: "", sourceUrl: url, publishedAt: null, titleIsGuess: true });
  const verdict = text.length >= MIN_SUMMARY_CHARS ? "OK  " : "THIN";
  console.log(`\n${verdict}  ${text.length} characters  ${url}\n      ${title}\n      ${text.slice(0, 160).replace(/\n/g, " ")}\n      teaser: ${teaser.slice(0, 160)}`);
}
