import { validStoredFxSnapshot } from './fxSnapshot.js'
import { GENEH_DISPLAY_MAX_AGE } from './genehFx.js'
export const FX_CACHE_KEY = 'rafeeq_fx_cache_v4_geneh'
export const FX_CACHE_TTL = 60 * 60 * 1000
export const FX_MAX_SOURCE_AGE = 48 * 60 * 60 * 1000
export const FX_CODES = ['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD']
export const FX_SOURCE_URL = 'https://geneh.app'
const FUTURE_TOLERANCE = 5 * 60 * 1000
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0

export function validExchangeSnapshot(value, now = Date.now()) {
  return value?.source === 'geneh.app' && validStoredFxSnapshot(value, now, GENEH_DISPLAY_MAX_AGE)
}

export function normalizeExchangeResponse(json, now = Date.now()) {
  const value = json?.snapshot
  return validExchangeSnapshot(value, now) ? { ...value, stale: json.stale === true, retryAtMs: json.retryAtMs } : null
}

export function exchangeCacheState(value, now = Date.now()) {
  if (!validExchangeSnapshot(value, now) || !Number.isFinite(value.ts) || value.ts > now + FUTURE_TOLERANCE || value.ts <= 0) return null
  const nextUpdate = Date.parse(value.nextUpdateAt)
  return {
    ...value,
    fresh: !value.stale && now - value.ts < FX_CACHE_TTL && (!Number.isFinite(nextUpdate) || now < nextUpdate),
    fromCache: true
  }
}

export function convertExchangeAmount(amount, rate, toForeign = false) {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || !positive(rate)) return null
  return toForeign ? amount / rate : amount * rate
}
