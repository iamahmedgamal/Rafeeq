// Which days a run reads: tomorrow, plus the days already in the index that came back short of the baseline.
//
// A day that came back short stays short forever otherwise: the read is always "tomorrow in Cairo", so 26 December was
// read once, published at 538 rows over 66 origins, and the next run would have read 27 December and left it there
// (25 Dec 2026). At most two extra days, because a read takes about 75 minutes and the window is not open-ended.
import { BUS_ASSETS_FLOOR } from './dayBaseline.mjs'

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
