import DailyGoldAlerts from './DailyGoldAlerts'
import { exchangeUpdatedLabel } from '../utils/exchangeDisplay'
import {useEffect,useState} from 'react'
import {apiUrl} from '../utils/apiBase'
import {validLocalGold,LOCAL_GOLD_SOURCE} from '../utils/localGoldPreparation'
import { trEn } from '../utils/i18nContent'
// Ahmed, 8 Dec (بند 12): a source shown as a bare name is not a source. The gold card prints the same host the
// link goes to, the way the embassy card and the currency card already do.
const sourceHost=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
const labels=lang=>({'gold-24k':trEn('عيار 24', lang),'gold-21k':trEn('عيار 21', lang),'gold-18k':trEn('عيار 18', lang),'gold-pound':trEn('الجنيه الدهب', lang)})
export default function LocalGold({active=true,onData,lang='ar'}){
  const en=lang==='en'
 const[value,setValue]=useState(null),[loading,setLoading]=useState(false),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  if(!active)return
  let live=true,controller=null
  const load=async()=>{controller?.abort();controller=new AbortController();const current=controller,timer=setTimeout(()=>current.abort(),12000);setLoading(true)
   try{const {ensureAuth}=await import('../firebase');const user=await ensureAuth();const token=await user.getIdToken();const r=await fetch(apiUrl('/api/ip?action=local_gold_v1'),{headers:{Authorization:'Bearer '+token},signal:current.signal});if(!r.ok)throw Error('unavailable');const data=await r.json();if(!validLocalGold(data.snapshot))throw Error('invalid');if(live&&controller===current)setValue(data)}catch{/* A failed refresh keeps the prices already on screen: a reading from a few minutes ago is still what the card
   shows, and wiping it turns one network blip into «مش قادرين نجيب أسعار الدهب». It is marked stale instead, so the
   line above the grid and the share card both say the reading is old (22 Dec 2026). */if(live&&controller===current)setValue(previous=>previous?{...previous,stale:true}:null)}finally{clearTimeout(timer);if(live&&controller===current)setLoading(false)}}
  load();const interval=setInterval(load,3600000)
  return()=>{live=false;controller?.abort();clearInterval(interval)}
 },[active,attempt])
 const candidate=validLocalGold(value?.snapshot)?value.snapshot:null
 const snapshot=candidate?.rows.some(row=>row.sellers.some(s=>s.name==='iSagha'))?candidate:null
 // lets the parent (Abroad) build the share card from the same snapshot the screen shows
 useEffect(()=>{onData?.({snapshot,stale:!!value?.stale})},[snapshot,value?.stale]) // eslint-disable-line react-hooks/exhaustive-deps
 return <section aria-label={trEn('أسعار الدهب المحلي', lang)} className="space-y-3 rounded-3xl bg-white p-4 text-xs leading-6 dark:bg-night-2">
  <h3 className="text-sm font-bold text-nile dark:text-white">{trEn('الدهب في السوق المصري', lang)}</h3>
  {loading&&<p role="status">{trEn('جاري قراءة أسعار الدهب…', lang)}</p>}
  {!loading&&!snapshot&&<div role="status" className="space-y-2"><p>{trEn('مش قادرين نجيب أسعار الدهب دلوقتي.', lang)}</p><button type="button" onClick={()=>setAttempt(a=>a+1)} className="rounded-xl border border-softgray px-3 py-1 font-bold text-brand">{trEn('إعادة المحاولة', lang)}</button></div>}
  {snapshot&&<>
   {value.lastSuccessMs&&Date.now()-value.lastSuccessMs>2*3600000&&<p role="status" className="text-amber-700 dark:text-amber-300">{trEn('الأسعار ممكن تكون قديمة، بنحاول نحدّث. المعروض آخر بيانات متاحة.', lang)}</p>}
   <p>{trEn('سعر بيع استرشادي للمشتري بالجنيه المصري.', lang)}</p>
   <div className="grid grid-cols-2 gap-2">{snapshot.rows.filter(row=>row.sellers.some(s=>s.name==='iSagha')).map(row=><div key={row.slug} className="min-w-0 space-y-2 rounded-xl border border-softgray p-3 dark:border-night-line">
    <h4 className="font-bold">{labels(lang)[row.slug]}</h4><p className="text-xs">{row.unit==='EGP/g'?trEn('للجرام', lang):trEn('للجنيه', lang)}</p>

    <p className="text-lg font-extrabold text-brand">{row.sellers.find(s=>s.name==='iSagha').sell.toLocaleString('ar-EG-u-nu-latn',{maximumFractionDigits:2})} {trEn('ج.م', lang)}</p>
   </div>)}</div>
   <p className="text-xs text-slate-500 dark:text-slate-400">{trEn('لا تشمل المصنعية والدمغة. اتأكد من التاجر قبل التعامل، وليست نصيحة استثمارية.', lang)}</p>
   <p className="text-xs text-slate-500 dark:text-slate-400">{trEn('آي صاغة عبر دليلك', lang)}{sourceHost(LOCAL_GOLD_SOURCE)?<> · <bdi dir="ltr">{sourceHost(LOCAL_GOLD_SOURCE)}</bdi></>:null}<br/>{trEn('آخر تحديث من المصدر', lang)}: {exchangeUpdatedLabel(snapshot.generatedAt, lang)}{value.lastSuccessMs?<><br/>{trEn('آخر فحص', lang)}: {exchangeUpdatedLabel(value.lastSuccessMs, lang)}</>:null}</p>
  </>}
  {/* 21 Dec 2026 (Ahmed): the card names its source and no longer links it - the link and the reading live on the one
      sources page inside «حسابي», which the «المصادر» control at the top of this screen opens. */}
  <DailyGoldAlerts lang={lang}/>
 </section>
}

