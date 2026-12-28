import SourceWatch from './admin/SourceWatch'
import { recordProbe } from './admin/operationsBrief.js'
import {requireMetricCount} from './admin/metricCounts'
import {auditActionLabel} from './utils/auditLabels.js'
import { withDeadline } from './admin/queueState'
import { arDateTime } from './utils/dateFormat.js'
import {toDate} from './admin/analytics'
import { apiUrl } from './utils/apiBase'
import {useEffect,useMemo,useRef,useState} from 'react'
import {collection,documentId,getCountFromServer,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {BUILTIN} from './data/services'
import {reviewFieldLabel,serviceReviewStatus} from './admin/serviceReviewStatus'
import {runAllDataValidations} from './utils/dataValidation'
import {PLACES_BY_SERVICE, PUBLIC_HOSPITALS_AND_STATIONS} from './data/places'
import {SCHOOLS, SCHOOL_PORTALS} from './data/schools'
import {EMERGENCY} from './data/services'
import {METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES} from './data/transit'
import { readAdminSource } from './admin/sourceStatus'
import { REVIEW_STATES, AGED_FALLBACK_LIMIT, agedPaymentsFallback, isMissingIndexError, unannouncedAged } from './admin/paymentMetrics'
import { Button, Card, fmtNum } from './admin/ui'
import AgedPaymentsStatus from './admin/AgedPaymentsStatus'
import { summarizeDataWarnings, dataWarningSentence, recordedAbsences } from './admin/dataWarningSummary'
import { adminDir, adminText } from './admin/adminI18n'

const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
// A timeout that outlives its request is a timer per click, and a page left open collects them. The signal is
// what the request needs; the timer is cleared the moment the request settles either way.
const timeout=(ms)=>{if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);c.signal.addEventListener('abort',()=>clearTimeout(t),{once:true});return c.signal}

