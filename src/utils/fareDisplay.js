import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'
import { busDocumentStamp } from '../data/busDocumentStamps.js'

// One gate for every bus fare the picker prints. Flipping this to false puts the app back to
// "only a staff-reviewed fare is shown" without touching any component.
export const SHOW_DATED_SOURCE_FARES = true

// Values that sit in the fare field but are not an amount. They never print as a price.
const NOT_AN_AMOUNT = /غير مؤكد|غير معلن|غير متاح|حسب التعريفة/

const clean = value => String(value ?? '').trim()

// A printed fare is two parts: the amount the document printed, and the note that explains it.
// The row prints the amount; the note travels with the source disclosure, so nothing is dropped
// and nothing is shortened. «25 - 13 (كما وردت ...)» is the amount «25 - 13» and the note «(...)».
export function splitPrintedFare(value) {
  const printed = clean(value)
  const cut = printed.indexOf('(')
  if (cut <= 0) return { amount: printed, note: '' }
  const amount = printed.slice(0, cut).replace(/[\s·،,;]+$/u, '').trim()
  return { amount: amount || printed, note: printed.slice(cut).trim() }
}

// The amount is printed in chunks: a run of digits, units and separators is pinned so a fare pair
// like «25 - 13» can never break across two lines, where a split price reads as two prices. Words in
// the amount stay wrappable, so a long printed phrase still fits the cell instead of overflowing it.
const PINNED_TOKEN = /^(?:[\d.,]+|ج|ج\.م|جنيه|قرش|[-–—/·:×]+)$/u

// A fare is an amount; the currency is the screen's job, not the editor's. A row that carries a bare number
// prints with «ج.م» like the printed rows beside it, and a fare that already names its unit is left alone. The
// editor stores the amount only, so the same number typed as «30» or «30 ج.م» is one value in the document.
const CURRENCY = ' ج.م'
const hasLetter = value => /\p{L}/u.test(String(value || ''))
export const fareAmountOnly = value => String(value || '').replace(/\s*(?:ج\.?\s*م|جنيه|LE|EGP)\s*$/iu, '').trim()
export const withCurrency = value => {
  const amount = String(value || '').trim()
  return /\d/.test(amount) && !hasLetter(amount) ? amount + CURRENCY : amount
}

export function fareAmountChunks(amount) {
  const tokens = clean(amount).split(/\s+/).filter(Boolean)
  const chunks = []
  for (const token of tokens) {
    const pinned = PINNED_TOKEN.test(token)
    const last = chunks[chunks.length - 1]
    if (pinned && last && last.pin) last.text += ` ${token}`
    else chunks.push({ text: token, pin: pinned })
  }
  return chunks
}

// The date a fare prints belongs to the document the fare came from, and to nothing else.
// When a row's fare came from its own document (fareSource different from source), that document's
// date is fareSourceDocumentDate. The row never borrows sourceDocumentDate, which is the date of the
// document the ROUTE came from: borrowing it is how a fare ends up printed beside the wrong date.
// The day comes out with the kind of day it is, and the kind is decided here, where the day is chosen:
// a day read from readAt is the day we opened the page, and it stays a read day even though it travels
// in the same field a document date travels in. A caller cannot tell the two apart by looking at the
// date, so the row would print a read day as the document's own day.
export function fareDate(row) {
  const ownDate = clean(row?.fareSourceDocumentDate)
  const fareSource = clean(row?.fareSource)
  const routeSource = clean(row?.source)
  const fareHasOwnDocument = !!fareSource && !!routeSource && fareSource !== routeSource
  if (fareHasOwnDocument) return { date: isValidIsoDate(ownDate) ? ownDate : '', kind: 'document' }
  const routeDocumentDate = clean(row?.sourceDocumentDate)
  if (isValidIsoDate(routeDocumentDate)) return { date: routeDocumentDate, kind: 'document' }
  // A fare the dashboard published carries the day it was read, not a document date: the document it was read
  // from printed no date we know. The fare still prints a day, and the row says which day it is.
  const readAt = clean(row?.readAt)
  if (isValidIsoDate(readAt)) return { date: readAt, kind: 'read' }
  return { date: '', kind: '' }
}

