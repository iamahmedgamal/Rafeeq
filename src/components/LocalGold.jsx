import DailyGoldAlerts from './DailyGoldAlerts'
import {useEffect,useState} from 'react'
import {apiUrl} from '../utils/apiBase'
import {validLocalGold,LOCAL_GOLD_SOURCE} from '../utils/localGoldPreparation'
const labels={'gold-24k':'عيار 24','gold-21k':'عيار 21','gold-18k':'عيار 18','gold-pound':'الجنيه الدهب'}
export default function LocalGold({active=true,onData}){
 const[value,setValue]=useState(null),[loading,setLoading]=useState(false)
 useEffect(()=>{
  if(!active)return
  let live=true,controller=null
  const load=async()=>{controller?.abort();controller=new AbortController();const current=controller,timer=setTimeout(()=>current.abort(),12000);setLoading(true)
   try{const {ensureAuth}=await import('../firebase');const user=await ensureAuth();const token=await user.getIdToken();const r=await fetch(apiUrl('/api/ip?action=local_gold_v1'),{headers:{Authorization:'Bearer '+token},signal:current.signal});if(!r.ok)throw Error('unavailable');const data=await r.json();if(!validLocalGold(data.snapshot))throw Error('invalid');if(live&&controller===current)setValue(data)}catch{if(live&&controller===current)setValue(null)}finally{clearTimeout(timer);if(live&&controller===current)setLoading(false)}}
  load();const interval=setInterval(load,3600000)
  return()=>{live=false;controller?.abort();clearInterval(interval)}
 },[active])
 const candidate=validLocalGold(value?.snapshot)?value.snapshot:null
 const snapshot=candidate?.rows.some(row=>row.sellers.some(s=>s.name==='iSagha'))?candidate:null
 // lets the parent (Abroad) build the share card from the same snapshot the screen shows
 useEffect(()=>{onData?.({snapshot,stale:!!value?.stale})},[snapshot,value?.stale]) // eslint-disable-line react-hooks/exhaustive-deps
 return <section aria-label="أسعار الدهب المحلي" className="space-y-3 rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2">
  <h3 className="text-sm font-bold text-nile dark:text-white">الدهب في السوق المصري</h3>
  {loading&&<p role="status">جاري قراءة أسعار الدهب…</p>}
  {!loading&&!snapshot&&<p role="status">أسعار الدهب المحلي غير متاحة حاليًا.</p>}
  {snapshot&&<>
   {value.stale&&<p role="status" className="text-amber-700 dark:text-amber-300">تعذر تحديث الأسعار. المعروض آخر بيانات متاحة، راجع وقت التحديث.</p>}
   <p>سعر بيع استرشادي للمشتري بالجنيه المصري.</p>
   <div className="grid grid-cols-2 gap-2">{snapshot.rows.filter(row=>row.sellers.some(s=>s.name==='iSagha')).map(row=><div key={row.slug} className="min-w-0 space-y-2 rounded-xl border border-softgray p-3 dark:border-night-line">
    <h4 className="font-bold">{labels[row.slug]}</h4><p className="text-[10px]">{row.unit==='EGP/g'?'للجرام':'للجنيه'}</p>

    <p className="text-lg font-extrabold text-brand">{row.sellers.find(s=>s.name==='iSagha').sell.toLocaleString('ar-EG-u-nu-latn',{maximumFractionDigits:2})} ج.م</p>
   </div>)}</div>
   <p className="text-[11px] text-slate-500 dark:text-slate-400">لا تشمل المصنعية والدمغة. اتأكد من التاجر قبل التعامل، وليست نصيحة استثمارية.</p>
   <p className="text-[11px] text-slate-500 dark:text-slate-400">آي صاغة عبر دليلك<br/>تحديث القاهرة: {new Date(Math.min(...snapshot.rows.map(row=>Date.parse(row.observedAt)))).toLocaleDateString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',day:'numeric',month:'numeric'})} · {new Date(Math.min(...snapshot.rows.map(row=>Date.parse(row.observedAt)))).toLocaleTimeString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false})}</p>
  </>}
  <a href={LOCAL_GOLD_SOURCE} target="_blank" rel="noreferrer" className="inline-block text-[11px] text-slate-500 underline dark:text-slate-400">المصدر: دليلك</a>
  <DailyGoldAlerts/>
 </section>
}
