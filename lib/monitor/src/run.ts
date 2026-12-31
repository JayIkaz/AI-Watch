// The backup, run by GitHub. A failed run makes GitHub email the owner.
import { runMonitor } from "./index.ts";

if (process.env.TEST_FAILURE === "true") {
  console.log("::error::This is a test. Nothing is wrong. If GitHub emailed you about this run, the backup alerts work.");
  process.exit(1);
}

const { problems, notes, checked } = await runMonitor();
for (const note of notes) console.log(`Note: ${note.site}: ${note.text}`);
for (const problem of problems) console.log(`::error::${problem.site}: ${problem.text}`);
console.log(problems.length ? `${problems.length} problem(s) found.` : `All ${checked} checks passed.`);
process.exit(problems.length ? 1 : 0);
