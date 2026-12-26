import { canRefresh } from './refreshPolicy.js'

// One session-owned quota gate, shared by the overview and its parent readers.
// Do not treat an exhausted source as a successful/empty family; no new reads
// should start after a real quota response during the current cycle.
export function overviewSourceOutcome(results) {
  if (!results) return { state: 'not_requested', value: null }
  return { state: Object.values(results).some(result => result?.state === 'quota') ? 'quota' : 'settled', value: null }
}
export function recordOverviewQuota(gate, now = Date.now()) {
  gate.quotaAt = now
}
export function overviewQuotaStatus(gate, now = Date.now()) {
  return canRefresh({ quotaAt: gate?.quotaAt }, now)
}
export async function runOverviewFamilies(ids, load, quotaBlocked = () => false, onTimeout = () => {}) {
  for (const id of ids) {
    if (quotaBlocked()) return { state: 'quota' }
    try {
      const outcome = await load(id)
      if (outcome?.state === 'quota' || quotaBlocked()) return { state: 'quota' }
      if (outcome?.timedOut) onTimeout(id)
    } catch {} // one failed family must not hide the others
  }
  return { state: 'settled' }
}

// Remove the deprecated raw-event session cache, including entries left by
// earlier sessions. Do not read or parse the old event payload.
export function purgeLegacyOverviewEvents(storage) {
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key=storage.key(i)
      // 26 Dec 2026: the removed session cache wrote one bare key, 'rfq_overview_events_v1', with no colon and no
      // suffix, so a prefix test for 'rfq_overview_events_v2:' matched nothing and every entry it left stayed in
      // storage for good. Both names are cleared now; the v2 form keeps its colon in case a later build wrote one.
      if (key?.startsWith('rfq_overview_events_v1') || key?.startsWith('rfq_overview_events_v2:')) storage.removeItem(key)
    }
  } catch {} // private/blocked browser storage must not block the console
}
