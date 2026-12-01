import {useState,useMemo} from 'react'
import {routePriceLabel} from '../utils/routePrice'

// Dated starting prices for one day, loaded only when the section is opened. Every price shows its travel and fetch date.
const dmy=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?`${m[3]}/${m[2]}/${m[1]}`:''}
const PAGE=30

export default function TransportPrices({kind}){
  const [data,setData]=useState(null)
  const [err,setErr]=useState(false)
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [limit,setLimit]=useState(PAGE)
  const load=e=>{if(!e.target.open||data||err)return;import('../data/transportPrices.json').then(m=>setData(m.default||m)).catch(()=>setErr(true))}
  const all=useMemo(()=>data?(kind==='train'?data.trains:data.buses):[],[data,kind])
  // Display name per stop: the Arabic name when the operator or official sources have one, else the operator's English name as-is (SuperJet El Tor rows).
  const stopName=r=>[r.originAr||r.origin,r.destinationAr||r.destination]
  const froms=useMemo(()=>[...new Set(all.map(r=>stopName(r)[0]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),[all])
  const tos=useMemo(()=>[...new Set(all.filter(r=>!from||stopName(r)[0]===from).map(r=>stopName(r)[1]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),[all,from])
  const rows=useMemo(()=>{
    if(!from||!to)return []
    const r=all.filter(x=>stopName(x)[0]===from&&stopName(x)[1]===to)
    return kind==='train'?r.sort((a,b)=>String(a.departAr||'').localeCompare(String(b.departAr||''))):r.sort((a,b)=>a.startFrom-b.startFrom)
  },[all,from,to,kind])
  const sel='min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-night-line dark:bg-night'
  return <details data-testid={'transport-prices-'+kind} onToggle={load} className="rounded-2xl border border-slate-200/80 bg-white p-3 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer font-extrabold text-nile dark:text-white">{kind==='train'?'أسعار قطارات ليوم 02/12/2026 (عينة)':'أسعار أتوبيسات جو باص وسوبر جيت ليوم 02/12/2026 (عينة)'}</summary>
    {err&&<p role="alert" className="mt-2 text-rose-700 dark:text-rose-300">القائمة ما اتحمّلتش. جرّب تاني.</p>}
    {!data&&!err&&<p role="status" className="mt-2 text-slate-500">جاري التحميل…</p>}
    {data&&<div className="mt-2 space-y-2">
      <p className="leading-6 text-amber-800 dark:text-amber-200">أقل سعر ظاهر لرحلات يوم <bdi>{dmy(data.meta.travelDate)}</bdi> فقط، اتقرا يوم <bdi>{dmy(data.meta.fetchedAt)}</bdi>. مش سعر ثابت، وأيام تانية ممكن تفرق. {kind==='train'?'التغطية جزئية: القاهرة والإسكندرية لكل المحطات الأونلاين، وباقي الخطوط مش كلها.':'مش كل خطوط جو باص وسوبر جيت ولا باقي الشركات. أسماء محطات سوبر جيت من الشركة إنجليزي فقط، والعربي المعروض هو اسم المدينة.'}</p>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label="من" value={from} onChange={e=>{setFrom(e.target.value);setTo('');setLimit(PAGE)}} className={sel}><option value="">من</option>{froms.map(x=><option key={x} value={x}>{x}</option>)}</select>
        <select aria-label="إلى" value={to} onChange={e=>{setTo(e.target.value);setLimit(PAGE)}} className={sel} disabled={!from}><option value="">إلى</option>{tos.map(x=><option key={x} value={x}>{x}</option>)}</select>
      </div>
      {from&&to&&!rows.length&&<p className="text-slate-500">مفيش رحلات مقروءة للخط ده يوم العينة. ده مش معناه إن مفيش رحلات.</p>}
      {rows.slice(0,limit).map(r=><div key={r.id} data-testid="transport-price-row" className="rounded-xl border border-slate-200 p-2 dark:border-night-line">
        <p className="font-bold text-nile dark:text-white">{kind==='train'?<>قطار <bdi>{r.trainNumber}</bdi>{r.trainTypeAr?' · '+r.trainTypeAr:''}{r.serviceClassAr?' · '+r.serviceClassAr:''}</>:<>{r.operator} · <bdi>{r.serviceClass}</bdi></>}</p>
        <p className="text-slate-600 dark:text-slate-300">{stopName(r)[0]}{r.originStationAr?` (${r.originStationAr})`:''} ← {stopName(r)[1]}{r.destinationStationAr?` (${r.destinationStationAr})`:''}{kind==='train'&&r.departAr&&r.arriveAr?<> · <bdi>{r.departAr}</bdi> ← <bdi>{r.arriveAr}</bdi></>:null}{r.durationMinutes?<> · <bdi>{r.durationMinutes}</bdi> دقيقة</>:null}</p>
        {kind==='bus'&&r.origin&&(r.originAr||r.destinationAr)&&<p data-testid="superjet-station-en" dir="ltr" className="text-right text-[11px] text-slate-400 dark:text-slate-500">{r.origin} ← {r.destination}</p>}
        <p data-testid="route-start-price" className="font-bold text-amber-800 dark:text-amber-200">{routePriceLabel(r)}</p>
      </div>)}
      {rows.length>limit&&<button type="button" onClick={()=>setLimit(l=>l+PAGE)} className="min-h-11 w-full rounded-xl bg-brand/10 font-bold text-brand">اعرض أكتر ({rows.length-limit})</button>}
    </div>}
  </details>
}
