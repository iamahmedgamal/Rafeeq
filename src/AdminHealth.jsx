import { apiUrl } from './utils/apiBase'
import {useEffect,useState} from 'react'
import {collection,getDocs,limit,orderBy,query} from 'firebase/firestore'
import {auth,db} from './firebase'
import {BUILTIN} from './data/services'
import {getServiceGovernance} from './data/governance'
import {runAllDataValidations} from './utils/dataValidation'
import {PLACES_BY_SERVICE, PUBLIC_HOSPITALS_AND_STATIONS} from './data/places'
import {SCHOOLS, SCHOOL_PORTALS} from './data/schools'
import {EMERGENCY} from './data/services'
import {METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES} from './data/transit'

const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const timeout=(ms)=>{const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal}
const ago=t=>{const s=t?.seconds;if(!s)return '';return new Date(s*1000).toLocaleString('ar-EG-u-nu-latn')}
const daysSince=d=>d?Math.floor((Date.now()-new Date(d).getTime())/86400000):9999

export default function AdminHealth(){
  const [checks,setChecks]=useState([]),[busy,setBusy]=useState(false),[log,setLog]=useState([])
  const [showSvcDates,setShowSvcDates]=useState(false)
  useEffect(()=>{getDocs(query(collection(db,'auditLog'),orderBy('ts','desc'),limit(40))).then(s=>setLog(s.docs.map(d=>({...d.data(),id:d.id})))).catch(()=>{})},[])
  const run=async()=>{
    setBusy(true);const out=[]
    const tok='Bearer '+await auth.currentUser.getIdToken()
    const probe=async(name,fn)=>{const t0=Date.now();try{const note=await fn();out.push({name,ok:true,ms:Date.now()-t0,note})}catch(e){out.push({name,ok:false,ms:Date.now()-t0,note:e.message||'فشل'})}setChecks([...out])}
    await probe('طقس القاهرة (Open-Meteo)',async()=>{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=30.04&longitude=31.23&current=temperature_2m',{signal:timeout(6000)});if(!r.ok)throw new Error('HTTP '+r.status);return 'شغال'})
    await probe('أسعار الصرف (ExchangeRate)',async()=>{const r=await fetch('https://open.er-api.com/v6/latest/USD',{signal:timeout(6000)});if(!r.ok)throw new Error('HTTP '+r.status);return 'شغال'})
    await probe('رادار الأخبار (/api/radar)',async()=>{const r=await fetch(apiUrl('/api/radar'),{headers:{Authorization:tok},signal:timeout(15000)});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return (j.items?.length||0)+' خبر'})
    await probe('الإشعارات (/api/health)',async()=>{const r=await fetch(apiUrl('/api/health'),{headers:{Authorization:tok},signal:timeout(8000)});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!j.pushConfigured)throw new Error('مفتاح FIREBASE_SERVICE_ACCOUNT مش مضبوط في Vercel');return 'الإرسال مضبوط'})
    setBusy(false)
  }
  const dataQuality=runAllDataValidations({placesByService:PLACES_BY_SERVICE,publicStations:PUBLIC_HOSPITALS_AND_STATIONS,schools:SCHOOLS,portals:SCHOOL_PORTALS,builtinServices:BUILTIN,emergencyServices:EMERGENCY,transit:{METRO_STATIONS,BRT_ROUTE,LRT_AND_MONORAIL,TRAINS,TRAIN_STATIONS,TRANSIT_SOURCES}})
  const dataIssues=[...dataQuality.places.errors,...dataQuality.schools.errors,...dataQuality.services.errors,...dataQuality.transit.errors]
  const dataWarnings=[...dataQuality.places.warnings,...dataQuality.schools.warnings,...dataQuality.services.warnings,...dataQuality.transit.warnings]
  const rows=BUILTIN.map(s=>{const g=getServiceGovernance?getServiceGovernance(s.id)||{}:{};const d=daysSince(g.lastVerified||s.verifiedAt);return {id:s.id,name:s.name,days:d,status:d>180?'منتهية':d>90?'محتاجة مراجعة':'سارية',date:g.lastVerified||s.verifiedAt||'—'}}).sort((a,b)=>b.days-a.days)
  return <div className="space-y-3">
    <div className={card+' space-y-2'}>
      <div className="flex items-center justify-between"><h2 className="font-bold">صحة التكاملات</h2><button disabled={busy} onClick={run} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?'بيفحص...':'افحص الآن'}</button></div>
      {checks.map(c=><div key={c.name} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-sm"><span>{c.name}</span><span className={c.ok?'font-bold text-emerald-700':'font-bold text-red-600'}>{c.ok?'شغال':'مشكلة'} · {c.ms}ms · {c.note}</span></div>)}
      {!checks.length&&<p className="text-xs text-slate-500 dark:text-slate-400">اضغط "افحص الآن" عشان تتأكد إن الخدمات الخارجية شغالة. مصدر صور المصحف بيتفحص من شاشة المصحف نفسها.</p>}
    </div>
    <div className={card+' space-y-2'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">جودة بيانات التطبيق</h2>
        <span className={'rounded-full px-2.5 py-1 text-xs font-bold '+(dataIssues.length?'bg-red-100 text-red-700':'bg-emerald-100 text-emerald-800')}>{dataIssues.length?'تحتاج معالجة':'الفحوص الهيكلية ناجحة'}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-xl bg-paper p-2 dark:bg-night"><strong>{dataQuality.places.stats.totalPlaces}</strong><p className="text-slate-500">مواقع وخدمات مكانية</p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night"><strong>{dataQuality.schools.stats.schools}</strong><p className="text-slate-500">مدارس</p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night"><strong>{dataQuality.services.stats.builtin}</strong><p className="text-slate-500">خدمات حكومية</p></div>
        <div className="rounded-xl bg-paper p-2 dark:bg-night"><strong>{dataQuality.transit.stats.metroStations+dataQuality.transit.stats.trainStations+dataQuality.transit.stats.brtStations}</strong><p className="text-slate-500">محطات نقل مدرجة</p></div>
      </div>
      <p className="text-[11px] text-slate-500">الفحص يتحقق من البنية والإحداثيات والروابط والحقول المطلوبة؛ لا يثبت وحده أن السعر أو الموعد ما زال سارياً لدى الجهة الرسمية.</p>
      {dataIssues.slice(0,5).map((x,i)=><p key={'e'+i} className="text-xs text-red-700">• {x}</p>)}
      {dataWarnings.slice(0,5).map((x,i)=><p key={'w'+i} className="text-xs text-amber-700">• {x}</p>)}
      {!dataIssues.length&&!dataWarnings.length&&<p className="text-xs font-semibold text-emerald-700">لا توجد ملاحظات هيكلية في مجموعات البيانات المحلية.</p>}
    </div>
    <div className={card+' space-y-2'}>
      <button type="button" onClick={()=>setShowSvcDates(v=>!v)} className="flex w-full items-center justify-between font-bold text-right">
        <span>مواعيد مراجعة محتوى الخدمات ({rows.length})</span>
        <span className="text-xs text-brand">{showSvcDates?'إخفاء ▲':'فتح ▼'}</span>
      </button>
      {showSvcDates&&<div className="space-y-2 pt-1"><p className="text-xs text-slate-500 dark:text-slate-400">تذكير بأقدم الخدمات مراجعة عشان تراجع مصادرها الرسمية.</p>
      {rows.map(r=><div key={r.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-sm"><span>{r.name}</span><span className={r.status==='سارية'?'text-emerald-700':r.status==='منتهية'?'font-bold text-red-600':'font-bold text-amber-700'}>{r.status} · {r.date}</span></div>)}</div>}
    </div>
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">سجل العمليات الحساسة</h2>
      {log.map(x=><div key={x.id} className="rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs"><p className="font-bold">{x.action}</p><p className="text-slate-600">{x.detail}</p><p className="text-slate-500 dark:text-slate-400" dir="ltr">{x.by} · {ago(x.ts)}</p></div>)}
      {!log.length&&<p className="text-xs text-slate-500 dark:text-slate-400">مفيش عمليات متسجلة لسه.</p>}
    </div>
  </div>
}
