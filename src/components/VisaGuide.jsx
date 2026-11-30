import {travelOverviewFor,mergeTravelCenters,visaContactFor} from '../utils/travelContent'
import {VISA_COST_STATES} from '../utils/visaPractical'
import { useEffect, useState } from 'react'
import { mergeVisaDocumentOverrides, visaChecklistRevision } from '../utils/visaDocumentOverrides'
import { Check, ExternalLink, FileText } from 'lucide-react'
import { VISA_GUIDES as BUILTIN_VISA_GUIDES } from '../data/visaGuides'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent, mergeVisaCreations, visaNoteFor, visaProcedureFor, visaEligibilityFor, visaPracticalFor } from '../utils/appContent'
import { dmy } from '../utils/dateFormat.js'

const KIND = { official: 'رسمي', 'official-listing': 'قائمة على منصة رسمية', 'authorized-agent': 'وكيل معتمد', news: 'خبر', secondary: 'مصدر ثانوي (تقدير)' }

function Srcs({ ids, byId }) {
  if (!ids || !ids.length) return <span className="text-xs text-slate-500 dark:text-slate-400"> (غير متاح)</span>
  return <span className="text-xs"> {ids.map(id => byId[id] ? <a key={id} href={byId[id].url} target="_blank" rel="noreferrer" className="me-1 font-bold text-brand underline">[{Object.keys(byId).indexOf(id) + 1}]</a> : null)}</span>
}

function Block({ title, children }) {
  return <section className="space-y-1"><h5 className="text-xs font-bold text-slate-700 dark:text-slate-200">{title}</h5>{children}</section>
}

