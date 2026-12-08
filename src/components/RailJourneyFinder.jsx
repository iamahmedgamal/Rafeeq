import {useEffect, useMemo, useState} from 'react'
import {ArrowLeftRight} from 'lucide-react'
import {railKey, railStations, searchRailJourneys} from '../utils/railJourneySearch'

const chunks = import.meta.glob('../data/transportPrices/train/*.json')
const booking = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/ar/booktickets'
const cairoDate = new Intl.DateTimeFormat('sv-SE', {timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit'})
let catalog
function loadCatalog() {
  if (!catalog) {
    catalog = Promise.all(Object.values(chunks).map(load => load()))
      .then(modules => modules.flatMap(module => module.default))
      .catch(error => { catalog = undefined; throw error })
  }
  return catalog
}

const field = 'block min-h-11 w-full min-w-0 rounded-xl border border-line bg-paper px-3 py-2 text-sm dark:border-night-line dark:bg-night'
const initial = {from:'', to:'', number:'', date:''}

function StationPicker({label, value, stations, onChange}) {
  const [query, setQuery] = useState('')
  return <fieldset className="min-w-0 space-y-1">
    <legend className="mb-1 text-sm font-bold">{label}</legend>
    <input className={field} type="search" aria-label={`ابحث عن ${label}`} value={query} onChange={event => setQuery(event.target.value)} placeholder="اكتب اسم المحطة"/>
    <select className={field} aria-label={label} value={value} onChange={event => {onChange(event.target.value); setQuery('')}}>
      <option value="">اختار محطة</option>
      {stations.filter(name => name === value || railKey(name).includes(railKey(query))).map(name => <option key={name}>{name}</option>)}
    </select>
  </fieldset>
}

export default function RailJourneyFinder() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState(initial)
  const [search, setSearch] = useState(null)
  const [type, setType] = useState('')
  const [fareClass, setFareClass] = useState('')
  const [sort, setSort] = useState('time')
  const [limit, setLimit] = useState(12)
  useEffect(() => {
    let active = true
    loadCatalog().then(data => {if (active) setRows(data)}).catch(() => {if (active) setError(true)})
    return () => {active = false}
  }, [attempt])
  const stations = useMemo(() => railStations(rows || []), [rows])
  const matches = useMemo(() => search ? searchRailJourneys(rows || [], search) : [], [rows, search])
  const results = useMemo(() => search ? searchRailJourneys(rows || [], {...search, type, fareClass, sort}) : [], [rows, search, type, fareClass, sort])
  const types = [...new Set(matches.map(journey => journey.trainTypeAr).filter(Boolean))]
  const classes = [...new Set(matches.flatMap(journey => journey.fares.map(fare => fare.serviceClassAr)).filter(Boolean))]
  const numberOnly = search?.number && !search.from && !search.to
  const today = cairoDate.format(new Date())
  const pastDate = Boolean(draft.date && draft.date < today)
  const update = (key, value) => setDraft(current => ({...current, [key]:value}))
  function submit(event) {
    event.preventDefault()
    if (pastDate) return
    setType(''); setFareClass(''); setSort('time'); setLimit(12)
    setSearch({...draft, number:railKey(draft.number)})
  }

  return <section className="space-y-4 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label="البحث في قطارات السكة الحديد">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-extrabold text-nile dark:text-white">دور على قطار</h3>
      <a href={booking} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3 text-sm font-bold text-white">الحجز الرسمي</a>
    </div>
    {error && <p role="alert">دليل القطارات ما اتحمّلش. <button className="underline" type="button" onClick={() => {setError(false); setAttempt(value => value + 1)}}>جرّب تاني</button></p>}
    {!rows && !error && <p role="status">جاري تحميل دليل القطارات…</p>}
    {rows && <form className="space-y-3" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-2">
        <StationPicker label="محطة الركوب" value={draft.from} stations={stations} onChange={value => update('from', value)}/>
        <StationPicker label="محطة النزول" value={draft.to} stations={stations} onChange={value => update('to', value)}/>
      </div>
      {(draft.from||draft.to)&&<button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand dark:text-mint" onClick={()=>setDraft(current=>({...current, from:current.to, to:current.from}))}><ArrowLeftRight size={16} aria-hidden="true"/>بدّل المحطتين</button>}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-sm font-bold">رقم القطار<input className={field} type="search" inputMode="numeric" value={draft.number} onChange={event => update('number', event.target.value)} placeholder="مثال ٢٠٢٥"/></label>
        <label className="space-y-1 text-sm font-bold">يوم السفر (اختياري)<input className={field} type="date" min={today} value={draft.date} onChange={event => update('date', event.target.value)}/></label>
      </div>
      {pastDate&&<p role="alert" className="text-sm">اختار النهارده أو يوم بعده.</p>}
      <button className="min-h-11 w-full rounded-xl bg-brand px-3 text-sm font-bold text-white disabled:opacity-50" disabled={pastDate || !(railKey(draft.number) || (draft.from && draft.to)) || !!(draft.from && draft.from === draft.to)}>اعرض القطارات</button>
    </form>}
    {search && <>
      {search.date&&<div className="rf-result-enter rounded-xl border border-line bg-paper p-3 text-sm dark:border-night-line dark:bg-night">
        <p className="font-bold">اتأكد من المقاعد ليوم <bdi>{search.date}</bdi></p>
        {(search.from||search.to||search.number)&&<p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{[search.from&&`من ${search.from}`,search.to&&`إلى ${search.to}`,search.number&&`قطار ${search.number}`].filter(Boolean).join(' · ')}</p>}
        <p className="my-1 text-xs leading-6 text-slate-600 dark:text-slate-300">استخدم نفس الاختيارات على بوابة السكة الحديد.</p>
        <a href={booking} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">شوف المقاعد في الحجز الرسمي</a>
      </div>}
      <p role="status" className="text-xs leading-6 text-slate-600 dark:text-slate-300">النتائج من الدليل المحفوظ. المواعيد والأسعار ممكن تتغير.</p>
      {matches.length > 0 && <div className="grid grid-cols-2 gap-2">
        <select className={field} aria-label="نوع القطار" value={type} onChange={event => {setType(event.target.value);setLimit(12)}}><option value="">كل الأنواع</option>{types.map(value => <option key={value}>{value}</option>)}</select>
        <select className={field} aria-label="الدرجة" value={fareClass} onChange={event => {setFareClass(event.target.value);setLimit(12)}}><option value="">كل الدرجات</option>{classes.map(value => <option key={value}>{value}</option>)}</select>
        {!numberOnly && <select className={field} aria-label="ترتيب النتائج" value={sort} onChange={event => {setSort(event.target.value);setLimit(12)}}><option value="time">الأبكر أولًا</option><option value="price">الأقل سعرًا في العينة</option></select>}
      </div>}
      {!results.length && <p className="text-sm">مفيش نتائج مطابقة في الدليل المحفوظ. جرّب تغيّر الاختيار أو ابحث في الحجز الرسمي.</p>}
      {results.slice(0, limit).map(journey => {
        const stops = journey.stopsAr?.length > 1 ? journey.stopsAr : [journey.originAr || journey.origin, journey.destinationAr || journey.destination]
        const showFares = journey.fares.length > 0 && !numberOnly && (!search.date || search.date === journey.priceTravelDate)
        return <article key={journey.key} className="rf-result-enter space-y-2 border-t border-line pt-3 text-sm dark:border-night-line">
          <h4 className="font-extrabold">قطار <bdi>{journey.trainNumber}</bdi>{journey.trainTypeAr && ` · ${journey.trainTypeAr}`}</h4>
          <p>{journey.originAr || journey.origin} ← {journey.destinationAr || journey.destination}</p>
          {journey.segmentOnly && <p className="text-xs text-slate-600 dark:text-slate-300">القطار بيعدّي على المحطتين في المسار المسجّل. اتأكد من الميعاد والسعر في الحجز الرسمي.</p>}
          {journey.departAr && journey.arriveAr && <p>قيام <bdi>{journey.departAr}</bdi> · وصول <bdi>{journey.arriveAr}</bdi></p>}
          {showFares && <p className="text-xs leading-6">عينة سعر يوم <bdi>{journey.priceTravelDate}</bdi> · {journey.fares.filter(fare => Number.isFinite(fare.startFrom)).map(fare => <span key={fare.id} className="me-2 inline-block">{fare.serviceClassAr} <bdi>{fare.startFrom}</bdi> ج.م</span>)}</p>}
          <details open={numberOnly || undefined} className="rounded-xl border border-line px-3 py-2 dark:border-night-line">
            <summary className="cursor-pointer font-bold">محطات المسار المسجّل ({stops.length})</summary>
            <ol className="mt-2 list-decimal space-y-1 ps-6">{stops.map((name, index) => <li key={index}>{name}</li>)}</ol>
          </details>
        </article>
      })}
      {results.length > limit && <button className="min-h-11 font-bold underline" type="button" onClick={() => setLimit(value => value + 12)}>اعرض نتائج أكتر</button>}
    </>}
  </section>
}
