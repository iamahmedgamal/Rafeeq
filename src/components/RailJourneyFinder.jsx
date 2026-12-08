import {useEffect, useMemo, useRef, useState} from 'react'
import {ArrowLeftRight} from 'lucide-react'
import DateInput from './ui/DateInput'
import {trEn} from '../utils/i18nContent'
import {railKey, searchRailJourneys} from '../utils/railJourneySearch'

// Finds a recorded train by station pair or by number. It reads the same sample the prices screen reads and
// books nothing: the button goes to the official ENR portal, and a price is printed only for the day the sample
// recorded. The station list comes from the sample's own rows, so a station nobody recorded cannot be offered.
const chunks = import.meta.glob('../data/transportPrices/train/*.json')
const BOOKING_URL = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', {timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'})
let indexJob
const loadIndex = () => indexJob || (indexJob = import('../data/transportPrices.index.json')
  .then(module => module.default || module)
  .catch(error => { indexJob = undefined; throw error }))
// One chunk per recorded origin. The boarding station's chunk answers first, the rest follow in the background,
// because a train that passes through both stations is filed under the origin it was recorded from, not ours.
const fileJobs = new Map()
const loadFile = file => {
  if (fileJobs.has(file)) return fileJobs.get(file)
  const load = chunks[`../data/transportPrices/train/${file}`]
  const job = load ? load().then(module => module.default || module) : Promise.resolve([])
  job.catch(() => fileJobs.delete(file))
  fileJobs.set(file, job)
  return job
}
const field = 'block min-h-11 w-full min-w-0 rounded-xl border border-line bg-paper px-3 py-2 text-sm dark:border-night-line dark:bg-night'
const empty = {from: '', to: '', number: '', date: ''}

function StationPicker({label, hint, value, stations, lang, onChange}) {
  const [query, setQuery] = useState('')
  const q = railKey(query)
  return <fieldset className="min-w-0 space-y-1">
    <legend className="mb-1 text-sm font-bold">{label}</legend>
    <input className={field} type="search" aria-label={trEn('ابحث عن {label}', lang, {label})} value={query} onChange={event => setQuery(event.target.value)} placeholder={trEn('اكتب اسم المحطة', lang)} />
    <select className={field} aria-label={label} value={value} onChange={event => {onChange(event.target.value); setQuery('')}}>
      <option value="">{trEn('اختار محطة', lang)}</option>
      {stations.filter(name => name === value || !q || railKey(name).includes(q)).map(name => <option key={name}>{name}</option>)}
    </select>
    {hint}
  </fieldset>
}

