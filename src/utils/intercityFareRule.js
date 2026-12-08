import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// A dashboard row may carry a fare. The app prints a fare only with the document and the date it was read from
// (fareDisplay.js), so a cloud row that carries a fare without them would take a sourced bundled fare off the screen
// and put nothing in its place. This is the rule that decides whether a cloud row is allowed to stand for the bundled
// one at all, and it is checked before the merge, so a failure leaves the bundled row exactly as it was.
//
//   - a row with no fare claim passes untouched: it may still carry a route, a company or a schedule;
//   - a row that claims a fare passes only with a real read date and an https source for that fare;
//   - anything else fails. There is no partial merge: the bundled row stays whole.
export const FARE_FIELDS = ['fare', 'currency', 'fareVerifiedAt', 'fareSourceUrl']

const text = value => String(value ?? '').trim()

export function intercityFareClaim(row) {
  return Boolean(row) && FARE_FIELDS.some(key => text(row[key]) !== '')
}

// The fare's own link first, then the edit's link: the editor writes both, and either one is the document someone
// read the fare from. A plain http link, a search result or a news site is not a source for a price anywhere else in
// this codebase, and it is not one here.
export function intercityFareSource(row) {
  const own = text(row?.fareSourceUrl)
  if (isValidHttpsUrl(own)) return own
  const edit = text(row?.contentEdit?.sourceUrl)
  return isValidHttpsUrl(edit) ? edit : ''
}

// The date the fare was read, not the date the route was read. A future date is not a reading.
export function intercityReadDate(row, today) {
  for (const value of [row?.fareVerifiedAt, row?.contentEdit?.sourceDate, row?.checkedAt]) {
    const date = text(value)
    if (isValidIsoDate(date) && (!today || date <= today)) return date
  }
  return ''
}

export function intercityFarePasses(row, { today } = {}) {
  if (!intercityFareClaim(row)) return true
  return Boolean(intercityFareSource(row) && intercityReadDate(row, today))
}

// One sentence for the dashboard, so the person writing the row is told what is missing rather than watching the row
// vanish from the app. Empty string when the row is allowed through.
export function intercityFareProblem(row, { today } = {}) {
  if (!intercityFareClaim(row)) return ''
  if (!intercityFareSource(row)) return 'الأجرة محتاجة رابط HTTPS من مصدرها، وإلا السطر المدمج في التطبيق هو اللي يفضل معروض.'
  if (!intercityReadDate(row, today)) return 'الأجرة محتاجة تاريخ قراءة صحيح غير مستقبلي، وإلا السطر المدمج في التطبيق هو اللي يفضل معروض.'
  return ''
}
