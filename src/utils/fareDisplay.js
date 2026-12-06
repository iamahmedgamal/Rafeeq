import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// One gate for every bus fare the picker prints. Flipping this to false puts the app back to
// "only a staff-reviewed fare is shown" without touching any component.
export const SHOW_DATED_SOURCE_FARES = true

// Values that sit in the fare field but are not an amount. They never print as a price.
const NOT_AN_AMOUNT = /غير مؤكد|غير معلن|غير متاح|حسب التعريفة/

const clean = value => String(value ?? '').trim()

// A fare prints only with the document and the date it came from, on the row itself:
//   reviewed   a staff fare review recorded for this exact fare text (fareVerifiedAt)
//   sourced    a dated printed source (sourceDocumentDate) travels with the fare, and its URL
//   unverified a fare field that is not an amount, or carries no dated source
//   unpublished no fare field at all
export function fareDisplay(row, { showDatedSourceFares = SHOW_DATED_SOURCE_FARES } = {}) {
  const fare = clean(row?.fare)
  const label = clean(row?.fareSourceLabel)
  const sourceUrl = clean(row?.fareSource || row?.source)
  const reviewedAt = clean(row?.fareVerifiedAt)
  const documentDate = clean(row?.sourceDocumentDate)
  const hidden = { fare: '', date: '', label, source: '' }
  if (!fare) return { state: 'unpublished', text: 'السعر غير منشور', ...hidden }
  if (NOT_AN_AMOUNT.test(fare) || !/\d/.test(fare)) return { state: 'unverified', text: 'الأجرة غير موثقة حالياً', ...hidden }
  if (reviewedAt) return { state: 'reviewed', text: fare, fare, date: reviewedAt, label, source: sourceUrl }
  if (showDatedSourceFares && isValidIsoDate(documentDate) && isValidHttpsUrl(sourceUrl)) {
    return { state: 'sourced', text: fare, fare, date: documentDate, label, source: sourceUrl }
  }
  return { state: 'unverified', text: 'الأجرة غير موثقة حالياً', ...hidden }
}

// Every row that prints a fare also prints that current operation is unconfirmed.
export const showsFare = row => {
  const state = fareDisplay(row).state
  return state === 'sourced' || state === 'reviewed'
}