export default function RailJourneyFinder({lang = 'ar'}) {
  const [index, setIndex] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [rows, setRows] = useState([])
  const [pending, setPending] = useState(false)
  const [draft, setDraft] = useState(empty)
  const [search, setSearch] = useState(null)
  const [type, setType] = useState('')
  const [fareClass, setFareClass] = useState('')
  const [sort, setSort] = useState('time')
  const [limit, setLimit] = useState(12)
  const run = useRef(0)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    loadIndex().then(data => { if (alive.current) setIndex(data) }).catch(() => { if (alive.current) setLoadError(true) })
    return () => { alive.current = false }
  }, [])
  const stations = useMemo(() => {
    const names = new Map()
    for (const origin of index?.trains?.origins || []) {
      for (const name of [origin.origin, ...(origin.destinations || [])]) if (name) names.set(railKey(name), name)
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b, 'ar'))
  }, [index])
  const matches = useMemo(() => search ? searchRailJourneys(rows, search) : [], [rows, search])
  const results = useMemo(() => search ? searchRailJourneys(rows, {...search, type, fareClass, sort}) : [], [rows, search, type, fareClass, sort])
  const types = [...new Set(matches.map(journey => journey.trainTypeAr).filter(Boolean))]
  const classes = [...new Set(matches.flatMap(journey => journey.fares.map(fare => fare.serviceClassAr)).filter(Boolean))]
  const numberOnly = Boolean(search?.number && !search.from && !search.to)
  const today = CAIRO_DAY.format(new Date())
  const pastDate = Boolean(draft.date && draft.date < today)
  const update = (key, value) => setDraft(current => ({...current, [key]: value}))
  async function submit(event) {
    event.preventDefault()
    if (pastDate) return
    const mine = ++run.current
    setType(''); setFareClass(''); setSort('time'); setLimit(12)
    setSearch({...draft, number: railKey(draft.number)})
    setRows([]); setPending(true)
    const origins = index?.trains?.origins || []
    const boarding = origins.find(origin => railKey(origin.origin) === railKey(draft.from))
    const first = boarding ? await loadFile(boarding.file).catch(() => []) : []
    if (mine !== run.current || !alive.current) return
    if (first.length) setRows(first)
    for (const origin of origins) {
      if (origin === boarding) continue
      const part = await loadFile(origin.file).catch(() => [])
      if (mine !== run.current || !alive.current) return
      if (part.length) setRows(current => current.concat(part))
    }
    if (mine === run.current && alive.current) setPending(false)
  }
  return <section className="space-y-4 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label={trEn('البحث في قطارات السكة الحديد', lang)}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-extrabold text-nile dark:text-white">{trEn('دور على قطار', lang)}</h3>
      <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3 text-sm font-bold text-white">{trEn('الحجز الرسمي', lang)}</a>
    </div>
    {loadError && <p role="alert">{trEn('دليل القطارات ما اتحمّلش.', lang)} <button className="underline" type="button" onClick={() => { setLoadError(false); loadIndex().then(setIndex).catch(() => setLoadError(true)) }}>{trEn('جرّب تاني', lang)}</button></p>}
    {!index && !loadError && <p role="status">{trEn('جاري تحميل دليل القطارات…', lang)}</p>}
    {index && <form className="space-y-3" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-2">
        <StationPicker label={trEn('محطة الركوب', lang)} value={draft.from} stations={stations} lang={lang} onChange={value => update('from', value)} />
        <StationPicker label={trEn('محطة النزول', lang)} value={draft.to} stations={stations} lang={lang} onChange={value => update('to', value)} />
      </div>
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('القايمة فيها المحطات اللي اتسجلت في العينة بس، مش كل محطات الشبكة.', lang)}</p>
      {(draft.from || draft.to) && <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand dark:text-mint" onClick={() => setDraft(current => ({...current, from: current.to, to: current.from}))}><ArrowLeftRight size={16} aria-hidden="true" />{trEn('بدّل المحطتين', lang)}</button>}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-sm font-bold">{trEn('رقم القطار', lang)}<input className={field} type="search" inputMode="numeric" value={draft.number} onChange={event => update('number', event.target.value)} placeholder={trEn('مثال 2025', lang)} /></label>
        <label className="space-y-1 text-sm font-bold">{trEn('يوم السفر (اختياري)', lang)}<DateInput className={field} value={draft.date} onChange={event => update('date', event.target.value)} aria-label={trEn('يوم السفر', lang)} /></label>
      </div>
      {pastDate && <p role="alert" className="text-sm">{trEn('اختار النهارده أو يوم بعده.', lang)}</p>}
      <button className="min-h-11 w-full rounded-xl bg-brand px-3 text-sm font-bold text-white disabled:opacity-50" disabled={pastDate || !(railKey(draft.number) || (draft.from && draft.to)) || Boolean(draft.from && draft.from === draft.to)}>{trEn('اعرض القطارات', lang)}</button>
    </form>}
    {search && <>
      {search.date && <div className="rounded-xl border border-line bg-paper p-3 text-sm dark:border-night-line dark:bg-night">
        <p className="font-bold">{trEn('اتأكد من المقاعد ليوم', lang)} <bdi>{search.date}</bdi></p>
        {(search.from || search.to || search.number) && <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{[search.from && `${trEn('من', lang)} ${search.from}`, search.to && `${trEn('إلى', lang)} ${search.to}`, search.number && `${trEn('قطار', lang)} ${search.number}`].filter(Boolean).join(' · ')}</p>}
        <p className="my-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('استخدم نفس الاختيارات على بوابة السكة الحديد.', lang)}</p>
        <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">{trEn('شوف المقاعد في الحجز الرسمي', lang)}</a>
      </div>}
      <p role="status" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('النتائج من الدليل المحفوظ. المواعيد والأسعار ممكن تتغير.', lang)}</p>
      {pending && <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{trEn('بندور كمان في بقية العينة…', lang)}</p>}
      {matches.length > 0 && <div className="grid grid-cols-2 gap-2">
        <select className={field} aria-label={trEn('نوع القطار', lang)} value={type} onChange={event => { setType(event.target.value); setLimit(12) }}><option value="">{trEn('كل الأنواع', lang)}</option>{types.map(value => <option key={value}>{value}</option>)}</select>
        <select className={field} aria-label={trEn('الدرجة', lang)} value={fareClass} onChange={event => { setFareClass(event.target.value); setLimit(12) }}><option value="">{trEn('كل الدرجات', lang)}</option>{classes.map(value => <option key={value}>{value}</option>)}</select>
        {!numberOnly && <select className={field} aria-label={trEn('ترتيب النتائج', lang)} value={sort} onChange={event => { setSort(event.target.value); setLimit(12) }}><option value="time">{trEn('الأبكر أولًا', lang)}</option><option value="price">{trEn('الأقل سعرًا في العينة', lang)}</option></select>}
      </div>}
      {!results.length && !pending && <p className="text-sm">{trEn('مفيش نتائج مطابقة في الدليل المحفوظ للبحث ده. امسح البحث أو رجّع الفلاتر على «الكل» وهتشوف كل اللي في الدليل.', lang)}</p>}
      {results.slice(0, limit).map(journey => {
        const stops = journey.stopsAr?.length > 1 ? journey.stopsAr : [journey.originAr || journey.origin, journey.destinationAr || journey.destination]
        const showFares = journey.fares.length > 0 && !numberOnly && (!search.date || search.date === journey.priceTravelDate)
        return <article key={journey.key} className="space-y-2 border-t border-line pt-3 text-sm dark:border-night-line">
          <h4 className="font-extrabold">{trEn('قطار', lang)} <bdi>{journey.trainNumber}</bdi>{journey.trainTypeAr && ` · ${journey.trainTypeAr}`}</h4>
          <p>{journey.originAr || journey.origin} ← {journey.destinationAr || journey.destination}</p>
          {journey.segmentOnly && <p className="text-xs text-slate-600 dark:text-slate-300">{trEn('القطار بيعدّي على المحطتين في المسار المسجّل. اتأكد من الميعاد والسعر في الحجز الرسمي.', lang)}</p>}
          {journey.departAr && journey.arriveAr && <p>{trEn('قيام', lang)} <bdi>{journey.departAr}</bdi> · {trEn('وصول', lang)} <bdi>{journey.arriveAr}</bdi></p>}
          {showFares && <p className="text-xs leading-6">{trEn('عينة سعر يوم', lang)} <bdi>{journey.priceTravelDate}</bdi> · {journey.fares.filter(fare => Number.isFinite(fare.startFrom)).map(fare => <span key={fare.id} className="me-2 inline-block">{fare.serviceClassAr} <bdi>{fare.startFrom}</bdi> {trEn('ج.م', lang)}</span>)}</p>}
          <details open={numberOnly || undefined} className="rounded-xl border border-line px-3 py-2 dark:border-night-line">
            <summary className="cursor-pointer font-bold">{trEn('محطات المسار المسجّل', lang)} ({stops.length})</summary>
            <ol className="mt-2 list-decimal space-y-1 ps-6">{stops.map((name, index) => <li key={index}>{name}</li>)}</ol>
          </details>
        </article>
      })}
      {results.length > limit && <button className="min-h-11 font-bold underline" type="button" onClick={() => setLimit(value => value + 12)}>{trEn('اعرض نتائج أكتر', lang)}</button>}
    </>}
  </section>
}
