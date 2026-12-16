import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// A correction from the cloud lands on one bundled row. The identity has to be exact and unambiguous: a number that
// two rows print, or a row that prints no number at all, never binds. What changed on 16 Dec: the number no longer has
// to look like «نقل جماعي 49». That shape was the only row family a correction could reach, so 464 of the 640 rows
// accepted an edit and dropped it without a word - which is worse than refusing it, because the person who typed the
// edit believes it landed. Every operator's rows are editable now, and the shape of the number decides nothing.
//
// Every refusal comes back with the reason it was refused, in the row's own terms, so the dashboard can print it.
export const CORRECTION_REASONS = {
  'not-bus': 'صف السحابة مش نوع bus، فالتطبيق بيتجاهله.',
  'no-number': 'الصف المدمج مالوش رقم، فمفيش حاجة تتطابق معاها.',
  'no-match': 'مفيش صف مدمج بالرقم ده.',
  'target-mismatch': 'الرقم في التصحيح مش مطابق لرقم الصف اللي بيتصحح.',
  'target-ambiguous': 'الرقم ده متكرر في دفعة التصحيح أو في الصفوف المدمجة، فمش واضح أي صف المقصود.',
  'row-hidden': 'الصف مخفي في التطبيق (مالوش مصدر)، فالتصحيح مش هيظهر للمستخدم.',
  'route-missing': 'التصحيح بلا مسار.',
  'route-too-long': 'المسار أطول من 450 حرف.',
  'source-not-https': 'مصدر التصحيح مش رابط https.',
  'date-invalid': 'تاريخ المستند في التصحيح مش تاريخ صالح (سنة-شهر-يوم).',
  'date-future': 'تاريخ المستند في التصحيح في المستقبل.',
  'document-older': 'المستند المدمج أحدث من مستند التصحيح.',
  'content-edit': 'التعديل اليدوي مسموح على المسار والملاحظة بس.',
}

// A correction that is allowed returns the corrected row; one that is not returns the reason. Never a bare null: a
// silent refusal is the defect this function exists to remove.
export function correctionVerdict(local, item, context = {}) {
  if (!local) return { ok: false, reason: 'no-match' }
  const targetNo = local.no
  if (typeof targetNo !== 'string' || !targetNo.trim()) return { ok: false, reason: 'no-number' }
  if (local.hidden === true) return { ok: false, reason: 'row-hidden' }
  if (item.targetNo !== undefined && (item.no !== item.targetNo || item.targetNo !== targetNo)) return { ok: false, reason: 'target-mismatch' }
  if (item.targetNo !== undefined && context.targets && context.targets.get(item.targetNo) !== 1) return { ok: false, reason: 'target-ambiguous' }
  if (typeof item.route !== 'string' || !item.route.trim()) return { ok: false, reason: 'route-missing' }
  if (item.route.length > 450) return { ok: false, reason: 'route-too-long' }
  if (!isValidHttpsUrl(item.source)) return { ok: false, reason: 'source-not-https' }
  if (!isValidIsoDate(item.sourceDocumentDate)) return { ok: false, reason: 'date-invalid' }
  if (Date.parse(item.sourceDocumentDate) > Date.now()) return { ok: false, reason: 'date-future' }
  if (typeof local.sourceDocumentDate === 'string' && local.sourceDocumentDate > item.sourceDocumentDate) return { ok: false, reason: 'document-older' }
  const manual = item.contentEdit?.verification === 'unconfirmed'
  if (item.contentEdit && (!manual || !isValidHttpsUrl(item.contentEdit.sourceUrl) || !isValidIsoDate(item.contentEdit.sourceDate) || Date.parse(item.contentEdit.sourceDate) > Date.now() || !Array.isArray(item.contentEdit.fields) || !item.contentEdit.fields.length || item.contentEdit.fields.some((field) => !['route', 'note'].includes(field)))) return { ok: false, reason: 'content-edit' }
  const route = item.route.trim()
  // The separator is whatever the printed route uses: the en and em dashes, and the plain hyphen the 146 collective
  // rows print («عرب الطويلة - شارع التروللي - ...»). Splitting on the dashes alone left those rows with from and to
  // both equal to the whole route, so a correction to one of them rewrote both ends into the full text.
  const stops = route.split(/\s+[-–−—]\s+/)
  return {
    ok: true,
    row: {
      ...local,
      from: stops[0],
      to: stops.at(-1),
      route,
      source: item.source,
      sourceDocumentDate: item.sourceDocumentDate,
      reviewedAt: manual ? '' : item.verifiedAt || '',
      currentOperationConfirmed: false,
      scheduleVerifiedAt: undefined,
      ...(manual ? { contentEdit: item.contentEdit, note: typeof item.note === 'string' ? item.note : '' } : {}),
    },
  }
}

