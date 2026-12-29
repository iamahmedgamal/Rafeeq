// Is a transport read already on its way?
//
// The clock asked this twice on 28 Dec 2026 and got two different wrong answers. At 20:10Z it answered "a daily run
// is in flight" when the run list held no such run - the daily workflow had finished at 17:47Z - so the step that
// reads the owed day was skipped with 2026-12-29 owed and unpublished. The rule that produced that answer treated
// any non-zero count from `gh run list` as a live read, and could not tell a run that started ten minutes ago from
// a stale entry in the list.
//
// A read that is alive shows two things: a daily run the list says is in flight and that started recently, or a
// checkpoint commit written in the last half hour (the read commits one after every operator, about every sixteen
// minutes). Either one alone is a guess; the window is what turns the count into an answer. A run still listed as
// in flight hours after it started is not a read that is working, and it must not hold the queue forever.
//
// Exported for the test, and runnable as a CLI:
//   node scripts/clockBusy.mjs --daily runs.json --openday runs.json --age 144
// prints one JSON object: { reading, daily, openday, why, stale }.

import { readFileSync } from "node:fs";

export const READING_WINDOW_MINUTES = 60;
export const CHECKPOINT_ALIVE_MINUTES = 30;

const ageMinutes = (run, now) => {
  const created = Date.parse(run?.createdAt || run?.created_at || "");
  if (!Number.isFinite(created)) return null;
  return (now - created) / 60000;
};

const splitRuns = (runs, now) => {
  const recent = [];
  const stale = [];
  for (const run of Array.isArray(runs) ? runs : []) {
    const age = ageMinutes(run, now);
    const entry = { id: run?.databaseId ?? run?.id ?? null, status: run?.status ?? null, ageMinutes: age === null ? null : Math.round(age) };
    // A run whose start time cannot be read is treated as stale on purpose: the checkpoint age still guards the
    // queue, and a ghost entry must not be able to block a day that is owed.
    if (age !== null && age <= READING_WINDOW_MINUTES) recent.push(entry);
    else stale.push(entry);
  }
  return { recent, stale };
};

export function decideBusy({ daily = [], openday = [], checkpointAgeMinutes = null, now = Date.now() } = {}) {
  const d = splitRuns(daily, now);
  const o = splitRuns(openday, now);
  const age = Number.isFinite(checkpointAgeMinutes) ? checkpointAgeMinutes : null;
  const checkpointFresh = age !== null && age < CHECKPOINT_ALIVE_MINUTES;
  const reading = d.recent.length > 0 || o.recent.length > 0 || checkpointFresh;

  let why;
  if (d.recent.length > 0) why = `a daily run started ${d.recent[0].ageMinutes} min ago`;
  else if (o.recent.length > 0) why = `an open-day run started ${o.recent[0].ageMinutes} min ago`;
  else if (checkpointFresh) why = `the checkpoint was written ${age} min ago`;
  else if (d.stale.length + o.stale.length > 0) {
    why = `nothing moving: ${d.stale.length + o.stale.length} run(s) listed in flight but older than ${READING_WINDOW_MINUTES} min`;
  } else why = "nothing moving: no run in flight and the checkpoint is old";

  return {
    reading: reading ? 1 : 0,
    daily: d.recent.length,
    openday: o.recent.length,
    checkpointAgeMinutes: age,
    why,
    stale: [...d.stale, ...o.stale],
  };
}

const argv = process.argv.slice(2);
if (argv.length) {
  const readFile = (path) => {
    if (!path || path === "-") return [];
    try {
      const parsed = JSON.parse(readFileSync(path, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  const arg = (name) => {
    const i = argv.indexOf(`--${name}`);
    return i > -1 ? argv[i + 1] : "";
  };
  const ageRaw = arg("age");
  const age = ageRaw === "" ? null : Number(ageRaw);
  const result = decideBusy({
    daily: readFile(arg("daily")),
    openday: readFile(arg("openday")),
    checkpointAgeMinutes: Number.isFinite(age) ? age : null,
  });
  console.log(JSON.stringify(result));
}
