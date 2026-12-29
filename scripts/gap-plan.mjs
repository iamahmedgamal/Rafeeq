// Which gap a run repairs, and how much of it.
//
// 29 Dec 2026, the table main asked for: 2026-12-27 published with 615 rows over 67 of 90 origins and nobody noticed,
// 2026-12-29 published with nothing at all, 2026-12-30 read to 48 of 90. Three different sizes of the same problem, and
// the repair only ever looked at the day being read. The rule now: the OLDEST day with a missing origin goes first, the
// run asks GAP_PER_RUN of them, and the rest stay on the list by name for the next run.
//
// Ten per run was too slow - sixty-five missing origins is seven runs and seven hours, and every hour adds a day. Twenty
// with four seconds between pairs is still quiet on the source and halves the number of runs (main, 29 Dec 2026).
export const GAP_PER_RUN = 20;

const norm = (name) => String(name || '').trim();

/** The origins a set is missing, given the day's baseline. */
export function missingOrigins(set, baseline = []) {
  const have = new Set((set?.origins || []).map((o) => norm(o.origin ?? o.originAr)).filter(Boolean));
  return (baseline || []).map(norm).filter(Boolean).filter((name) => !have.has(name));
}

/**
 * The day to repair and the origins to ask for it.
 *
 * `days` is a list of `{ day, set }` from every index the run can see (main's and the checkpoint's), and the oldest day
 * with a missing origin wins. Days the run cannot see at all are not in the list, and a day with nothing missing is
 * skipped rather than counted as work.
 */
export function planGap({ days = [], baseline = [], perRun = GAP_PER_RUN, today = '' } = {}) {
  // A past day is never repaired. 29 Dec 2026, main reversing its own order an hour after giving it: a Go Bus read made
  // today returns today's timetable, so putting it on 2026-12-27 would publish today's fares dated the 27th - worse
  // than the gap it fills, and forbidden. The past day stays short, is recorded as missed by name, and does not hold
  // the queue.
  const ordered = [...days]
    .filter((entry) => !today || String(entry.day) >= String(today))
    .sort((a, b) => String(a.day).localeCompare(String(b.day)));
  for (const entry of ordered) {
    const missing = missingOrigins(entry.set, baseline);
    if (missing.length) {
      return { day: entry.day, origins: missing.slice(0, perRun), missingCount: missing.length, remaining: Math.max(0, missing.length - perRun) };
    }
  }
  return { day: '', origins: [], missingCount: 0, remaining: 0 };
}
