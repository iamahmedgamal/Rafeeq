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
export function chooseDay({ tomorrow, index, maxAttempts = READ_ATTEMPTS_MAX }) {
  const sets = index?.buses?.sets
  if (!sets || typeof sets !== 'object' || Array.isArray(sets)) return tomorrow
  const attempts = index?.meta?.readAttempts || {}
  const target = assetsTarget(index)
  // Only the day immediately before tomorrow: the one that just came back short. Anything older is a backlog, and the
  // extras in planReadDays are what go back for it - otherwise a run whose "tomorrow" is itself a short day would spend
  // the night on a day from last week and never read tomorrow at all.
  const justBefore = new Date(Date.parse(`${tomorrow}T12:00:00Z`) - 86400000).toISOString().slice(0, 10)
  // Short is measured the same way planReadDays measures it - assets against the baseline - and not by the set's own
  // `complete` flag: 2026-12-28 carries `complete: false` while it holds all 103 origins, so the flag would send a run
  // back to a day the site already publishes in full.
  const short = Object.entries(sets)
    .filter(([day, set]) => day === justBefore && set && assetsOf(set) < target && set.readStartedAt)
    .filter(([day]) => (Number(attempts?.[day]?.attempts) || 0) < maxAttempts)
    .map(([day]) => day)
    .sort()
  return short.length ? short[0] : tomorrow
}
