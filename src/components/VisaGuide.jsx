import {travelOverviewFor,mergeTravelCenters,visaContactFor} from '../utils/travelContent'
import {VISA_COST_STATES} from '../utils/visaPractical'
import { useEffect, useState } from 'react'
import { mergeVisaDocumentOverrides, visaChecklistRevision } from '../utils/visaDocumentOverrides'
import { Check, ExternalLink, FileText } from 'lucide-react'
import { VISA_GUIDES as BUILTIN_VISA_GUIDES } from '../data/visaGuides'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent, mergeVisaCreations, visaNoteFor, visaProcedureFor, visaEligibilityFor, visaPracticalFor } from '../utils/appContent'
import { arDate } from '../utils/dateFormat.js'
import { telHref } from '../utils/telHref'
import { trEn } from '../utils/i18nContent'
import { visaAvailabilityFor } from '../utils/visaAvailability'

// The country's own visa portal, by the id of the source that is that portal. The line under the type
// selector uses it to send a reader to the full list of visa types; a wrong id here only falls back.
const PORTAL_SOURCE = { sa: 'visitsaudi', ae: 'uae-need-visa', tr: 'evisa', jo: 'mota-visa', qa: 'hayya', om: 'rop-wizard', bh: 'evisa-home', schengen: 'eu-apply', uk: 'uk-overview', us: 'us-visitor', libya: 's3', sudan: 's1', malaysia: 's1', canada: 's1', australia: 's5', kuwait: 's1', lebanon: 's1', iraq: 's1' }
const AVAIL = lang => ({ online: trEn('أونلاين', lang), center: trEn('حضوري', lang), third: trEn('عن طريق جهة تانية', lang), 'on-arrival': trEn('تأشيرة عند الوصول', lang), 'none-required': trEn('بدون تقديم مسبق', lang) })
const KIND = lang => ({ official: trEn('رسمي', lang), 'official-listing': trEn('قائمة على منصة رسمية', lang), 'authorized-agent': trEn('وكيل معتمد', lang), news: trEn('خبر منشور، مش مصدر رسمي', lang), secondary: trEn('مصدر غير رسمي، تقدير', lang) })

function Srcs() { return null }

function Block({ title, children }) {
  return <section className="space-y-1"><h5 className="text-xs font-bold text-slate-700 dark:text-slate-200">{title}</h5>{children}</section>
}

const travelFields=lang=>({name:trEn('الاسم', lang),city:trEn('المدينة', lang),address:trEn('العنوان', lang),addressNote:trEn('تنبيه العنوان', lang),phone:trEn('الهاتف', lang),email:trEn('البريد', lang),days:trEn('الأيام', lang),appointmentHours:trEn('فترات المواعيد', lang),note:trEn('ملاحظة التواصل', lang)})
function ReferenceSource({item,fields,testId,lang='ar'}){
 return <span data-testid={testId} className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('مصدر تعديل', lang)} {fields}: <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('المصدر', lang)}</a> {trEn('· آخر مراجعة', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(item.sourceDate)}</bdi>{trEn('. باقي الحقول مش مراجعة جديدة، ومش تأكيد اعتماد أو توفر موعد.', lang)}</span>
}
// A block the official page we read did not publish: the data says so explicitly, an empty array alone never does.
function notPublishedLine(t, g, lang) {
  const miss = Array.isArray(t.notPublished) ? t.notPublished : []
  if (!miss.length) return null
  const steps = miss.includes('steps'), docs = miss.includes('documents')
  const what = steps && docs
    ? trEn('الخطوات والأوراق المطلوبة مش مكتوبين في الصفحة الرسمية اللي قريناها.', lang)
    : steps
      ? trEn('الخطوات مش مكتوبة في الصفحة الرسمية اللي قريناها.', lang)
      : trEn('الأوراق المطلوبة مش مكتوبة في الصفحة الرسمية اللي قريناها.', lang)
  const tail = docs && !steps ? trEn('واسأل الجهة قبل ما تقدم.', lang) : trEn('واسأل الجهة قبل ما تبدأ.', lang)
  const official = (g.sources || []).find(s => s.kind === 'official')
  const host = (() => { try { return new URL(official.url).hostname.replace(/^www\./, '') } catch { return '' } })()
  return { what, tail, host, url: official && official.url }
}

