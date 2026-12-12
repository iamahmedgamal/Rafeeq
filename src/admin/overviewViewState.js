// The period selector and the chart view used to be plain component state. The overview unmounts whenever the person
// opens another section, so a choice did not survive the round trip: pick «90 يوم», open «المستخدمون», come back, and
// the screen says «7 أيام» again with nothing on screen saying the choice was dropped. That is a view preference, not
// data, so it belongs to the browser session next to the other screen state.
export const OVERVIEW_VIEW_KEY = 'rfq_admin_overview_view_v1'
export const RANGE_VALUES = ['launch', '7', '30', '90']
export const CHART_VIEWS = ['first', 'events']
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

/** Only a known range and a known view come back. A stored value from an older build falls back instead of blanking. */
export function normalizeViewState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return { range: pick(src.range, RANGE_VALUES, '7'), chartView: pick(src.chartView, CHART_VIEWS, 'first') }
}

const sessionStore = () => {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null } catch { return null }
}

export function readViewState(storage = sessionStore()) {
  try {
    const raw = storage?.getItem(OVERVIEW_VIEW_KEY)
    return normalizeViewState(raw ? JSON.parse(raw) : null)
  } catch { return normalizeViewState(null) }
}

export function saveViewState(state, storage = sessionStore()) {
  const clean = normalizeViewState(state)
  try { storage?.setItem(OVERVIEW_VIEW_KEY, JSON.stringify(clean)) } catch {}
  return clean
}
