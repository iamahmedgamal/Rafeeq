// The editor that closes the last gap in «كل بيانات رفيق تتعدل من الداشبورد»: the Giza governorate lines and the CTA
// printed route table ship inside the app and had no way to be corrected (497 Giza lines, 239 CTA routes, 20 Dec 2026).
//
// It follows the bundled bus correction: search the bundled row, pick it, write the correction, review it, save it
// through the same server path everything else uses (commitTransportChange -> transitData, one historical version and
// one audit entry per save). Nothing here is a new write path, and nothing here touches the bundled row: the saved
// row is a layer that the reader applies on top (utils/bundledTransitCorrections.js).
//
// Two fields are not negotiable: the document date and the https source. A correction that cannot say which document
// it came from is a claim nobody can check, so the save button stays off until both are filled.
import { useState } from 'react'
import { errorText } from './serverErrorText'
import { useUiState } from './sessionUiState'
import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db, auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { commitTransportChange } from './transportHistory.js'
import { afterRefChange } from './packAutoPublish'
import { Button, Card, inputCls } from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import DateInput from '../components/ui/DateInput.jsx'
import { adminDir, adminText } from './adminI18n'
import { bundledTransitRows, filterBundledTransit, sourceLabel } from './bundledTransitRows.js'
import { correctionDocId, correctionRowProblem } from '../utils/bundledTransitCorrections.js'

const EDITABLE_KINDS = ['microbus', 'giza', 'cta', 'train', 'cairoterm', 'govtariff']
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim()
const isDay = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '').trim())
const isHttps = value => /^https:\/\/\S+$/i.test(String(value || '').trim())

