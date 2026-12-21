import { validGenehSnapshot } from './genehFx.js'
import { DELAYED_FX_CODES } from './delayedFxCandidate.js'
// The two feeds the exchange card can be reading from, named once. The sources page cites them from here, so a feed
// cannot be printed on the page and unknown to this validator, or the other way round (21 Dec 2026).
export const FX_SOURCE_URLS = { exchangerate: 'https://exchangerate.dev', geneh: 'https://geneh.app' }
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0
const FUTURE = 5 * 60 * 1000
export function validStoredFxSnapshot(value, now = Date.now(), maxAgeMs) {
  if (value?.source === 'geneh.app') return validGenehSnapshot(value, now, maxAgeMs)
  if (!value || value.source !== 'exchangerate.dev' || value.sourceUrl !== FX_SOURCE_URLS.exchangerate || value.base !== 'EGP' || value.precision !== 'full' || value.providerDelayMs !== 900000 || value.rateType !== 'delayed-indicative') return false
  if (!['open', 'weekend', 'interbank_closed'].includes(value.marketSession)) return false
  const updated = Date.parse(value.updatedAt), fetched = Date.parse(value.fetchedAt)
  // One ceiling for every session: two days. A closed market explains an old rate, it does not license
  // showing a four-day-old one.
  const maxAge = 48 * 60 * 60 * 1000
  if (!Number.isFinite(now) || !Number.isFinite(updated) || updated > now + FUTURE || now - updated > maxAge || !Number.isFinite(fetched) || fetched > now + FUTURE || fetched < updated - FUTURE) return false
  if (!DELAYED_FX_CODES.every(code => positive(value.rates?.[code]) && Number.isFinite(Date.parse(value.effectiveAt?.[code])) && Date.parse(value.effectiveAt[code]) >= updated && Date.parse(value.effectiveAt[code]) <= now + FUTURE)) return false
  return Math.min(...DELAYED_FX_CODES.map(code => Date.parse(value.effectiveAt[code]))) === updated
}