// What the app will do with one cloud row, said in one line the dashboard can print next to it. The dashboard lists a
// cloud row and offers «تعديل»; without this, an edit that cannot land looks exactly like one that can, and the person
// who typed it never learns otherwise.
export function correctionArrival(bundled = [], item = null, remote = [], lang = 'ar') {
  if (!item || item.type !== 'bus') return { ok: false, message: CORRECTION_REASONS['not-bus'] }
  const targets = new Map()
  for (const other of remote) if (other?.targetNo !== undefined) targets.set(other.targetNo, (targets.get(other.targetNo) || 0) + 1)
  let local
  if (typeof item.id === 'string' && item.id) local = bundled.find((row) => row.id === item.id)
  if (!local && item.targetNo !== undefined) {
    const matches = bundled.filter((row) => row.no === item.targetNo)
    if (matches.length !== 1) return { ok: false, message: matches.length ? CORRECTION_REASONS['target-ambiguous'] : CORRECTION_REASONS['no-match'] }
    local = matches[0]
  }
  if (!local) return { ok: false, message: 'السجل مش مربوط بصف مدمج: التطبيق هيعرضه كسطر إضافي، مش كتصحيح لصف موجود.' }
  const verdict = correctionVerdict(local, item, { targets })
  return verdict.ok ? { ok: true, message: lang === 'en' ? 'This edit will reach the app on row “' + local.no + '”.' : 'التعديل ده هيوصل للتطبيق على صف «' + local.no + '».' } : { ok: false, message: CORRECTION_REASONS[verdict.reason] || String(verdict.reason) }
}

// The same merge as before, plus the list of corrections it refused and why. The app reads the rows; the dashboard
// reads the refusals, so an edit that cannot land is named instead of vanishing.
export function mergeBusCatalogReport(bundled = [], remote = []) {
  const rows = bundled.map((row) => ({ ...row }))
  const bundledIndex = new Map()
  rows.forEach((row, index) => { if (typeof row.id === 'string' && row.id) bundledIndex.set(row.id, index) })
  const targets = new Map()
  for (const item of remote) if (item?.targetNo !== undefined) targets.set(item.targetNo, (targets.get(item.targetNo) || 0) + 1)
  const rejected = []
  const refuse = (item, reason) => rejected.push({ id: typeof item?.id === 'string' ? item.id : '', no: typeof item?.no === 'string' ? item.no : '', reason, message: CORRECTION_REASONS[reason] || reason })
  for (const item of remote) {
    if (!item || item.type !== 'bus') { refuse(item, 'not-bus'); continue }
    const byId = typeof item.id === 'string' && item.id ? bundledIndex.get(item.id) : undefined
    if (byId !== undefined) {
      const verdict = correctionVerdict(rows[byId], item, { targets })
      if (verdict.ok) rows[byId] = verdict.row
      else refuse(item, verdict.reason)
      continue
    }
    if (item.targetNo !== undefined) {
      const matches = rows.map((row, index) => (row.no === item.targetNo ? index : -1)).filter((index) => index >= 0)
      if (matches.length !== 1) { refuse(item, matches.length ? 'target-ambiguous' : 'no-match'); continue }
      const verdict = correctionVerdict(rows[matches[0]], item, { targets })
      if (verdict.ok) rows[matches[0]] = verdict.row
      else refuse(item, verdict.reason)
      continue
    }
    rows.push(item)
  }
  return { rows, rejected }
}

export function mergeBusCatalog(bundled = [], remote = []) {
  return mergeBusCatalogReport(bundled, remote).rows
}

// The three fields a person fills to correct a bundled row, checked before anything is sent. A blank field is not a
// value: the form asks for the document date and the source because 196 bundled rows carry no date and 128 carry an
// http source, so the correction has to bring its own evidence. Nothing here invents a date or a link.
export function correctionDraftProblem(form = {}) {
  const problem = {}
  const route = String(form.route ?? '').trim()
  if (!route) problem.route = 'اكتب المسار اللي هيتحفظ.'
  else if (route.length > 450) problem.route = 'المسار أطول من 450 حرف.'
  const date = String(form.sourceDocumentDate ?? '').trim()
  if (!date) problem.sourceDocumentDate = 'اكتب تاريخ المستند: التصحيح لازم يقول هو مستند إيه.'
  else if (!isValidIsoDate(date)) problem.sourceDocumentDate = 'التاريخ لازم يكون سنة-شهر-يوم.'
  else if (date > new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })) problem.sourceDocumentDate = 'التاريخ في المستقبل.'
  const url = String(form.sourceUrl ?? '').trim()
  if (!url) problem.sourceUrl = 'اكتب رابط المصدر: 128 صف مدمج مصدره http ومش هيتقبل.'
  else if (!isValidHttpsUrl(url)) problem.sourceUrl = 'المصدر لازم يكون رابط https.'
  return problem
}
