import { arDateTime } from './utils/dateFormat.js'
import { errorText } from './admin/serverErrorText'
import OsmSourceReview from './admin/OsmSourceReview'
import { useEffect, useRef, useState } from 'react'
import { Activity, AlertTriangle, Clock, Play, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, setDoc, startAfter, documentId, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase'
import { readAdminSource, sourceMessage } from './admin/sourceStatus'
import CardState from './admin/CardState'
import { withDeadline } from './admin/queueState'
import { AUTOMATION_JOBS_CACHE_KEY, jobsKnown, jobsMapFrom, jobsPayload } from './admin/automationJobsStore'
import { readDocumentNow } from './utils/confirmedWrite'
import { adminApi } from './admin/api'
import { Button, Empty, PageHeader } from './admin/ui'
import {IMPLEMENTED_AUTOMATION_JOBS,MANUAL_ONLY_AUTOMATION_JOBS} from './utils/automationJobs'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import { adminDir, adminText } from './admin/adminI18n'
const formatRunDate=(value,lang='ar')=>{try{const d=typeof value?.toDate==='function'?value.toDate():typeof value==='object'&&Number.isFinite(value?.seconds)?new Date(value.seconds*1000):new Date(value);return value&&Number.isFinite(d.getTime())?arDateTime(d,{lang}):''}catch{return ''}}
import { AUTOMATION_JOBS, runDeterministicWatchdog, VERIFIED_PORTAL_SOURCES as VERIFIED_SOURCES } from './utils/automationCatalog'
import { dmy } from './utils/dateFormat.js'

export default function AdminAutomation({ setMsg,canReviewCommunity=false,canReviewSchools=false,lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  // The server copy under settings/automationJobs is the truth. This local value is only the last thing this browser
  // saw: it fills the cards while the read is in flight, and it is labelled as unconfirmed once the read fails.
  const [jobsState, setJobsState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(AUTOMATION_JOBS_CACHE_KEY) || '{}')
    } catch {
      return {}
    }
  })
  const [jobsSource, setJobsSource] = useState('loading')
  const [jobsSave, setJobsSave] = useState('idle')
  const [runs, setRuns] = useState([])
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false)
  const [historyState, setHistoryState] = useState('loading')
  const [historyScope,setHistoryScope]=useState('dated')
  const historyScopeRef=useRef('dated'),historyRevision=useRef(0),historyRetry=useRef({append:false,scope:'dated'})
  const [busyJob, setBusyJob] = useState('')
  const [lastReport, setLastReport] = useState(null)

  const operationLock=useRef(false),historyLock=useRef(false)
  useAdminDraftProtection(false,!!busyJob)
  const loadRuns = async (append=false,scope=historyScopeRef.current) => {
    if(historyLock.current)return
    historyLock.current=true
    const ticket=++historyRevision.current
    historyRetry.current={append,scope}
    setHistoryState('loading')
    try {
      const snap = await withDeadline(getDocsFromServer(query(collection(db, 'automationRuns'), ...(scope==='all'?[orderBy(documentId(),'asc')]:[orderBy('executedAt', 'desc'),orderBy(documentId(),'desc')]),...(append&&historyCursor?[startAfter(historyCursor)]:[]),limit(26))))
      if (snap?.timedOut) throw new Error('timeout')
      if(ticket!==historyRevision.current)return
      const page=snap.docs.slice(0,25)
      historyScopeRef.current=scope;setHistoryScope(scope)
      setRuns(old=>append?[...new Map([...old,...page.map(d=>({...d.data(),id:d.id}))].map(row=>[row.id,row])).values()]:page.map(d=>({...d.data(),id:d.id})))
      setHistoryCursor(page.at(-1)||null);setHistoryMore(snap.docs.length>25)
      setHistoryState('ready')
    } catch { if(ticket===historyRevision.current)setHistoryState('error') }finally{historyLock.current=false}
  }

  useEffect(() => {
    loadRuns()
    return()=>{historyRevision.current++}
  }, [])

  const jobsReads=useRef(0)
  const loadJobs = () => {
    const ticket=++jobsReads.current
    setJobsSource('loading')
    readAdminSource(async()=>{
      const snap=await getDocFromServer(doc(db,'settings','automationJobs'))
      return jobsMapFrom(snap.exists()?snap.data():null)
    }).then(result=>{
      if(ticket!==jobsReads.current)return
      setJobsSource(result.state)
      // An empty answer is a real answer: no flags stored means every job is on, not that the cache should win.
      const value = result.state==='ready' ? result.value : result.state==='empty' ? {} : null
      if(value){setJobsState(value);try{localStorage.setItem(AUTOMATION_JOBS_CACHE_KEY,JSON.stringify(value))}catch{}}
    })
  }

  useEffect(()=>{
    loadJobs()
    return()=>{jobsReads.current++}
  },[])

  const toggleJob = async id => {
    if(operationLock.current||busyJob)return
    if(!jobsKnown(jobsSource)){
      setMsg?.(at('مفاتيح التشغيل ما اتحمّلتش من الخادم، فمينفعش تتغيّر من هنا دلوقتي. اضغط «إعادة قراءة مفاتيح التشغيل».'))
      return
    }
    const cur = jobsState[id]?.enabled !== false
    // Turning a job off stops its daily schedule: that is a decision, not a stray tap on a pill.
    if(cur&&!window.confirm(at('إيقاف الفحص')+': '+at(AUTOMATION_JOBS.find(job=>job.id===id)?.name||id)+'\n'+at('والجدولة اليومية بقت بتقرا الإعداد ده، ومش هتنفّذ المهمة طول ما هو متوقف.')))return
    operationLock.current=true
    const next = {
      ...jobsState,
      [id]: { ...(jobsState[id] || {}), enabled: !cur }
    }
    // Optimistic: the card flips now, the server copy is written behind it, and a refused write flips it back.
    setJobsState(next)
    try { localStorage.setItem(AUTOMATION_JOBS_CACHE_KEY, JSON.stringify(next)) } catch {}
    setJobsSave('saving')
    try {
      const jobsRef=doc(db,'settings','automationJobs')
      await setDoc(jobsRef,{...jobsPayload(next),updatedAt:serverTimestamp(),updatedBy:auth.currentUser?.email||''},{merge:true})
      // A resolved setDoc is a queued write (firebase.js opens Firestore with persistentLocalCache), so
      // «اتحفظ في إعدادات الخادم» waits for the server's own copy to show the flag. A read that fails
      // is a failure, and the catch below already flips the card back and says so.
      const onServer=await readDocumentNow(jobsRef)
      if(onServer?.jobs?.[id]?.enabled!==next[id].enabled)throw new Error('automation-flag-not-confirmed')
      operationLock.current=false
      setJobsSave('saved')
      setMsg?.(at('اتحفظ «{name}» {state} في إعدادات الخادم. {detail}',{name:at(AUTOMATION_JOBS.find(job=>job.id===id)?.name||id),state:at(next[id].enabled?'مفعّل':'متوقف'),detail:at(next[id].enabled?'الجدولة اليومية بتنفّذ المهمة في موعدها.':'والجدولة اليومية بقت بتقرا الإعداد ده، ومش هتنفّذ المهمة طول ما هو متوقف.')}))
    } catch {
      operationLock.current=false
      const reverted = { ...next, [id]: { ...(next[id] || {}), enabled: cur } }
      setJobsState(reverted)
      try { localStorage.setItem(AUTOMATION_JOBS_CACHE_KEY, JSON.stringify(reverted)) } catch {}
      setJobsSave('error')
      setMsg?.(at('التغيير ما اتحفظش في إعدادات الخادم، فرجعنا للحالة الأخيرة المعروفة. جرّب تاني، ولو اتكرر راجع صلاحية الإعدادات.'))
    }
  }

  const executeJobNow = async job => {
    if(operationLock.current||(job.id==='community_moderation'&&!canReviewCommunity)||(job.id==='school_sync'&&!canReviewSchools)||!IMPLEMENTED_AUTOMATION_JOBS.has(job.id)||!jobsKnown(jobsSource)||jobsState[job.id]?.enabled===false)return
    operationLock.current=true;setBusyJob(job.id)
    try {
      const response = await adminApi('/api/automation', { action: 'run_job', jobId: job.id })
      // A disabled job is refused by the flag, not by the account: say which one so nobody goes looking for a role.
      if (!response.ok && response.status === 409 && response.error === 'job_disabled') {
        setMsg?.(at('المهمة متوقفة من إعدادات الخدمة، فالطلب ما اتنفذش. ده مش رفض صلاحية. الحالة اللي عندك ممكن تكون قديمة، اضغط «إعادة قراءة مفاتيح التشغيل».'))
        loadJobs()
        return
      }
      if (!response.ok && (response.status === 401 || response.status === 403)) {
        setMsg?.(at('حسابك معندوش صلاحية لتشغيل المهمة.'))
        return
      }
      const validReport=response.report&&response.report.jobId===job.id&&['success','warning','unavailable','not_implemented','local_fallback'].includes(response.report.status)&&Number.isFinite(response.report.processedCount)&&response.report.processedCount>=0
      const report = response.ok && validReport ? response.report : job.id === 'data_watchdog'
        ? { ...runDeterministicWatchdog(), jobId: job.id, status: 'local_fallback' }
        : { jobId: job.id, status: 'unavailable', executedAt:new Date().toISOString(),summary: { note: at('المهمة ما اتنفذتش.') } }

      setLastReport(report)
      if(report.status==='unavailable'){if(setMsg)setMsg(at('«{name}»: {state}، راجع التقرير.',{name:at(job.name),state:at('غير متاح')}));return}
      const next = {
        ...jobsState,
        [job.id]: {
          ...(jobsState[job.id] || {}),
          enabled: jobsState[job.id]?.enabled !== false,
          lastRunAt: report.executedAt,
          lastStatus: report.status,
          lastDurationMs: report.durationMs,
          lastProcessed: report.processedCount
        }
      }
      setJobsState(next)
      try { localStorage.setItem(AUTOMATION_JOBS_CACHE_KEY, JSON.stringify(next)) } catch {}

      if (response.logged) await loadRuns()

      if (setMsg) {
        if (report.status === 'success') setMsg(at('تم تنفيذ «{name}» ({count} سجل){detail}',{name:at(job.name),count:report.processedCount,detail:response.logged?'':at('، وسجل التشغيل ما اتحفظش.')}))
        else if (report.status === 'local_fallback') setMsg(at('السيرفر غير متاح. تم تشغيل فحص محلي فقط لـ «{name}».',{name:at(job.name)}))
        else if (report.status === 'not_implemented') setMsg(at('«{name}» غير مفعّلة بعد ولم يُنفذ أي عمل.',{name:at(job.name)}))
        else setMsg(at('«{name}»: {state}، راجع التقرير.',{name:at(job.name),state:at(report.status === 'warning' ? 'تحذير' : 'غير متاح')}))
      }
    } catch (e) {
      if (setMsg) setMsg(at('فشل تشغيل المهمة: {error}',{error:errorText(lang, e, at('خطأ غير معروف'), at)}))
    } finally {
      operationLock.current=false;setBusyJob('')
    }
  }

  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader title={at('الأتمتة')} subtitle={at('المدعوم: فحص البيانات المحلية وإعدادات المنظومة، وعينة استخدام المساعد والمجتمع والمدارس، وفحص يدوي محدود لوصول ثلاث صفحات عامة. الباقي غير منفّذ. مفاتيح التشغيل بتتحفظ في إعدادات الخادم (settings/automationJobs) وبتظهر بنفس الحالة على كل الأجهزة، مش تعطيل لجدول الخادم.')}
        actions={<Button onClick={() => executeJobNow(AUTOMATION_JOBS[0])} disabled={!!busyJob || !jobsKnown(jobsSource) || jobsState.data_watchdog?.enabled===false}>{at(busyJob?'جاري التنفيذ...':!jobsKnown(jobsSource)?'الحالة غير معروفة':jobsState.data_watchdog?.enabled===false?'الزر متوقف':'تشغيل فحص جودة البيانات')}</Button>} />
      <OsmSourceReview lang={lang}/>
      {lastReport && <section className="rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-live="polite">
        <h2 className="text-sm font-bold">{at(AUTOMATION_JOBS.find(job=>job.id===lastReport.jobId)?.name||'')}</h2>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
          {at(lastReport.status==='local_fallback'?'فحص محلي لبيانات التطبيق':lastReport.status==='success'?'اكتمل الفحص':lastReport.status==='warning'?'نتائج تحتاج مراجعة':'راجع حالة التنفيذ في السجل')}
          {Number.isFinite(lastReport.processedCount)&&at(' · {count} سجل',{count:lastReport.processedCount})}
          {lastReport.summary?.note&&<span className="block">{at(lastReport.summary.note)}</span>}
          {lastReport.summary?.statusLabel&&<span className="block">{at(lastReport.summary.statusLabel)}</span>}
        </p>
        {lastReport.jobId==='source_health'&&Array.isArray(lastReport.results)&&<div className="mt-3 space-y-2 text-xs">{lastReport.results.map(row=><div key={row.id} className="rounded-lg border p-3"><a href={row.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline" >{at(row.label)}</a><p>{at(({reachable:'صفحة عامة قابلة للوصول، لم نتحقق من بياناتها',challenge:'صفحة منع أو تحدي، المحتوى غير متحقق',redirect_review:'تحويل لموقع مختلف، يحتاج مراجعة',unverified_content:'استجابة قصيرة، المحتوى غير متحقق',unavailable:'القراءة غير متاحة، مش دليل أن الموقع متعطل'})[row.status]||'غير متحقق')}</p><bdi className="block break-all">{dmy(row.checkedAt)}</bdi></div>)}</div>}
        {Array.isArray(lastReport.candidates)&&lastReport.jobId==='community_moderation'&&<div className="mt-3 space-y-2 text-xs"><p>{at('مرشحات للمراجعة فقط، افتح قسم المجتمع وافحص الهوية والمحتوى قبل أي قرار. السجلات بدون تاريخ الترتيب مش ضمن العينة.')}</p>{lastReport.candidates.map(row=><div key={row.postId} className="rounded-lg border border-line p-2 dark:border-night-line"><bdi className="block break-all">{row.postId}</bdi><p>{row.reasons.map(reason=>at({duplicate_text_sample:'نص متكرر داخل العينة',member_safety_report:'بلاغ عضو: إساءة أو بيانات شخصية',member_report:'بلاغ عضو'}[reason]||reason)).join(' · ')}</p><p>{at('{n} بلاغ ضمن العينة',{n:row.reportIds.length})}</p></div>)}</div>}
        {lastReport.jobId==='school_sync'&&Array.isArray(lastReport.candidates)&&<div className="mt-3 space-y-2 text-xs"><p>{at('تاريخ نسخة المصدر المسجل:')} <bdi dir="ltr" className="block break-all">{lastReport.sourceSnapshotAt||at('غير متاح')}</bdi>{at('، مش تاريخ تحقق جديد.')}</p><p>{at('اختلافات للمراجعة فقط، مش اختيار تلقائي للقيمة الصحيحة.')}</p>{lastReport.candidates.map(row=><div key={row.schoolId} className="rounded-lg border p-2"><bdi className="block break-all">{row.schoolId}</bdi><p>{row.fields.map(field=>at({name:'الاسم',type:'النوع',gov:'المحافظة',area:'المنطقة',address:'العنوان',phone:'الهاتف',url:'الموقع',fees:'نص المصروفات'}[field]||field)).join(' · ')}</p></div>)}<p>{['matched','unmatched','ambiguousCount'].every(key=>Number.isFinite(lastReport.summary?.[key]))?at('مطابقات الهوية: {matched} · بدون هوية مقابلة: {unmatched} · هويات مصدر مكررة: {ambiguous}',{matched:lastReport.summary.matched,unmatched:lastReport.summary.unmatched,ambiguous:lastReport.summary.ambiguousCount}):at('أعداد المطابقة مش مسجّلة في التقرير.')}</p></div>}
      </section>}

      {/* Manual job controls */}
      <section data-testid="automation-jobs-source" aria-live="polite" className="rounded-2xl border border-line bg-white p-4 text-xs dark:border-night-line dark:bg-night-2">
        {jobsKnown(jobsSource)
          ? <p className="text-slate-600 dark:text-slate-300">{at('مفاتيح التشغيل محمّلة من إعدادات الخادم (settings/automationJobs)، وأي تغيير بيتحفظ فيها.')}{at(jobsSave==='saving'?' جاري الحفظ…':jobsSave==='saved'?' آخر تغيير اتحفظ.':jobsSave==='error'?' آخر تغيير ما اتحفظش.':'')}</p>
          : jobsSource==='loading'
            ? <p role="status" className="text-slate-600 dark:text-slate-300">{at('جاري تحميل مفاتيح التشغيل من الخادم… الحالة الظاهرة تحت من ذاكرة المتصفح ولسه مش مؤكدة.')}</p>
            : <div role="alert" className="space-y-1"><p className="font-bold text-amber-900 dark:text-amber-100">{at('تعذر تحميل مفاتيح التشغيل من الخادم: {detail}. الحالة الظاهرة تحت محفوظة على المتصفح ده ومش مؤكدة، والتغيير متوقف لحد ما القراءة تنجح.',{detail:at(sourceMessage(jobsSource))})}</p><button type="button" className="inline-flex min-h-11 items-center px-2 font-bold text-brand underline sm:min-h-9" onClick={loadJobs}>{at('إعادة قراءة مفاتيح التشغيل')}</button></div>}
      </section>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {AUTOMATION_JOBS.map(job => {
          const st = jobsState[job.id] || {}
          const known = jobsKnown(jobsSource)
          const enabled = st.enabled !== false
          const isRunning = busyJob === job.id
          const denied=job.id==='community_moderation'&&!canReviewCommunity||job.id==='school_sync'&&!canReviewSchools
          // The day a run happened, not just the clock time: a run from three days ago must not read as this evening's.
          const lastRun=formatRunDate(st.lastRunAt,lang)
          return (
            <div key={job.id} className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-nile dark:text-white">{at(job.name)}</h3>
                  <button
                    type="button"
                    aria-pressed={known&&enabled}
                    disabled={!!busyJob||jobsSave==='saving'||denied||!known||!IMPLEMENTED_AUTOMATION_JOBS.has(job.id)}
                    onClick={() => toggleJob(job.id)}
                    className={`min-h-11 sm:min-h-9 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      known && enabled ? 'bg-mint-wash text-brand dark:bg-brand/20 dark:text-mint' : 'bg-slate-200 text-slate-600 dark:bg-night dark:text-slate-400'
                    }`}
                  >
                    {known && enabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                    <span>{at(!IMPLEMENTED_AUTOMATION_JOBS.has(job.id)?(MANUAL_ONLY_AUTOMATION_JOBS.has(job.id)?'يدوي فقط':'غير منفّذ'):denied?'يحتاج صلاحية القسم':!known?'الحالة غير معروفة':enabled ? 'شغالة' : 'متوقف')}</span>
                  </button>
                </div>
                <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{at(job.description)}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="rounded-lg bg-paper px-2 py-0.5 font-mono dark:bg-night">{at('تشغيل يدوي من هنا')}</span>
                  <span className="rounded-lg bg-paper px-2 py-0.5 dark:bg-night">{at('مفيش إعادة تلقائية من الشاشة')}</span>
                  {lastRun && (
                    <span className="rounded-lg bg-mint-wash/60 px-2 py-0.5 font-bold text-brand dark:bg-brand/15 dark:text-mint">
                      {at('آخر تشغيل: {when} · {duration} · {count}',{when:lastRun,duration:Number.isFinite(st.lastDurationMs)?`${st.lastDurationMs} ${at('م.ث')}`:at('المدة مش مسجّلة'),count:Number.isFinite(st.lastProcessed)?at('{n} سجل',{n:st.lastProcessed}):at('عدد السجلات مش مسجّل')})}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-2.5 dark:border-night-line">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald">
                  <ShieldCheck size={13} />{at('لا ينشر أي تعديل بدون مراجعة المشرف')}</span>
                <button
                  type="button"
                  disabled={!known || !enabled || !!busyJob||denied||!IMPLEMENTED_AUTOMATION_JOBS.has(job.id)}
                  onClick={() => executeJobNow(job)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50 sm:min-h-9"
                >
                  <Play size={12} />
                  <span>{at(denied?'يحتاج صلاحية القسم':isRunning ? 'جاري التنفيذ...' : !IMPLEMENTED_AUTOMATION_JOBS.has(job.id)?(MANUAL_ONLY_AUTOMATION_JOBS.has(job.id)?'يدوي فقط — الطابور بيتغذّى من الرادار':'غير منفّذ'):!known?'الحالة غير معروفة':!enabled?'الزر متوقف':busyJob?'جاري التنفيذ...':'تشغيل يدوي الآن')}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      
      {/* Interactive Official Government Portals Registry & Health Monitor */}
      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-nile dark:text-white">{at('🌐 قائمة روابط مراجع الدليل ({n} بوابة)',{n:VERIFIED_SOURCES.length})}</h3>
            <p className="text-xs text-slate-500">{at('قائمة مراجع، فيها مواقع جهات ومصادر تجميعية. فتح الرابط مش إثبات مراجعة أو توفر حالي.')}</p>
          </div>
          <span className="rounded-full bg-mint-wash px-3 py-1 text-xs font-extrabold text-brand dark:bg-brand/20 dark:text-mint">{at('قائمة مراجع للبوابات المسجّلة')}</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 text-xs">
          {VERIFIED_SOURCES.map((src, i) => (
            <div key={src.sourceId || src.id || i} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
              <div className="min-w-0">
                <p className="truncate font-bold text-nile dark:text-white">{at(src.label)}</p>
                <p className="truncate text-xs text-slate-500"><bdi dir="ltr">{src.domain}</bdi> · {at('بدون فحص حي هنا')}</p>
              </div>
              <a href={src.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand dark:text-mint sm:min-h-9">{at('فتح المصدر ↗')}</a>
            </div>
          ))}
        </div>
      </div>

      {/* Execution History Log */}
      <div className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-nile dark:text-white">{at('📜 سجل تشغيل المهام')}</h3>
          <button type="button" onClick={()=>loadRuns(false)} disabled={historyState==='loading'||!!busyJob} className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-brand underline sm:min-h-9">{at(historyState==='loading'?'بيتحمّل…':'تحديث السجل')}</button>
        </div>
        <label className="block text-xs font-bold">{at('نطاق سجل التشغيل')}<select aria-label={at('نطاق سجل التشغيل')} className="mt-2 block w-full rounded-xl border border-line bg-white px-2 py-3 dark:bg-night" value={historyScope} disabled={historyState==='loading'||!!busyJob} onChange={e=>loadRuns(false,e.target.value)}><option value="dated">{at('المؤرخ بالأحدث')}</option><option value="all">{at('كل التشغيلات بالهوية، يشمل بدون تاريخ')}</option></select></label>
        {historyState==='ready'&&<p className="text-xs text-slate-500 dark:text-slate-300" title={at('25 في الدفعة. {detail} القراءة مش لقطة ثابتة لكل التاريخ.',{detail:at(historyScope==='all'?'ترتيب الهوية، يشمل اللي بدون تاريخ، مش ترتيب زمني.':'ترتيب تاريخ التنفيذ ثم الهوية، السجلات بدون تاريخ تنفيذ مش ضمن القراءة.')})}>{at('محمّل {n} تشغيل',{n:runs.length})}</p>}
        <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs">
          {runs.map(r => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 dark:bg-night">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{at(({success:'اكتمل',warning:'تحذير',unavailable:'غير متاح',not_implemented:'غير منفّذ',local_fallback:'فحص محلي'})[r.status]||'حالة غير معروفة')}</span>
                <span className="font-bold text-nile dark:text-mint">{at(AUTOMATION_JOBS.find(job=>job.id===r.jobId)?.name||r.jobId||'مهمة مش مسجّلة')}</span>
                <span className="text-slate-500">{at('{count} · {duration}',{count:Number.isFinite(r.processedCount)?at('عولج {n} سجل',{n:r.processedCount}):at('عدد السجلات مش مسجّل'),duration:Number.isFinite(r.durationMs)?`${r.durationMs} ${at('م.ث')}`:at('المدة مش مسجّلة')})}</span>
              </div>
              <span className="text-xs text-slate-400"><bdi>{formatRunDate(r.executedAt,lang)}</bdi></span>
            </div>
          ))}
          <CardState lang={lang}
            state={historyState}
            empty={!runs.length}
            text={historyState==='error'?at('تعذر تحميل دفعة السجل. اللي اتحمّل قبل كده محفوظ، مش إثبات لحالة الخادم دلوقتي.'):historyState==='ready'?(historyScope==='all'?at('مفيش مهام مسجلة لحد دلوقتي.'):at('المؤرخ بالأحدث')+' — '+at('كل التشغيلات بالهوية، يشمل بدون تاريخ')):''}
            next={at(historyState==='ready'?'أول تشغيل لمهمة من فوق هيظهر هنا بنتيجته.':historyState==='error'?'دوس «إعادة محاولة سجل التشغيل» وجرّب تاني.':'دوس «تحديث السجل».')}
            action={historyState==='error'?<button type="button" className="inline-flex min-h-11 items-center px-2 underline sm:min-h-9" onClick={()=>loadRuns(historyRetry.current.append,historyRetry.current.scope)}>{at('إعادة محاولة سجل التشغيل')}</button>:null}
          />
        </div>
        {historyMore&&<Button disabled={historyState==='loading'||!!busyJob} onClick={()=>loadRuns(true)}>{at('تحميل 25 تشغيل أقدم')}</Button>}
      </div>
    </div>
  )
}