const travelFields={name:'الاسم',city:'المدينة',address:'العنوان',addressNote:'تنبيه العنوان',phone:'الهاتف',email:'البريد',days:'الأيام',appointmentHours:'فترات المواعيد',note:'ملاحظة التواصل'}
function ReferenceSource({item,fields,testId}){
 return <span data-testid={testId} className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">مصدر تعديل {fields}: <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> · اتقرا <bdi dir="ltr" className="whitespace-nowrap">{dmy(item.sourceDate)}</bdi>. باقي الحقول مش مراجعة جديدة، ومش تأكيد اعتماد أو توفر موعد.</span>
}
export default function VisaGuide({ initialCountry = '' }) {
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
  const eligibility = visaEligibilityFor(appContent?.items, g.id, t.id)
  const prep = mergeVisaDocumentOverrides(g.id, t, appContent?.items)
  const documentRevision = visaChecklistRevision(prep,t,g.sources)
  useEffect(()=>{setPreparationMarks(current=>current.revision===documentRevision?current:{revision:documentRevision,marks:{}})},[documentRevision])
  const prepared=preparationMarks.revision===documentRevision?preparationMarks.marks:{}
  const setPrepared=update=>setPreparationMarks(current=>({revision:documentRevision,marks:typeof update==='function'?update(current.revision===documentRevision?current.marks:{}):update}))
  const byId = Object.fromEntries(g.sources.map(s => [s.id, s]))
  return (
    <div className="space-y-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2" data-testid="visa-guide">
      <div className="space-y-1"><h3 className="text-base font-extrabold">تأشيرتك والأوراق المطلوبة</h3><p className="text-xs leading-6 text-slate-600 dark:text-slate-300">1. اختار الدولة والغرض. 2. راجع القائمة. 3. جهّز الأوراق واتأكد من جهة التقديم.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold"><span>1 · الدولة</span><select aria-label="دولة التأشيرة" value={g.id} onChange={event=>{setCi(event.target.value);setTi('');setPrepared({})}} className="min-h-12 w-full min-w-0 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">{VISA_GUIDES.map(x=><option key={x.id} value={x.id}>{x.country}</option>)}</select></label>
        <label className="space-y-1 text-xs font-bold"><span>2 · نوع التأشيرة</span><select aria-label="نوع التأشيرة" value={t.id} onChange={event=>{setTi(event.target.value);setPrepared({})}} className="min-h-12 w-full min-w-0 rounded-2xl border border-line bg-paper px-3 dark:border-night-line dark:bg-night">{g.types.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      </div>
      {selectionRemoved&&<p role="status" className="rounded-xl border border-amber-300 p-3 text-xs leading-6">الدولة أو النوع اللي اخترته لم يعد متاحًا في النسخة الجديدة. المعروض الآن موضح في الاختيارات والعنوان؛ اختار من جديد قبل تجهيز الأوراق.</p>}
      {t.creationSource&&<p data-testid="visa-created-source" className="rounded-xl border border-amber-300 p-3 text-xs leading-6">حالة أضافها فريق رفيق، ليست تأكيد أهلية أو قبول أو اكتمال أوراق. الرسوم والفحص الطبي غير مؤكدة. <a href={t.creationSource.url} target="_blank" rel="noreferrer" className="font-bold underline">مصدر الحالة</a> · اتقرا <bdi dir="ltr">{t.creationSource.date}</bdi></p>}
      <p data-testid="visa-selected-type" className="rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold leading-6 text-brand dark:text-mint">{g.country} · {t.name}</p>
      <details className="text-xs leading-6 text-slate-600 dark:text-slate-300"><summary className="cursor-pointer font-bold">حدود الدليل ومراجعة المصادر · <bdi dir="ltr" className="inline-block whitespace-nowrap">{g.readAt}</bdi></summary><p className="pt-1">{overview?.patch.intro||g.intro}{overview?.patch.intro&&<ReferenceSource testId="travel-intro-source" item={overview} fields="المقدمة فقط"/>} تاريخ اطلاعنا على المصادر: {g.readAt} (مش تاريخ نشرها).</p></details>
      <div className="space-y-3 rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night">
        <details className="rounded-xl border border-line p-3 dark:border-night-line"><summary className="cursor-pointer text-xs font-bold">قبل تجهيز الأوراق · مين يقدر يقدّم؟</summary><p className="pt-2">{eligibility?.patch.eligibility || t.eligibility.text}{eligibility?.patch.eligibility ? <a data-testid="visa-eligibility-source" href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">مصدر تعديل الأهلية · <bdi dir="ltr">{dmy(eligibility.sourceDate)}</bdi></a> : <Srcs ids={t.eligibility.src} byId={byId} />}</p></details>
        {!!prep.guidance.length&&<section className="space-y-2 rounded-xl border border-amber-200 p-3 dark:border-amber-900"><h4 className="text-xs font-bold">شروط وتنبيهات، مش أوراق تتحط عليها علامة تجهيز</h4>{prep.guidance.map(d=><p key={d.id} className="text-xs leading-6">{d.text}{d.contentSource ? <a href={d.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر تعديل البند · <bdi dir="ltr">{d.contentSource.date}</bdi></a> : <Srcs ids={d.src} byId={byId}/>}</p>)}</section>}
        <section aria-label="قائمة تجهيز أوراق التأشيرة" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 text-sm font-extrabold"><FileText size={17}/>قائمة تجهيز الأوراق</h4><span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand dark:text-mint">{Object.values(prepared).filter(Boolean).length} / {prep.documents.length} اتجهز</span></div>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">علامة التجهيز للمراجعة هنا بس، مش حفظ مستندات ولا تأكيد قبولها. الاختيارات بتتصفّر عند تغيير الدولة أو النوع أو الأوراق أو مصادرها وجهة استخراجها، أو مغادرة الصفحة.</p>
          {!prep.documents.length&&<p className="rounded-xl bg-white p-3 text-xs dark:bg-night-2">مفيش قائمة أوراق موثّقة نقدر نعمل لها متابعة هنا. راجع التنبيهات وجهة التقديم، مش معناها إن التأشيرة من غير أوراق.</p>}
          <ol className="space-y-2">{prep.documents.map(d=><li key={d.id} className="space-y-2 rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2"><label className="flex min-h-11 cursor-pointer items-start gap-3"><input type="checkbox" checked={!!prepared[d.id]} onChange={event=>setPrepared(current=>({...current,[d.id]:event.target.checked}))} className="mt-1 h-5 w-5 shrink-0 accent-emerald-700"/><span className="min-w-0 text-xs font-bold leading-6">{d.text}</span>{prepared[d.id]&&<Check size={16} className="mt-1 shrink-0 text-brand"/>}</label><p className="text-xs leading-5 text-slate-500 dark:text-slate-400">مصدر البند:{d.contentSource ? <a data-testid="visa-document-source" href={d.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر تعديل البند · <bdi dir="ltr">{d.contentSource.date}</bdi></a> : <Srcs ids={d.src} byId={byId}/>}</p><p className="border-t border-line pt-2 text-xs leading-5 text-slate-600 dark:border-night-line dark:text-slate-300"><b>تجهّزه منين؟</b> {d.issuer?.text||'جهة الاستخراج وعنوانها: غير موثّقين هنا. راجع مصدر البند قبل التحرك.'}</p>{d.issuer&&<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"><a href={d.issuer.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand underline dark:text-mint">جهة استخراج الورقة<ExternalLink size={13}/></a>{d.issuer.directoryUrl&&<a href={d.issuer.directoryUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">دليل الفروع الرسمي</a>}<span className="text-slate-500">اتقرا <bdi dir="ltr">{d.issuer.readAt}</bdi></span></div>}</li>)}</ol>
        </section>
        {procedure&&<p data-testid="visa-procedure-source" className="rounded-xl border border-line bg-white p-3 text-xs leading-6 dark:border-night-line dark:bg-night-2">تعديل منشور على {Object.keys(procedure.patch).map(key=>key==='steps'?'الخطوات':'جهة التقديم').join(' و')} فقط. <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر التعديل</a> · اتقرا <bdi dir="ltr">{dmy(procedure.sourceDate)}</bdi>. باقي المصادر والتواريخ تخص النص الأصلي، ومش تأكيد جديد للشروط أو الأوراق أو الرسوم.</p>}
        <Block title="الخطوات"><ol className="list-decimal ps-5">{(procedure?.patch.steps ? procedure.patch.steps.map(text=>({text,src:[]})) : t.steps).map((d, i) => <li key={i}>{d.text}{procedure?.patch.steps ? <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">مصدر التعديل</a> : <Srcs ids={d.src} byId={byId} />}</li>)}</ol></Block>
        <Block title="تقدّم فين"><ul className="list-disc ps-5">{(procedure?.patch.where ? procedure.patch.where.map(text=>({text,src:[]})) : t.where).map((d, i) => <li key={i}>{d.text}{procedure?.patch.where ? <a href={procedure.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">مصدر التعديل</a> : <Srcs ids={d.src} byId={byId} />}</li>)}</ul></Block>
        {contact && <Block title="بيانات البعثة في القاهرة">
          <p>{contact.address}</p>
          <p>التليفون: <a href={'tel:'+contact.phone} className="font-bold text-brand underline"><bdi dir="ltr">{contact.phone}</bdi></a></p>
          <p>البريد: <a href={'mailto:'+contact.email} className="break-all font-bold text-brand underline"><bdi dir="ltr">{contact.email}</bdi></a></p>
          <p>{contact.days} · {contact.appointmentHours.map((hours,i)=><span key={hours}>{i>0&&' · '}<bdi dir="ltr" className="whitespace-nowrap">{hours}</bdi></span>)}</p>
          <p>{contact.note}{!contactOverride?.patch.note&&<Srcs ids={contact.src} byId={byId}/>}</p>{contactOverride&&<ReferenceSource testId="visa-contact-source" item={contactOverride} fields={Object.keys(contactOverride.patch).map(k=>travelFields[k]||k).join('، ')}/>}
        </Block>}
        <Block title="التكلفة">{(practical?.patch.costs||t.costs).map((c, i) => <p key={i}><b>{c.label}:</b> {c.unknown||c.state==='unknown'?'غير متاح':c.amount}{c.state&&<span className="ms-1 text-amber-800 dark:text-amber-200"> · {VISA_COST_STATES[c.state]}</span>}{c.kind ? ' (' + ({ base: 'رسم أساسي، مش الإجمالي', appointment: 'رسم موعد، مش تكلفة الفحص', extra: 'رسم إضافي', total: practical?.patch.costs?'إجمالي مذكور بالمصدر، مش محسوب':'الإجمالي', other:'أخرى' }[c.kind] || c.kind) + ')' : ''}{c.note ? '.' : ''}{c.note ? String(c.note).split('\n').map((line, j) => <span key={j} className="mt-1 block">{line}</span>) : null}{practical?.patch.costs?<a data-testid="visa-cost-source" href={practical.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">مصدر تعديل التكلفة · <bdi dir="ltr" className="whitespace-nowrap">{dmy(practical.sourceDate)}</bdi></a>:<Srcs ids={c.src} byId={byId} />}</p>)}</Block>
        <Block title="الفحص الطبي"><p>{practical?.patch.medical||t.medical.text}{practical?.patch.medical?<a data-testid="visa-medical-source" href={practical.sourceUrl} target="_blank" rel="noreferrer" className="ms-1 font-bold text-brand underline">مصدر تعديل الفحص · <bdi dir="ltr" className="whitespace-nowrap">{dmy(practical.sourceDate)}</bdi></a>:<Srcs ids={t.medical.src} byId={byId}/>}</p></Block>
        {practical&&<p data-testid="visa-practical-scope" className="rounded-xl border border-line p-3 text-xs">التعديل على {Object.keys(practical.patch).map(k=>k==='costs'?'التكلفة':'نص الفحص الطبي').join(' و')} فقط، مش مراجعة جديدة لباقي الدليل. المبالغ ملخص مصدر بتاريخ قراءته، مش عرض سعر لطلبك ولا حساب إجمالي، ونص الفحص مش تشخيص أو قرار لياقة.</p>}
        {(() => { const n = visaNoteFor(appContent?.items, g.id, t.id); return n ? <p data-testid="visa-note" className="rounded-xl bg-white p-2 dark:bg-night-2">{n.patch.note} <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر</a> (اتقرا {n.sourceDate}).</p> : null })()}
        {!!(eligibility?.patch.caveats || t.caveats)?.length && <Block title="لازم تعرف"><ul className="list-disc ps-5">{(eligibility?.patch.caveats || t.caveats).map((c, i) => <li key={i}>{c}</li>)}</ul>{eligibility?.patch.caveats&&<p className="mt-2"><a data-testid="visa-caveats-source" href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر تعديل التنبيهات · <bdi dir="ltr">{dmy(eligibility.sourceDate)}</bdi></a></p>}</Block>}
        {eligibility&&<p data-testid="visa-eligibility-scope" className="rounded-xl border border-line p-3 text-xs leading-6">تعديل بمصدر على {Object.keys(eligibility.patch).map(key=>key==='eligibility'?'الأهلية':'التنبيهات').join(' و')} فقط. <a href={eligibility.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر التعديل</a> · اتقرا <bdi dir="ltr">{dmy(eligibility.sourceDate)}</bdi>. مش تأكيد جديد للأوراق أو الرسوم أو الفحص الطبي، ومش ضمان قبول التأشيرة.</p>}
      </div>
      {!!g.supplement?.length && (
        <details data-testid="visa-supplement" className="rounded-2xl bg-paper p-3 text-xs leading-6 dark:bg-night">
          <summary className="cursor-pointer font-bold">تحديث <bdi dir="ltr" className="inline-block whitespace-nowrap">30/11/2026</bdi> · أرقام من مصادر رسمية</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">الأرقام دي من مصادر رسمية اطّلعنا عليها في التاريخ ده، وممكن تختلف عن الأرقام اللي فوق لو القراءة القديمة اتغيرت. راجع المصدر قبل ما تدفع.</p>
          {g.supplement.map((s, i) => <div key={i} className="pt-2"><b>{s.type}</b>
            <ul className="list-disc ps-5">{s.items.map((x, j) => <li key={j}><bdi dir="auto">{x.label}</bdi> <a href={x.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">المصدر الرسمي</a> · اطّلعنا <bdi dir="ltr" className="whitespace-nowrap">{x.checked}</bdi></li>)}</ul>
            {s.notes.map((n, j) => <p key={j} className="text-amber-800 dark:text-amber-200">{n}</p>)}</div>)}
        </details>
      )}
      {t.id === 'work' && !!g.medicalCenters && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">مراكز الفحص المدرجة على وافد في مصر ({medicalCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">اختيار المركز والموعد بيتوقف على نوع حجز وافد؛ الخيار المميز بيعرض اختيار المركز والتاريخ. القائمة للمراجعة، ومش عرض مواعيد متاحة أو أسعار كشف.  بيانات الدليل مش ضمان تشغيل أو قرار لياقة، ومحتاجة تأكيد قبل الزيارة. أرقام التليفون الناقصة ما اتعملتش روابط.<Srcs ids={['wafid-list', 'wafid-booking']} byId={byId}/></p>
          <ul className="space-y-3">{medicalCenters.map((m, i) => <li key={m.id||i} data-testid={"travel-center-"+m.id}><b><bdi dir="auto">{m.name}</bdi></b> · <bdi dir="auto">{m.city}</bdi> · <bdi dir="auto">{m.address}</bdi>{m.addressNote&&<p className="text-amber-700 dark:text-amber-300">{m.addressNote}</p>}{m.sourceAddressLine2&&!m.contentSource&&<p className="text-amber-700 dark:text-amber-300"><bdi dir="auto">{m.sourceAddressLine2}</bdi></p>}{!m.contentSource&&m.addressSource&&<span data-testid="travel-center-base-source" className="mt-1 block text-xs text-slate-600 dark:text-slate-300">مصدر العنوان:<Srcs ids={[m.addressSource]} byId={byId}/> · اتقرا <bdi dir="ltr">{m.addressCheckedAt}</bdi></span>}{m.contentSource&&<ReferenceSource testId="travel-center-source" item={{sourceUrl:m.contentSource.url,sourceDate:m.contentSource.date}} fields={m.contentSource.fields.map(k=>travelFields[k]||k).join('، ')}/>}</li>)}</ul>
        </details>
      )}
      {(t.id === 'work' || t.id === 'family') && !!g.visaCenters?.length && (
        <details className="rounded-2xl bg-paper p-3 text-xs dark:bg-night">
          <summary className="cursor-pointer font-bold">فروع تساهيل المقروءة ({visaCenters.length})</summary>
          <p className="py-1 text-slate-600 dark:text-slate-400">{overview?.patch.visaCentersNote||g.visaCentersNote}{overview?.patch.visaCentersNote&&<ReferenceSource testId="travel-branches-note-source" item={overview} fields="ملاحظة الفروع فقط"/>}</p>
          <ul className="space-y-3">{visaCenters.map((m, i) => <li key={m.id||i} data-testid={"travel-center-"+m.id}><b><bdi dir="auto">{m.name}</bdi></b>{m.city&&<> · {m.city}</>} · <bdi dir="auto">{m.address}</bdi>{m.addressNote&&<p className="text-amber-700 dark:text-amber-300">{m.addressNote}</p>}{m.sourceAddressLine2&&!m.contentSource&&<p className="text-amber-700 dark:text-amber-300"><bdi dir="auto">{m.sourceAddressLine2}</bdi></p>}{!m.contentSource&&m.addressSource&&<span data-testid="travel-center-base-source" className="mt-1 block text-xs text-slate-600 dark:text-slate-300">مصدر العنوان:<Srcs ids={[m.addressSource]} byId={byId}/> · اتقرا <bdi dir="ltr">{m.addressCheckedAt}</bdi></span>}{m.contentSource&&<ReferenceSource testId="travel-center-source" item={{sourceUrl:m.contentSource.url,sourceDate:m.contentSource.date}} fields={m.contentSource.fields.map(k=>travelFields[k]||k).join('، ')}/>}</li>)}</ul>
        </details>
      )}
      <details className="text-xs">
        <summary className="cursor-pointer font-bold">المصادر ({g.sources.length})</summary>
        <ol className="list-decimal space-y-1 ps-5 pt-1">{g.sources.map(s => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand underline">{s.name}<ExternalLink size={11} /></a> · {KIND[s.kind] || s.kind}</li>)}</ol>
      </details>
    </div>
  )
}
