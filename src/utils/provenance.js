import { showsFare } from './fareDisplay.js'

// What a card's provenance lets it claim, and how loudly it says so.
//
// A page with no publication date cannot confirm current operation, so the card says so. But the
// same twelve words on every card down a list of a hundred stops being read by the fourth: the
// sentence becomes wallpaper and the card starts looking like every other card. So a run of
// consecutive cards that share one provenance states it once above the run, and each card keeps a
// short marker. A run is only ever built from cards whose key is identical, so a dated card can
// never sit under an undated note; if the run is mixed the note stays on the card.
export const UNDATED_PAGE_KEY = 'undated-page'
export const UNDATED_PAGE_GROUP_NOTE =
  'مسارات من صفحات أحياء الجيزة الرسمية: الصفحات من غير تاريخ نشر، مش تأكيد تشغيل حالي.'
export const UNDATED_PAGE_GENERIC_NOTE =
  'مسارات من صفحات رسمية من غير تاريخ نشر، مش تأكيد تشغيل حالي.'
export const UNDATED_PAGE_ROW_MARKER = 'من غير تاريخ نشر'
// The Giza neighbourhood pages are the set that reads this way today, so the note can name them.
// The name is taken from the run itself: a run that is not entirely Giza pages gets the generic
// sentence rather than a governorate it does not belong to.
const GIZA_NEIGHBOURHOOD = 'خطوط محافظة الجيزة ('
const isGizaNeighbourhood = (row) => String(row?.type || '').includes(GIZA_NEIGHBOURHOOD)

// The key is the provenance class, and 'none' means the card says nothing today.
export function busProvenanceKey(row) {
  if (!row) return 'none'
  if (!(row.currentOperationConfirmed === false || showsFare(row))) return 'none'
  if (row.contentEdit) return 'manual'
  if (row.sourceDateUnrecorded === true) return UNDATED_PAGE_KEY
  return 'document'
}

export function busProvenanceNote(row) {
  if (!row) return ''
  if (row.contentEdit) return 'التشغيل الحالي غير مؤكد، راجع الجهة قبل التحرك.'
  if (row.sourceDateUnrecorded === true)
    return 'مسار من صفحة حي رسمية من غير تاريخ نشر، مش تأكيد تشغيل حالي.'
  return 'مسار في وثيقة مؤرخة، مش تأكيد تشغيل حالي.'
}

// The words one card prints: the marker only when the run above it already carries the note.
export function busProvenanceRowText(row, grouped) {
  if (busProvenanceKey(row) === 'none') return ''
  if (grouped && !row.contentEdit && row.sourceDateUnrecorded === true) return UNDATED_PAGE_ROW_MARKER
  return busProvenanceNote(row)
}

// Consecutive cards with the same key form one run. A run states its note once only when it holds
// more than one card and that key has a group sentence; otherwise every card carries its own.
export function groupBusRuns(rows) {
  const runs = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const key = busProvenanceKey(row)
    const last = runs[runs.length - 1]
    if (last && last.key === key) last.rows.push(row)
    else runs.push({ key, rows: [row] })
  }
  return runs.map((run) => ({
    ...run,
    groupNote:
      run.key === UNDATED_PAGE_KEY && run.rows.length > 1
        ? run.rows.every(isGizaNeighbourhood)
          ? UNDATED_PAGE_GROUP_NOTE
          : UNDATED_PAGE_GENERIC_NOTE
        : '',
  }))
}
