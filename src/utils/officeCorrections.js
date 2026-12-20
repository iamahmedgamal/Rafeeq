// The offices directory is 4444 rows: one document per office in `officesDirectory`, with the bundled file as the
// fallback the app reads only when the server read fails. Until now the only write path was the catalog sync, which
// adds and updates and never removes, so a wrong office stayed wrong and a wrong row could not be taken out at all.
//
// This is the per-row edit path. It writes into the office's own document - the same shape the app already reads - so
// there is no second collection and no merge step on the reader: an edit is the row, a delete is a row marked
// `deleted` and kept, because a hard delete would be undone by the next sync that still has the row in the bundle.
//
// What it asks for, and why: a source and the date that source was read. A phone number or an address in this directory
// is used to physically go somewhere, so a correction without its evidence is refused rather than saved unmarked.
export const OFFICE_EDITABLE_FIELDS = Object.freeze(['name', 'address', 'hours', 'phone', 'note'])

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim()
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

// A correction is either an edit with at least one changed field, or a delete. Both carry the same evidence.
export function officeCorrectionProblem(draft = {}, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const problem = {}
  const target = clean(draft.targetId)
  if (!target) problem.targetId = 'المكتب اللي التصحيح بيخصه مش محدد.'
  const source = clean(draft.source)
  if (!source) problem.source = 'المصدر مطلوب: التصحيح لازم يقول قرأنا الصح منين.'
  else if (!/^https?:\/\//i.test(source)) problem.source = 'المصدر لازم يكون رابط صفحة، مش اسم جهة.'
  const date = clean(draft.sourceDocumentDate)
  if (!date) problem.sourceDocumentDate = 'تاريخ قراءة المصدر مطلوب.'
  else if (!ISO_DAY.test(date)) problem.sourceDocumentDate = 'التاريخ لازم يكون بصيغة سنة-شهر-يوم.'
  else if (date > today) problem.sourceDocumentDate = 'تاريخ في المستقبل مش تاريخ قراءة.'
  if (!draft.deleted) {
    if (!changedOfficeFields(draft).length) problem.fields = 'مفيش حقل اتغيّر: التصحيح لازم يقول الصح إيه.'
  } else if (!clean(draft.reason)) {
    problem.reason = 'سبب الحذف مطلوب: الصف هيتشال من الدليل، والسبب هو اللي يمنع رجوعه بالغلط.'
  }
  return problem
}

// A field is changed when its text differs from the row as it is now - not when the form happens to send it. The form
// always carries every editable field, so presence alone would call an untouched row a correction.
export function changedOfficeFields(draft = {}) {
  const original = draft.original && typeof draft.original === 'object' ? draft.original : null
  const out = []
  for (const field of OFFICE_EDITABLE_FIELDS) {
    if (!draft.fields || !Object.prototype.hasOwnProperty.call(draft.fields, field)) continue
    const next = clean(draft.fields[field])
    const before = clean(original ? original[field] : undefined)
    if (original && next === before) continue
    out.push(field)
  }
  return out
}

// What is written to the office document. The fields a person changed are set as the row's own fields, and a
// `correction` map records who changed what, from where, and when - so the row still answers "where did this come from"
// after the edit, and the sync can see it must not touch it.
export function officeCorrectionPatch(draft = {}, { by = '', at = new Date().toISOString() } = {}) {
  const source = clean(draft.source)
  const sourceDocumentDate = clean(draft.sourceDocumentDate)
  const fields = {}
  if (!draft.deleted) {
    for (const field of changedOfficeFields(draft)) fields[field] = clean(draft.fields[field])
  }
  const correction = {
    kind: draft.deleted ? 'delete' : 'edit',
    source,
    sourceDocumentDate,
    fields: Object.keys(fields),
    note: clean(draft.note),
    reason: clean(draft.reason),
    by,
    at,
  }
  return draft.deleted ? { deleted: true, correction } : { ...fields, deleted: false, correction }
}

// The reader's rule, in one place: a document marked deleted is not in the directory, and the bundled fallback follows
// the same rule so the two paths cannot disagree about whether a row exists.
export function officeRowVisible(row) {
  return !!row && row.deleted !== true
}

// The number the screen reports. A tombstone is a bundled row that is no longer in the directory, so it comes off the
// count; anything else the count says would be a number the list cannot show.
export function visibleOfficeCount(rows = [], deletedIds = new Set()) {
  const seen = new Set()
  let visible = 0
  for (const row of rows) {
    const id = typeof row === 'string' ? row : row && row.id
    if (!id || seen.has(id)) continue
    seen.add(id)
    if (deletedIds.has(id)) continue
    if (typeof row !== 'string' && !officeRowVisible(row)) continue
    visible++
  }
  return visible
}