// The day alone, for the callers that only ask whether a date exists.
export function fareDocumentDate(row) {
  return fareDate(row).date
}

// A fare prints only with the document and the date it came from, on the row itself:
//   reviewed   a staff fare review recorded for this exact fare text (fareVerifiedAt)
//   sourced    a dated printed source travels with the fare, and its URL
//   unverified a fare field that is not an amount, or carries no dated source
//   unpublished no fare field at all
// A row whose fare has its own document prints the fare and its link even when that document's date
// is not recorded yet, and prints no date at all: dateMissing marks that data gap for the report.
export function fareDisplay(row, { showDatedSourceFares = SHOW_DATED_SOURCE_FARES } = {}) {
  const fare = clean(row?.fare)
  const label = clean(row?.fareSourceLabel)
  const sourceUrl = clean(row?.fareSource || row?.source)
  const reviewedAt = clean(row?.fareVerifiedAt)
  const { date, kind: dateKind } = fareDate(row)
  const fareSource = clean(row?.fareSource)
  const routeSource = clean(row?.source)
  const fareHasOwnDocument = !!fareSource && !!routeSource && fareSource !== routeSource
  const { amount: printedAmount, note } = splitPrintedFare(fare)
  // A bare number gets the unit the printed rows beside it carry. A fare that carries its own note is left exactly
  // as the document printed it: the note says what the document says, and adding a unit would rewrite it.
  const amount = note ? printedAmount : withCurrency(printedAmount)
  const hidden = { fare: '', amount: '', note: '', date: '', dateKind: '', dateMissing: false, label, source: '', documentStamp: '' }
  // The document's own update day, when the document prints one. It travels with the fare, never instead of
  // the day we read it: the two answer different questions.
  const documentStamp = busDocumentStamp(sourceUrl)
  if (!fare) return { state: 'unpublished', text: 'السعر غير منشور', ...hidden }
  if (NOT_AN_AMOUNT.test(fare) || !/\d/.test(fare)) return { state: 'unverified', text: 'الأجرة غير موثقة حالياً', ...hidden }
  if (reviewedAt) {
    return { state: 'reviewed', text: fare, fare, amount, note, date: reviewedAt, dateKind: 'review', dateMissing: false, label, source: sourceUrl, documentStamp }
  }
  if (!showDatedSourceFares) return { state: 'unverified', text: 'الأجرة غير موثقة حالياً', ...hidden }
  // A row read from a document on a recorded day, with no staff review and no document date. The day it
  // was read is the only date it honestly has, so that is what prints beside the document's link. It is
  // never dressed up as the document's own date: a date under a number belongs to that number's source.
  const readAt = clean(row?.reviewedAt)
  if (isValidIsoDate(readAt) && isValidHttpsUrl(sourceUrl)) {
    return { state: 'reviewed', text: fare, fare, amount, note, date: readAt, dateKind: 'read', dateMissing: false, label, source: sourceUrl, documentStamp }
  }
  if (fareHasOwnDocument && isValidHttpsUrl(sourceUrl)) {
    return { state: 'sourced', text: fare, fare, amount, note, date, dateKind, dateMissing: !date, label, source: sourceUrl, documentStamp }
  }
  if (date && isValidHttpsUrl(sourceUrl)) {
    return { state: 'sourced', text: fare, fare, amount, note, date, dateKind, dateMissing: false, label, source: sourceUrl, documentStamp }
  }
  return { state: 'unverified', text: 'الأجرة غير موثقة حالياً', ...hidden }
}

// Every row that prints a fare also prints that current operation is unconfirmed.
export const showsFare = row => {
  const state = fareDisplay(row).state
  return state === 'sourced' || state === 'reviewed'
}
