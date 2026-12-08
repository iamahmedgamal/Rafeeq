import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// A dashboard row may carry a price. The app prints a fare only with the page it was read from and the day it was read
// (fareDisplay.js), so a cloud row that carries a price without them would take a sourced bundled fare off the screen
// and put nothing in its place. This is the rule that decides whether a cloud row may stand for the bundled one at
// all, and it is checked before the merge, so a failure leaves the bundled row exactly as it was.
//
//   - a row with no price claim passes untouched: it may still carry a route, a company or a schedule;
//   - a row that claims a price passes only with a real read date and an https source for that price;
//   - anything else fails. There is no partial merge: the bundled row stays whole.
export const FARE_FIELDS = ['fare', 'currency', 'fareVerifiedAt', 'fareSourceUrl']
export const TRAIN_PRICE_FIELDS = ['price', 'currency', 'priceVerifiedAt', 'priceSourceUrl']

const text = value => String(value ?? '').trim()

export function claimFields(row, fields) {
  return Boolean(row) && fields.some(key => text(row[key]) !== '')
}

// The price's own link first, then the edit's link: the editor writes both, and either one is the document someone
// read the price from. A plain http link, a search result or a news site is not a source for a price anywhere else in
// this codebase, and it is not one here.
export function claimSource(row, ownKey) {
  const own = text(row?.[ownKey])
  if (isValidHttpsUrl(own)) return own
  const edit = text(row?.contentEdit?.sourceUrl)
  return isValidHttpsUrl(edit) ? edit : ''
}

// The date the price was read, not the date the route was read. A future date is not a reading.
export function claimReadDate(row, stampKey, today) {
  for (const value of [row?.[stampKey], row?.contentEdit?.sourceDate, row?.checkedAt]) {
    const date = text(value)
    if (isValidIsoDate(date) && (!today || date <= today)) return date
  }
  return ''
}

export function intercityFareClaim(row) { return claimFields(row, FARE_FIELDS) }
export function intercityFareSource(row) { return claimSource(row, 'fareSourceUrl') }
export function intercityReadDate(row, today) { return claimReadDate(row, 'fareVerifiedAt', today) }
export function intercityFarePasses(row, { today } = {}) {
  if (!intercityFareClaim(row)) return true
  return Boolean(intercityFareSource(row) && intercityReadDate(row, today))
}

// A train fare is read from the railways' own booking portal, which is the source the bundled sample cites
// (src/data/enrSampleFares.js: https://obs.enr.gov.eg/). The bus operator list in officialSources.js does not carry it,
// because that list answers "which bus company is this row about".
export const TRAIN_PRICE_HOSTS = ['obs.enr.gov.eg', 'enr.gov.eg']
export const isTrainPriceSource = url => {
  const host = (() => { try { return new URL(String(url)).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' } })()
  return Boolean(host) && TRAIN_PRICE_HOSTS.some(allowed => host === allowed || host.endsWith('.' + allowed))
}
export function trainPriceClaim(row) { return claimFields(row, TRAIN_PRICE_FIELDS) }
export function trainPriceSource(row) {
  // A train price is read from the railways' portal or it is not a train price: the operator's own site, a news site
  // and a booking marketplace all fail here, whichever field carries the link.
  for (const candidate of [text(row?.priceSourceUrl), text(row?.contentEdit?.sourceUrl)]) {
    if (isValidHttpsUrl(candidate) && isTrainPriceSource(candidate)) return candidate
  }
  return ''
}
export function trainPricePasses(row, { today } = {}) {
  if (!trainPriceClaim(row)) return true
  return Boolean(trainPriceSource(row) && claimReadDate(row, 'priceVerifiedAt', today))
}

// One sentence for the dashboard, so the person writing the row is told what is missing rather than watching the row
// vanish from the app. Empty string when the row is allowed through.
export function intercityFareProblem(row, { today } = {}) {
  if (!intercityFareClaim(row)) return ''
  if (!intercityFareSource(row)) return 'الأجرة محتاجة رابط HTTPS من مصدرها، وإلا السطر المدمج في التطبيق هو اللي يفضل معروض.'
  if (!intercityReadDate(row, today)) return 'الأجرة محتاجة تاريخ قراءة صحيح غير مستقبلي، وإلا السطر المدمج في التطبيق هو اللي يفضل معروض.'
  return ''
}
export function trainPriceProblem(row, { today } = {}) {
  if (!trainPriceClaim(row)) return ''
  if (!trainPriceSource(row)) return 'سعر التذكرة محتاج رابط HTTPS من بوابة حجز السكة الحديد (obs.enr.gov.eg)، وإلا العينة المدمجة في التطبيق هي اللي تفضل معروضة.'
  if (!claimReadDate(row, 'priceVerifiedAt', today)) return 'سعر التذكرة محتاج تاريخ قراءة صحيح غير مستقبلي، وإلا العينة المدمجة في التطبيق هي اللي تفضل معروضة.'
  return ''
}
