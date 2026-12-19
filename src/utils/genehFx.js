export const GENEH_CODES = ['USD', 'EUR', 'SAR', 'AED', 'GBP', 'KWD']
// Two days, not four. A central-bank rate older than this is not a price, it is history: past it the
// app shows no number at all rather than a figure a reader would take for today's.
export const GENEH_MAX_AGE = 48 * 60 * 60 * 1000
// Two windows, two questions. «Is this today's rate?» is the 48 hours above. «What was the last rate the
// central bank published?» is four days: the CBE publishes Sunday to Thursday, so on a Saturday the newest
// published rate is Thursday's, and a card that shows nothing every weekend tells the reader less than a
// number with its date on it. Past four days it is an archive, not a price, and nothing is shown.
export const GENEH_DISPLAY_MAX_AGE = 96 * 60 * 60 * 1000
// The sentence beside the empty rate card names the window the code actually uses. Written by hand it said
// «أقدم من 48 ساعة» while GENEH_DISPLAY_MAX_AGE was 96 (19 Dec 2026): the reader was told a ceiling the code did not
// use, so a 70-hour-old rate on screen looked like a bug in the sentence. The words now come from the constant, and
// tests/fxWindowWordsMatchTheCode.test.mjs fails if the number in the text and the number in the code part ways.
export function fxWindowWords(maxAgeMs = GENEH_DISPLAY_MAX_AGE) {
  const hours = Math.round(maxAgeMs / 3600000)
  const days = hours / 24
  if (Number.isInteger(days)) return { hours, ar: days === 1 ? 'يوم' : `${days} أيام`, en: days === 1 ? 'a day' : `${days} days` }
  return { hours, ar: hours === 1 ? 'ساعة' : `${hours} ساعة`, en: hours === 1 ? 'an hour' : `${hours} hours` }
}
const positive = value => typeof value === 'number' && Number.isFinite(value) && value > 0
const validTime = (value, now, maxAgeMs = GENEH_MAX_AGE) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) > 0 && Date.parse(value) <= now + 300000 && now - Date.parse(value) <= maxAgeMs
export function normalizeGenehFx(payloads, now = Date.now(), maxAgeMs = GENEH_MAX_AGE) {
  if (!Array.isArray(payloads) || payloads.length !== GENEH_CODES.length) return null
  const rows = GENEH_CODES.map(code => payloads.find(row => row?.currency === code))
  if (rows.some(row => !row || row.unit !== 1 || !positive(row.cbe?.sell) || !positive(row.cbe?.buy) || row.cbe.buy > row.cbe.sell || !validTime(row.cbe.updated_at, now, maxAgeMs))) return null
  const effectiveAt = Object.fromEntries(rows.map(row => [row.currency, row.cbe.updated_at]))
  const bankRates = Object.fromEntries(rows.map(row => [row.currency, (Array.isArray(row.banks) ? row.banks : []).filter(bank => ['misr','nbe','cib'].includes(bank.bank) && bank.unit === 1 && positive(bank.buy) && positive(bank.sell) && bank.buy <= bank.sell && validTime(bank.updated_at, now)).map(bank => ({ bank: bank.bank, buy: bank.buy, sell: bank.sell, updatedAt: bank.updated_at }))]))
  return { source: 'geneh.app', sourceUrl: 'https://geneh.app', attribution: 'جنيه', rateType: 'cbe-sell', base: 'EGP', precision: 'full', providerDelayMs: 3600000, rates: Object.fromEntries(rows.map(row => [row.currency, row.cbe.sell])), effectiveAt, updatedAt: new Date(Math.min(...Object.values(effectiveAt).map(Date.parse))).toISOString(), fetchedAt: new Date(now).toISOString(), bankRates }
}
// What the provider actually sent, in numbers small enough to log. A rejected payload used to be reported as the word
// «invalid», which is our judgement, not their answer: the same word covered an old central-bank date, a missing
// currency and a body that changed shape. This says which one it was before anyone decides whose fault it is.
export function payloadDiagnosis(payloads, now = Date.now()) {
  const rows = Array.isArray(payloads) ? payloads : []
  const currencies = rows.map(row => row?.currency).filter(Boolean)
  const ages = rows
    .map(row => Date.parse(row?.cbe?.updated_at))
    .filter(value => Number.isFinite(value))
    .map(value => Math.round((now - value) / 3600000))
  return {
    rows: rows.length,
    currencies: currencies.join(','),
    missing: GENEH_CODES.filter(code => !currencies.includes(code)).join(','),
    cbeAgeHoursMin: ages.length ? Math.min(...ages) : null,
    cbeAgeHoursMax: ages.length ? Math.max(...ages) : null,
    hasUnit: rows.every(row => row?.unit === 1),
    hasSides: rows.every(row => positive(row?.cbe?.sell) && positive(row?.cbe?.buy))
  }
}

export function validGenehSnapshot(value, now = Date.now(), maxAgeMs = GENEH_MAX_AGE) {
  if (!value || value.source !== 'geneh.app' || value.sourceUrl !== 'https://geneh.app' || value.rateType !== 'cbe-sell' || value.base !== 'EGP' || value.precision !== 'full' || value.providerDelayMs !== 3600000 || !validTime(value.updatedAt, now, maxAgeMs) || !validTime(value.fetchedAt, now, maxAgeMs)) return false
  if (!GENEH_CODES.every(code => positive(value.rates?.[code]) && validTime(value.effectiveAt?.[code], now, maxAgeMs))) return false
  if (value.bankRates && !GENEH_CODES.every(code => Array.isArray(value.bankRates[code]) && value.bankRates[code].length <= 3 && value.bankRates[code].every(bank => ['misr','nbe','cib'].includes(bank.bank) && positive(bank.buy) && positive(bank.sell) && bank.buy <= bank.sell && validTime(bank.updatedAt, now)))) return false
  return Math.min(...GENEH_CODES.map(code => Date.parse(value.effectiveAt[code]))) === Date.parse(value.updatedAt) && Date.parse(value.fetchedAt) >= Math.max(...GENEH_CODES.map(code => Date.parse(value.effectiveAt[code]))) - 300000
}
