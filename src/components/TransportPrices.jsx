import {useState,useMemo,useEffect} from 'react'
import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import {orderPriceRows, routePriceLabel} from '../utils/routePrice'
import IndependenceBanner from './IndependenceBanner'
import {priceDatesFor,priceSets,readAgeHours,readIsStale,readRange,snapshotKey} from '../utils/transportPriceDates'
import {loadTransportIndex,TRANSPORT_FETCH_TIMEOUT_MS,TRANSPORT_MAX_BYTES} from '../utils/transportIndexSource'
import {arDate} from '../utils/dateFormat.js'
import busOperators from '../data/transportOperators.json'
import {resolveBusClassName} from '../utils/busClassNames'
import busClassNames from '../data/busClassNames.json'
import {latinDigitsDeep} from '../utils/digits.js'
import {usePublishedConfig} from '../utils/publishedConfig'
import {mergeTransportPriceRows,normalizeAppContent} from '../utils/appContent'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

// Dated starting prices for one day. The index (a few kB) loads when the section opens; the rows for one origin
// load only when the user picks that origin, and are cached in memory plus localStorage so a repeat or offline lookup is instant.
const PAGE=30
const chunkLoaders=import.meta.glob('../data/transportPrices/*/*.json')
const chunkCache=new Map()
const LS_PREFIX='rfq_tp_'
const LS_MAX=4
const lsKeys=()=>{try{return Object.keys(localStorage).filter(k=>k.startsWith(LS_PREFIX))}catch{return []}}
// The key carries the snapshot stamp (travel date and fetch date), so a new snapshot never reads old prices under a new date line.
const lsKey=(ver,mode,file)=>LS_PREFIX+ver+'/'+mode+'/'+file
const lsGet=(ver,mode,file)=>{try{const v=localStorage.getItem(lsKey(ver,mode,file));return v?JSON.parse(v):null}catch{return null}}
const lsSet=(ver,mode,file,rows)=>{
  try{
    const key=lsKey(ver,mode,file)
    for(const k of lsKeys())if(!k.startsWith(LS_PREFIX+ver+'/'))localStorage.removeItem(k)
    localStorage.setItem(key,JSON.stringify(rows))
    const extra=lsKeys().filter(k=>k!==key)
    if(extra.length>=LS_MAX)for(const k of extra.slice(0,extra.length-(LS_MAX-1)))localStorage.removeItem(k)
  }catch{/* quota or private mode: memory cache still covers this session */}
}
// A set that arrived from the network names files the build never saw, and the same file name can hold the
// build-day rows under a new date. So when the index came from the network the rows come from the network first,
// and the bundled copy is the fallback — never the other way round.
const chunkUrl=(mode,file)=>`/data/transportPrices/${encodeURIComponent(mode)}/${encodeURIComponent(file)}`
const fetchChunk=async(mode,file)=>{
  if(typeof fetch!=='function')throw new Error('no fetch')
  // Same two limits as the index: ten seconds and five megabytes, then the bundled rows answer instead of a
  // screen that waits for a slow network or swallows a wrong file.
  const controller=typeof AbortController==='function'?new AbortController():null
  const timer=controller?setTimeout(()=>controller.abort(),TRANSPORT_FETCH_TIMEOUT_MS):null
  try{
    const response=await fetch(chunkUrl(mode,file),{cache:'no-store',signal:controller?controller.signal:undefined})
    if(!response||!response.ok)throw new Error('chunk '+response?.status)
    const text=await response.text()
    if(typeof text!=='string'||text.length>TRANSPORT_MAX_BYTES)throw new Error('chunk too large')
    const rows=JSON.parse(text)
    if(!Array.isArray(rows))throw new Error('chunk is not a row list')
    return rows
  }finally{if(timer)clearTimeout(timer)}
}
const loadChunk=(ver,mode,file,preferNetwork)=>{
  const key=ver+'/'+mode+'/'+file
  if(chunkCache.has(key))return chunkCache.get(key)
  const p=(async()=>{
    const cached=lsGet(ver,mode,file)
    if(cached)return latinDigitsDeep(cached)
    const loader=chunkLoaders[`../data/transportPrices/${mode}/${file}`]
    const fromBundle=async()=>{if(!loader)throw new Error('missing chunk '+key);const mod=await loader();return mod.default||mod}
    // Only the header day's chunks ship inside the bundle. A later day is fetched from the site, and a day the site
    // does not have yet fails here rather than at build time - the bundle stays small enough to build and to load.
    const rows=preferNetwork
      ? await fetchChunk(mode,file).catch(fromBundle)
      : loader
        ? await fromBundle()
        : await fetchChunk(mode,file)
    lsSet(ver,mode,file,rows)
    return latinDigitsDeep(rows)
  })()
  chunkCache.set(key,p)
  p.catch(()=>{if(chunkCache.get(key)===p)chunkCache.delete(key)})
  return p
}

