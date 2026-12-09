export const GENEH_CODES = ['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD']
// Two days, not four. A central-bank rate older than this is not a price, it is history: past it the
// app shows no number at all rather than a figure a reader would take for today's.
export const GENEH_MAX_AGE = 48 * 60 * 60 * 1000
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0
const validTime = (value, now) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) > 0 && Date.parse(value) <= now + 300000 && now - Date.parse(value) <= GENEH_MAX_AGE
export function normalizeGenehFx(payloads, now = Date.now()) {
  if (!Array.isArray(payloads) || payloads.length !== GENEH_CODES.length) return null
  const rows = GENEH_CODES.map(code => payloads.find(row => row?.currency === code))
  if (rows.some(row => !row || row.unit !== 1 || !positive(row.cbe?.sell) || !positive(row.cbe?.buy) || row.cbe.buy > row.cbe.sell || !validTime(row.cbe.updated_at, now))) return null
  const effectiveAt = Object.fromEntries(rows.map(row => [row.currency, row.cbe.updated_at]))
  const bankRates = Object.fromEntries(rows.map(row => [row.currency, (Array.isArray(row.banks) ? row.banks : []).filter(bank => ['misr','nbe','cib'].includes(bank.bank) && bank.unit === 1 && positive(bank.buy) && positive(bank.sell) && bank.buy <= bank.sell && validTime(bank.updated_at, now)).map(bank => ({ bank: bank.bank, buy: bank.buy, sell: bank.sell, updatedAt: bank.updated_at }))]))
  return { source: 'geneh.app', sourceUrl: 'https://geneh.app', attribution: 'جنيه', rateType: 'cbe-sell', base: 'EGP', precision: 'full', providerDelayMs: 3600000, rates: Object.fromEntries(rows.map(row => [row.currency, row.cbe.sell])), effectiveAt, updatedAt: new Date(Math.min(...Object.values(effectiveAt).map(Date.parse))).toISOString(), fetchedAt: new Date(now).toISOString(), bankRates }
}
export function validGenehSnapshot(value, now = Date.now()) {
  if (!value || value.source !== 'geneh.app' || value.sourceUrl !== 'https://geneh.app' || value.rateType !== 'cbe-sell' || value.base !== 'EGP' || value.precision !== 'full' || value.providerDelayMs !== 3600000 || !validTime(value.updatedAt, now) || !validTime(value.fetchedAt, now)) return false
  if (!GENEH_CODES.every(code => positive(value.rates?.[code]) && validTime(value.effectiveAt?.[code], now))) return false
  if (value.bankRates && !GENEH_CODES.every(code => Array.isArray(value.bankRates[code]) && value.bankRates[code].length <= 3 && value.bankRates[code].every(bank => ['misr','nbe','cib'].includes(bank.bank) && positive(bank.buy) && positive(bank.sell) && bank.buy <= bank.sell && validTime(bank.updatedAt, now)))) return false
  return Math.min(...GENEH_CODES.map(code => Date.parse(value.effectiveAt[code]))) === Date.parse(value.updatedAt) && Date.parse(value.fetchedAt) >= Math.max(...GENEH_CODES.map(code => Date.parse(value.effectiveAt[code]))) - 300000
}
