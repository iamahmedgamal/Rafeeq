import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import ConfirmModal from '../components/ui/ConfirmModal'
import { Button, Card, Field, PageHeader, inputCls } from './ui'
import { adminDir, adminText } from './adminI18n.js'
import { normalizeTransitFares } from '../utils/transitFarePublication.js'
import { afterRefChange } from './packAutoPublish'
import { busFareDrafts, changedBusFareRows, draftChanged, draftProblems, printedBusFareRows } from './busFareDrafts'

// The transport authority's printed table reached no screen until it joined the bus picker. Now the dashboard owns
// the fares: one line at a time, each with the document it was read from and the day it was read. Nothing publishes
// on its own, and a line nobody touched keeps the fare the printed document carries.
const SHOWN = 25

export default function AdminCairoBusFares({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [drafts, setDrafts] = useState(() => busFareDrafts(null))
  const [version, setVersion] = useState(null), [loading, setLoading] = useState(true)
  const [readFailed, setReadFailed] = useState(false), [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [review, setReview] = useState(null), [reviewError, setReviewError] = useState(''), [busy, setBusy] = useState(false)
  const lock = useRef(false)

  const load = async () => {
    setLoading(true); setReadFailed(false); setMessage(''); setVersion(null)
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'cairoBusTariff'))
      const raw = snap.exists() ? snap.data() : null
      if (raw && !normalizeTransitFares(raw)) {
        setReadFailed(true)
        setMessage(at('الإصدار المنشور مش صالح، فالنشر مقفول لحد ما يتصلح. الأسعار المطبوعة في التطبيق شغالة زي ما هي.'))
        setDrafts(busFareDrafts(null))
        return
      }
      setDrafts(busFareDrafts(raw))
      setVersion(snap.exists() ? String(raw?.version || '') : '')
    } catch {
      setReadFailed(true)
      setMessage(at('تعذر تحميل الأسعار المنشورة. النشر مقفول لحد ما القراءة تنجح.'))
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const set = (key, field, value) => {
    setDrafts(old => old.map(draft => (draft.key === key ? { ...draft, [field]: value } : draft)))
    setMessage('')
  }
  const term = query.trim().toLowerCase()
  const matched = term ? drafts.filter(draft => `${draft.label} ${draft.route} ${draft.fare}`.toLowerCase().includes(term)) : drafts
  const shown = matched.slice(0, SHOWN)
  const changes = changedBusFareRows(drafts)
  const canPublish = !busy && !loading && !readFailed && version !== null && changes.rows.length > 0 && changes.invalid.length === 0

  const propose = () => {
    setReviewError('')
    setReview({ baseVersion: version, value: { table: 'cairoBusTariff', rows: changes.rows } })
  }
  // No published document yet: the pack for this table stays empty until the printed table itself is published
  // once, whole, with each line's printed fare, source document and recorded review day.
  const printedRows = version === '' ? printedBusFareRows() : []
  const proposePrinted = () => {
    setReviewError('')
    setReview({ baseVersion: version, value: { table: 'cairoBusTariff', rows: printedRows } })
  }
  const publish = async () => {
    if (lock.current || !review) return
    lock.current = true; setBusy(true)
    try {
      const result = await adminApi('/api/account', { action: 'publish_settings', kind: 'cairoBusTariff', baseVersion: review.baseVersion, value: review.value })
      if (result.ok) {
        setReview(null)
        // The settings document is stored; the pack is what a device actually reads. Without this the manifest keeps
        // its old version and the six-hour window stays the real wait. A burst of edits publishes once, five minutes
        // after the last one, and the message says minutes because that is now true.
        afterRefChange('cairoBusTariff')
        await load()
        setMessage(at('تم نشر {n} سطر. التطبيق هيشوفها في خلال دقايق — أول ما يسأل عن النسخة (كل 5 دقايق كحد أقصى).',{n:review.value.rows.length}))
      } else setReviewError(result.error || at('تعذر النشر. حدّث الصفحة وراجع قبل المحاولة.'))
    } finally { lock.current = false; setBusy(false) }
  }

  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('أسعار أتوبيس هيئة النقل العام')} actions={<Button disabled={busy || loading} onClick={load}>{at('تحديث')}</Button>} />
    <Card title={at('تعديل سطر بأجرة ومصدر وتاريخ قراءة')}>
      <p className="text-xs leading-6">
        {at('الجدول المطبوع في التطبيق فيه {n} سطر. السطر اللي تعدّله هنا بيحل محل أجرة نفس السطر في التطبيق، وباقي السطور تفضل على التعريفة المطبوعة. مفيش سطر بيتنشر من غير رابط https ويوم قراءة.',{n:drafts.length})}
      </p>
      {version === '' && !loading && !readFailed && <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <p>{at('لسه مفيش مستند أسعار منشور، فباكدج أسعار الأتوبيس فاضية والتطبيق شغال على الجدول المطبوع المدمج. انشر الجدول المطبوع كاملًا مرة واحدة ({n} سطر بأجرته ومصدره ويوم مراجعته المسجل)، وبعدها أي تعديل سطر بسطر من هنا.',{n:printedRows.length})}</p>
        <Button className="mt-2" variant="primary" disabled={busy || !printedRows.length} onClick={proposePrinted}>{at('مراجعة ونشر الجدول المطبوع كاملًا ({n})',{n:printedRows.length})}</Button>
      </div>}
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
      {readFailed && <p role="alert" className="mt-2 text-sm text-rose-800 dark:text-rose-300">{at('القراءة فشلت، فمش معروف إيه المنشور. اضغط «تحديث» وجرّب تاني.')}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input aria-label={at('بحث في سطور الأتوبيس')} className={inputCls + ' max-w-xs'} placeholder={at('رقم الخط أو المحطة')} value={query} onChange={event => setQuery(event.target.value)} />
        <span className="text-xs text-slate-600 dark:text-slate-300">{at('{n} سطر مطابق',{n:matched.length})}{matched.length > SHOWN ? at('، ظاهر منها {n}',{n:SHOWN}) : ''}</span>
      </div>
      <div className="mt-3 space-y-3">
        {loading && <p role="status">{at('جاري التحميل…')}</p>}
        {!loading && query.trim() && !shown.length && <p role="status" className="text-sm">{at('مفيش سطر مطابق لبحثك في الجدول المطبوع. امسح البحث تشوف كل السطور.')}</p>}
        {!loading && shown.map(draft => {
          const problems = draftProblems(draft)
          const changed = draftChanged(draft)
          return <div key={draft.key} className={'rounded-xl border p-3 ' + (changed ? 'border-brand/40 bg-brand/5 dark:border-brand/40' : 'border-line dark:border-night-line')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold">{draft.label}</span>
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {draft.fromDashboard ? at('منشور من الداشبورد') : draft.fare === draft.printed ? '' : at('المطبوع {fare}',{fare:draft.printed})}
                {changed ? (draft.fromDashboard || draft.fare !== draft.printed ? at(' · متغيّر') : at(' · مصدر أو تاريخ جديد')) : ''}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{draft.route}</p>
            <div className="mt-2 grid gap-3 md:grid-cols-3">
              <Field label={at('الأجرة')}><input className={inputCls} dir="ltr" value={draft.fare} onChange={event => set(draft.key, 'fare', event.target.value)} /></Field>
              <Field label={at('المصدر')} hint={at('رابط https')}><input className={inputCls} dir="ltr" placeholder="https://" value={draft.source} onChange={event => set(draft.key, 'source', event.target.value)} /></Field>
              <Field label={at('تاريخ القراءة')} hint={at('سنة-شهر-يوم')}><input className={inputCls} dir="ltr" placeholder="yyyy-mm-dd" value={draft.checkedAt} onChange={event => set(draft.key, 'checkedAt', event.target.value)} /></Field>
            </div>
            {problems.length > 0 && changed && <ul role="alert" className="mt-2 list-disc space-y-1 ps-5 text-xs text-rose-800 dark:text-rose-300">{problems.map(problem => <li key={problem}>{at(problem)}</li>)}</ul>}
          </div>
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" disabled={!canPublish} onClick={propose}>{at('مراجعة ونشر ({n})',{n:changes.rows.length})}</Button>
        {changes.invalid.length > 0 && <span className="text-xs text-rose-800 dark:text-rose-300">{at('{n} سطر متغيّر وناقص (مصدر أو تاريخ أو أجرة) فمش هيتنشر.',{n:changes.invalid.length})}</span>}
      </div>
    </Card>
    <ConfirmModal dir={adminDir(lang)} lang={lang} open={!!review} title={at('مراجعة نشر أسعار الأتوبيس')} confirmText={at('تأكيد النشر')} confirmDisabled={busy || !!reviewError} cancelDisabled={busy} error={reviewError} onCancel={() => setReview(null)} onConfirm={publish}
      message={<span className="block max-h-[50dvh] space-y-1 overflow-y-auto break-words">
        <span className="block">{at('هيتنشر {n} سطر. الباقي يفضل على التعريفة المطبوعة.',{n:review?.value.rows.length})}</span>
        {(review?.value.rows || []).map(row => <span key={row.key} className="block text-xs">{row.key}: {row.fare} — <bdi dir="ltr">{row.checkedAt}</bdi></span>)}
      </span>} />
  </div>
}
