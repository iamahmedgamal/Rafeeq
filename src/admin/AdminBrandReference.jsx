import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import {afterRefChange} from './packAutoPublish'
import ConfirmModal from '../components/ui/ConfirmModal'
import { Button, Card, Field, PageHeader, inputCls } from './ui'
import { BOYCOTT_BRAND_REFERENCE } from '../data/boycottBrandReference'
import { brandAdminVerdictWord } from '../utils/brandPresentation'
import { canonicalBrandKey } from '../data/brandAliases'
import { BRAND_OVERLAY_MAX_ROWS, brandOverlayDiff, normalizeBrandOverlay, parseBrandRows } from '../utils/brandOverlay'
import { PRIMARY_VERDICTS, WIDER_VERDICTS, draftRowsJson, emptyBrandDraftRow, formatDisplayDay, isPrimaryTier, missingFields, tierLabel, validateBrandDraftRows } from './brandDraftRows'

const statusLabel = { new: 'جديد', replace: 'بيستبدل صف موجود', same: 'من غير تغيير' }
// The reviewer's word for a row, including the rows whose card face is deliberately blank. The shopper's card face
// stays empty for a brand nobody ruled on, so this list cannot read it and keeps its own word instead.
const verdictWord = row => brandAdminVerdictWord(row || null)

