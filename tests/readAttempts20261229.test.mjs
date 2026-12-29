import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attemptsFor, MAX_ATTEMPTS, ATTEMPT_WINDOW_HOURS } from "../scripts/readAttempts.mjs";

const NOW = Date.parse("2026-12-29T02:40:00.000Z");
const hoursAgo = (h) => new Date(NOW - h * 3600000).toISOString();
const indexWith = (day, record) => ({ meta: { readAttempts: { [day]: record } } });
const DAY = "2026-12-29";

test("no record anywhere is zero attempts", () => {
  assert.equal(attemptsFor(DAY, { published: { meta: {} }, checkpoint: null, now: NOW }), 0);
});

// Today's shape: main carries no meta.readAttempts at all, the checkpoint carries one attempt.
test("the checkpoint's record counts when the published index has none", () => {
  const checkpoint = indexWith(DAY, { attempts: 1, lastAt: hoursAgo(3.9) });
  assert.equal(attemptsFor(DAY, { published: { meta: {} }, checkpoint, now: NOW }), 1);
});

test("the later record wins, so a stale published copy cannot hide a fresh attempt", () => {
  const published = indexWith(DAY, { attempts: 1, lastAt: hoursAgo(9) });
  const checkpoint = indexWith(DAY, { attempts: 3, lastAt: hoursAgo(1) });
  assert.equal(attemptsFor(DAY, { published, checkpoint, now: NOW }), 3);
});

test("the later record wins the other way too", () => {
  const published = indexWith(DAY, { attempts: 2, lastAt: hoursAgo(0.5) });
  const checkpoint = indexWith(DAY, { attempts: 1, lastAt: hoursAgo(5) });
  assert.equal(attemptsFor(DAY, { published, checkpoint, now: NOW }), 2);
});

test("an expired streak counts as zero, so a source that comes back can be read again", () => {
  const checkpoint = indexWith(DAY, { attempts: MAX_ATTEMPTS, lastAt: hoursAgo(ATTEMPT_WINDOW_HOURS + 0.5) });
  assert.equal(attemptsFor(DAY, { checkpoint, now: NOW }), 0);
});

test("the window boundary: one minute inside still counts, one minute outside does not", () => {
  const inside = indexWith(DAY, { attempts: 2, lastAt: hoursAgo(ATTEMPT_WINDOW_HOURS - 1 / 60) });
  const outside = indexWith(DAY, { attempts: 2, lastAt: hoursAgo(ATTEMPT_WINDOW_HOURS + 1 / 60) });
  assert.equal(attemptsFor(DAY, { checkpoint: inside, now: NOW }), 2);
  assert.equal(attemptsFor(DAY, { checkpoint: outside, now: NOW }), 0);
});

test("a record with no readable time does not hold the day shut", () => {
  assert.equal(attemptsFor(DAY, { checkpoint: indexWith(DAY, { attempts: 3, lastAt: "" }), now: NOW }), 0);
});

test("a malformed readAttempts container is not a record", () => {
  assert.equal(attemptsFor(DAY, { published: { meta: { readAttempts: [] } }, now: NOW }), 0);
  assert.equal(attemptsFor(DAY, { published: { meta: { readAttempts: { [DAY]: "3" } } }, now: NOW }), 0);
});

test("the cap is still three, and the clock asks the module instead of counting from the published index", () => {
  assert.equal(MAX_ATTEMPTS, 3);
  const yml = readFileSync(new URL("../.github/workflows/transport-clock.yml", import.meta.url), "utf8");
  assert.match(yml, /scripts\/readAttempts\.mjs/, "the clock must take the attempt count from scripts/readAttempts.mjs");
  assert.match(yml, /git fetch -q --depth=1 origin transport-data/, "the checkpoint branch is where the record lives");
  assert.match(yml, /git show FETCH_HEAD:public\/data\/transport-prices\.index\.json/, "the record is read from that branch's own index");
  assert.doesNotMatch(yml, /const attemptsFor = \(day\) => Number\(idx\?\.meta\?\.readAttempts/, "the old rule could only ever return zero");
});