export default function TransportPrices({kind}){
  const mode=kind==='train'?'train':'bus'
  const [index,setIndex]=useState(null)
  const [indexSource,setIndexSource]=useState('')
  const [err,setErr]=useState(false)
  const [day,setDay]=useState('')
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const [rawRows,setRawRows]=useState(null)
  // The price the owner published from the panel wins over the snapshot row, and the row keeps the date it was
  // read: a corrected fare is still a figure for that travel day, with the source the panel saved beside it.
  const appContent=usePublishedConfig('appContent',normalizeAppContent)
  const rows=useMemo(()=>rawRows?mergeTransportPriceRows(rawRows,appContent?.items):null,[rawRows,appContent])
  const [rowsErr,setRowsErr]=useState(false)
  // A chunk that is not on the site yet (the index lands before its files) used to leave the person with a sentence and
  // no way forward except closing the section. The counter makes the same read run again on demand.
  const [retryTick,setRetryTick]=useState(0)
  const [limit,setLimit]=useState(PAGE)
  // 'time' is the order the list always had; the two price orders are what item 46 asked for.
  const [order,setOrder]=useState('time')
  // 18 Dec 2026: the index comes from the network first (the site publishes it), the device cache second, and
  // the copy inside the build last, so a person offline still sees prices with the date they were read.
  // A failed read used to close the door behind it: `err` stayed true, so closing and reopening the section returned
  // before trying again and the only way back was reloading the page. Opening the section is the retry.
  const load=async e=>{if(!e.target.open||index)return
    setErr(false)
    const storage=(()=>{try{return window.localStorage}catch{return null}})()
    const out=await loadTransportIndex({fetchImpl:typeof fetch==='function'?fetch:null,storage,
      bundled:()=>import('../data/transportPrices.index.json').then(m=>m.default||m)})
    if(out.index){setIndex(out.index);setIndexSource(out.source)}else setErr(true)}
  // Each kind is dated by its own set. The scalar date pair in the index is the bus values only
  // and must never be used for trains; priceDatesFor is the only place that decides.
  const dates=useMemo(()=>index?priceDatesFor(index,mode,day):null,[index,mode,day])
  const read=useMemo(()=>readRange(dates),[dates])
  // Buses carry one set per travel date; the date is picked before the origin, and the origins are
  // that set's own. A date the index does not hold shows an empty list, never another day's stations.
  // The sample sentence counts and names the operators the rows carry. The list is generated from the rows and
  // guarded by tests/transportOperators.test.mjs, so a set that gains or loses an operator changes the sentence.
  const sample=useMemo(()=>{
    const seen=new Map(),days=new Set()
    for(const [date,list] of Object.entries(busOperators.sets||{})){
      for(const o of list){if(o.operator===busOperators.meta.sampleExcluded)continue;days.add(date);if(!seen.has(o.operator))seen.set(o.operator,o.nameAr)}
    }
    return {names:[...seen.values()],days:days.size}
  },[])
  const origins=useMemo(()=>{
    if(!index)return []
    // The trains are dated too: the day's own set names the file per station, so a journey on 21 December reads the
    // 21 December rows instead of the header day's. Nothing is derived from a file name.
    // The station the picker shows is the Arabic name the chunk itself carries; `origin` on the same entry is the
    // operator's own spelling. Both come from the file, neither is derived from its name.
    if(mode==='train')return (dates.files||[]).map(f=>({origin:f.originAr||f.origin,file:f.name,rows:f.rows}))
    const set=(index.buses.sets||{})[dates.travelDate]
    return set?set.origins:[]
  },[index,mode,dates])
  // Two operators can serve the same city under the same Arabic name: Go Bus and Super Jet both run from الجيزة on 20
  // and 21 December 2026, and the fare differs by company. The option names the company when the name repeats, and the
  // selection is keyed by operator+origin - never one merged row, which would print one company's fare under another's
  // name (Ahmed, 20 Dec 2026: "الاسم لوحده مش كفاية، والشركة هي اللي بتفرّق").
  const originKey=o=>`${o.operator||''}|${o.origin}`
  const originLabel=o=>{
    if(origins.filter(x=>x.origin===o.origin).length<2)return o.origin
    const named=(busOperators.sets?.[dates?.travelDate]||[]).find(x=>x.operator===o.operator)?.nameAr||o.operator||''
    return named?`${o.origin} · ${named}`:o.origin
  }
  const entry=useMemo(()=>origins.find(o=>originKey(o)===from)||null,[origins,from])
  // Destinations come from the loaded rows, not from the index: one copy of the list cannot drift
  // from the rows it describes, and the index stays small enough to load when the section opens.
  const tos=useMemo(()=>{
    if(!rows)return []
    const seen=new Set()
    for(const r of rows){const d=String(r.destinationAr||r.destination||'').trim();if(d)seen.add(d)}
    return [...seen].sort((a,b)=>a.localeCompare(b))
  },[rows])
  useEffect(()=>{
    if(!entry){setRawRows(null);return}
    let alive=true
    setRowsErr(false);setRawRows(null)
    loadChunk(snapshotKey(index,mode,dates.travelDate),mode,entry.file,indexSource==='network').then(r=>{if(alive)setRawRows(r)}).catch(()=>{if(alive)setRowsErr(true)})
    return()=>{alive=false}
  },[mode,entry,dates,indexSource,retryTick])
  // The list's own order first - departure for trains, cheapest for buses - and the price orders on top of it.
  // A price order never drops a row: one without a readable price goes last, because a missing price is not a
  // cheap one, and hiding it would be the app deciding for the person.
  const shown=useMemo(()=>{
    if(!rows||!to)return []
    const r=rows.filter(x=>String(x.destinationAr||x.destination||'').trim()===to)
    const base=mode==='train'?r.sort((a,b)=>String(a.departAr||'').localeCompare(String(b.departAr||''))):r.sort((a,b)=>a.startFrom-b.startFrom)
    return orderPriceRows(base,order)
  },[rows,to,mode,order])
  const sel='min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-night-line dark:bg-night'
  return <details data-testid={'transport-prices-'+kind} onToggle={load} className="rounded-2xl border border-slate-200/80 bg-white p-3 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="flex min-h-11 cursor-pointer items-center font-extrabold text-nile dark:text-white">{kind==='train'?ts('أسعار قطارات'):ts('أسعار أتوبيسات جو باص وسوبر جيت')}{dates&&dates.travelDate?ts(' ليوم {date} (عينة)', {date: arDate(dates.travelDate)}):ts(' (عينة)')}</summary>
    {err&&<p role="alert" className="mt-2 text-rose-700 dark:text-rose-300">{ts('القائمة ما اتحمّلتش. جرّب تاني.')}</p>}
      {/* A day whose rows are not on the site yet says so: the screen keeps working, it just has nothing for that day
          instead of falling over on a missing file. */}
      {/* The refresh can stop without an error: a missed dispatch, a dead scheduler. A file that is more than a day old
          must say so on the screen instead of showing yesterday's numbers as today's (Ahmed, 23 Dec 2026). */}
      {/* What day these prices are for, said plainly. The index carries `dataThrough` (the newest day it serves) and
          `todayCairo` (the day it is in Cairo), so the screen compares two strings instead of running its own clock.
          When they differ the screen says the date it is serving and that there is nothing for today - it never shows a
          past day as today (main, 29 Dec 2026: «أسعار {التاريخ} … مش «النهاردة» على بيانات أمبارح»). */}
      {index&&index.meta?.dataThrough&&index.meta?.todayCairo&&index.meta.dataThrough<index.meta.todayCairo&&<p role="status" data-testid="transport-data-through" className="mt-2 rounded-xl bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{ts('الأسعار دي ليوم {date} — مفيش قراية لليوم لسه. مكتوب التاريخ عشان ماتحسبهاش أسعار النهاردة.',{date:arDate(index.meta.dataThrough)})}</p>}
      {readIsStale(index)&&<p role="status" data-testid="transport-stale-read" className="mt-2 rounded-xl bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{ts('آخر قراية للأسعار دي كانت قبل {hours} ساعة، فالأرقام مش النهاردة. راجعها قبل ما تعتمد عليها.',{hours:Math.floor(readAgeHours(index)||0)})}</p>}
      {rowsErr&&dates&&dates.travelDate&&<p role="status" className="mt-2 text-amber-800 dark:text-amber-200">{ts('بيانات يوم {date} مش متاحة دلوقتي — جرّب يوم تاني من «يوم السفر».',{date:arDate(dates.travelDate)})}</p>}
    {!index&&!err&&<p role="status" className="mt-2 text-slate-500">{ts('جاري التحميل…')}</p>}
    {index&&<div className="mt-2 space-y-2">
      <p data-testid="transport-price-sources" className="flex flex-wrap items-center gap-x-3 gap-y-1 leading-6 text-slate-600 dark:text-slate-300">{ts("المصدر:")}{kind==='train'
        ?<><a href="https://obs.enr.gov.eg/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('حجز تذاكر السكة الحديد (ENR)')}</a><span data-testid="primum-class-source">{ts('فئة PRI VIP (PRIMUM) من ENR، كود الدرجة 1087711519230591973، أُنشئت 2025-08-19')}</span></>
        :<><a href="https://go-bus.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('جو باص')}</a><a href="https://www.superjet.com.eg/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('سوبر جيت')}</a><a href="https://www.eg-bus.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('إيجيبت باص')}</a><a href="https://whitebusegypt.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('وايت باص')}</a><a href="https://highbus-eg.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('هاي باص')}</a><a href="https://horustrans.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('حورس')}</a><a href="https://www.ontime-bus.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('أون تايم')}</a><a href="https://expresselwadi.com/" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline dark:text-mint">{ts('إكسبريس الوادي')}</a></>}
        <span>{ts('(مواقع الشركات نفسها، مش رفيق)')}</span></p>
      <p className="leading-6 text-amber-800 dark:text-amber-200">{ts('أقل سعر ظاهر لرحلات يوم')} <bdi>{arDate(dates.travelDate)}</bdi>{" "}{ts("فقط،")}{" "}{read.unknown?<>{ts('وقت القراءة مش مسجل')}</>:read.single?<>{ts('اتقرا يوم')} <bdi>{arDate(read.from)}</bdi></>:<>{ts('اتقرا من')} <bdi>{arDate(read.from)}</bdi> {ts('إلى')} <bdi>{arDate(read.to)}</bdi></>}{ts(". مش سعر ثابت، وأيام تانية ممكن تفرق.")}{" "}{kind==='train'?ts('التغطية جزئية: القاهرة والإسكندرية لكل المحطات الأونلاين، وباقي الخطوط مش كلها.'):<>{ts("التغطية عينة:")}{" "}{sample.names.length===1?ts('مشغل واحد'):sample.names.length===2?'مشغلين':sample.names.length+ts(' مشغلين')} ({sample.names.join(ts('، '))}{ts(") على")}{" "}{sample.days===2?ts('يومين'):sample.days+' أيام'}{" "}{ts("سفر، مش كل خطوطهم ولا باقي الشركات. أسماء المحطات العربية زي ما كل مشغل بينشرها في مصدره.")}</>}{dates&&dates.disagree?<> {ts('القسمين مش على نفس اليوم: الأتوبيسات يوم')} <bdi>{arDate(dates.buses.travelDate)}</bdi> {ts('(اتقرات')} <bdi>{arDate(dates.buses.fetchedAt)}</bdi>{ts(')، والقطارات يوم')} <bdi>{arDate(dates.trains.travelDate)}</bdi> {ts('(اتقرات')} <bdi>{arDate(dates.trains.fetchedAt)}</bdi>).</>:null}</p>
      {/* The notice belongs above the picker, not inside it: a <label> that wraps a <p> is invalid, and pressing the
          notice opened the day list. It also used to be drawn only when the index held more than one day, so the
          common single-day index read like a fresh network read while it was a cached copy. */}
      {index&&indexSource&&indexSource!=='network'&&<p data-testid="transport-index-source" className="mt-1 font-bold text-amber-800 dark:text-amber-200">{ts('بدون اتصال · بيانات يوم {day}', { day: dates && dates.travelDate ? arDate(dates.travelDate) : ts('غير معروف') })}<span className="font-normal"> {ts('— نسخة محفوظة على الجهاز، مش قراءة جديدة. الأسعار والمواعيد دي مسموح تظهر أوفلاين، لكن أي رقم مقاعد بيتقرا لايف أو مبيظهرش خالص.')}</span></p>}
      {(dates.days||[]).length>1&&<label className="flex items-center gap-2">
        <span className="font-bold text-nile dark:text-white">{ts('يوم السفر')}</span>
        <select aria-label={ts("يوم السفر")} value={dates.travelDate} onChange={e=>{setDay(e.target.value);setFrom('');setTo('');setLimit(PAGE)}} className={sel}>{dates.days.map(d=><option key={d.date} value={d.date}>{d.state==='partial'?(d.today?ts('{date} (النهارده) (البيانات ناقصة)',{date:arDate(d.date)}):ts('{date} (البيانات ناقصة)',{date:arDate(d.date)})):d.today?ts('{date} (النهاردة)',{date:arDate(d.date)}):arDate(d.date)}</option>)}</select>
      </label>}
      {/* A partial day is readable and it says so. A day read on its own day comes back with about half the rows,
          and a screen that prints it like the others is telling the user the network is thinner than it is. */}
      {dates.state==='complete'&&dates.today&&<p data-testid="transport-running-day" role="status" className="leading-6 text-slate-600 dark:text-slate-300">{ts('رحلات النهاردة اللي قامت خلاص مش معروضة للبيع، فالأرقام بتقل مع ساعات اليوم.')}</p>}
      {dates.state==='partial'&&<p data-testid="transport-partial-day" role="status" className="leading-6 text-rose-700 dark:text-rose-300">{ts('بيانات يوم {date} لسه ناقصة — مش كل الرحلات اتقرت، فالأرقام أقل من بيانات يوم كامل. اختار يوم تاني من «يوم السفر» لو محتاج بيانات يوم كامل.',{date:arDate(dates.travelDate)})}</p>}
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={ts("من")} value={from} onChange={e=>{setFrom(e.target.value);setTo('');setLimit(PAGE)}} className={sel}><option value="">{ts('من')}</option>{origins.map(x=><option key={originKey(x)} value={originKey(x)}>{originLabel(x)}</option>)}</select>
        <select aria-label={ts("إلى")} value={to} onChange={e=>{setTo(e.target.value);setLimit(PAGE)}} className={sel} disabled={!from||!rows}><option value="">{from&&!rows?ts('جاري تحميل الوجهات…'):ts('إلى')}</option>{tos.map(x=><option key={x} value={x}>{x}</option>)}</select>
      </div>
      {shown.length>1&&<label className="flex items-center gap-2">
        <span className="font-bold text-nile dark:text-white">{ts('الترتيب')}</span>
        <select aria-label={ts("ترتيب الأسعار")} value={order} onChange={e=>{setOrder(e.target.value);setLimit(PAGE)}} className={sel}>
          <option value="time">{ts('حسب الميعاد')}</option>
          <option value="cheap">{ts('الأرخص الأول')}</option>
          <option value="dear">{ts('الأغلى الأول')}</option>
        </select>
      </label>}
      {entry&&rowsErr&&<p role="alert" className="flex flex-wrap items-center gap-2 text-rose-700 dark:text-rose-300"><span>{ts('أسعار الخط ده ما اتحمّلتش. جرّب تاني.')}</span><button type="button" data-testid="transport-retry" onClick={()=>{setRowsErr(false);setRawRows(null);setRetryTick(n=>n+1)}} className="min-h-9 rounded-xl bg-brand/10 px-3 font-bold text-brand-ink dark:text-mint">{ts('إعادة المحاولة')}</button></p>}
      {entry&&!rows&&!rowsErr&&<p role="status" className="text-slate-500">{ts('جاري تحميل أسعار الخط…')}</p>}
      {from&&to&&rows&&!shown.length&&<p className="text-slate-500">{ts('الخط ده مفيش له رحلات مقروءة يوم')} <bdi>{arDate(dates.travelDate)}</bdi>{ts('. جرّب يوم تاني من «يوم السفر» فوق، أو شوف أجرة الخط من غير مواعيد.')}</p>}
      {shown.slice(0,limit).map(r=><div key={r.id} data-testid="transport-price-row" className="rounded-xl border border-slate-200 p-2 dark:border-night-line">
        <p className="font-bold text-nile dark:text-white">{mode==='train'?<>{ts('قطار')} <bdi>{r.trainNumber}</bdi>{r.trainTypeAr?' · '+r.trainTypeAr:''}{r.serviceClassAr?' · '+r.serviceClassAr:''}</>:<>{r.operator}{r.serviceClass?<> · <bdi>{resolveBusClassName(busClassNames.classes,r.serviceClass,r.operator)}</bdi></>:null}</>}</p>
        <p className="text-slate-600 dark:text-slate-300">{(r.originAr||r.origin)}{r.originStationAr?` (${r.originStationAr})`:''} ← {(r.destinationAr||r.destination)}{r.destinationStationAr?` (${r.destinationStationAr})`:''}{mode==='train'&&r.departAr&&r.arriveAr?<> · <bdi>{r.departAr}</bdi> ← <bdi>{r.arriveAr}</bdi></>:null}{mode==='bus'?<> · {ts('الانطلاق')} <bdi>{r.earliestDeparture||ts('غير مذكور')}</bdi></>:null}{r.durationMinutes?<> · <bdi>{r.durationMinutes}</bdi> {ts('دقيقة')}</>:null}</p>
        {mode==='bus'&&r.origin&&(r.originAr||r.destinationAr)&&<p data-testid="superjet-station-en" dir="ltr" className="text-right text-xs text-slate-400 dark:text-slate-500">{r.origin} ← {r.destination}</p>}
        <p data-testid="route-start-price" className="font-bold text-amber-800 dark:text-amber-200">{routePriceLabel(r)}</p>
      </div>)}
      {shown.length>limit&&<button type="button" onClick={()=>setLimit(l=>l+PAGE)} className="min-h-11 w-full rounded-xl bg-brand/10 font-bold text-brand-ink">{ts("اعرض أكتر (")}{shown.length-limit})</button>}
    </div>}
    <IndependenceBanner compact className="mt-3"/>
  </details>
}
