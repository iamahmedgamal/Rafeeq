// Provider adapter for indicative own-app display. Deployment requires the server-only key.
export const DELAYED_FX_CODES = ['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD']
export const DELAYED_FX_SYMBOLS = ['EGP', ...DELAYED_FX_CODES.filter(code => code !== 'USD')]
export const DELAYED_FX_DELAY_MS = 15 * 60 * 1000
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0
const validTime = (value, now) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= now + 5 * 60 * 1000
const sourceTypes = new Set(['live', 'ecb_daily', 'market_daily'])
const sessions = new Set(['open', 'weekend', 'interbank_closed'])

export function normalizeDelayedFx(json, now = Date.now(), maxAgeMs = 48 * 60 * 60 * 1000) {
  if (json?.result !== 'success' || json.base !== 'USD' || !sessions.has(json.market_session)) return null
  if (!Number.isFinite(now) || !positive(maxAgeMs) || !validTime(json.data_updated_at, now)) return null
  if (!Array.isArray(json.unavailable) || json.unavailable.some(code => DELAYED_FX_SYMBOLS.includes(code))) return null
  if (!Array.isArray(json.derived_symbols)) return null
  if (!DELAYED_FX_SYMBOLS.every(code => positive(json.rates?.[code]) && sourceTypes.has(json.sources?.[code]) && json.stale?.[code] === false && validTime(json.effective_at?.[code], now))) return null
  const observed = Math.min(...DELAYED_FX_SYMBOLS.map(code => Date.parse(json.effective_at?.[code])))
  const permittedAge = json.market_session === 'open' ? maxAgeMs : 96 * 60 * 60 * 1000
  if (!Number.isFinite(observed)) return null
  if (Date.parse(json.data_updated_at) !== observed || now - observed > permittedAge) return null
  // A response-served timestamp never replaces contributing observations.
  const rates = Object.fromEntries(DELAYED_FX_CODES.map(code => [code, code === 'USD' ? json.rates.EGP : json.rates.EGP / json.rates[code]]))
  if (!DELAYED_FX_CODES.every(code => positive(rates[code]))) return null
  return {
    rates, base: 'EGP', precision: 'full', source: 'exchangerate.dev',
    sourceUrl: 'https://exchangerate.dev', attribution: 'Rates by Exchangerate.dev',
    rateType: 'delayed-indicative', providerDelayMs: DELAYED_FX_DELAY_MS,
    updatedAt: json.data_updated_at,
    effectiveAt: Object.fromEntries(DELAYED_FX_CODES.map(code => [code, new Date(Math.min(Date.parse(json.effective_at.EGP), code === 'USD' ? Date.parse(json.effective_at.EGP) : Date.parse(json.effective_at[code]))).toISOString()])),
    marketSession: json.market_session, sourceMaxAgeMs: permittedAge,
    sourceTypes: Object.fromEntries(DELAYED_FX_SYMBOLS.map(code => [code, json.sources[code]])),
    derivedSymbols: json.derived_symbols.filter(code => DELAYED_FX_SYMBOLS.includes(code)),
    fetchedAt: new Date(now).toISOString()
  }
}
