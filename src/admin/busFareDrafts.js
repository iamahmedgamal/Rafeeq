// The dashboard edits one fare at a time, and a fare is only publishable with the document it was read from and the
// day it was read. These helpers turn the bundled printed table into editable drafts and hand back only the lines the
// admin actually changed, already shaped for the publication gate.
import { CAIRO_BUS_TARIFF_LINES } from '../data/cairoBusTariffLines.js'
import { normalizeTransitFares } from '../utils/transitFarePublication.js'
import { fareAmountOnly } from '../utils/fareDisplay.js'

const httpsUrl = value => /^https:\/\/[^\s]+$/i.test(String(value || '').trim())
const DAY = /^\d{4}-\d{2}-\d{2}$/
export const dayOk = (value, today = new Date().toISOString().slice(0, 10)) =>
  DAY.test(String(value || '')) && String(value) <= today && !Number.isNaN(Date.parse(String(value) + 'T00:00:00Z'))

export function busFareDrafts(published, bundled = CAIRO_BUS_TARIFF_LINES) {
  const document = normalizeTransitFares(published)
  const publishedByKey = new Map((document?.rows || []).map(row => [row.key, row]))
  return (Array.isArray(bundled) ? bundled : []).map(row => {
    const own = publishedByKey.get(row.id)
    const printedSource = String(row.sourceUrl || row.source || '').trim()
    return {
      key: String(row.id || ''),
      label: String(row.no || '') || 'هيئة النقل العام ' + String(row.lineNo || ''),
      route: String(row.route || ''),
      printed: String(row.tariff || '').trim(),
      printedSource,
      printedDate: String(row.sourceDocumentDate || ''),
      fare: own ? own.fare : String(row.tariff || '').trim(),
      source: own ? own.source : printedSource,
      checkedAt: own ? own.checkedAt : '',
      fromDashboard: !!own,
    }
  })
}

// A line counts as changed once its fare, its source or its read date differs from what the bundle prints. The
// printed date is not a read date, so a line the admin opened and left alone is not republished.
export const draftChanged = draft =>
  !!draft.fromDashboard || draft.fare !== draft.printed || draft.source !== draft.printedSource || !!draft.checkedAt

export function draftProblems(draft, today) {
  const problems = []
  if (!draft.key) problems.push('السطر ملوش مفتاح في المستند')
  if (!String(draft.fare || '').trim() || !/\d/.test(draft.fare)) problems.push('الأجرة لازم رقم')
  if (!httpsUrl(draft.source)) problems.push('المصدر لازم رابط https')
  if (!dayOk(draft.checkedAt, today)) problems.push('تاريخ القراءة لازم يوم صحيح مش في المستقبل')
  return problems
}

// The first publication of the whole printed table: every bundled line with the fare, source document and
// review day the bundle itself records (reviewedAt), so settings/cairoBusTariff stops being a missing document
// and the pack has the 149 official lines. Nothing here is read today or invented: a line whose printed fare,
// https source or review day is missing or invalid is left out rather than repaired.
export function printedBusFareRows(bundled = CAIRO_BUS_TARIFF_LINES, today = new Date().toISOString().slice(0, 10)) {
  const rows = []
  for (const row of Array.isArray(bundled) ? bundled : []) {
    const draft = {
      key: String(row?.id || ''),
      fare: String(row?.tariff || '').trim(),
      source: String(row?.sourceUrl || row?.source || '').trim(),
      checkedAt: String(row?.reviewedAt || '').trim(),
    }
    if (draftProblems(draft, today).length) continue
    rows.push({ key: draft.key, fare: fareAmountOnly(draft.fare), source: draft.source, checkedAt: draft.checkedAt })
  }
  return rows
}

export function changedBusFareRows(drafts, today = new Date().toISOString().slice(0, 10)) {
  const changed = drafts.filter(draftChanged)
  const invalid = changed.filter(draft => draftProblems(draft, today).length)
  const rows = changed
    .filter(draft => !draftProblems(draft, today).length)
    .map(draft => ({ key: draft.key, fare: fareAmountOnly(draft.fare), source: String(draft.source).trim(), checkedAt: draft.checkedAt }))
  return { rows, changed: changed.length, invalid }
}
