import { useAdminDraftProtection } from './useAdminDraftProtection'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { SITE_FEATURE_IDS, SITE_LIMITS, siteTrainDraftIssues, stampSiteReview, validateSiteContentPublication } from '../utils/siteContent'
import { auth } from '../firebase'
import { useModal } from '../utils/useModal'
import { siteContentApi } from './siteContentApi'
import { versionPublishedAt } from './versionRowText'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import { dmy } from '../utils/dateFormat.js'

// Deployed protocol/rules preflight passed. Readiness, role and revision checks still gate every save.
const PUBLISH_ENABLED = true
const LABELS = { services: 'المصالح الحكومية', transit: 'المواصلات', worship: 'الصلاة والمصحف', family: 'بيتك وولادك', cards: 'بطاقات رفيق', products: 'دليل المنتجات', ai: 'مساعد رفيق' }
const COPY_FIELDS = { title: 'العنوان بالعربي', titleEn: 'العنوان بالإنجليزي', body: 'الوصف بالعربي', bodyEn: 'الوصف بالإنجليزي' }
const emptyFeature = { title: '', body: '', titleEn: '', bodyEn: '' }
const empty = { schemaVersion: 1, features: {}, trainNotes: {} }
function changes(before, after) {
  const result = []
  for (const id of SITE_FEATURE_IDS) if (JSON.stringify(before.features[id]) !== JSON.stringify(after.features[id])) result.push({ key: 'feature/' + id, title: LABELS[id], kind: 'feature', before: before.features[id], after: after.features[id] })
  for (const no of new Set([...Object.keys(before.trainNotes), ...Object.keys(after.trainNotes)])) if (JSON.stringify(before.trainNotes[no]) !== JSON.stringify(after.trainNotes[no])) result.push({ key: 'train/' + no, title: `ملاحظة قطار ${no}`, kind: 'train', before: before.trainNotes[no], after: after.trainNotes[no] })
  return result
}
function Value({ value, kind }) {
  if (!value) return <p className="text-xs">{kind === 'feature' ? 'بدون تعديل. النص الأصلي هو اللي بيظهر.' : 'بدون ملاحظة إضافية.'}</p>
  if (kind === 'feature') return <div className="space-y-2 text-xs leading-5">{Object.entries(COPY_FIELDS).map(([key, label]) => <p key={key}><b>{label}: </b><span dir={key.endsWith('En') ? 'ltr' : undefined}>{value[key] || 'النص الأصلي'}</span></p>)}</div>
  return <div className="space-y-2 text-xs leading-5"><p>{value.note}</p><p>تاريخ المراجعة: <bdi>{dmy(value.reviewedAt)}</bdi></p>{value.source ? <a href={value.source} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> : <p>المراجعة دي مش مسجلة بمصدر.</p>}</div>
}
function Review({ proposal, current, busy, ready, message, close, confirm }) {
  const ref = useModal(!!proposal, close)
  if (!proposal) return null
  const rows = changes(current, proposal.value)
  return createPortal(<div role="dialog" aria-modal="true" aria-labelledby="site-review-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div ref={ref} tabIndex={-1} className="flex max-h-[calc(100dvh-32px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-night-2">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b p-4"><div><h2 id="site-review-title" className="font-bold">مراجعة محتوى الموقع</h2><p className="mt-1 text-xs">{proposal.label} · {rows.length} تغيير. الحفظ والنسخة وسجل المراجعة بيتموا مع بعض.</p></div><Button className="shrink-0 whitespace-nowrap" aria-label="إغلاق مراجعة محتوى الموقع" disabled={busy} onClick={close}>إغلاق</Button></header>
      <div className="min-h-0 space-y-3 overflow-y-auto p-4">{message && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{message}</p>}{!rows.length && <p>مفيش تغيير عن النسخة الحالية.</p>}{rows.map(row => <section key={row.key} className="break-words rounded-xl border p-3"><h3 className="mb-2 text-sm font-bold">{row.title}</h3><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-slate-50 p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">قبل، التعديل المنشور</p><Value kind={row.kind} value={row.before}/></div><div className="rounded-lg bg-mint-wash p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">بعد</p><Value kind={row.kind} value={row.after}/></div></div></section>)}</div>
      <footer className="flex shrink-0 flex-wrap gap-2 border-t p-4"><Button disabled={busy} onClick={close}>إلغاء</Button><Button variant="primary" disabled={busy || !ready || !rows.length || !PUBLISH_ENABLED} onClick={confirm}>{busy ? 'جاري التحقق والحفظ...' : proposal.restoreVersion ? 'نشر نسخة مسترجعة' : 'تأكيد نشر المحتوى'}</Button>{!PUBLISH_ENABLED && <p className="w-full text-xs">النشر على الإنتاج لسه مقفول لحين التحقق من المسار المتوافق.</p>}</footer>
    </div>
  </div>, document.body)
}
export default function AdminSiteContent() {
  const [current, setCurrent] = useState(empty), [features, setFeatures] = useState({}), [notes, setNotes] = useState([])
  const [busy, setBusy] = useState(false), [loading, setLoading] = useState(false), [ready, setReady] = useState(false), [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState(''), [revision, setRevision] = useState(undefined), [version, setVersion] = useState('')
  const [history, setHistory] = useState([]), [historyError, setHistoryError] = useState(false), [proposal, setProposal] = useState(null)
  const mounted = useRef(true), epoch = useRef(0), lock = useRef(false)
  const [historyMore,setHistoryMore]=useState(false),[historyCursor,setHistoryCursor]=useState(null),[historyBusy,setHistoryBusy]=useState(false)
  const historyLock=useRef(false)
  const appendHistory=async()=>{
    if(historyLock.current||(!historyError&&(!historyMore||!historyCursor)))return
    historyLock.current=true;setHistoryBusy(true)
    const ticket=epoch.current,result=await siteContentApi('history',historyCursor?{after:historyCursor}:{})
    if(mounted.current&&ticket===epoch.current){
      if(result.ok){setHistory(old=>[...new Map([...old,...result.rows].map(row=>[row.id,row])).values()]);setHistoryCursor(result.cursor);setHistoryMore(result.more===true);setHistoryError(false)}else setHistoryError(true)
    }
    if(mounted.current)setHistoryBusy(false)
    historyLock.current=false
  }
  const load = async ({ preserveMessage = false } = {}) => {
    const ticket = ++epoch.current
    setLoading(true); setReady(false)
    const [head, versions] = await Promise.all([siteContentApi('read'), siteContentApi('history')])
    if (!mounted.current || ticket !== epoch.current) return
    if (head.ok) {
      setCurrent(head.value); setFeatures(head.value.features); setNotes(Object.entries(head.value.trainNotes).map(([no, row]) => ({ no, ...row })))
      setRevision(head.revision); setVersion(head.version); setReady(true); setDirty(false)
      if (!preserveMessage) setMessage('')
    } else setMessage(head.error || 'قراءة المحتوى ما اتأكدتش. الحفظ موقوف والمسودة لسه موجودة.')
    if (versions.ok) { setHistory(versions.rows); setHistoryCursor(versions.cursor||null);setHistoryMore(versions.more===true);setHistoryError(false) } else setHistoryError(true)
    setLoading(false)
  }
  useEffect(() => { mounted.current = true; load(); return () => { mounted.current = false; epoch.current++ } }, [])
  useAdminDraftProtection(dirty, busy)
  const abandon = () => !dirty || window.confirm('عندك مسودة لسه ما اتنشرتش. تسيبها وتكمل؟')
  const setField = (id, key, value) => { setDirty(true); setFeatures(old => ({ ...old, [id]: { ...emptyFeature, ...old[id], [key]: value } })) }
  const setNote = (index, patch) => { setDirty(true); setNotes(old => old.map((row, i) => i === index ? { ...row, ...patch } : row)) }
  const propose = (value, label, restoreVersion = '') => {
    const valid = validateSiteContentPublication(value)
    if (!valid) { setMessage('راجع النصوص وأرقام القطارات والتواريخ ومصدر HTTPS صالح. أي صف غير صالح بيوقف الحفظ بدل ما يتحذف.'); return }
    setMessage(''); setProposal({ value: valid, label, restoreVersion })
  }
  const reviewDraft = () => {
    if (siteTrainDraftIssues(notes).length || notes.length > SITE_LIMITS.trains) { setMessage('راجع أرقام القطارات: مفيش رقم مكرر أو ملاحظة بدون رقم. المصدر لازم يكون HTTPS صالح أو فاضي.'); return }
    const trainNotes = Object.fromEntries(notes.filter(row => row.no?.trim()).map(row => [row.no.trim(), { note: row.note, reviewedAt: row.reviewedAt, source: row.source || '' }]))
    // reviewedAt and the staff email come from the session, never typed. A body that states something about the
    // world still needs its own source, and the validator refuses the publication without one.
    propose(stampSiteReview({ schemaVersion: 1, features, trainNotes }, { email: auth.currentUser?.email || '' }), 'التغييرات الحالية')
  }
  const publish = async () => {
    if (lock.current || !ready || !proposal || !PUBLISH_ENABLED) return
    lock.current = true; setBusy(true)
    const result = await siteContentApi(proposal.restoreVersion ? 'restore' : 'save', { baseRevision: revision, ...(proposal.restoreVersion ? { version: proposal.restoreVersion } : { value: proposal.value }) })
    if (mounted.current) {
      if (result.ok) { setProposal(null); setMessage('اتنشرت نسخة جديدة مع سجل مراجعة محفوظ.'); await load({ preserveMessage: true }) }
      else { setMessage(result.error); if (result.status === 409) setReady(false) }
      setBusy(false)
    }
    lock.current = false
  }
  const preview = async row => {
    if (lock.current || !ready || !abandon()) return
    lock.current = true; setBusy(true)
    const result = await siteContentApi('preview', { version: row.id })
    if (mounted.current) { if (result.ok) propose(result.value, `استرجاع نسخة ${versionPublishedAt(row.publishedAt)}`, row.id); else setMessage(result.error); setBusy(false) }
    lock.current = false
  }
  return <fieldset disabled={busy || loading} className="min-w-0 space-y-4">
    <PageHeader title="محتوى الموقع وملاحظات القطارات" subtitle="نصوص عامة فقط، مش تعديل مواعيد ولا أسعار. مراجعة قبل الحفظ، ونسخة وسجل محفوظين مع كل نشر." actions={<Button disabled={busy || loading} onClick={() => { if (abandon()) load() }}>تحديث من السيرفر</Button>}/>
    {message && <p role="status" className="break-words rounded-xl bg-paper p-3 text-sm dark:bg-night">{message}</p>}
    {!ready && <p role="alert" className="text-xs text-amber-700">{loading ? 'جاري تحميل نسخة مؤكدة من السيرفر...' : 'الحفظ موقوف لحد قراءة نسخة مؤكدة ومتوافقة. أي محتوى قديم غير صالح محتاج مراجعة، مش هيتحذف تلقائيًا.'}</p>}
    {dirty && <p className="text-xs text-amber-700">فيه مسودة غير منشورة. الخروج من القسم ممكن يضيّعها.</p>}
    <Card title="بطاقات المميزات في الموقع" subtitle={`العنوان حتى${SITE_LIMITS.title} حرف والوصف حتى${SITE_LIMITS.body}. الحقل الفاضي بيرجع للنص الأصلي.`}><div className="grid gap-4">{SITE_FEATURE_IDS.map(id => <details key={id} data-feature={id} className="rounded-xl border border-line p-3 dark:border-night-line"><summary className="cursor-pointer text-sm font-bold">{LABELS[id]}</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{Object.entries(COPY_FIELDS).map(([key, label]) => <Field key={key} label={label}>{key.startsWith('title') ? <input dir={key.endsWith('En') ? 'ltr' : undefined} className={inputCls} maxLength={SITE_LIMITS.title} value={features[id]?.[key] || ''} disabled={busy} onChange={event => setField(id, key, event.target.value)}/> : <textarea dir={key.endsWith('En') ? 'ltr' : undefined} className={textareaCls} rows={3} maxLength={SITE_LIMITS.body} value={features[id]?.[key] || ''} disabled={busy} onChange={event => setField(id, key, event.target.value)}/>}</Field>)}</div></details>)}</div></Card>
    <Card title="ملاحظات على بطاقات القطارات" subtitle="ملاحظة وتاريخ مراجعة ومصدر اختياري. مسح الملاحظة من المسودة محتاج مراجعة ونشر قبل ما يأثر على التطبيق."><div className="grid gap-3">{notes.map((row, index) => <div key={index} data-note-index={index} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-3"><Field label="رقم القطار"><input dir="ltr" className={inputCls} maxLength={8} value={row.no} disabled={busy} onChange={event => setNote(index, { no: event.target.value })}/></Field><Field label="الملاحظة"><textarea className={textareaCls} rows={2} maxLength={SITE_LIMITS.note} value={row.note || ''} disabled={busy} onChange={event => setNote(index, { note: event.target.value })}/></Field><Field label="تاريخ المراجعة"><DateInput  className={inputCls} value={row.reviewedAt || ''} disabled={busy} onChange={event => setNote(index, { reviewedAt: event.target.value })}/></Field><div className="grid gap-2 sm:col-span-3 sm:grid-cols-[1fr_auto]"><Field label="رابط المصدر (HTTPS)"><input dir="ltr" className={inputCls} value={row.source || ''} disabled={busy} onChange={event => setNote(index, { source: event.target.value })}/></Field><Button disabled={busy} onClick={() => { setDirty(true); setNotes(old => old.filter((_, i) => i !== index)) }}>مسح من المسودة</Button></div></div>)}<div><Button disabled={busy || notes.length >= SITE_LIMITS.trains} onClick={() => { setDirty(true); setNotes(old => [...old, { no: '', note: '', reviewedAt: '', source: '' }]) }}>إضافة ملاحظة قطار</Button></div></div></Card>
    <div><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={reviewDraft}>مراجعة المحتوى قبل النشر</Button>{!PUBLISH_ENABLED && <p role="status" className="mt-2 text-xs">النشر على الإنتاج مقفول لحد التحقق من مسار الخادم والقواعد والواجهة مع بعض.</p>}</div>
    <Card title="نسخ محتوى الموقع المحفوظة" subtitle="20 نسخة في الدفعة، حمّل الأقدم للتاريخ. المعاينة لوحدها مش بتنشر حاجة.">{historyError && <p role="alert" className="mb-2 text-xs">سجل النسخ مش متاح حاليًا. آخر قائمة محمّلة مش دليل على عدم وجود نسخ أحدث.</p>}{!historyError && !history.length && <p className="text-xs">مفيش نسخ محفوظة في القراءة المؤكدة.</p>}{history.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs"><span><bdi>{versionPublishedAt(row.publishedAt)}</bdi> · {row.itemCount} تعديل {row.source === 'baseline' ? '· نقطة البداية' : ''} {row.id === version ? '· الحالية' : ''}</span><Button data-site-version={row.id} disabled={busy || !ready || historyError || row.id === version} onClick={() => preview(row)}>معاينة النسخة</Button></div>)}{(historyMore||historyError)&&<Button disabled={busy||historyBusy} onClick={appendHistory}>{historyBusy?'جاري تحميل النسخ…':historyError?'إعادة محاولة سجل النسخ':'تحميل 20 نسخة أقدم'}</Button>}</Card>
    <Review proposal={proposal} current={current} busy={busy} ready={ready} message={message} close={() => { if (!busy) setProposal(null) }} confirm={publish}/>
  </fieldset>
}
