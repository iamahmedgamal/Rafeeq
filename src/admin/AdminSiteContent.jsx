import { useAdminDraftProtection } from './useAdminDraftProtection'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { SITE_FEATURE_IDS, SITE_LIMITS, arabicInEnglishField, siteTrainDraftIssues, stampSiteReview, validateSiteContentPublication } from '../utils/siteContent'
import { auth } from '../firebase'
import { useModal } from '../utils/useModal'
import { siteContentApi } from './siteContentApi'
import { versionPublishedAt } from './versionRowText'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import { arDate } from '../utils/dateFormat.js'
import { adminDir, adminText } from './adminI18n.js'

// Deployed protocol/rules preflight passed. Readiness, role and revision checks still gate every save.
const PUBLISH_ENABLED = true
const LABELS = { services: 'المصالح الحكومية', transit: 'المواصلات', worship: 'الصلاة والمصحف', cards: 'بطاقات رفيق', products: 'دليل المنتجات', ai: 'مساعد رفيق' }
const COPY_FIELDS = { title: 'العنوان بالعربي', titleEn: 'العنوان بالإنجليزي', body: 'الوصف بالعربي', bodyEn: 'الوصف بالإنجليزي' }
const emptyFeature = { title: '', body: '', titleEn: '', bodyEn: '' }
const empty = { schemaVersion: 1, features: {}, trainNotes: {} }
function changes(before, after) {
  const result = []
  for (const id of SITE_FEATURE_IDS) if (JSON.stringify(before.features[id]) !== JSON.stringify(after.features[id])) result.push({ key: 'feature/' + id, title: LABELS[id], kind: 'feature', before: before.features[id], after: after.features[id] })
  for (const no of new Set([...Object.keys(before.trainNotes), ...Object.keys(after.trainNotes)])) if (JSON.stringify(before.trainNotes[no]) !== JSON.stringify(after.trainNotes[no])) result.push({ key: 'train/' + no, title: `ملاحظة قطار ${no}`, kind: 'train', before: before.trainNotes[no], after: after.trainNotes[no] })
  return result
}
function Value({ value, kind, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  if (!value) return <p className="text-xs">{kind === 'feature' ? at('بدون تعديل. النص الأصلي هو اللي بيظهر.') : at('بدون ملاحظة إضافية.')}</p>
  if (kind === 'feature') return <div className="space-y-2 text-xs leading-5">{Object.entries(COPY_FIELDS).map(([key, label]) => <p key={key}><b>{at(label)}: </b><span dir={key.endsWith('En') ? 'ltr' : undefined}>{value[key] || at('النص الأصلي')}</span></p>)}</div>
  return <div className="space-y-2 text-xs leading-5"><p>{value.note}</p><p>{at('تاريخ المراجعة:')} <bdi>{arDate(value.reviewedAt, lang)}</bdi></p>{value.source ? <a href={value.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline">{at('المصدر')}</a> : <p>{at('المراجعة دي مش مسجلة بمصدر.')}</p>}</div>
}
function Review({ proposal, current, busy, ready, message, close, confirm, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const ref = useModal(!!proposal, close)
  if (!proposal) return null
  const rows = changes(current, proposal.value).map(row=>({...row,title:row.kind==='train'?at('ملاحظة قطار {no}',{no:row.key.slice(6)}):at(row.title)}))
  return createPortal(<div role="dialog" aria-modal="true" aria-labelledby="site-review-title" dir={adminDir(lang)} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div ref={ref} tabIndex={-1} className="flex max-h-[calc(100dvh-32px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-night-2">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b p-4"><div><h2 id="site-review-title" className="font-bold">{at(at('مراجعة محتوى الموقع'))}</h2><p className="mt-1 text-xs">{at(proposal.label)} · {at('{n} تغيير. الحفظ والنسخة وسجل المراجعة بيتموا مع بعض.',{n:rows.length})}</p></div><Button className="shrink-0 whitespace-nowrap" aria-label={at(at('إغلاق مراجعة محتوى الموقع'))} disabled={busy} onClick={close}>{at(at('إغلاق'))}</Button></header>
      <div className="min-h-0 space-y-3 overflow-y-auto p-4">{message && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{message}</p>}{!rows.length && <p>{at(at('مفيش تغيير عن النسخة الحالية.'))}</p>}{rows.map(row => <section key={row.key} className="break-words rounded-xl border p-3"><h3 className="mb-2 text-sm font-bold">{row.title}</h3><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-slate-50 p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">{at(at('قبل، التعديل المنشور'))}</p><Value kind={row.kind} value={row.before} lang={lang}/></div><div className="rounded-lg bg-mint-wash p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">{at(at('بعد'))}</p><Value kind={row.kind} value={row.after} lang={lang}/></div></div></section>)}</div>
      <footer className="flex shrink-0 flex-wrap gap-2 border-t p-4"><Button disabled={busy} onClick={close}>{at(at('إلغاء'))}</Button><Button variant="primary" disabled={busy || !ready || !rows.length || !PUBLISH_ENABLED} onClick={confirm}>{busy ? at('جاري التحقق والحفظ...') : proposal.restoreVersion ? at('نشر نسخة مسترجعة') : at('تأكيد نشر المحتوى')}</Button>{!PUBLISH_ENABLED && <p className="w-full text-xs">{at(at('النشر على الإنتاج لسه مقفول لحين التحقق من المسار المتوافق.'))}</p>}</footer>
    </div>
  </div>, document.body)
}
export default function AdminSiteContent({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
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
    } else setMessage(head.error || at('قراءة المحتوى ما اتأكدتش. الحفظ موقوف والمسودة لسه موجودة.'))
    if (versions.ok) { setHistory(versions.rows); setHistoryCursor(versions.cursor||null);setHistoryMore(versions.more===true);setHistoryError(false) } else setHistoryError(true)
    setLoading(false)
  }
  useEffect(() => { mounted.current = true; load(); return () => { mounted.current = false; epoch.current++ } }, [])
  useAdminDraftProtection(dirty, busy)
  const abandon = () => !dirty || window.confirm(at('عندك مسودة لسه ما اتنشرتش. تسيبها وتكمل؟'))
  const setField = (id, key, value) => { setDirty(true); setFeatures(old => ({ ...old, [id]: { ...emptyFeature, ...old[id], [key]: value } })) }
  const setNote = (index, patch) => { setDirty(true); setNotes(old => old.map((row, i) => i === index ? { ...row, ...patch } : row)) }
  const propose = (value, label, restoreVersion = '') => {
    // A refusal the operator can act on, not a silent drop: an English box holding Arabic is named field by field
    // before the validator runs, because the validator's message is general and would leave them guessing.
    const badEnglish = Object.entries(value?.features || {}).flatMap(([id, row]) => {
      const field = arabicInEnglishField(row)
      return field ? [at(LABELS[id] || id) + ' · ' + at(COPY_FIELDS[field])] : []
    })
    if (badEnglish.length) { setMessage(at('الحقول الإنجليزية لازم تكون بالإنجليزي. شيل العربي من: {list}', { list: badEnglish.join(' · ') })); return }
    const valid = validateSiteContentPublication(value)
    if (!valid) { setMessage(at('راجع النصوص وأرقام القطارات والتواريخ ومصدر HTTPS صالح. أي صف غير صالح بيوقف الحفظ بدل ما يتحذف.')); return }
    setMessage(''); setProposal({ value: valid, label, restoreVersion })
  }
  const reviewDraft = () => {
    if (siteTrainDraftIssues(notes).length || notes.length > SITE_LIMITS.trains) { setMessage(at('راجع أرقام القطارات: مفيش رقم مكرر أو ملاحظة بدون رقم. المصدر لازم يكون HTTPS صالح أو فاضي.')); return }
    const trainNotes = Object.fromEntries(notes.filter(row => row.no?.trim()).map(row => [row.no.trim(), { note: row.note, reviewedAt: row.reviewedAt, source: row.source || '' }]))
    // reviewedAt and the staff email come from the session, never typed. A body that states something about the
    // world still needs its own source, and the validator refuses the publication without one.
    propose(stampSiteReview({ schemaVersion: 1, features, trainNotes }, { email: auth.currentUser?.email || '' }), at('التغييرات الحالية'))
  }
  const publish = async () => {
    if (lock.current || !ready || !proposal || !PUBLISH_ENABLED) return
    lock.current = true; setBusy(true)
    const result = await siteContentApi(proposal.restoreVersion ? 'restore' : 'save', { baseRevision: revision, ...(proposal.restoreVersion ? { version: proposal.restoreVersion } : { value: proposal.value }) })
    if (mounted.current) {
      if (result.ok) { setProposal(null); setMessage(at('اتنشرت نسخة جديدة مع سجل مراجعة محفوظ.')); await load({ preserveMessage: true }) }
      else { setMessage(result.error); if (result.status === 409) setReady(false) }
      setBusy(false)
    }
    lock.current = false
  }
  const preview = async row => {
    if (lock.current || !ready || !abandon()) return
    lock.current = true; setBusy(true)
    const result = await siteContentApi('preview', { version: row.id })
    if (mounted.current) { if (result.ok) propose(result.value, at('استرجاع نسخة {when}',{when:versionPublishedAt(row.publishedAt,lang)}), row.id); else setMessage(result.error); setBusy(false) }
    lock.current = false
  }
  return <fieldset dir={adminDir(lang)} disabled={busy || loading} className="min-w-0 space-y-4">
    <PageHeader title={at('محتوى الموقع')} subtitle={at('نصوص الموقع وملاحظات القطارات. نصوص عامة فقط، مش تعديل مواعيد ولا أسعار. مراجعة قبل الحفظ، ونسخة وسجل محفوظين مع كل نشر.')} actions={<Button disabled={busy || loading} onClick={() => { if (abandon()) load() }}>{at(at('تحديث من السيرفر'))}</Button>}/>
    {message && <p role="status" className="break-words rounded-xl bg-paper p-3 text-sm dark:bg-night">{message}</p>}
    {!ready && <p role="alert" className="text-xs text-amber-700">{loading ? at('جاري تحميل نسخة مؤكدة من السيرفر...') : at('الحفظ موقوف لحد قراءة نسخة مؤكدة ومتوافقة. أي محتوى قديم غير صالح محتاج مراجعة، مش هيتحذف تلقائيًا.')}</p>}
    {dirty && <p className="text-xs text-amber-700">{at(at('فيه مسودة غير منشورة. الخروج من القسم ممكن يضيّعها.'))}</p>}
    <Card title={at('بطاقات المميزات في الموقع')} subtitle={at('العنوان حتى {title} حرف والوصف حتى {body}. الحقل الفاضي بيرجع للنص الأصلي.',{title:SITE_LIMITS.title,body:SITE_LIMITS.body})}><div className="grid gap-4">{SITE_FEATURE_IDS.map(id => <details key={id} data-feature={id} className="rounded-xl border border-line p-3 dark:border-night-line"><summary className="cursor-pointer text-sm font-bold">{at(LABELS[id])}</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{Object.entries(COPY_FIELDS).map(([key, label]) => <Field key={key} label={at(label)}>{key.startsWith('title') ? <input dir={key.endsWith('En') ? 'ltr' : undefined} className={inputCls} maxLength={SITE_LIMITS.title} value={features[id]?.[key] || ''} disabled={busy} onChange={event => setField(id, key, event.target.value)}/> : <textarea dir={key.endsWith('En') ? 'ltr' : undefined} className={textareaCls} rows={3} maxLength={SITE_LIMITS.body} value={features[id]?.[key] || ''} disabled={busy} onChange={event => setField(id, key, event.target.value)}/>}</Field>)}</div></details>)}</div></Card>
    <Card title={at('ملاحظات على بطاقات القطارات')} subtitle={at('ملاحظة وتاريخ مراجعة ومصدر اختياري. مسح الملاحظة من المسودة محتاج مراجعة ونشر قبل ما يأثر على التطبيق.')}><div className="grid gap-3">{notes.map((row, index) => <div key={index} data-note-index={index} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-3"><Field label={at('رقم القطار')}><input dir="ltr" className={inputCls} maxLength={8} value={row.no} disabled={busy} onChange={event => setNote(index, { no: event.target.value })}/></Field><Field label={at('الملاحظة')}><textarea className={textareaCls} rows={2} maxLength={SITE_LIMITS.note} value={row.note || ''} disabled={busy} onChange={event => setNote(index, { note: event.target.value })}/></Field><Field label={at('تاريخ المراجعة')}><DateInput lang={lang}  className={inputCls} value={row.reviewedAt || ''} disabled={busy} onChange={event => setNote(index, { reviewedAt: event.target.value })}/></Field><div className="grid gap-2 sm:col-span-3 sm:grid-cols-[1fr_auto]"><Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={row.source || ''} disabled={busy} onChange={event => setNote(index, { source: event.target.value })}/></Field><Button disabled={busy} onClick={() => { setDirty(true); setNotes(old => old.filter((_, i) => i !== index)) }}>{at(at('مسح من المسودة'))}</Button></div></div>)}<div><Button disabled={busy || notes.length >= SITE_LIMITS.trains} onClick={() => { setDirty(true); setNotes(old => [...old, { no: '', note: '', reviewedAt: '', source: '' }]) }}>{at(at('إضافة ملاحظة قطار'))}</Button></div></div></Card>
    <div><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={reviewDraft}>{at(at('مراجعة المحتوى قبل النشر'))}</Button>{!PUBLISH_ENABLED && <p role="status" className="mt-2 text-xs">{at(at('النشر على الإنتاج مقفول لحد التحقق من مسار الخادم والقواعد والواجهة مع بعض.'))}</p>}</div>
    <Card title={at('نسخ محتوى الموقع المحفوظة')} subtitle={at('20 نسخة في الدفعة، حمّل الأقدم للتاريخ. المعاينة لوحدها مش بتنشر حاجة.')}>{historyError && <p role="alert" className="mb-2 text-xs">{at(at('سجل النسخ مش متاح حاليًا. آخر قائمة محمّلة مش دليل على عدم وجود نسخ أحدث.'))}</p>}{!historyError && !history.length && <p className="text-xs">{at(at('مفيش نسخ محفوظة في القراءة المؤكدة.'))}</p>}{history.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs"><span><bdi>{versionPublishedAt(row.publishedAt,lang)}</bdi> · {at('{n} تعديل',{n:row.itemCount})} {row.source === 'baseline' ? at('· نقطة البداية') : ''} {row.id === version ? at('· الحالية') : ''}</span><Button data-site-version={row.id} disabled={busy || !ready || historyError || row.id === version} onClick={() => preview(row)}>{at(at('معاينة النسخة'))}</Button></div>)}{(historyMore||historyError)&&<Button disabled={busy||historyBusy} onClick={appendHistory}>{historyBusy?at('جاري تحميل النسخ…'):historyError?at('إعادة محاولة سجل النسخ'):at('تحميل 20 نسخة أقدم')}</Button>}</Card>
    <Review proposal={proposal} current={current} busy={busy} ready={ready} message={message} close={() => { if (!busy) setProposal(null) }} confirm={publish} lang={lang}/>
  </fieldset>
}