// كل تكامل في صف، وكل صف بيتفحص لوحده كمان: الصف بيقول حالة تكامل واحد، فالزرار اللي جنبه بيعيد فحصه هو بس.
const PROBES = (tok, at) => [
  ['طقس القاهرة',async()=>{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.23&current=temperature_2m',{signal:timeout(6000)});if(!r.ok)throw new Error(at('الخادم رد بكود {code}',{code:r.status}));return at('شغال')}],
  ['أسعار الصرف',async()=>{const r=await fetch('https://open.er-api.com/v6/latest/USD',{signal:timeout(6000)});if(!r.ok)throw new Error(at('الخادم رد بكود {code}',{code:r.status}));return at('شغال')}],
  ['رادار الأخبار',async()=>{const r=await fetch(apiUrl('/api/radar'),{headers:{Authorization:tok},signal:timeout(15000)});if(!r.ok)throw new Error(at('الخادم رد بكود {code}',{code:r.status}));const j=await r.json();if(!Array.isArray(j.items))throw new Error(at('تعذر قراءة المصدر'));return at('{n} خبر',{n:j.items.length})}],
  ['الإشعارات',async()=>{const r=await fetch(apiUrl('/api/health'),{headers:{Authorization:tok},signal:timeout(8000)});if(!r.ok)throw new Error(at('الخادم رد بكود {code}',{code:r.status}));const j=await r.json();if(!j.pushConfigured)throw new Error(at('مفتاح الإرسال مش مضبوط على الخادم'));return at('الإرسال مضبوط')}],
]
const auditDate=value=>{try{return toDate(value)}catch{return null}}

export default function AdminHealth({lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [checks,setChecks]=useState([]),[busy,setBusy]=useState(false),[log,setLog]=useState([])
  const [retrying,setRetrying]=useState('')
  const [probeHistory,setProbeHistory]=useState({})
  const rememberProbe=row=>setProbeHistory(old=>recordProbe(old,row.name,row.ok,row.checkedAt))
  const [logState,setLogState]=useState('loading'),[logCursor,setLogCursor]=useState(null),[logMore,setLogMore]=useState(false),[logError,setLogError]=useState('')
  const logLock=useRef(false),logScopeRef=useRef('dated'),logRevision=useRef(0),logRetry=useRef({append:false,scope:'dated'})
  const [logScope,setLogScope]=useState('dated'),[logSearch,setLogSearch]=useState('')
  const [agedPayments,setAgedPayments]=useState({state:'loading',value:null})
  const [agedUnannounced,setAgedUnannounced]=useState({state:'loading',value:null})
  const checkAgedPayments=async()=>{
    setAgedPayments({state:'loading',value:null})
    const cutoff=new Date(Date.now()-2*86400000).toISOString()
    const result=await readAdminSource(async()=>{
      const pending=query(collection(db,'paymentRequests'),where('status','in',REVIEW_STATES),where('createdAt','<=',cutoff),orderBy('createdAt','desc'))
      try{
        return requireMetricCount((await getCountFromServer(pending)).data().count)
      }catch(error){
        if(!isMissingIndexError(error))throw error
        // The compound index is not active on this project. Read the newest old requests and count the open ones, and say when that is only a lower bound.
        const rows=await getDocsFromServer(query(collection(db,'paymentRequests'),where('createdAt','<=',cutoff),orderBy('createdAt','desc'),limit(AGED_FALLBACK_LIMIT)))
        return agedPaymentsFallback(rows.docs.map(d=>({status:d.data().status})))
      }
    })
    setAgedPayments(result)
    // Best-effort alerting is only safe if its failures are visible: count the aged requests that no owner was told about.
    setAgedUnannounced(await readAdminSource(async()=>{
      const rows=await getDocsFromServer(query(collection(db,'paymentRequests'),where('createdAt','<=',cutoff),orderBy('createdAt','desc'),limit(AGED_FALLBACK_LIMIT)))
      return unannouncedAged(rows.docs.map(d=>d.data()))
    }))
  }
  const [showSvcDates,setShowSvcDates]=useState(false)
  // The validator speaks in code; the screen speaks to a person. The count is the sentence, the lines are the detail.
  const [showDataDetail,setShowDataDetail]=useState(false)
  const loadLog=async(append=false,scope=logScopeRef.current)=>{
    if(logLock.current)return
    logLock.current=true;logRetry.current={append,scope};const revision=++logRevision.current;setLogState('loading');setLogError('')
    try{
      const snap=await withDeadline(getDocsFromServer(query(collection(db,'auditLog'),...(scope==='all'?[orderBy(documentId())]:[orderBy('ts','desc'),orderBy(documentId(),'desc')]),...(append&&logCursor?[startAfter(logCursor)]:[]),limit(51))))
      // A read that never settles has to reach the failed state this card can name, not sit on «جاري التحميل».
      if(snap?.timedOut)throw new Error('timeout')
      if(revision!==logRevision.current)return
      const page=snap.docs.slice(0,50),rows=page.map(d=>({...d.data(),id:d.id,date:auditDate(d.data().ts)}))
      setLog(previous=>append?[...new Map([...previous,...rows].map(row=>[row.id,row])).values()]:rows);setLogCursor(page.at(-1)||null);setLogMore(snap.docs.length>50)
      logScopeRef.current=scope;setLogScope(scope);setLogState('ready')
    }catch{if(revision!==logRevision.current)return;setLogError(at('سجل العمليات ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.'));setLogState('error')}finally{logLock.current=false}
  }
  useEffect(()=>{loadLog();checkAgedPayments();return()=>{logRevision.current++}},[])
  const visibleLog=log.filter(row=>!logSearch.trim()||[row.action,row.detail,row.by,row.actor,row.id,row.messageId].some(value=>String(value||'').toLocaleLowerCase().includes(logSearch.trim().toLocaleLowerCase())))
  const exportLogCsv=()=>{
    const cell=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
    const head=['الوقت','المنفّذ','الإجراء','التفاصيل','المعرّف','معرّف الرسالة'].map(h=>at(h))
    const lines=visibleLog.map(r=>[Number.isFinite(r.date?.getTime())?r.date.toISOString():'',r.by||r.actor||'',r.action||'',r.detail||'',r.id,r.messageId||''])
    const csv='\uFEFF'+[head,...lines].map(row=>row.map(cell).join(',')).join('\n')
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='audit-log.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  const run=async()=>{
    if(busy||retrying)return
    setBusy(true);const out=[]
    try{
    const tok='Bearer '+await auth.currentUser.getIdToken()
    // Every row keeps the moment it was asked: a probe run ten minutes ago is not evidence about now, and the row
    // has to say which one it is. A full run stamps the set once, so the card can print "last full check".
    const probe=async(name,fn)=>{const t0=Date.now();const at0=Date.now();try{const note=await fn();out.push({name,ok:true,ms:Date.now()-t0,checkedAt:at0,note})}catch(e){out.push({name,ok:false,ms:Date.now()-t0,checkedAt:at0,note:e.message||at('فشل')})}rememberProbe(out[out.length-1]);setChecks([...out])}
    const probes=PROBES(tok,at)
    for(const [name,fn] of probes)await probe(name,fn)
    }catch{setChecks([{name:at('جلسة المشرف'),ok:false,ms:0,checkedAt:Date.now(),note:at('سجّل الدخول تاني وحاول مرة تانية.')}])}
    finally{setBusy(false)}
  }
  const probeOne=async(name,fn)=>{const t0=Date.now();const at0=Date.now();let row;try{const note=await fn();row={name,ok:true,ms:Date.now()-t0,checkedAt:at0,note}}catch(e){row={name,ok:false,ms:Date.now()-t0,checkedAt:at0,note:e.message||at('فشل')}}rememberProbe(row);setChecks(previous=>previous.map(c=>c.name===name?row:c))}
  const rerun=async name=>{
    if(busy||retrying)return
    setRetrying(name)
    try{const tok='Bearer '+await auth.currentUser.getIdToken();const entry=PROBES(tok,at).find(([n])=>at(n)===name);if(entry)await probeOne(entry[0],entry[1]);else await run()}
    catch{setChecks(previous=>previous.map(c=>at(c.name)===name?{...c,ok:false,ms:0,checkedAt:Date.now(),note:at('سجّل الدخول تاني وحاول مرة تانية.')}:c))}
    finally{setRetrying('')}
  }
  const dataQuality=useMemo(()=>runAllDataValidations({placesByService:PLACES_BY_SERVICE,publicStations:PUBLIC_HOSPITALS_AND_STATIONS,schools:SCHOOLS,portals:SCHOOL_PORTALS,builtinServices:BUILTIN,emergencyServices:EMERGENCY,transit:{METRO_STATIONS,BRT_ROUTE,LRT_AND_MONORAIL,TRAINS,TRAIN_STATIONS,TRANSIT_SOURCES}}),[])
  const dataIssues=[...dataQuality.places.errors,...dataQuality.schools.errors,...dataQuality.services.errors,...dataQuality.transit.errors]
  const dataWarnings=[...dataQuality.places.warnings,...dataQuality.schools.warnings,...dataQuality.services.warnings,...dataQuality.transit.warnings]
  // The card speaks in distinct problems, not in warning rows: one place is one problem even when the validator
  // meets it in two services, and a value nobody publishes is not a defect.
  const dataWarningSummary=useMemo(()=>summarizeDataWarnings(dataQuality),[dataQuality])
  const dataWarningText=useMemo(()=>lang==='en'&&dataWarningSummary.distinct?at('{n} قيمة مش منشورة رسميًا في بيانات التطبيق — دي مش أخطاء، دي حاجات الجهة الرسمية نفسها مش بتنشرها: {parts}.',{n:fmtNum(dataWarningSummary.distinct,lang),parts:dataWarningSummary.groups.map(g=>`${fmtNum(g.distinct,lang)} ${at(g.label)}`).join(', and ')}):dataWarningSentence(dataWarningSummary),[dataWarningSummary,lang])
  // The validator stopped counting a recorded absence as a warning, so the number the owner cares about comes from
  // the rows themselves. It is the admin's number; the office sheet already carries the sentence for the user.
  const recordedAbsenceCount=useMemo(()=>recordedAbsences(PLACES_BY_SERVICE),[])
  const rows=BUILTIN.map(service=>({id:service.id,name:service.name,...serviceReviewStatus(service)})).sort((a,b)=>b.days-a.days)
  return <div className="space-y-3" dir={adminDir(lang)}>
    <div className={card+' space-y-2'}>
      <div className="flex items-center justify-between"><h2 className="font-bold">{at('التكاملات والسجل')}</h2><button type="button" disabled={busy||!!retrying} onClick={run} className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-70 disabled:cursor-not-allowed sm:min-h-9">{at(busy?'بيفحص...':'افحص الآن')}</button></div>
      {/* One row per integration: the state is a chip, the detail is a separate line, and the moment of the check is
          printed. A failing integration is a different card, not the same sentence in another colour, because a red
          word inside a green row is read as a note rather than as a fault. */}
      {checks.map(c=><div key={c.name} data-testid={'probe-'+c.ok} className={'rounded-xl border p-2.5 text-sm '+(c.ok?'border-slate-200 dark:border-night-line':'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 truncate font-bold">{at(c.name)}</span>
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span className={'rounded-full px-2 py-0.5 text-xs font-extrabold '+(c.ok?'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-100':'bg-red-600 text-white')}>{at(c.ok?'شغال':'مشكلة')}</span>
            {c.ms>0&&<bdi className="text-xs tabular-nums text-slate-600 dark:text-slate-300">{c.ms} {at('م.ث')}</bdi>}
            <Button size="sm" className="shrink-0" disabled={busy||!!retrying} onClick={()=>rerun(at(c.name))}>{at(retrying===at(c.name)?'بيفحص…':'أعد الفحص')}</Button>
          </span>
        </div>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-600 dark:text-slate-300">
          {Number.isFinite(c.checkedAt)&&<span>{at('آخر فحص')}: <bdi>{arDateTime(c.checkedAt,{lang})}</bdi></span>}
          {c.note&&c.note!==at('شغال')&&<span>{at('التفاصيل')}: {c.note}</span>}
        </p>
      </div>)}
      {!checks.length&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('اضغط "افحص الآن" عشان تتأكد إن الخدمات الخارجية شغالة. مصدر صور المصحف بيتفحص من شاشة المصحف نفسها.')}</p>}
    </div>
    <SourceWatch lang={lang} translate={at} services={BUILTIN} rows={rows} history={probeHistory}/>
    <Card title={at('حالة مراجعة المدفوعات')} actions={<Button onClick={checkAgedPayments} disabled={agedPayments.state==='loading'}>{at(agedPayments.state==='loading'?'بيتحمّل…':'تحديث')}</Button>}>
      <AgedPaymentsStatus lang={lang} state={agedPayments.state} value={agedPayments.value} unannounced={agedUnannounced}/>
    </Card>
    <div className={card+' space-y-2'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{at('جودة بيانات التطبيق')}</h2>
        <span className={'rounded-full px-2.5 py-1 text-xs font-bold '+(dataIssues.length?'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200':(dataWarnings.length||dataWarningSummary.distinct||recordedAbsenceCount)?'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100':'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-100')}>{dataIssues.length?at('{n} خطأ{detail}',{n:fmtNum(dataIssues.length,lang),detail:dataWarningSummary.distinct?at(' · {n} قيمة مش منشورة',{n:fmtNum(dataWarningSummary.distinct,lang)}):''}):dataWarningSummary.distinct?at('{n} قيمة مش منشورة رسميًا',{n:fmtNum(dataWarningSummary.distinct,lang)}):recordedAbsenceCount?at('{n} مكان مواعيده مش منشورة رسميًا',{n:fmtNum(recordedAbsenceCount,lang)}):dataWarnings.length?at('{n} تحذير',{n:fmtNum(dataWarnings.length,lang)}):at('مفيش أخطاء ولا تحذيرات')}</span>
      </div>
      {/* These four are counts of files bundled into the app, not reads from the server, so each one names the module it
          was counted from and says so. Borrowing the read-date line the Releases tab prints here would claim a read
          that never happened: there is no fetch and no date to show. */}
      <p className="text-xs text-slate-500">{at('الأرقام الأربعة من ملفات التطبيق المدمجة، مش قراءة من السيرفر.')}</p>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-xl bg-paper p-2 dark:bg-night" title={at('من src/data/places.js. الرقم من ملفات التطبيق نفسها. مفيش قراءة من السيرفر ومفيش تاريخ قراءة.')}><strong>{fmtNum(dataQuality.places.stats.totalPlaces,lang)}</strong><p className="text-slate-500">{at('مواقع وخدمات مكانية')}</p><p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="ltr">src/data/places.js</bdi></p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night" title={at('من src/data/schools.js. الرقم من ملفات التطبيق نفسها. مفيش قراءة من السيرفر ومفيش تاريخ قراءة.')}><strong>{fmtNum(dataQuality.schools.stats.schools,lang)}</strong><p className="text-slate-500">{at('مدارس')}</p><p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="ltr">src/data/schools.js</bdi></p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night" title={at('من src/data/services.js. الرقم من ملفات التطبيق نفسها. مفيش قراءة من السيرفر ومفيش تاريخ قراءة.')}><strong>{fmtNum(dataQuality.services.stats.builtin,lang)}</strong><p className="text-slate-500">{at('خدمات مدمجة في ملف التطبيق')}</p><p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="ltr">src/data/services.js</bdi></p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night" title={at('من src/data/transit.js. الرقم من ملفات التطبيق نفسها. مفيش قراءة من السيرفر ومفيش تاريخ قراءة.')}><strong>{fmtNum(dataQuality.transit.stats.metroStations+dataQuality.transit.stats.trainStations+dataQuality.transit.stats.brtStations,lang)}</strong><p className="text-slate-500">{at('محطات نقل مدرجة')}</p><p className="text-xs text-slate-500 dark:text-slate-400"><bdi dir="ltr">src/data/transit.js</bdi></p></div>

      </div>
      <p className="text-xs text-slate-500">{at('الفحص يتحقق من البنية والإحداثيات والروابط والحقول المطلوبة؛ لا يثبت وحده أن السعر أو الموعد ما زال سارياً لدى الجهة الرسمية.')}</p>
      {dataIssues.length>0&&<p className="text-xs font-semibold text-red-700 dark:text-red-300">{at('{n} ملاحظة هيكلية محتاجة معالجة في بيانات التطبيق.',{n:fmtNum(dataIssues.length,lang)})}</p>}
      {dataWarningSummary.distinct>0&&<p className="text-xs font-semibold text-amber-700">{dataWarningText}</p>}
      {recordedAbsenceCount>0&&<p data-testid="recorded-absences" className="text-xs font-semibold text-amber-700">{at('{n} مكان مواعيده مش منشورة رسميًا',{n:fmtNum(recordedAbsenceCount,lang)})} <span className="font-normal text-slate-500" title={at('من src/data/places.js. الرقم من ملفات التطبيق نفسها. مفيش قراءة من السيرفر ومفيش تاريخ قراءة.')}>{at('· من ملف الأماكن المدمج · بيانات التطبيق، مش قراءة من السيرفر')}</span></p>}
      {dataWarningSummary.repeatedRows>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('الفحص بيسجّل صف لكل خدمة، فعدد الصفوف {rows} لنفس الـ{distinct} قيمة.',{rows:fmtNum(dataWarningSummary.rows,lang),distinct:fmtNum(dataWarningSummary.distinct,lang)})}</p>}
      {(dataIssues.length>0||dataWarnings.length>0)&&<button type="button" onClick={()=>setShowDataDetail(v=>!v)} className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-brand sm:min-h-9">{showDataDetail?at('إخفاء تفاصيل الفحص ▲'):at('عرض تفاصيل الفحص ({n} صف) ▼',{n:fmtNum(dataIssues.length+dataWarnings.length,lang)})}</button>}
      {showDataDetail&&<div className="space-y-1" dir="ltr">{dataIssues.map((x,i)=><p key={'e'+i} className="break-words text-xs text-red-700 dark:text-red-300">• {x}</p>)}{dataWarnings.map((x,i)=><p key={'w'+i} className="break-words text-xs text-amber-700">• {x}</p>)}</div>}
      {!dataIssues.length&&!dataWarnings.length&&<p className="text-xs font-semibold text-emerald-700">{at('لا توجد ملاحظات هيكلية في مجموعات البيانات المحلية.')}</p>}
    </div>
    <div className={card+' space-y-2'}>
      <button type="button" onClick={()=>setShowSvcDates(v=>!v)} className="flex min-h-11 w-full items-center justify-between font-bold text-start sm:min-h-0">
        <span>{at('مواعيد مراجعة محتوى الخدمات ({n})',{n:rows.length})}</span>
        <span className="text-xs text-brand">{at(showSvcDates?'إخفاء ▲':'فتح ▼')}</span>
      </button>
      {showSvcDates&&<div className="space-y-2 pt-1"><p className="text-xs text-slate-500 dark:text-slate-400">{at('التواريخ دي من قائمة الخدمات المدمجة في التطبيق، مش من نسخة قاعدة البيانات. تاريخ فحص بعض الحقول مش تأكيد إن كل الأوراق والرسوم سارية. تواريخ المراجع القديمة مش فحص جديد.')}</p>
      {rows.map(r=><div key={r.id} data-service-review={r.id} className="rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-sm"><div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:gap-4"><span className="min-w-0">{r.name}</span><div className={'text-start sm:max-w-[65%] sm:text-end '+(r.state==='stale'?'font-bold text-red-600':'font-bold text-amber-700 dark:text-amber-300')}><p>{at(r.label)}</p><p className="mt-1 text-xs font-normal">{at(r.dateLabel)}</p>{r.date&&<p className="text-xs font-normal"><bdi className="whitespace-nowrap">{r.date}</bdi></p>}<p className="text-xs font-normal">{at('حقول مفحوصة: {a} · حقول غير محسومة: {b} · مش منشورة: {c}',{a:r.checkedFields.length,b:r.unresolvedFields.length,c:r.notPublished.length})}</p></div></div><details className="mt-2 text-xs text-slate-600 dark:text-slate-300"><summary className="flex min-h-11 cursor-pointer items-center py-2 sm:min-h-9">{at('نطاق المراجعة والحقول غير المحسومة')}</summary>{r.unverified&&<p>{at('السجل ما زال مصنفاً بحاجة للتحقق.')}</p>}<p className="break-words py-1">{at('مفحوص: {value}',{value:r.checkedFields.length?r.checkedFields.map(f=>at(reviewFieldLabel(f))).join(at('، ')):at('لا يوجد فحص حقول مؤهل')})}</p><p className="break-words py-1">{at('غير محسوم: {value}',{value:r.unresolvedFields.length?r.unresolvedFields.map(f=>at(reviewFieldLabel(f))).join(at('، ')):at('لا توجد قائمة مسجلة؛ ده مش إثبات إن كل الحقول مفحوصة.')})}</p><p className="break-words py-1">{at('مش منشورة على الموقع الرسمي: {value}',{value:r.notPublished.length?r.notPublished.map(f=>at(reviewFieldLabel(f))).join(at('، ')):at('لا يوجد')})}</p>{r.sourceUrl&&<a href={r.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center py-2 text-brand underline sm:min-h-9">{at('مصدر فحص الحقول')}</a>}</details></div>)}</div>}
    </div>
    <Card title={at('سجل العمليات الإدارية')} actions={<div className="flex gap-2"><Button onClick={exportLogCsv} disabled={!visibleLog.length} title={!visibleLog.length?at('نتائج البحث في المحمّل: {n}، مش بحث شامل في قاعدة البيانات.',{n:0}):undefined}>{at('تصدير CSV (المعروض)')}</Button><Button onClick={()=>loadLog(false)} disabled={logState==='loading'}>{at('تحديث السجل')}</Button></div>}>
      {logState==='loading'&&<p role="status" className="text-sm">{at('جاري تحميل السجل…')}</p>}
      {logError&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{logError}<button type="button" disabled={logState==='loading'} onClick={()=>loadLog(logRetry.current.append,logRetry.current.scope)} className="ms-2 inline-flex min-h-11 items-center px-2 underline sm:min-h-9">{at('إعادة محاولة السجل')}</button></p>}
      <label className="block text-xs font-bold">{at('نطاق العمليات')}<select aria-label={at('نطاق العمليات')} value={logScope} disabled={logState==='loading'} onChange={e=>loadLog(false,e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-white p-2 dark:bg-night"><option value="dated">{at('السجلات المؤرخة')}</option><option value="all">{at('كل العمليات بالهوية، يشمل بدون تاريخ')}</option></select></label>
      <label className="block text-xs">{at('بحث في الإجراء أو المنفّذ أو التفاصيل، في المحمّل فقط')}<input aria-label={at('بحث في العمليات المحملة')} placeholder={at('بحث في المحمّل: الإجراء أو المنفّذ أو التفاصيل')} value={logSearch} onChange={e=>setLogSearch(e.target.value)} dir="auto" className="min-h-11 w-full rounded-xl border border-line bg-white p-2 text-xs dark:bg-night"/></label>
      {(logState==='ready'||log.length>0)&&<p className="text-xs" title={at('50 في الدفعة. {order} الدفعات مش لقطة ثابتة.',{order:at(logScope==='all'?'ترتيب الهوية، يشمل السجلات بدون تاريخ، مش ترتيب زمني.':'ترتيب حقل التاريخ في قاعدة البيانات ثم الهوية.')})}>{at('محمّل {n} عملية',{n:log.length})}</p>}
      {logSearch.trim()&&<p className="text-xs">{at('نتائج البحث في المحمّل: {n}، مش بحث شامل في قاعدة البيانات.',{n:visibleLog.length})}</p>}
      {logMore&&<Button disabled={logState==='loading'} onClick={()=>loadLog(true)}>{at('تحميل 50 عملية إضافية')}</Button>}
      {(logState==='ready'||log.length>0)&&(!log.length?<p className="text-sm text-slate-500 dark:text-slate-400">{logScope==='all'?at('مفيش عمليات متسجلة لسه. أول إجراء من اللوحة (حفظ أو نشر أو حذف) بيظهر هنا لوحده، بسجل مين عمله ووقت إيه.'):at('مفيش عمليات مؤرخة في القراءة دي. غيّر النطاق إلى «كل العمليات بالهوية» لعرض السجلات اللي من غير تاريخ.')}</p>:!visibleLog.length?<p className="text-sm text-slate-500 dark:text-slate-400">{at('نتائج البحث في المحمّل: {n}، مش بحث شامل في قاعدة البيانات.',{n:0})}</p>:<ul className="space-y-2">
        {visibleLog.map(row=><li key={row.id} className="break-words rounded-xl bg-paper p-3 text-xs dark:bg-night">
          <p className="font-bold" dir="auto">{auditActionLabel(row.action).startsWith('عملية غير معروفة: ')?at('عملية غير معروفة: {action}',{action:row.action}):at(auditActionLabel(row.action))}</p>
          {/* Muse's Integrations note: the detail printed as a bare token glued to the row, so «cardTemplates» or a
              file path read as a stray word. It carries its own label now, and a long path breaks at its own
              separators instead of being cut by hand. */}
          {row.detail && <p className="mt-1 break-words text-slate-600 dark:text-slate-300"><span className="text-slate-500 dark:text-slate-400">{at('التفاصيل: ')}</span><bdi dir="auto">{row.detail}</bdi></p>}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-slate-500 dark:text-slate-400">
            <bdi>{row.by||row.actor||at('المنفّذ غير مسجل')}</bdi>
            {Number.isFinite(row.date?.getTime())&&<time dateTime={row.date.toISOString()}>{arDateTime(row.date,{lang})}</time>}
          </div>
        </li>)}
      </ul>)}
    </Card>
  </div>
}
