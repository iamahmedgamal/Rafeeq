// Which day a run reads, and which extra days it adds: tomorrow, plus the days already in the index that came back
// short of the baseline.
//
// A day that came back short stays short forever otherwise: the read is always "tomorrow in Cairo", so 26 December was
// read once, published at 538 rows over 66 origins, and the next run would have read 27 December and left it there
// (25 Dec 2026). At most two extra days, because a read takes about 75 minutes and the window is not open-ended.
import { BUS_ASSETS_FLOOR } from './dayBaseline.mjs'

// The same cap `scripts/track-read-attempts.mjs` keeps, copied rather than imported: that file is a script and it
// counts an attempt as soon as it is loaded, so importing it from the read plan would spend a day's attempt every time
// the refresh plan is built. tests/transportReadPlan20261225.test.mjs pins the two numbers together.
export const READ_ATTEMPTS_MAX = 3

export const MAX_EXTRA_DAYS = 2

/**
 * The assets a day has to reach to count as read: the stored baseline's, then the network the readers counted from the
 * operators' own station lists, then the floor for an index that has neither yet.
 */
export function assetsTarget(index) {
  const stored = Number(index?.meta?.busesBaseline?.assets)
  if (stored > 0) return stored
  const network = Number(index?.meta?.busesNetwork?.total)
  const floor = network > 0 ? network : BUS_ASSETS_FLOOR
  return Math.max(floor, ...Object.values(index?.buses?.sets || {}).map(set => Number(set?.origins?.length) || 0))
}

export function assetsOf(set) {
  return Number(set?.origins?.length ?? set?.total) || 0
}

/** Tomorrow first, then the short days in the index, newest first, at most MAX_EXTRA_DAYS of them. */
export function planReadDays({ tomorrow, index, maxExtra = MAX_EXTRA_DAYS }) {
  const sets = index?.buses?.sets
  const days = [tomorrow]
  if (!sets || typeof sets !== 'object' || Array.isArray(sets)) return days
  const target = assetsTarget(index)
  const short = Object.entries(sets)
    .filter(([day, set]) => day !== tomorrow && assetsOf(set) < target)
    .map(([day]) => day)
    .sort()
    .reverse()
    .slice(0, maxExtra)
  return [...days, ...short]
}

/**
 * The day a run reads when the caller did not name one.
 *
 * The read is always "tomorrow in Cairo", so a day that came back short was only ever recovered as an EXTRA day, after
 * tomorrow had been read - and the job's 180 minutes are usually spent by then. 29 December 2026: the day sat at 50 of
 * 103 origins, the next run planned [30, 29], and 29 would have been read second and partially again.
 * Main's ruling the same evening: «٢٩ كامل أهم من ٣٠ في يومه» - a short day is finished first, alone, with the whole
 * cap, and the next dispatch goes back to tomorrow once it is whole.
 *
 * Only the day just before tomorrow, and only if this run can continue it: it is short of the baseline, the read started
 * (so the checkpoint has somewhere to resume from), and it has attempts left - otherwise a day that keeps failing would
 * hold the clock forever. `MAX_ATTEMPTS` is the same counter `track-read-attempts.mjs` keeps: after it, the day is
 * accepted short and the clock moves on (`READ_ATTEMPTS_MAX`).
 */
/** The days the queue owes: today and the next QUEUE_DAYS. The same window the clock reads. */
export const QUEUE_DAYS = 3;

export function queueDays(today, days = QUEUE_DAYS) {
  const [y, m, d] = String(today).split('-').map(Number);
  return Array.from({ length: days + 1 }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

/**
 * Which day an unnamed run reads: the oldest day in the queue the published index does not carry.
 *
 * This used to answer "tomorrow", and then "the day just before tomorrow if its assets are below the target" - a
 * condition nobody could restate, which on 29 Dec 2026 sent a run at 03:07Z to 2026-12-30 while 2026-12-29 had never
 * been published at all. The checkpoint then pruned the 29th's files, and the day that users were looking at had no
 * rows anywhere. Main's rule: the oldest unpublished day wins, and the choice prints the numbers it was made on
 * (main, 29 Dec 2026: «اليوم = أصغر تاريخ فى الطابور مش موجود فى الفهرس … قرار بلا أرقام = عيب»).
 *
 * `published` is the index main serves - the file in the tree the run checks out, before the checkpoint overwrites it.
 * With no readable published index the old answer (tomorrow) stands, because a blind choice is worse than the rule.
 */
export function chooseDay({ tomorrow, today = tomorrow, published = null, days = QUEUE_DAYS } = {}) {
  const sets = published?.buses?.sets;
  if (!sets || typeof sets !== 'object' || Array.isArray(sets)) return tomorrow;
  const horizon = queueDays(today, days);
  const missing = horizon.filter((day) => !sets[day]);
  return missing.length ? missing[0] : tomorrow;
}

/** The numbers the day was chosen on, for the run's log. A choice without them is a choice nobody can check. */
/**
 * The day the train read is for, and whether it may run at all.
 *
 * 29 Dec 2026 (main): the train step was tied to the bus day - it ran only when `travel > pass`. A run reading its own
 * day therefore skipped the trains entirely, and the 29th's own set (14,204 rows, read and merged on the 28th) was lost
 * with the branch. Tying a data step to another step's day means it loses its data the moment that one falls behind, and
 * the loss is permanent: ENR refuses a travel date that has already begun, so a day read on its own day can never be
 * recovered. The train read targets tomorrow - pass + 1 - always, whatever day the buses are reading.
 */
export function trainReadDay({ tomorrow, travel = '', pass = '' }) {
  return {
    // What this run reads. Never the bus day: tomorrow, always.
    day: tomorrow,
    // Whether the read may run at all. Tomorrow is always after the pass, so this is a guard against a malformed
    // clock, not a gate that a slow bus line can close.
    possible: String(tomorrow) > String(pass),
    // A different question, and the only one the gate asks: does the BUS day owe a train set? Only a day read before
    // it began can have one, because ENR refuses a travel date that has already started. The 29th read on the 29th
    // owes nothing and publishes as it stands; the 30th read on the 29th owes a set, and this run reads it.
    busDayOwesTrains: String(travel) > String(pass),
    followsBusDay: String(tomorrow) === String(travel),
  }
}

export function describeDayChoice({ tomorrow, today, published = null, chosen, days = QUEUE_DAYS } = {}) {
  const sets = published?.buses?.sets;
  const horizon = queueDays(today, days);
  return {
    chosen,
    today,
    tomorrow,
    horizon,
    published: sets && typeof sets === 'object' ? Object.keys(sets).sort() : null,
    missing: sets && typeof sets === 'object' ? horizon.filter((day) => !sets[day]) : null,
  };
}