export default function VisaGuide({ initialCountry = '', lang = 'ar' }) {
  const en = lang === 'en'
  const appContent = usePublishedConfig('appContent', normalizeAppContent)
  const [ci, setCi] = useState('')
  useEffect(() => { if (initialCountry && BUILTIN_VISA_GUIDES.some(x => x.id === initialCountry)) setCi(initialCountry) }, [initialCountry])
  const [ti, setTi] = useState('')
  const [preparationMarks, setPreparationMarks] = useState({revision:'',marks:{}})
  const VISA_GUIDES=mergeVisaCreations(BUILTIN_VISA_GUIDES,appContent?.items)
  const g = VISA_GUIDES.find(x=>x.id===ci) || VISA_GUIDES[0]
  const t = g.types.find(x=>x.id===ti) || g.types[0]
  const selectionRemoved=!!ci&&!VISA_GUIDES.some(x=>x.id===ci)||!!ti&&!g.types.some(x=>x.id===ti)
  const procedure = visaProcedureFor(appContent?.items, g.id, t.id)
  const overview=travelOverviewFor(appContent?.items,g.id)
  const contactOverride=visaContactFor(appContent?.items,g.id,t.id)
  const contact=t.contact?{...t.contact,...contactOverride?.patch}:null
  const medicalCenters=mergeTravelCenters(g.medicalCenters,appContent?.items,g.id)
  const visaCenters=mergeTravelCenters(g.visaCenters,appContent?.items,g.id)
  const practical=visaPracticalFor(appContent?.items,g.id,t.id)
  // A section with no rows is dropped instead of printing a heading with nothing under it.
  const stepRows = procedure?.patch.steps ? procedure.patch.steps.map(text=>({text,src:[]})) : (t.steps || [])
  const whereRows = procedure?.patch.where ? procedure.patch.where.map(text=>({text,src:[]})) : (t.where || [])
  const costRows = practical?.patch.costs || t.costs || []
  const eligibility = visaEligibilityFor(appContent?.items, g.id, t.id)
  const prep = mergeVisaDocumentOverrides(g.id, t, appContent?.items)
  const documentRevision = visaChecklistRevision(prep,t,g.sources)
  useEffect(()=>{setPreparationMarks(current=>current.revision===documentRevision?current:{revision:documentRevision,marks:{}})},[documentRevision])
  const prepared=preparationMarks.revision===documentRevision?preparationMarks.marks:{}
  const setPrepared=update=>setPreparationMarks(current=>({revision:documentRevision,marks:typeof update==='function'?update(current.revision===documentRevision?current.marks:{}):update}))
  const byId = Object.fromEntries(g.sources.map(s => [s.id, s]))
  // Each country's own visa portal, named by the id of one of its sources. A country we have not
  // named here falls back to its first official source, so the line never points at nothing.
  const portal = g.sources.find(s => s.id === PORTAL_SOURCE[g.id]) || g.sources.find(s => s.kind === 'official')
  return (
    <div className="space-y-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2" data-testid="visa-guide">
      <div className="space-y-1"><h3 className="text-base font-extrabold">{trEn('تأشيرتك والأوراق المطلوبة', lang)}</h3><p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('1. اختار الدولة والغرض. 2. راجع القائمة. 3. جهّز الأوراق واتأكد من جهة التقديم.', lang)}</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold"><span>{trEn('1 · الدولة', lang)}</span><select aria-label={trEn('دولة التأشيرة', lang)} value={g.id} onChange={event=>{setCi(event.target.value);setTi('');setPrepared({})}} className="min-h-12 w-full min-w-0 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">{VISA_GUIDES.map(x=><option key={x.id} value={x.id}>{x.country}</option>)}</select></label>
        <label className="space-y-1 text-xs font-bold"><span>{trEn('2 · نوع التأشيرة', lang)}</span><select aria-label={trEn('نوع التأشيرة', lang)} value={t.id} onChange={event=>{setTi(event.target.value);setPrepared({})}} className="min-h-12 w-full min-w-0 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">{g.types.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      </div>
      <p data-testid="visa-coverage-limit" className="rounded-xl border border-line px-3 py-2 text-xs leading-6 dark:border-night-line">{trEn('إحنا بنغطي الأنواع اللي في القايمة دي بس. فيه أنواع تانية للدولة دي زي تأشيرة الطالب أو تصريح العمل مش مغطاة عندنا، فشوف كل الأنواع على البوابة الرسمية', lang)}{portal ? <>: <a href={portal.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline dark:text-mint">{portal.name}</a></> : null}</p>
      {selectionRemoved&&<p role="status" className="rounded-xl border border-amber-300 p-3 text-xs leading-6">{trEn('الدولة أو النوع اللي اخترته لم يعد متاحًا في النسخة الجديدة. المعروض الآن موضح في الاختيارات والعنوان؛ اختار من جديد قبل تجهيز الأوراق.', lang)}</p>}
      {t.creationSource&&<p data-testid="visa-created-source" className="rounded-xl border border-amber-300 p-3 text-xs leading-6">{trEn('حالة أضافها فريق رفيق، ليست تأكيد أهلية أو قبول أو اكتمال أوراق. الرسوم والفحص الطبي غير مؤكدة.', lang)} <a href={t.creationSource.url} target="_blank" rel="noreferrer" className="font-bold underline">{trEn('مصدر الحالة', lang)}</a> {trEn('· آخر مراجعة', lang)} <bdi dir="auto">{arDate(t.creationSource.date)}</bdi></p>}
      {(() => {
        const channels = visaAvailabilityFor(g.id, t.id)
        if (!channels.length) return null
        const officialUrl = (t.where || []).flatMap(w => w.src || []).map(id => byId[id]?.url).find(Boolean)
        return <div data-testid="visa-availability" className="flex flex-wrap items-center gap-2">
          {channels.map(channel => <span key={channel} className="inline-flex min-h-9 items-center rounded-full bg-brand/10 px-3 text-xs font-bold text-brand-ink dark:text-mint">{AVAIL(lang)[channel] || channel}</span>)}
          {officialUrl && <a data-testid="visa-availability-source" href={officialUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand underline dark:text-mint">{trEn('الجهة الرسمية', lang)}<ExternalLink size={12}/></a>}
        </div>
      })()}
      <p data-testid="visa-selected-type" className="rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold leading-6 text-brand-ink dark:text-mint">{g.country} · {t.name}</p>
      {(() => { const m = notPublishedLine(t, g, lang); return m ? <p data-testid="visa-not-published" className="rounded-xl border border-line px-3 py-2 text-xs leading-6 dark:border-night-line">{m.what} {m.host ? <>{trEn('راجع المصدر الرسمي', lang)} <a href={m.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline dark:text-mint">(<bdi dir="ltr">{m.host}</bdi>)</a> {m.tail}</> : <>{trEn('راجع المصادر تحت', lang)} {m.tail}</>}</p> : null })()}

      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{trEn('الأرقام والشروط بتتغير. راجع السفارة أو البوابة الرسمية قبل ما تقدّم.', lang)}</p>
      <div className="space-y-3 rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night">
        <details className="rounded-xl border border-line p-3 dark:border-night-line"><summary className="cursor-pointer text-xs font-bold">{trEn('قبل تجهيز الأوراق · مين يقدر يقدّم؟', lang)}</summary><p className="pt-2">{eligibility?.patch.eligibility || t.eligibility.text}{eligibility?.patch.eligibility ? <a data-testid="visa-eligibility-source" href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">{trEn('مصدر تعديل الأهلية ·', lang)} <bdi dir="auto">{arDate(eligibility.sourceDate)}</bdi></a> : <Srcs ids={t.eligibility.src} byId={byId} />}</p></details>
        {!!prep.guidance.length&&<section className="space-y-2 rounded-xl border border-amber-200 p-3 dark:border-amber-900"><h4 className="text-xs font-bold">{trEn('شروط وتنبيهات، مش أوراق تتحط عليها علامة تجهيز', lang)}</h4>{prep.guidance.map(d=><p key={d.id} className="text-xs leading-6">{d.text}{d.contentSource ? <a href={d.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر تعديل البند ·', lang)} <bdi dir="auto">{arDate(d.contentSource.date)}</bdi></a> : <Srcs ids={d.src} byId={byId}/>}</p>)}</section>}
        <section aria-label={trEn('قائمة تجهيز أوراق التأشيرة', lang)} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-extrabold"><FileText size={17}/>{trEn('قائمة تجهيز الأوراق', lang)}</h4><span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand-ink dark:text-mint"><bdi dir="ltr">{Object.values(prepared).filter(Boolean).length} / {prep.documents.length}</bdi> {trEn('اتجهز', lang)}</span></div>
          <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="cursor-pointer">{trEn('عن علامة التجهيز', lang)}</summary><p>{trEn('علامة التجهيز للمراجعة هنا بس، مش حفظ مستندات ولا تأكيد قبولها. الاختيارات بتتصفّر عند تغيير الدولة أو النوع أو الأوراق أو مصادرها وجهة استخراجها، أو مغادرة الصفحة.', lang)}</p></details>
          {!prep.documents.length&&<p className="rounded-xl bg-white p-3 text-xs dark:bg-night-2">{trEn('مفيش قائمة أوراق موثّقة نقدر نعمل لها متابعة هنا. راجع التنبيهات وجهة التقديم، مش معناها إن التأشيرة من غير أوراق.', lang)}</p>}
          <ol className="space-y-2">{prep.documents.map(d=><li key={d.id} className="space-y-2 rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2"><label className="flex min-h-11 cursor-pointer items-start gap-3"><input type="checkbox" checked={!!prepared[d.id]} onChange={event=>setPrepared(current=>({...current,[d.id]:event.target.checked}))} className="mt-1 h-5 w-5 shrink-0 accent-emerald-700"/><span className="min-w-0 text-xs font-bold leading-6">{d.text}{!d.contentSource&&!!d.src?.length&&<Srcs ids={d.src} byId={byId}/>}</span>{prepared[d.id]&&<Check size={16} className="mt-1 shrink-0 text-brand"/>}</label>{d.contentSource&&<p className="text-xs leading-5 text-slate-500 dark:text-slate-400"><a data-testid="visa-document-source" href={d.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر تعديل البند ·', lang)} <bdi dir="auto">{arDate(d.contentSource.date)}</bdi></a></p>}{d.issuer?.text&&<p className="border-t border-line pt-2 text-xs leading-5 text-slate-600 dark:border-night-line dark:text-slate-300"><b>{trEn('تجهّزه منين؟', lang)}</b> {d.issuer.text}</p>}{d.issuer&&<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"><a href={d.issuer.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand underline dark:text-mint">{trEn('جهة استخراج الورقة', lang)}<ExternalLink size={13}/></a>{d.issuer.directoryUrl&&<a href={d.issuer.directoryUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">{trEn('دليل الفروع الرسمي', lang)}</a>}<span className="text-slate-500">{trEn('اتقرا', lang)} <bdi dir="auto">{arDate(d.issuer.readAt)}</bdi></span></div>}</li>)}</ol>
        </section>
        {procedure&&<p data-testid="visa-procedure-source" className="rounded-xl border border-line bg-white p-3 text-xs leading-6 dark:border-night-line dark:bg-night-2">{trEn('تعديل منشور على', lang)} {Object.keys(procedure.patch).map(key=>key==='steps'?trEn('الخطوات', lang):trEn('جهة التقديم', lang)).join(' و')} فقط. <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر التعديل', lang)}</a> {trEn('· آخر مراجعة', lang)} <bdi dir="auto">{arDate(procedure.sourceDate)}</bdi>{trEn('. باقي المصادر والتواريخ تخص النص الأصلي، ومش تأكيد جديد للشروط أو الأوراق أو الرسوم.', lang)}</p>}
        {!!stepRows.length && <Block title={trEn('الخطوات', lang)}><ol className="list-decimal ps-5">{stepRows.map((d, i) => <li key={i}>{d.text}{procedure?.patch.steps ? <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">{trEn('مصدر التعديل', lang)}</a> : <Srcs ids={d.src} byId={byId} />}</li>)}</ol></Block>}
        {!!whereRows.length && <Block title={trEn('تقدّم فين', lang)}><ul className="list-disc ps-5">{whereRows.map((d, i) => <li key={i}>{d.text}{procedure?.patch.where ? <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">{trEn('مصدر التعديل', lang)}</a> : <Srcs ids={d.src} byId={byId} />}</li>)}</ul></Block>}
        {contact && <Block title={trEn('بيانات البعثة في القاهرة', lang)}>
          <p>{contact.address}</p>
          {telHref(contact.phone)&&<p>{trEn('التليفون:', lang)} <a href={telHref(contact.phone)} className="font-bold text-brand underline"><bdi dir="ltr">{contact.phone}</bdi></a></p>}
          <p>{trEn('البريد:', lang)} <a href={'mailto:'+contact.email} className="break-all font-bold text-brand underline"><bdi dir="ltr">{contact.email}</bdi></a></p>
          <p>{contact.days} · {contact.appointmentHours.map((hours,i)=><span key={hours}>{i>0&&' · '}<bdi dir="ltr" className="whitespace-nowrap">{hours}</bdi></span>)}</p>
          <p>{contact.note}{!contactOverride?.patch.note&&<Srcs ids={contact.src} byId={byId}/>}</p>{contactOverride&&<ReferenceSource lang={lang} testId="visa-contact-source" item={contactOverride} fields={Object.keys(contactOverride.patch).map(k=>travelFields(lang)[k]||k).join(en?', ':'، ')}/>}
        </Block>}
        {!!costRows.length && <Block title={trEn('التكلفة', lang)}>{costRows.map((c, i) => <div key={i}><b>{c.label}:</b> {c.unknown||c.state==='unknown'?(c.amount&&c.amount!=='غير متاح'?c.amount:trEn('الرسوم مش مؤكدة عندنا؛ اتأكد من الجهة الرسمية قبل الدفع.', lang)):c.amount}{c.state&&c.state!=='unknown'&&<span className="ms-1 text-amber-800 dark:text-amber-200"> · {VISA_COST_STATES[c.state]}</span>}{c.kind ? ' (' + ({ base: trEn('رسم أساسي، مش الإجمالي', lang), appointment: trEn('رسم موعد، مش تكلفة الفحص', lang), extra: trEn('رسم إضافي', lang), total: practical?.patch.costs?trEn('إجمالي مذكور بالمصدر، مش محسوب', lang):trEn('الإجمالي', lang), other:trEn('أخرى', lang) }[c.kind] || c.kind) + ')' : ''}{c.note&&<details className="text-xs"><summary className="cursor-pointer">{trEn('تفاصيل الرسم ومصدره', lang)}</summary>{String(c.note).split('\n').map((line,j)=><span key={j} className="mt-1 block">{line}</span>)}</details>}{practical?.patch.costs?<a data-testid="visa-cost-source" href={practical.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">{trEn('مصدر تعديل التكلفة ·', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(practical.sourceDate)}</bdi></a>:<Srcs ids={c.src} byId={byId} />}</div>)}</Block>}
        {(practical?.patch.medical||t.medical.text)&&<Block title={trEn('الفحص الطبي', lang)}><p>{practical?.patch.medical||t.medical.text}{practical?.patch.medical?<a data-testid="visa-medical-source" href={practical.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">{trEn('مصدر تعديل الفحص ·', lang)} <bdi dir="auto" className="whitespace-nowrap">{arDate(practical.sourceDate)}</bdi></a>:<Srcs ids={t.medical.src} byId={byId}/>}</p></Block>}
        {practical&&<p data-testid="visa-practical-scope" className="rounded-xl border border-line p-3 text-xs">{trEn('التعديل على', lang)} {Object.keys(practical.patch).map(k=>k==='costs'?trEn('التكلفة', lang):trEn('نص الفحص الطبي', lang)).join(' و')} فقط، مش مراجعة جديدة لباقي الدليل. المبالغ ملخص مصدر بتاريخ قراءته، مش عرض سعر لطلبك ولا حساب إجمالي، ونص الفحص مش تشخيص أو قرار لياقة.</p>}
        {(() => { const n = visaNoteFor(appContent?.items, g.id, t.id); return n ? <p data-testid="visa-note" className="rounded-xl bg-white p-2 dark:bg-night-2">{n.patch.note} <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('المصدر', lang)}</a> ({trEn('اتقرا', lang)} {arDate(n.sourceDate)}).</p> : null })()}
        {!!(eligibility?.patch.caveats || t.caveats)?.length && <Block title={trEn('لازم تعرف', lang)}><ul className="list-disc ps-5">{(eligibility?.patch.caveats || t.caveats).map((c, i) => <li key={i}>{c}</li>)}</ul>{eligibility?.patch.caveats&&<p className="mt-2"><a data-testid="visa-caveats-source" href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر تعديل التنبيهات ·', lang)} <bdi dir="auto">{arDate(eligibility.sourceDate)}</bdi></a></p>}</Block>}
        {eligibility&&<p data-testid="visa-eligibility-scope" className="rounded-xl border border-line p-3 text-xs leading-6">{trEn('تعديل بمصدر على', lang)} {Object.keys(eligibility.patch).map(key=>key==='eligibility'?trEn('الأهلية', lang):trEn('التنبيهات', lang)).join(' و')} فقط. <a href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('مصدر التعديل', lang)}</a> {trEn('· آخر مراجعة', lang)} <bdi dir="auto">{arDate(eligibility.sourceDate)}</bdi>{trEn('. مش تأكيد جديد للأوراق أو الرسوم أو الفحص الطبي، ومش ضمان قبول التأشيرة.', lang)}</p>}
      </div>
      {!!g.supplement?.length && (
        <details data-testid="visa-supplement" className="rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night">
          <summary className="cursor-pointer font-bold">{trEn('تحديث', lang)} <bdi dir="ltr" className="inline-block whitespace-nowrap">30/11/2026</bdi> {trEn('· أرقام من مصادر رسمية', lang)}</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">{trEn('الأرقام دي من مصادر رسمية اطّلعنا عليها في التاريخ ده، وممكن تختلف عن الأرقام اللي فوق لو القراءة القديمة اتغيرت. راجع المصدر قبل ما تدفع.', lang)}</p>
          {g.supplement.map((s, i) => <div key={i} className="pt-2"><b>{s.type}</b>
            <ul className="list-disc ps-5">{s.items.map((x, j) => <li key={j}><bdi dir="auto">{x.label}</bdi> <a href={x.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">{trEn('المصدر الرسمي', lang)}</a> {trEn('· اطّلعنا', lang)} <bdi dir="auto" className="whitespace-nowrap">{x.checked}</bdi></li>)}</ul>
            {s.notes.map((n, j) => <p key={j} className="text-amber-800 dark:text-amber-200">{n}</p>)}</div>)}
        </details>
      )}
      {t.id === 'work' && !!g.medicalCenters && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">{trEn('مراكز الفحص المدرجة على وافد في مصر', lang)} ({medicalCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">{trEn('اختيار المركز والموعد بيتوقف على نوع حجز وافد؛ الخيار المميز بيعرض اختيار المركز والتاريخ. القائمة للمراجعة، ومش عرض مواعيد متاحة أو أسعار كشف.  بيانات الدليل مش ضمان تشغيل أو قرار لياقة، ومحتاجة تأكيد قبل الزيارة. أرقام التليفون الناقصة ما اتعملتش روابط.', lang)}<Srcs ids={['wafid-list', 'wafid-booking']} byId={byId}/></p>
          <ul className="space-y-3">{medicalCenters.map((m, i) => <li key={m.id||i} data-testid={"travel-center-"+m.id}><b><bdi dir="auto">{m.name}</bdi></b> · <bdi dir="auto">{m.city}</bdi> · <bdi dir="auto">{m.address}</bdi>{m.addressNote&&<p className="text-amber-700 dark:text-amber-300">{m.addressNote}</p>}{m.sourceAddressLine2&&!m.contentSource&&<p className="text-amber-700 dark:text-amber-300"><bdi dir="auto">{m.sourceAddressLine2}</bdi></p>}{!m.contentSource&&m.addressSource&&<span data-testid="travel-center-base-source" className="mt-1 block text-xs text-slate-600 dark:text-slate-300">{trEn('مصدر العنوان:', lang)}<Srcs ids={[m.addressSource]} byId={byId}/> {trEn('· آخر مراجعة', lang)} <bdi dir="auto">{arDate(m.addressCheckedAt)}</bdi></span>}{m.contentSource&&<ReferenceSource lang={lang} testId="travel-center-source" item={{sourceUrl:m.contentSource.url,sourceDate:m.contentSource.date}} fields={m.contentSource.fields.map(k=>travelFields(lang)[k]||k).join(en?', ':'، ')}/>}</li>)}</ul>
        </details>
      )}
      {(t.id === 'work' || t.id === 'family') && !!g.visaCenters?.length && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">{trEn('فروع تساهيل المقروءة', lang)} ({visaCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">{overview?.patch.visaCentersNote||g.visaCentersNote}{overview?.patch.visaCentersNote&&<ReferenceSource lang={lang} testId="travel-branches-note-source" item={overview} fields={trEn('ملاحظة الفروع فقط', lang)}/>}</p>
          <ul className="space-y-3">{visaCenters.map((m, i) => <li key={m.id||i} data-testid={"travel-center-"+m.id}><b><bdi dir="auto">{m.name}</bdi></b>{m.city&&<> · {m.city}</>} · <bdi dir="auto">{m.address}</bdi>{m.addressNote&&<p className="text-amber-700 dark:text-amber-300">{m.addressNote}</p>}{m.sourceAddressLine2&&!m.contentSource&&<p className="text-amber-700 dark:text-amber-300"><bdi dir="auto">{m.sourceAddressLine2}</bdi></p>}{!m.contentSource&&m.addressSource&&<span data-testid="travel-center-base-source" className="mt-1 block text-xs text-slate-600 dark:text-slate-300">{trEn('مصدر العنوان:', lang)}<Srcs ids={[m.addressSource]} byId={byId}/> {trEn('· آخر مراجعة', lang)} <bdi dir="auto">{arDate(m.addressCheckedAt)}</bdi></span>}{m.contentSource&&<ReferenceSource lang={lang} testId="travel-center-source" item={{sourceUrl:m.contentSource.url,sourceDate:m.contentSource.date}} fields={m.contentSource.fields.map(k=>travelFields(lang)[k]||k).join(en?', ':'، ')}/>}</li>)}</ul>
        </details>
      )}
      <details className="text-xs">
        <summary className="cursor-pointer font-bold">{trEn('المصادر', lang)} ({g.sources.length})</summary><p className="pt-2 leading-6">{overview?.patch.intro||g.intro}{overview?.patch.intro&&<ReferenceSource lang={lang} testId="travel-intro-source" item={overview} fields={trEn('المقدمة فقط', lang)}/>} {trEn('تاريخ الاطلاع:', lang)} {arDate(g.readAt)}</p>
        <ol className="list-decimal space-y-1 ps-5 pt-1">{g.sources.map(s => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand underline">{s.name}<ExternalLink size={11} /></a> · {KIND(lang)[s.kind] || s.kind}</li>)}</ol>
      </details>
    </div>
  )
}

