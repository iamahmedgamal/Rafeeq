import { useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, FileUp, Activity } from 'lucide-react'
import { Button, Card, PageHeader, Empty, inputCls } from './ui'
import { adminApi } from './api'
import { MAX_FILE, METRICS, decodeReport, parsePlayReport } from './playAnalyticsData'
import PlaySection from './PlaySection'
import { buildPlaySection } from './playSectionModel'
import { readSnapshot, writeSnapshot } from './playSnapshot'

const KINDS={installs:['التثبيتات والإزالات','Installs & uninstalls'],store:['أداء صفحة المتجر','Store listing performance'],ratings:['التقييمات','Ratings'],sales:['المبيعات التقديرية','Estimated sales'],earnings:['الأرباح المسجلة','Earnings ledger'],crash:['الأعطال','Crash rate'],anr:['عدم الاستجابة','ANR rate'],startup:['بدء التشغيل','Slow start']}
const f=(n,unit,scope)=>n===null||n===undefined?'—':unit==='ratio'?(n*100).toLocaleString('en-US',{maximumFractionDigits:3})+'%':unit==='money'?n.toLocaleString('en-US',{maximumFractionDigits:6})+' '+scope:unit==='stars'?n.toLocaleString('en-US',{maximumFractionDigits:2})+' / 5':n.toLocaleString('en-US',{maximumFractionDigits:0})
const id=r=>r.kind+'|'+r.source
const label=(lang,p)=>p[lang==='en'?1:0]
function scopeKey(report){
 const scopes=[...new Set(report.rows.map(x=>x.scope))]
 return scopes.includes('all reported')?'all reported':scopes.length===1?scopes[0]:''
}
function Chart({rows,metric,lang,scope}){
 const field=METRICS[metric],vals=rows.map(r=>r.metrics[metric]),valid=vals.filter(Number.isFinite)
 const max=Math.max(0,...valid),min=Math.min(0,...valid),span=max-min||1
 const baseline=110-100*(0-min)/span
 const w=320,step=w/Math.max(rows.length,1),bar=Math.max(1,step-2)
 return <div>
  <p className="text-xs font-semibold text-nile dark:text-white">{field[lang==='en'?'en':'ar']}</p>
  {!valid.length?<p className="py-8 text-xs text-slate-500">{lang==='en'?'No reported values':'مفيش قيم متاحة في التقرير'}</p>:<svg role="img" aria-label={(lang==='en'?'Daily values: ':'القيم اليومية: ')+field[lang==='en'?'en':'ar']} viewBox="0 0 320 124" className="mt-2 h-28 w-full text-brand" preserveAspectRatio="none">
   <line x1="0" x2={w} y1={baseline} y2={baseline} stroke="currentColor" strokeOpacity=".3"/>
   {vals.map((v,i)=>Number.isFinite(v)?<rect key={rows[i].date} x={i*step} y={v>=0?baseline-Math.max(1,100*v/span):baseline} width={bar} height={Math.max(1,100*Math.abs(v)/span)} rx="1" fill={v<0?'#be123c':'currentColor'}><title>{rows[i].date}: {f(v,field.unit,scope)}</title></rect>:null)}
  </svg>}
  <p dir="ltr" className="flex justify-between text-xs text-slate-500"><span>{rows[0]?.date}</span><span>{rows.at(-1)?.date}</span></p>
 </div>
}
function timeline(rows,metrics,range){
 const end=rows.at(-1)?.date
 if(!end)return []
 const endMs=Date.parse(end+'T00:00:00Z'),startMs=Math.max(Date.parse(rows[0].date+'T00:00:00Z'),endMs-(Number(range)-1)*86400000)
 const map=new Map(rows.map(r=>[r.date,r]))
 const out=[]
 for(let t=startMs;t<=endMs;t+=86400000){const date=new Date(t).toISOString().slice(0,10);out.push(map.get(date)||{date,metrics:Object.fromEntries(metrics.map(k=>[k,null]))})}
 return out
}
export default function AdminPlayAnalytics({lang='ar',request=adminApi}){
 const t=(ar,en)=>lang==='en'?en:ar
 const [reports,setReports]=useState([]),[selected,setSelected]=useState(''),[scope,setScope]=useState(''),[range,setRange]=useState('30')
 const [rafeeqUsers,setRafeeqUsers]=useState(null)
 const [releaseSnapshot,setReleaseSnapshot]=useState(null)
 const [liveReleases,setLiveReleases]=useState(null)
 const [reviews,setReviews]=useState(null)
 const [reviewsState,setReviewsState]=useState('unloaded')
 const [reviewsReadAt,setReviewsReadAt]=useState('')
 const [reviewsWhy,setReviewsWhy]=useState('')
 const [status,setStatus]=useState('idle'),[errors,setErrors]=useState([]),[importError,setImportError]=useState(''),[version,setVersion]=useState(''),[syncInfo,setSyncInfo]=useState(null)
 const busy=useRef(false),fileBusy=useRef(false),fileRef=useRef(null)
 const active=reports.find(r=>id(r)===selected)||null
 const scopes=active?[...new Set(active.rows.map(x=>x.scope))]:[]
 const reportScope=active&&scopes.includes(scope)?scope:active?scopeKey(active):''
 const scopeRows=active?.rows.filter(r=>r.scope===reportScope)||[]
 const metricKeys=active?[...new Set(active.rows.flatMap(r=>Object.keys(r.metrics)))].filter(k=>METRICS[k]):[]
 const rows=timeline(scopeRows,metricKeys,range),latest=rows.at(-1)
 const selectReport=r=>{setSelected(id(r));setScope(scopeKey(r))}
 const addReports=(next,replaceRemote=false)=>{
   setReports(old=>{
    const retained=replaceRemote?old.filter(x=>x.local):old
    const map=new Map(retained.map(x=>[id(x),x]));next.forEach(x=>map.set(id(x),x));return [...map.values()].slice(-12)
   })
   if(next.length)selectReport(next[0])
 }
 const importFile=async event=>{
  const file=event.target.files?.[0];event.target.value=''
  if(!file||fileBusy.current)return
  fileBusy.current=true;setImportError('')
  try{
   if(file.size>MAX_FILE||!file.name.toLowerCase().endsWith('.csv'))throw Error()
   const report=parsePlayReport(decodeReport(await file.arrayBuffer()),{source:'CSV · '+file.name.slice(0,100)})
   addReports([{...report,local:true}])
  }catch{setImportError(t('الملف غير مدعوم أو فيه قيم غير سليمة. اختار CSV الأصلي من Google Play (حد أقصى 8 MB).','Invalid or unsupported report. Choose the original Google Play CSV (8 MB maximum).'))}
  finally{fileBusy.current=false}
 }
 const refresh=async()=>{
  if(busy.current||version&&!/^\d{1,10}$/.test(version))return
  busy.current=true;setStatus('loading');setErrors([])
  try{
   const r=await request('/api/health',{action:'play_analytics',version},30000)
   if(!r.ok){setStatus('error');return}
   if(!r.configured){setStatus('not_configured');return}
   const next=Array.isArray(r.reports)?r.reports:[]
   if(!next.length){setStatus(r.failed?.length?'error':'empty');setErrors(r.failed||[]);return}
   addReports(next,true);setErrors(r.failed||[]);setSyncInfo({loadedAt:r.loadedAt,cached:r.cached,version:version||'all'})
   if(Array.isArray(r.releases)&&r.releases.length)setReleaseSnapshot(writeSnapshot(r.releases,r.loadedAt||new Date().toISOString()))
   // Release state is a second read: it comes from the Publisher API, not the reporting one.
   try{
    const rel=await request('/api/health',{action:'play_releases'},20000)
    if(rel&&rel.ok&&Array.isArray(rel.releases)&&rel.releases.length){setLiveReleases(rel.releases);setReleaseSnapshot(writeSnapshot(rel.releases,rel.readAt||new Date().toISOString()))}
   }catch{}
   // Written reviews are a third read, and their three outcomes stay apart: rows, a real zero, or a
   // source we could not reach with the reason attached.
   try{
    const rev=await request('/api/health',{action:'play_reviews'},20000)
    if(rev&&rev.ok&&Array.isArray(rev.reviews)){
     setReviews(rev.reviews);setReviewsReadAt(rev.readAt||new Date().toISOString());setReviewsState(rev.reviews.length?'ready':'empty');setReviewsWhy('')
    }else{
     const code=rev&&rev.code
     setReviews(null);setReviewsState('unavailable')
     setReviewsWhy(code==='not_configured'?'مفتاح حساب خدمة Play مش متضبط على السيرفر (PLAY_SERVICE_ACCOUNT_JSON).':code==='forbidden'?'حساب الخدمة مش عنده صلاحية على التطبيق في Play Console.':'جوجل ما ردّتش على طلب المراجعات.')
    }
   }catch{setReviews(null);setReviewsState('unavailable');setReviewsWhy('تعذر الوصول لخدمة المراجعات.')}
   setStatus(r.failed?.length?'partial':'ready')
  }catch{setStatus('error')}finally{busy.current=false}
 }
 const autoLoaded=useRef(false)
 // Release state has no API behind it, so the last console read comes back with its own timestamp.
 useEffect(()=>{setReleaseSnapshot(readSnapshot())},[])
 // The section shows live console figures, so the reports are read when the screen opens instead of
 // waiting for a click. A failed read leaves the last state; it never produces a number of its own.
 useEffect(()=>{if(autoLoaded.current)return;autoLoaded.current=true;refresh()},[]) // eslint-disable-line react-hooks/exhaustive-deps
 // «من عندنا» is the one figure that is not from Play, so it comes from our own account summary.
 useEffect(()=>{
  let alive=true
  ;(async()=>{
   try{const v=await request('/api/account',{action:'auth_stats'},10000);if(alive&&v&&v.ok&&Number.isFinite(v.total))setRafeeqUsers(v.total)}catch{}
  })()
  return()=>{alive=false}
 },[]) // eslint-disable-line react-hooks/exhaustive-deps
 const playModel=useMemo(()=>buildPlaySection({reports,loadedAt:syncInfo&&syncInfo.loadedAt,status,rafeeqUsers,releases:liveReleases,snapshot:releaseSnapshot,reviews,reviewsState,reviewsReadAt,reviewsWhy,lang}),[reports,syncInfo,status,rafeeqUsers,liveReleases,releaseSnapshot,reviews,reviewsState,reviewsReadAt,reviewsWhy,lang])
 const stateText={idle:t('مفيش مزامنة لسه.','Not synced yet.'),loading:t('جاري جلب التقارير…','Fetching reports…'),not_configured:t('اتصال Google Play مش متضبط. تقدر تستورد ملفات CSV دلوقتي.','Google Play connection not configured. CSV import is available now.'),empty:t('الاتصال شغال لكن مفيش تقارير متاحة.','Connected; no reports available.'),error:t('تعذر جلب التقارير. أي بيانات سابقة لسه قديمة.','Reports unavailable. Any previous results are stale.'),partial:t('بعض المصادر لم تُحمّل. راجع القائمة قبل المقارنة.','Some sources failed. Check availability before comparing.'),ready:t('تم تحميل التقارير المتاحة.','Available reports loaded.')}
 return <div className="space-y-4" data-testid="play-analytics">
  <PageHeader subtitle={t('أرقام Google Play الرسمية فقط، منفصلة عن مستخدمي رفيق ودفع InstaPay وPayPal. مش بنعرض هويات اللي نزّلوا التطبيق.','Official Google Play aggregates only, separate from Rafeeq users and InstaPay/PayPal. Individual downloader identities are not available.')} actions={<>
   <Button variant="primary" onClick={refresh} disabled={status==='loading'||!!version&&!/^\d{1,10}$/.test(version)}><RefreshCw size={15}/>{t('تحديث يدوي','Refresh')}</Button>
   <Button onClick={()=>fileRef.current?.click()}><FileUp size={15}/>{t('استيراد CSV','Import CSV')}</Button>
   <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={importFile} aria-label={t('استيراد تقرير Google Play','Import Google Play report')}/>
  </>}/>
  <PlaySection lang={lang} model={playModel}/>
  <Card title={t('المصدر وحالة المزامنة','Source and sync status')} subtitle={t('تقارير الإحصائيات قد تتأخر 3–7 أيام. المبيعات تقديرية؛ الأرباح شهرية وليست إيداعًا بنكيًا.','Statistics can lag 3–7 days. Sales are estimated; monthly earnings are not a bank payout.')}>
   <div className="grid gap-3 sm:grid-cols-2">
    <div><p role="status" className="font-semibold text-sm text-nile dark:text-white">{stateText[status]}</p>
     {syncInfo&&<p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t('آخر مزامنة ناجحة','Last successful sync')}: <span dir="ltr">{syncInfo.loadedAt}</span> {syncInfo.cached&&t('(نسخة مؤقتة)','(cached)')}</p>}
     {!!errors.length&&<p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{t('مصادر لم تُحمّل:','Failed sources:')} {errors.map(x=>x.source).join(' · ')}</p>}
    </div>
    <label className="text-xs font-semibold">{t('رقم الإصدار (Android vitals فقط، اختياري)','Version code (Android vitals only, optional)')}<input dir="ltr" className={inputCls+' mt-1 w-full'} inputMode="numeric" maxLength={10} value={version} onChange={e=>setVersion(e.target.value)} placeholder={t('كل الإصدارات','All versions')}/></label>
   </div>
   {importError&&<p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{importError}</p>}
   <p className="mt-3 text-xs leading-6 text-slate-600 dark:text-slate-400">{t('الاستيراد بيحفظ المجاميع في الشاشة الحالية بس. فك ضغط ملف المبيعات أو الأرباح الأول؛ لا يُرفع CSV للخادم. التقارير المقسمة لا تُجمع على أنها إجمالي عالمي.','Import keeps aggregates in this screen only. Unzip sales or earnings reports first; CSV is not uploaded. Segmented reports are not summed into a worldwide total.')}</p>
  </Card>
  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
   {Object.entries(KINDS).map(([kind,names])=>{
     const r=[...reports].reverse().find(x=>x.kind===kind)
     return <button type="button" key={kind} onClick={()=>r&&selectReport(r)} disabled={!r} className={'text-start rounded-lg border border-line bg-white dark:bg-night-2 dark:border-night-line px-3 py-3 min-w-0 '+(r&&active&&id(active)===id(r)?'ring-2 ring-brand':'')}><span className="block text-xs font-semibold text-nile dark:text-white">{label(lang,names)}</span><span className="block mt-2 text-xs text-slate-600 dark:text-slate-300">{r?(r.through?t('البيانات حتى','Data through')+' '+r.through:t('التقرير فارغ','Empty report')):t('غير متاح','Unavailable')}</span></button>
   })}
  </div>
  {!active?<Card><Empty title={t('مفيش تقارير معروضة','No reports loaded')} body={t('حدّث الاتصال أو استورد تقريرًا أصليًا. الأرقام الغائبة لا تعني صفر.','Refresh the connection or import an original report. Missing figures are not zero.')}/></Card>:<Card title={label(lang,KINDS[active.kind])} subtitle={active.source} actions={<Button size="sm" variant="ghost" onClick={()=>{setReports(old=>old.filter(r=>id(r)!==id(active)));setSelected('');setScope('')}}>{t('إخفاء التقرير','Remove report')}</Button>}>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="text-xs">{t('التقرير','Report')}<select className={inputCls+' mt-1 w-full'} value={id(active)} onChange={e=>selectReport(reports.find(r=>id(r)===e.target.value))}>{reports.map(r=><option key={id(r)} value={id(r)}>{label(lang,KINDS[r.kind])} · {r.through||'—'} · {r.source}</option>)}</select></label>
      <label className="text-xs">{t('النطاق / العملة','Scope / currency')}<select className={inputCls+' mt-1 w-full'} value={reportScope} onChange={e=>setScope(e.target.value)}><option value="">{t('اختار نطاق واحد','Select one scope')}</option>{scopes.map(s=><option key={s} value={s}>{s==='all reported'?t('كل ما ورد في التقرير','All reported'):s}</option>)}</select></label>
      <label className="text-xs">{t('الفترة','Period')}<select className={inputCls+' mt-1 w-full'} value={range} onChange={e=>setRange(e.target.value)}><option value="7">7 {t('أيام','days')}</option><option value="30">30 {t('يوم','days')}</option><option value="62">62 {t('يوم','days')}</option></select></label>
    </div>
    <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{t('تاريخ تحميل هذا التقرير','Report loaded')}: <span dir="ltr">{active.loadedAt}</span> · {t('البيانات حتى','Data through')}: <span dir="ltr">{active.through||'—'}</span> · {t('المنطقة الزمنية حسب المصدر','Timezone per source')}: {active.kind==='sales'?'UTC':active.kind==='earnings'||['crash','anr','startup'].includes(active.kind)?'America/Los_Angeles':t('تاريخ التقرير كما هو','as reported')}</p>
    {!!active.unattributed&&<p className="mt-2 text-xs text-amber-800 dark:text-amber-200">{t('تم استبعاد قيود من غير معرّف التطبيق؛ الأرباح المعروضة ليست صافي الإيداع الكامل.','Unattributed ledger entries excluded; reported earnings are not full net payout.')} ({active.unattributed})</p>}
    {!reportScope||!rows.length?<Empty title={t('اختار نطاق فيه بيانات','Select a populated scope')} body={t('الصفوف الناقصة لا تتحول لأصفار.','Missing rows are not converted to zero.')}/>:<>
     <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metricKeys.map(k=><div key={k} className="rounded-lg border border-line dark:border-night-line p-3"><p className="text-xs text-slate-600 dark:text-slate-300">{METRICS[k][lang==='en'?'en':'ar']}</p><p dir="ltr" className="mt-2 text-xl font-bold text-nile dark:text-white rf-num">{f(latest?.metrics[k],METRICS[k].unit,reportScope)}</p><p className="mt-1 text-xs text-slate-500">{t('آخر يوم في النطاق','Latest day in scope')}: {latest?.date}</p></div>)}
     </div>
     <div className="mt-5 grid gap-4 lg:grid-cols-2">{metricKeys.map(k=><Chart key={k} rows={rows} metric={k} lang={lang} scope={reportScope}/>)}</div>
     <div className="mt-4 overflow-x-auto"><table className="w-full text-start text-xs"><thead><tr className="border-b border-line dark:border-night-line"><th className="p-2 text-start">{t('اليوم','Date')}</th>{metricKeys.map(k=><th key={k} className="p-2 text-start">{METRICS[k][lang==='en'?'en':'ar']}</th>)}</tr></thead><tbody>{[...rows].reverse().map(row=><tr key={row.date} className="border-b border-line dark:border-night-line"><td className="p-2 whitespace-nowrap" dir="ltr">{row.date}</td>{metricKeys.map(k=><td key={k} className="p-2 whitespace-nowrap" dir="ltr">{f(row.metrics[k],METRICS[k].unit,reportScope)}</td>)}</tr>)}</tbody></table></div>
    </>}
  </Card>}
  <p className="text-xs leading-6 text-slate-500"><Activity size={14} className="inline"/> {t('النسب اليومية لا تُجمع؛ العملات لا تُحوّل أو تُجمع مع بعضها.','Daily rates are not summed; currencies are never converted or combined.')} <a href="https://support.google.com/googleplay/android-developer/answer/6135870" target="_blank" rel="noreferrer" className="underline">{t('مصدر تقارير Google','Google report reference')}</a></p>
 </div>
}
