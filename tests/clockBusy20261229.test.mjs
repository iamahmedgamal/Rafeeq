import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decideBusy, READING_WINDOW_MINUTES, CHECKPOINT_ALIVE_MINUTES } from "../scripts/clockBusy.mjs";

const NOW = Date.parse("2026-12-28T20:10:49.000Z");
const run = (minutesAgo, extra = {}) => ({
  databaseId: 1234 + minutesAgo,
  status: "in_progress",
  createdAt: new Date(NOW - minutesAgo * 60000).toISOString(),
  ...extra,
});

// The clock run of 28 Dec 2026 20:10Z, reproduced: `gh run list` answered with one entry for transport-daily while
// the daily run had finished at 17:47Z, and the clock reported "a read is in flight" with 2026-12-29 owed and
// unpublished - so the step that reads the owed day was skipped and the day stayed absent from the index.
test("a run listed in flight long after it started does not hold the queue", () => {
  const got = decideBusy({ daily: [run(144)], checkpointAgeMinutes: 144, now: NOW });
  assert.equal(got.reading, 0, "an entry older than the reading window is a ghost, not a read that is working");
  assert.equal(got.daily, 0);
  assert.equal(got.stale.length, 1);
  assert.match(got.why, /nothing moving/);
});

test("a run that started inside the window is a read on its way", () => {
  const got = decideBusy({ daily: [run(10)], checkpointAgeMinutes: 144, now: NOW });
  assert.equal(got.reading, 1);
  assert.equal(got.daily, 1);
  assert.match(got.why, /started 10 min ago/);
});

test("a checkpoint written in the last half hour is a read on its way even when the run list is empty", () => {
  const fresh = decideBusy({ daily: [], checkpointAgeMinutes: CHECKPOINT_ALIVE_MINUTES - 1, now: NOW });
  assert.equal(fresh.reading, 1);
  assert.match(fresh.why, /checkpoint was written/);

  const old = decideBusy({ daily: [], checkpointAgeMinutes: CHECKPOINT_ALIVE_MINUTES + 1, now: NOW });
  assert.equal(old.reading, 0);
});

test("no run and no checkpoint age means nothing is moving", () => {
  const got = decideBusy({ daily: [], openday: [], checkpointAgeMinutes: null, now: NOW });
  assert.equal(got.reading, 0);
  assert.equal(got.checkpointAgeMinutes, null);
});

test("an open-day run inside the window counts as a read on its way", () => {
  const got = decideBusy({ daily: [], openday: [run(5)], checkpointAgeMinutes: null, now: NOW });
  assert.equal(got.reading, 1);
  assert.equal(got.openday, 1);
  assert.match(got.why, /open-day run started 5 min ago/);
});

test("a run whose start time cannot be read is stale, so a malformed entry cannot block a day that is owed", () => {
  const got = decideBusy({ daily: [{ databaseId: 9, status: "queued", createdAt: "" }], checkpointAgeMinutes: 200, now: NOW });
  assert.equal(got.reading, 0);
  assert.equal(got.stale.length, 1);
  assert.equal(got.stale[0].ageMinutes, null);
});

test("the window is the boundary: exactly READING_WINDOW_MINUTES old is still live, one minute more is not", () => {
  assert.equal(decideBusy({ daily: [run(READING_WINDOW_MINUTES)], checkpointAgeMinutes: null, now: NOW }).reading, 1);
  assert.equal(decideBusy({ daily: [run(READING_WINDOW_MINUTES + 1)], checkpointAgeMinutes: null, now: NOW }).reading, 0);
});

test("the CLI prints the same answer the exported rule gives", () => {
  const dir = mkdtempSync(join(tmpdir(), "clockbusy-"));
  const daily = join(dir, "daily.json");
  const openday = join(dir, "openday.json");
  writeFileSync(daily, JSON.stringify([run(144)]));
  writeFileSync(openday, "[]");
  const out = execFileSync(process.execPath, ["scripts/clockBusy.mjs", "--daily", daily, "--openday", openday, "--age", "144"], { encoding: "utf8" });
  const parsed = JSON.parse(out);
  assert.equal(parsed.reading, 0);
  assert.equal(parsed.checkpointAgeMinutes, 144);
});

test("the clock's busy step asks the script and no longer keeps the old count-only rule", () => {
  const yml = readFileSync(new URL("../.github/workflows/transport-clock.yml", import.meta.url), "utf8");
  assert.match(yml, /node scripts\/clockBusy\.mjs --daily /, "the step must decide through scripts/clockBusy.mjs");
  assert.doesNotMatch(yml, /if \[ "\$daily" != "0" \]/, "the old rule treated any non-zero count as a live read");
  assert.match(yml, /--json databaseId,status,createdAt/, "the run list must carry the start time the window needs");
});