export default function AdminBrandReference() {
  const [published, setPublished] = useState([]), [version, setVersion] = useState(null)
  const [rows, setRows] = useState([emptyBrandDraftRow()]), [removed, setRemoved] = useState([])
  const [parsed, setParsed] = useState(null), [message, setMessage] = useState('')
  const [review, setReview] = useState(null), [reviewError, setReviewError] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [readFailed, setReadFailed] = useState(false)
  // 273 rows in one wall: finding a brand meant scrolling. The filter reads the same rows the list renders.
  const [query, setQuery] = useState('')
  const lock = useRef(false)
  const load = async () => {
    setLoading(true); setVersion(null); setReadFailed(false); setMessage('')
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'brandReference'))
      const normalized = normalizeBrandOverlay(snap.exists() ? snap.data() : null)
      if (!normalized) { setReadFailed(true); setMessage('الإصدار المنشور مش صالح. النشر مقفول لحد ما يتصلح.'); return }
      setPublished(normalized.rows); setVersion(snap.data()?.version || '')
    } catch { setReadFailed(true); setMessage('تعذر تحميل الإعدادات المنشورة. النشر مقفول.') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  const rowErrors = validateBrandDraftRows(rows)
  const missing = missingFields(rows)
  const preview = () => { setMessage(''); setReview(null); setParsed(parseBrandRows(draftRowsJson(rows))) }
  const nextRows = () => {
    const drop = new Set(removed)
    const incoming = new Map((parsed?.rows || []).map(row => [canonicalBrandKey(row.brand), row]))
    const kept = published.filter(row => !drop.has(canonicalBrandKey(row.brand)) && !incoming.has(canonicalBrandKey(row.brand)))
    return [...kept, ...incoming.values()]
  }
  const term = query.trim().toLowerCase()
  const shown = term ? published.filter(row => `${row.brand} ${row.company || ''}`.toLowerCase().includes(term)) : published
  const diff = parsed && !parsed.errors.length ? brandOverlayDiff(BOYCOTT_BRAND_REFERENCE, published, parsed.rows) : []
  const canPropose = version !== null && !busy && !loading && !rowErrors.length && ((parsed && !parsed.errors.length && parsed.rows.length) || removed.length)
  const propose = () => {
    const rows = nextRows()
    if (rows.length > BRAND_OVERLAY_MAX_ROWS) { setMessage('عدد الصفوف أكتر من الحد. ادمج الصفوف الجديدة في نسخة التطبيق الجاية.'); return }
    setReviewError(''); setReview({ baseVersion: version, value: { schemaVersion: 1, rows } })
  }
  const publish = async () => {
    if (lock.current || !review) return
    lock.current = true; setBusy(true)
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'brandReference', baseVersion: review.baseVersion, value: review.value })
      if (result.ok) { afterRefChange('brandReference'); const newVersion = result.version || ''; setReview(null); setParsed(null); setRows([emptyBrandDraftRow()]); setRemoved([]); await load(); setMessage(newVersion ? `تم نشر نسخة جديدة. معرّف النسخة: ${newVersion}. التطبيقات بتشوفها خلال دقايق من غير تحديث.` : 'تم نشر نسخة جديدة. التطبيقات بتشوفها خلال دقايق من غير تحديث.') }
      else setReviewError(result.error || 'تعذر الحفظ. حدّث الصفحة وراجع قبل المحاولة.')
    } finally { lock.current = false; setBusy(false) }
  }
  return <div className="space-y-4">
    <PageHeader title="قائمة المقاطعة (من غير تحديث للتطبيق)" actions={<Button disabled={busy||loading} onClick={load}>تحديث</Button>} />
    <Card title="إضافة أو تصحيح علامات">
      <p className="text-xs leading-6">الصف بيحل محل نفس العلامة في قائمة التطبيق المدمجة. الحقول: العلامة، الشركة، الحكم، المصدر (لازم يبدأ بـ https)، تاريخ المراجعة (يوم/شهر/سنة)، وملاحظة. الحكم الأخضر محتاج ملاحظة 30 حرف على الأقل توضح أساسه. المحذوف من هنا بيرجّع الصف المدمج.</p>
      <div className="mt-3 space-y-3">
        {rows.map((row, index) => {
          const n = index + 1
          const mine = rowErrors.filter(e => e.startsWith(`الصف ${n} · `))
          const set = (key, value) => { setRows(old => old.map((r, i) => (i === index ? { ...r, [key]: value } : r))); setParsed(null) }
          return <div key={index} className="rounded-xl border border-line p-3 dark:border-night-line">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">الصف {n}</span>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => { setRows(old => (old.length === 1 ? [emptyBrandDraftRow()] : old.filter((_, i) => i !== index))); setParsed(null) }}>حذف الصف</Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="العلامة"><input className={inputCls} value={row.brand} onChange={e => set('brand', e.target.value)} /></Field>
              <Field label="الشركة"><input className={inputCls} value={row.company} onChange={e => set('company', e.target.value)} /></Field>
              <Field label="الحكم" hint={row.tier && !isPrimaryTier(row.tier) ? `مختار من الأحكام الأوسع: ${tierLabel(row.tier)}` : undefined}>
                <select className={inputCls} value={isPrimaryTier(row.tier) ? row.tier : ''} onChange={e => set('tier', e.target.value)}><option value="">اختر الحكم</option>{PRIMARY_VERDICTS.map(([tier, label]) => <option key={tier} value={tier}>{label}</option>)}</select>
                <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">أحكام أوسع ({WIDER_VERDICTS.length})</summary>
                  <select className={inputCls + ' mt-1.5'} value={!isPrimaryTier(row.tier) ? row.tier : ''} onChange={e => set('tier', e.target.value)}><option value="">مفيش</option>{WIDER_VERDICTS.map(([tier, label]) => <option key={tier} value={tier}>{label}</option>)}</select>
                </details>
              </Field>
              <Field label="المصدر" hint="رابط https بس"><input className={inputCls} dir="ltr" value={row.source} onChange={e => set('source', e.target.value)} placeholder="https://" /></Field>
              <Field label="تاريخ المراجعة" hint="يوم/شهر/سنة، ومش في المستقبل"><input className={inputCls} dir="ltr" inputMode="numeric" placeholder="dd/mm/yyyy" value={row.checkedAt} onChange={e => set('checkedAt', e.target.value)} /></Field>
              <Field label="ملاحظة" hint="الحكم الأخضر محتاج ملاحظة 30 حرف على الأقل توضح أساسه"><input className={inputCls} value={row.note} onChange={e => set('note', e.target.value)} /></Field>
            </div>
            {mine.length > 0 && <ul role="alert" className="mt-2 list-disc space-y-1 pr-5 text-xs text-rose-800 dark:text-rose-300">{mine.map(e => <li key={e}>{e.slice(`الصف ${n} · `.length)}</li>)}</ul>}
          </div>
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => { setRows(old => [...old, emptyBrandDraftRow()]); setParsed(null) }}>إضافة صف</Button>
        <Button disabled={!!rowErrors.length || busy} onClick={preview}>معاينة</Button>
        <Button variant="primary" disabled={!canPropose} onClick={propose}>مراجعة ونشر</Button>
      </div>
      {missing.length > 0 && <p className="mt-2 text-sm text-rose-800 dark:text-rose-300">ناقص: {missing.join('، ')}</p>}
      {parsed?.errors.length > 0 && <ul role="alert" className="mt-3 list-disc space-y-1 pr-5 text-sm text-rose-800">{parsed.errors.map(error => <li key={error}>{error}</li>)}</ul>}
      {diff.length > 0 && <table className="mt-3 w-full text-start text-xs" aria-label="معاينة"><thead><tr><th>العلامة</th><th>الشركة</th><th>الحكم</th><th>الحالة</th></tr></thead><tbody>{diff.map(({ row, before, status }) => <tr key={row.brand}><td>{row.brand}</td><td>{row.company}</td><td>{verdictWord(row)}{before && before.tier !== row.tier ? ` (كان: ${verdictWord(before)})` : ''}</td><td>{statusLabel[status]}</td></tr>)}</tbody></table>}
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    <Card title={loading || readFailed ? 'الصفوف المنشورة من الداشبورد' : `الصفوف المنشورة من الداشبورد (${published.length})`}>
      {readFailed && <p role="alert" className="text-sm">القراءة فشلت، فمش معروف كام صف منشور. اضغط «تحديث» وجرّب تاني.</p>}
      {loading && <p role="status">جاري التحميل…</p>}
      {!loading && version ? <p className="text-xs text-slate-600">النسخة المنشورة الحالية: <bdi dir="ltr">{version}</bdi></p> : null}
      {!loading && !readFailed && !published.length && <p className="text-sm">مفيش صفوف منشورة. القائمة المدمجة في التطبيق هي المعتمدة لحد ما تنشر. ضيف الصف اللي عايزه فوق، واضغط «مراجعة ونشر».</p>}
      {!loading && !readFailed && published.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-2"><input aria-label="بحث في الصفوف المنشورة" className={inputCls} placeholder="دوّر بالعلامة أو الشركة" value={query} onChange={e => setQuery(e.target.value)} />{term && <p role="status" className="text-xs">{shown.length ? `بيظهر ${shown.length} من ${published.length} صف.` : 'مفيش صف مطابق. امسح البحث تشوف كل الصفوف.'}</p>}</div>}
      {shown.map(row => { const key = canonicalBrandKey(row.brand), off = removed.includes(key); return <div key={key} className="py-1 text-sm"><label className="flex items-center gap-2 accent-brand"><input type="checkbox" checked={off} onChange={e => setRemoved(old => e.target.checked ? [...old, key] : old.filter(k => k !== key))} /><span className={off ? 'line-through' : ''}>{row.brand} · {verdictWord(row)} · {formatDisplayDay(row.checkedAt)}</span>{off && <span className="text-xs">هيتشال عند النشر</span>}</label><p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 ps-6 text-xs text-slate-600 dark:text-slate-400">{row.company && <span>{row.company}</span>}{row.source ? <a href={row.source} target="_blank" rel="noreferrer" dir="ltr" className="underline">المصدر</a> : <span>الصف ده من غير رابط مصدر مسجّل</span>}{row.note && <span className="w-full">{row.note}</span>}</p></div> })}
    </Card>
    <ConfirmModal open={!!review} title="مراجعة نشر قائمة المقاطعة" confirmText="تأكيد النشر" confirmDisabled={busy || !!reviewError} cancelDisabled={busy} error={reviewError} onCancel={() => { if (!busy) setReview(null) }} onConfirm={publish}
      message={<span className="block max-h-[50dvh] space-y-1 overflow-y-auto break-words"><span className="block">عدد الصفوف بعد النشر: {review?.value.rows.length}</span>{(review?.value.rows || []).map(row => <span key={row.brand} className="block text-xs">{row.brand} · {verdictWord(row)}</span>)}</span>} />
  </div>
}
