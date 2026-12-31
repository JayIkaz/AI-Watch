import assert from "node:assert/strict";
import { test } from "node:test";
import { runMonitor, TARGETS, type Target } from "./index.ts";

const page: Target = { id: "page", site: "Site", what: "The page", url: "https://example.com/", contains: "hello" };
const health: Target = { id: "health", site: "Site", what: "The health report", url: "https://example.com/api/health", report: true };
const answer = (status: number, body: string) => ({ status, ok: status < 400, text: async () => body });
const run = (target: Target, replies: (() => ReturnType<typeof answer>)[]) => {
  let call = 0;
  return runMonitor({ targets: [target], pauseMs: 0, fetch: async () => replies[Math.min(call++, replies.length - 1)]!() });
};

test("a working page is not a problem", async () => {
  assert.deepEqual((await run(page, [() => answer(200, "hello")])).problems, []);
});

test("an error, a missing page text and no answer are problems", async () => {
  assert.equal((await run(page, [() => answer(500, "")])).problems[0]?.text, "The page answered with error 500.");
  assert.equal((await run(page, [() => answer(200, "")])).problems[0]?.text, "The page loaded without its usual content.");
  assert.equal((await run(page, [() => { throw new Error("down"); }])).problems[0]?.text, "The page did not answer.");
});

test("a failure that passes on the next attempt is ignored", async () => {
  assert.deepEqual((await run(page, [() => answer(503, ""), () => answer(200, "hello")])).problems, []);
});

test("a health report gives one problem for each failed check, and keeps notes", async () => {
  const body = JSON.stringify({ checks: [
    { name: "database", ok: true },
    { name: "email", ok: false, problem: "Email is off." },
    { name: "sources", ok: true, note: "One feed is quiet." },
  ] });
  const result = await run(health, [() => answer(503, body)]);
  assert.deepEqual(result.problems, [{ id: "health-email", site: "Site", text: "Email is off." }]);
  assert.deepEqual(result.notes, [{ site: "Site", text: "One feed is quiet." }]);
});

test("a health report that is missing or empty is a problem", async () => {
  assert.equal((await run(health, [() => answer(404, "<html>")])).problems.length, 1);
  assert.equal((await run(health, [() => answer(200, '{"checks":[]}')])).problems.length, 1);
});

test("a form service that refuses an empty request is still up", async () => {
  const forms: Target = { ...page, contains: undefined, anyAnswer: true };
  assert.deepEqual((await run(forms, [() => answer(405, "")])).problems, []);
  assert.equal((await run(forms, [() => answer(502, "")])).problems.length, 1);
});

test("target ids are unique", () => {
  assert.equal(new Set(TARGETS.map((t) => t.id)).size, TARGETS.length);
});
