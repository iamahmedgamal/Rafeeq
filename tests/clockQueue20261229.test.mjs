import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The queue the clock builds, run as it runs in the workflow: the node block is lifted out of the YAML and given a
// fixed index through a fetch stub, so the decision can be asserted instead of inferred from a live run.
function decideBlock() {
  const lines = readFileSync(new URL("../.github/workflows/transport-clock.yml", import.meta.url), "utf8").split("\n");
  const startAt = lines.findIndex((line) => line.includes("node --input-type=module -e '"));
  assert.ok(startAt > -1, "the decide step must still run its node block inline");
  const body = [];
  for (const line of lines.slice(startAt + 1)) {
    if (line.trim() === "'") return body.join("\n");
    body.push(line);
  }
  throw new Error("the decide block has no closing quote");
}

const dir = mkdtempSync(join(tmpdir(), "clockqueue-"));
const blockPath = join(dir, "decide.mjs");

function run({ index, checkpoint = null, today = "2026-12-29" }) {
  writeFileSync(blockPath, `globalThis.fetch = async () => ({ ok: true, json: async () => (${JSON.stringify(index)}) });\n${decideBlock()}`);
  writeFileSync("/tmp/checkpoint-index.json", JSON.stringify(checkpoint || {}));
  const out = join(dir, "out.txt");
  writeFileSync(out, "");
  execFileSync(process.execPath, [blockPath], { encoding: "utf8", env: { ...process.env, CLOCK_TODAY: today, GITHUB_OUTPUT: out, FORCE: "false" } });
  const outputs = {};
  for (const line of readFileSync(out, "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0) outputs[line.slice(0, i)] = line.slice(i + 1);
  }
  return outputs;
}

const published = (days) => ({
  meta: { sets: { busesByDate: days.buses || {}, trainsByDate: days.trains || {} } },
});
const busSet = (rows, extra = {}) => ({ rows, total: rows, complete: true, readFinishedAt: new Date().toISOString(), ...extra });
const trainSet = (rows) => ({ rows, complete: true });

// The day the app is serving now. Before this fix the queue started at D+1, so at Cairo midnight a day that had
// never been published dropped out of it: no read owed, `late` false, and the clock free to read tomorrow while
// today stayed missing.
test("a day that is today and unpublished is the first day the queue owes", () => {
  const got = run({
    index: published({ buses: { "2026-12-28": busSet(996) }, trains: { "2026-12-28": trainSet(19922) } }),
    today: "2026-12-29",
  });
  assert.equal(got.day, "2026-12-29");
  assert.equal(got.daily, "true");
  assert.equal(got.late, "true", "today missing is an incident, not a quiet gap");
});

test("when today is published and complete the queue moves to tomorrow and is not late", () => {
  const got = run({
    index: published({
      buses: { "2026-12-29": busSet(600) },
      trains: { "2026-12-29": trainSet(14204) },
    }),
    today: "2026-12-29",
  });
  assert.equal(got.day, "2026-12-30");
  assert.equal(got.daily, "true");
  // Whether an unpublished tomorrow is *late* turns on the hour (the queue calls it late from 07:00Z), so this test
  // does not assert it: a test that passes only in the afternoon is not a test.
});

test("the attempt cap spent on today hands the read to tomorrow instead of looping on today", () => {
  const got = run({
    index: published({ buses: {}, trains: {} }),
    checkpoint: { meta: { readAttempts: { "2026-12-29": { attempts: 3, lastAt: new Date(Date.now() - 3600000).toISOString() } } } },
    today: "2026-12-29",
  });
  assert.equal(got.day, "2026-12-30");
  assert.equal(got.late, "true", "a day that never published stays red however many attempts it took");
});

test("an expired streak does not keep the door shut: the day is owed again", () => {
  const got = run({
    index: published({ buses: {}, trains: {} }),
    checkpoint: { meta: { readAttempts: { "2026-12-29": { attempts: 3, lastAt: new Date(Date.now() - 7 * 3600000).toISOString() } } } },
    today: "2026-12-29",
  });
  assert.equal(got.day, "2026-12-29");
});

// Run 52434886061 failed on exactly this: the clock job had never needed the repository, so it ran the queue rule
// with no tree under it and node could not find scripts/readAttempts.mjs.
test("the job checks the tree out before it runs a script from it", () => {
  const lines = readFileSync(new URL("../.github/workflows/transport-clock.yml", import.meta.url), "utf8").split("\n");
  const checkout = lines.findIndex((line) => line.includes("actions/checkout"));
  const firstScript = lines.findIndex((line) => line.includes("scripts/clockBusy.mjs") || line.includes("scripts/readAttempts.mjs"));
  assert.ok(checkout > -1, "the job must check the repository out");
  assert.ok(checkout < firstScript, "the checkout has to come before anything that runs a script from the tree");
});
