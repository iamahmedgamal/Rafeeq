import { adminText } from './adminI18n.js'
// One place for dashboard sample sizes, per-source refresh cooldown, stale-value keeping and quota backoff.
export const EVENTS_SAMPLE_LIGHT = 300      // default refresh sample. Query limit, badge and cap all read these two constants
export const EVENTS_SAMPLE_LARGE = 1000     // the larger-sample button: label, query limit and badge all read this
export const largeSampleLabel = (lang = 'ar') => adminText(lang, 'عينة أحداث أكبر ({n})', { n: EVENTS_SAMPLE_LARGE })
export const REFRESH_COOLDOWN_MS = 60e3
export const QUOTA_BACKOFF_MS = 30 * 60e3   // after a quota error, no automatic or manual retry for this long

// state: { lastAt, quotaAt }. Returns { ok, reason, waitMs }.
export function canRefresh(state = {}, now = Date.now()) {
  const q = state.quotaAt && now - state.quotaAt < QUOTA_BACKOFF_MS
  if (q) return { ok: false, reason: 'quota', waitMs: QUOTA_BACKOFF_MS - (now - state.quotaAt) }
  const c = state.lastAt && now - state.lastAt < REFRESH_COOLDOWN_MS
  if (c) return { ok: false, reason: 'cooldown', waitMs: REFRESH_COOLDOWN_MS - (now - state.lastAt) }
  return { ok: true, reason: '', waitMs: 0 }
}
export const afterRefresh = (state = {}, outcome, now = Date.now()) => ({ ...state, lastAt: now, quotaAt: outcome === 'quota' ? now : outcome === 'ok' ? 0 : state.quotaAt || 0 })

// A failed refresh keeps the previous value, marked stale with its own time. A first-ever failure stays empty (never a zero).
export function keepOnFailure(prev, next, outcome, now = Date.now()) {
  if (outcome === 'ok') return { value: next, at: now, stale: false }
  return prev && prev.value != null ? { value: prev.value, at: prev.at, stale: true } : { value: null, at: null, stale: false }
}
export function waitText(waitMs, lang = 'ar') {
  const m = Math.ceil(waitMs / 6e4)
  return m <= 1 ? adminText(lang, 'بعد دقيقة') : adminText(lang, 'بعد {m} دقيقة', { m })
}