export default function BundledTransitEditor({ disabled, lang = 'ar', kind: initialKind = 'giza' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [kind, setKind] = useState(EDITABLE_KINDS.includes(initialKind) ? initialKind : 'giza')
  const [q, setQ] = useUiState('bundledTransitEdit.q', '')
  const [picked, setPicked] = useState(null)
  const [form, setForm] = useState(null)
  const [review, setReview] = useState(false)
  const [saved, setSaved] = useState(null)
  const [publish, setPublish] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const rows = bundledTransitRows(kind)
  const shown = filterBundledTransit(rows, q).slice(0, 20)

  const start = row => {
    setPicked(row)
    setSaved(null)
    setError('')
    setForm({
      route: kind === 'giza' ? row.detail || '' : row.detail || '',
      from: '',
      to: '',
      note: '',
      sourceUrl: isHttps(row.source) ? row.source : '',
      sourceDocumentDate: isDay(row.checkedAt) ? row.checkedAt : '',
    })
  }

  const after = () => {
    const common = {
      id: picked.targetId,
      targetId: picked.targetId,
      type: kind === 'giza' ? 'gizaLine' : kind === 'cta' ? 'ctaRoute' : kind === 'train' ? 'trainService' : kind === 'cairoterm' ? 'cairoTerminal' : kind === 'govtariff' ? 'governorateTariff' : 'microbusLine',
      source: String(form.sourceUrl).trim(),
      sourceDocumentDate: String(form.sourceDocumentDate).trim(),
      note: String(form.note || '').trim(),
      currentOperationConfirmed: false,
      contentEdit: {
        sourceUrl: String(form.sourceUrl).trim(),
        sourceDate: String(form.sourceDocumentDate).trim(),
        fields: kind === 'giza' ? ['route'] : kind === 'cta' ? ['path'] : kind === 'train' ? ['dep', 'arr', 'price'] : kind === 'cairoterm' ? ['name'] : kind === 'govtariff' ? ['detail'] : ['via', 'stand', 'destination'],
        verification: 'unconfirmed',
      },
    }
    if (kind === 'giza') return { ...common, route: String(form.route).trim(), ...(clean(form.from) ? { from: clean(form.from) } : {}), ...(clean(form.to) ? { to: clean(form.to) } : {}) }
    if (kind === 'cta') return { ...common, path: String(form.route).trim() }
    if (kind === 'train') return { ...common, dep: clean(form.route), ...(clean(form.from) ? { arr: clean(form.from) } : {}), ...(clean(form.to) ? { price: clean(form.to) } : {}) }
    if (kind === 'cairoterm') return { ...common, name: clean(form.route) }
    if (kind === 'govtariff') return { ...common, detail: clean(form.route) }
    return {
      ...common,
      ...(clean(form.route) ? { via: clean(form.route) } : {}),
      ...(clean(form.from) ? { stand: clean(form.from) } : {}),
      ...(clean(form.to) ? { destination: clean(form.to) } : {}),
    }
  }

  // The rule the row has to pass is the same one the collection applies (utils/bundledTransitCorrections.js), asked
  // here on the draft so the button is off before anything is sent. A missing text field is added on top.
  const draftProblems = form ? correctionRowProblem(after()) : {}
  const problem = { ...draftProblems }
  // A microbus correction may be a stand, a destination or the way between them: it needs one of them, not the route box.
  if (form && kind !== 'microbus' && !clean(form.route)) problem.route = at('اكتب النص المصحّح: التصحيح لازم يقول الصح إيه.')
  if (form && kind === 'train' && !clean(form.route) && !clean(form.from) && !clean(form.to)) problem.route = at('اكتب ميعاد القيام أو الوصول أو السعر: التصحيح لازم يقول الصح إيه.')
  if (form && kind === 'microbus' && !clean(form.route) && !clean(form.from) && !clean(form.to)) problem.route = at('اكتب الموقف أو الوجهة أو الطريق: التصحيح لازم يقول الصح إيه.')
  const blocked = Object.keys(problem).length > 0

  const manifestAt = async () => {
    try {
      const response = await fetch(apiUrl('/api/account?action=pack_manifest'), { cache: 'no-store' })
      const body = await response.json()
      return typeof body?.publishedAt === 'string' ? body.publishedAt : null
    } catch { return null }
  }

  const save = async () => {
    if (busy || !review || blocked) return
    setBusy(true); setError('')
    try {
      const value = after()
      const before = await manifestAt()
      const docId = correctionDocId(value.type, value.targetId)
      await runTransaction(db, transaction => commitTransportChange({
        lang,
        transaction,
        collectionName: 'transitData',
        versionRef: doc(collection(db, 'transportVersions')),
        ref: doc(collection(db, 'transitData'), docId),
        auditRef: doc(collection(db, 'auditLog')),
        expected: null,
        after: value,
        actor: auth.currentUser?.email || '',
        timestamp: serverTimestamp(),
      }))
      afterRefChange('transitData')
      setSaved({ row: value, docId })
      setReview(false)
      setPublish({ state: 'waiting' })
      for (let n = 0; n < 12; n += 1) {
        await new Promise(resolve => setTimeout(resolve, 10000))
        const now = await manifestAt()
        if (now && now !== before) { setPublish({ state: 'live', at: now }); break }
        if (n === 11) setPublish({ state: 'pending', at: now })
      }
    } catch (e) {
      setError(errorText(lang, e, at('تعذر الحفظ. المسودة موجودة.'), at))
    } finally { setBusy(false) }
  }

  return <Card
    title={at('صحّح خط مدمج: ميكروباص أو جيزة أو CTA')}
    subtitle={at('التصحيح بيتحفظ في transitData كطبقة فوق الصف المدمج، ومعاه نسخة تاريخية وسجل تدقيق. الصف الأصلي في التطبيق ما بيتغيّرش، والتطبيق بياخد التصحيح بعد النشر.')}
  >
    <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label={at('نوع الجدول اللي هتصحّحه')}>
      {EDITABLE_KINDS.map(name => <button
        key={name}
        type="button"
        role="tab"
        aria-selected={kind === name}
        className={'inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-bold ' + (kind === name ? 'border-brand bg-brand/10 text-brand dark:border-brand dark:text-brand-light' : 'border-line dark:border-night-line')}
        onClick={() => { setKind(name); setPicked(null); setForm(null); setSaved(null) }}
      >{at(name === 'giza' ? 'خطوط الجيزة' : name === 'cta' ? 'خطوط CTA' : name === 'train' ? 'جدول القطارات' : name === 'cairoterm' ? 'مواقف القاهرة' : name === 'govtariff' ? 'تعريفة المحافظات' : 'خطوط الميكروباص')} · {bundledTransitRows(name).length}</button>)}
    </div>

    <label className="grid gap-1 text-sm">{at('ابحث بالمسار أو رقم الخط أو الهوية')}
      <input aria-label={at('ابحث في الجدول المدمج')} className={inputCls} type="search" value={q}
        onChange={e => { setQ(e.target.value); setPicked(null); setForm(null); setSaved(null) }} />
    </label>

    {!!clean(q) && !shown.length && <p role="status" className="text-xs">{at('مفيش صف مطابق في الجدول ده.')}</p>}

    {!!shown.length && <ul className="space-y-2">
      {shown.map(row => <li key={row.targetId} data-testid="bundled-transit-row" className="space-y-1 rounded-xl border border-line p-2 text-xs dark:border-night-line">
        <p className="font-bold">{row.title || row.id}</p>
        <p className="text-slate-600 dark:text-slate-300">{row.detail || '—'}</p>
        <p dir="ltr" className="break-all text-slate-500">{row.targetId}</p>
        {row.source && <p dir="ltr" className="break-all text-slate-500">{sourceLabel(row.source)}</p>}
        <Button size="sm" disabled={disabled || busy} onClick={() => start(row)}>{at('صحّح الصف ده')}</Button>
      </li>)}
    </ul>}

    {picked && form && <fieldset disabled={disabled || busy} className="my-3 min-w-0 space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
      <legend className="text-sm font-bold">{at('تصحيح: {title}', { title: picked.title || picked.id })}</legend>
      <p dir="ltr" className="break-all text-xs text-slate-500">{picked.targetId}</p>
      <label className="grid gap-1 text-sm">{at(kind === 'giza' ? 'المسار المصحّح' : kind === 'cta' ? 'المسار المطبوع المصحّح' : kind === 'train' ? 'ميعاد القيام المصحّح' : kind === 'cairoterm' ? 'اسم الموقف المصحّح' : kind === 'govtariff' ? 'النص المصحّح للتعريفة' : 'الطريق بين الموقف والوجهة (اختياري)')}
        <textarea aria-label={at('النص المصحّح')} rows={3} className={inputCls} value={form.route} onChange={e => setForm(old => ({ ...old, route: e.target.value }))} />
        {problem.route && <span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{at(problem.route)}</span>}
      </label>
      {kind !== 'cta' && <>
        <label className="grid gap-1 text-sm">{at(kind === 'microbus' ? 'الموقف (اختياري)' : kind === 'train' ? 'ميعاد الوصول (اختياري)' : 'من (اختياري)')}
          <input aria-label={at('من')} className={inputCls} value={form.from} onChange={e => setForm(old => ({ ...old, from: e.target.value }))} />
        </label>
        <label className="grid gap-1 text-sm">{at(kind === 'microbus' ? 'الوجهة (اختياري)' : kind === 'train' ? 'السعر (اختياري)' : 'إلى (اختياري)')}
          <input aria-label={at('إلى')} className={inputCls} value={form.to} onChange={e => setForm(old => ({ ...old, to: e.target.value }))} />
        </label>
      </>}
      <label className="grid gap-1 text-sm">{at('تاريخ المستند')}
        <DateInput lang={lang} aria-label={at('تاريخ المستند')} className={inputCls} value={form.sourceDocumentDate} onChange={e => setForm(old => ({ ...old, sourceDocumentDate: e.target.value }))} />
        {problem.sourceDocumentDate && <span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{at(problem.sourceDocumentDate)}</span>}
      </label>
      <label className="grid gap-1 text-sm">{at('رابط المصدر HTTPS')}
        <input aria-label={at('رابط المصدر')} dir="ltr" className={inputCls} value={form.sourceUrl} onChange={e => setForm(old => ({ ...old, sourceUrl: e.target.value }))} />
        {problem.source && <span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{at(problem.source)}</span>}
      </label>
      <label className="grid gap-1 text-sm">{at('ملاحظة')}
        <input aria-label={at('ملاحظة')} className={inputCls} value={form.note} onChange={e => setForm(old => ({ ...old, note: e.target.value }))} />
      </label>
      <p className="text-xs">{at('التصحيح مش مراجعة جديدة للوثيقة القديمة، ومش تأكيد للتشغيل، ومفيهوش أجرة.')}</p>
      <Button disabled={blocked || disabled || busy} onClick={() => setReview(true)}>{at('مراجعة التصحيح')}</Button>
      {blocked && <p role="status" className="text-xs">{at('لسه فيه حقل ناقص أو غلط. الزرار مش هيتفعّل غير لما يتظبط.')}</p>}
    </fieldset>}

    {error && !review && <p role="alert">{error}</p>}

    {saved && <div role="status" data-testid="bundled-transit-saved" className="my-3 space-y-1 rounded-xl border border-line p-3 text-sm dark:border-night-line">
      <p className="font-bold">{at('اتحفظ. هيظهر للمستخدمين خلال دقايق.')}</p>
      <p data-testid="bundled-transit-publish">{publish?.state === 'live' ? at('ظهر للمستخدمين · آخر نشر {at}', { at: publish.at }) : at(publish?.state === 'pending' ? 'لسه. المنيفست ما اتغيّرش لحد دلوقتي — التحديث هيكمّل لوحده.' : 'بيقرأ المنيفست…')}</p>
      <p className="text-xs text-slate-500">{at('الهوية:')} <bdi dir="ltr">{saved.row.targetId}</bdi> · {at('السجل:')} <bdi dir="ltr">{saved.docId}</bdi></p>
    </div>}

    <ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at('مراجعة تصحيح صف مدمج')} confirmText={at('تأكيد حفظ التصحيح')} confirmDisabled={busy || blocked} cancelDisabled={busy} error={error} onCancel={() => { if (!busy) { setReview(false); setError('') } }} onConfirm={save} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words">
      <bdi className="block">{picked?.targetId}</bdi>
      <span className="block">{at('النص قبل: {before} · بعد: {after}', { before: picked?.detail || at('غير مذكور'), after: form?.route })}</span>
      <span className="block">{at('تاريخ المستند: {date}', { date: form?.sourceDocumentDate })}</span>
      <bdi className="block">{form?.sourceUrl}</bdi>
      <span className="block">{at('الحفظ بيسجّل إدخال يدوي غير مؤكد، ومش معناه إن التغيير وصل للمستخدمين.')}</span>
    </span>} />
  </Card>
}
