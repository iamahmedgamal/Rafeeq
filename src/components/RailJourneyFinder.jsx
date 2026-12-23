import {useEffect, useMemo, useRef, useState} from 'react'
import { getSavedLang } from '../utils/i18nData'
import {trEn} from '../utils/i18nContent'
import { arDate } from '../utils/dateFormat'
import {railKey, searchRailJourneys} from '../utils/railJourneySearch'
import {loadTransportIndex, TRANSPORT_FETCH_TIMEOUT_MS, TRANSPORT_MAX_BYTES} from '../utils/transportIndexSource'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

// Finds a recorded train by station pair or by number in the saved catalogue and books nothing: the button goes
// to the official ENR portal. It prints no fare. The one price on this tab comes from the dated read below, so a
// train number cannot show two different prices on one screen. The station list comes from the sample's own rows,
// so a station nobody recorded cannot be offered.
const chunks = import.meta.glob('../data/transportPrices/train/*.json')
const BOOKING_URL = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', {timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'})
// The bundle carries one day of trains, and a file name carries its own day (train-1221-11.json), so on any other day
// every lookup missed and the panel answered "no matching results" - not because no train ran, but because the build
// shipped one day and never asked the site for another (Ahmed, 20 Dec 2026). The index and the rows now come from the
// site first, in the same order and with the same two limits the price screen uses, and the bundle is the offline answer.
let indexJob
const loadIndex = () => indexJob || (indexJob = (async () => {
  const storage = (() => { try { return window.localStorage } catch { return null } })()
  const out = await loadTransportIndex({ fetchImpl: typeof fetch === 'function' ? fetch : null, storage,
    bundled: () => import('../data/transportPrices.index.json').then(module => module.default || module) })
  if (!out.index) throw new Error('no train index')
  return out.index
})().catch(error => { indexJob = undefined; throw error }))
// One chunk per recorded origin. The boarding station's chunk answers first, the rest follow in the background,
// because a train that passes through both stations is filed under the origin it was recorded from, not ours.
//
// A search reads every origin's file, and a day the bundle does not carry has none of them: 39 files, 18.7 MB measured
// on the day of 21 December, which is not a download to start without saying so on a phone in Egypt. So one search
// spends at most TRAIN_FETCH_BUDGET_BYTES of network, boarding origin first; whatever does not fit comes from the
// bundle, and files already read stay in memory so the next search carries on from there instead of starting over.
const TRAIN_FETCH_BUDGET_BYTES = 4 * 1024 * 1024
const fileJobs = new Map()
const trainChunkUrl = file => `/data/transportPrices/train/${encodeURIComponent(file)}`
const fetchChunk = async file => {
  if (typeof fetch !== 'function') throw new Error('no fetch')
  const controller = typeof AbortController === 'function' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), TRANSPORT_FETCH_TIMEOUT_MS) : null
  try {
    const response = await fetch(trainChunkUrl(file), { cache: 'no-store', signal: controller ? controller.signal : undefined })
    if (!response || !response.ok) throw new Error('chunk ' + response?.status)
    const text = await response.text()
    if (typeof text !== 'string' || text.length > TRANSPORT_MAX_BYTES) throw new Error('chunk too large')
    const rows = JSON.parse(text)
    if (!Array.isArray(rows)) throw new Error('chunk is not a row list')
    return { rows, bytes: text.length }
  } finally { if (timer) clearTimeout(timer) }
}
const loadFile = (file, budget) => {
  if (fileJobs.has(file)) return fileJobs.get(file)
  const load = chunks[`../data/transportPrices/train/${file}`]
  const fromBundle = () => (load ? load().then(module => module.default || module) : Promise.resolve([]))
  const job = (!budget || budget.left > 0
    ? fetchChunk(file).then(({ rows, bytes }) => { if (budget) budget.left -= bytes; return rows })
    : Promise.reject(new Error('no budget left'))
  ).catch(fromBundle)
  job.catch(() => fileJobs.delete(file))
  fileJobs.set(file, job)
  return job
}
const field = 'block min-h-11 w-full min-w-0 rounded-xl border border-line bg-paper px-3 py-2 text-sm dark:border-night-line dark:bg-night'

// The route and the day come from the tab's one search box; this panel searches the saved catalogue for that
// route (or for a train number) and says which day its times were read for.
export default function RailJourneyFinder({lang = 'ar', from = '', to = '', date = '', searchTick = 0}) {
  const [index, setIndex] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [rows, setRows] = useState([])
  const [pending, setPending] = useState(false)
  const [number, setNumber] = useState('')
  const [search, setSearch] = useState(null)
  const [type, setType] = useState('')
  const [fareClass, setFareClass] = useState('')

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
  const results = useMemo(() => search ? searchRailJourneys(rows, {...search, type, fareClass, sort: 'time'}) : [], [rows, search, type, fareClass])
  const types = [...new Set(matches.map(journey => journey.trainTypeAr).filter(Boolean))]
  const classes = [...new Set(matches.flatMap(journey => journey.fares.map(fare => fare.serviceClassAr)).filter(Boolean))]
  const numberOnly = Boolean(search?.number && !search.from && !search.to)
  // The day in the shared box is the day a person intends to travel. The catalogue has no matching on it, so it
  // never filters a result; every result says the day its times were read for instead.
  const travelDay = date || ''
  const today = CAIRO_DAY.format(new Date())
  const pastDate = Boolean(travelDay && travelDay < today)
  async function runSearch(next = {}) {
    const wanted = {from, to, number, ...next}
    const mine = ++run.current
    setType(''); setFareClass('')
    // The keys are what the search compares; the names are what the person typed and what the line under it prints.
    // Showing the key meant «القاهره» in the app's own spelling turned into its normalised form on screen.
    setSearch({from: railKey(wanted.from), to: railKey(wanted.to), number: railKey(wanted.number), date: wanted.date || travelDay, fromName: wanted.from || '', toName: wanted.to || ''})
    setRows([]); setPending(true)
    const origins = index?.trains?.origins || []
    const budget = { left: TRAIN_FETCH_BUDGET_BYTES }
    const boarding = origins.find(origin => railKey(origin.origin) === railKey(wanted.from))
    const first = boarding ? await loadFile(boarding.file, budget).catch(() => []) : []
    if (mine !== run.current || !alive.current) return
    if (first.length) setRows(first)
    for (const origin of origins) {
      if (origin === boarding) continue
      const part = await loadFile(origin.file, budget).catch(() => [])
      if (mine !== run.current || !alive.current) return
      if (part.length) setRows(current => current.concat(part))
    }
    if (mine === run.current && alive.current) setPending(false)
  }
  // The shared search box asks for both lists at once, so the catalogue answers on the same route and day the
  // board asks about, without a second button of its own.
  // The route answers on its own; a train number is a query a person finishes typing, so it waits for the
  // button instead of reloading the catalogue on every letter.
  useEffect(() => {
    if (!index || pastDate || !(from || to)) return
    if (from && to && railKey(from) === railKey(to)) return
    runSearch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, from, to, searchTick])

  return <section className="space-y-4 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label={trEn('البحث في قطارات السكة الحديد', lang)}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-extrabold text-nile dark:text-white">{trEn('نتايج البحث في الدليل المحفوظ', lang)}</h3>
      <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3 text-sm font-bold text-white">{trEn('الحجز الرسمي', lang)}</a>
    </div>
    {/* 8 Dec, designer pass: three explanatory paragraphs sat between the fields and the button, and the
        sample note sat under it, so most of a screen went on caveats before the first result. Not a word is
        deleted - they live in one fold that opens in place, and the official booking link stays visible. */}
    <details data-testid="rail-notes-fold" className="text-xs">
      <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1 font-bold text-nile underline decoration-dotted underline-offset-4 dark:text-white"><span aria-hidden="true">▾</span>{trEn('مصدر البيانات والملاحظات', lang)}</summary>
      <div className="mt-1.5 space-y-1.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
        <p>{trEn('التاريخ ده للحجز بس: النتايج من الدليل المحفوظ ومش بتتفلتر بالتاريخ، وكل نتيجة بتقول متقراة ليوم كام.', lang)}</p>
        <p>{trEn('القايمة فيها المحطات اللي اتسجلت في العينة بس، مش كل محطات الشبكة.', lang)}</p>
        <p>{trEn('النتائج من الدليل المحفوظ والمواعيد ممكن تتغير. السعر في كروت القراءة المسجلة تحت، ومفيش سعر تاني على الشاشة.', lang)}</p>
      </div>
    </details>
    {loadError && <p role="alert">{trEn('دليل القطارات ما اتحمّلش.', lang)} <button className="underline" type="button" onClick={() => { setLoadError(false); loadIndex().then(setIndex).catch(() => setLoadError(true)) }}>{trEn('جرّب تاني', lang)}</button></p>}
    {!index && !loadError && <p role="status">{trEn('جاري تحميل دليل القطارات…', lang)}</p>}
    {index && <form className="space-y-3" onSubmit={event => { event.preventDefault(); runSearch() }}>
      <label className="space-y-1 text-sm font-bold">{trEn('رقم القطار', lang)}<input className={field} type="search" inputMode="numeric" value={number} onChange={event => setNumber(event.target.value)} placeholder={trEn('مثال 2025', lang)} /></label>
      <button type="submit" className="min-h-11 w-full rounded-xl bg-brand px-3 text-sm font-bold text-white disabled:opacity-50" disabled={pastDate || (!number.trim() && !(from && to))}>{trEn('اعرض القطارات', lang)}</button>
      {pastDate && <p role="alert" className="text-sm">{trEn('اختار النهارده أو يوم بعده.', lang)}</p>}
    </form>}
    {search && <>
      {search.date && <div className="rounded-xl border border-line bg-paper p-3 text-sm dark:border-night-line dark:bg-night">
        <p className="font-bold">{trEn('اتأكد من المقاعد ليوم', lang)} <bdi>{search.date}</bdi></p>
        {(search.from || search.to || search.number) && <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{[search.from && ts('{clock} {ampm}', {clock: trEn('من', lang), ampm: search.fromName || search.from}), search.to && ts('{clock} {ampm}', {clock: trEn('إلى', lang), ampm: search.toName || search.to}), search.number && ts('{clock} {ampm}', {clock: trEn('قطار', lang), ampm: search.number})].filter(Boolean).join(' · ')}</p>}
        <p className="my-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('استخدم نفس الاختيارات على بوابة السكة الحديد.', lang)}</p>
        <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">{trEn('شوف المقاعد في الحجز الرسمي', lang)}</a>
      </div>}
      {pending && <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{trEn('بندور كمان في بقية العينة…', lang)}</p>}
      {matches.length > 0 && <div className="grid grid-cols-2 gap-2">
        <select className={field} aria-label={trEn('نوع القطار', lang)} value={type} onChange={event => { setType(event.target.value) }}><option value="">{trEn('كل الأنواع', lang)}</option>{types.map(value => <option key={value}>{value}</option>)}</select>
        <select className={field} aria-label={trEn('الدرجة', lang)} value={fareClass} onChange={event => { setFareClass(event.target.value) }}><option value="">{trEn('كل الدرجات', lang)}</option>{classes.map(value => <option key={value}>{value}</option>)}</select>

      </div>}
      {!results.length && !pending && <p className="text-sm">{trEn('مفيش نتائج مطابقة في الدليل المحفوظ للبحث ده. امسح البحث أو رجّع الفلاتر على «الكل» وهتشوف كل اللي في الدليل.', lang)}</p>}
      {/* The panel under the day board is not the rest of that board. It reads the saved catalogue, which is a
          sample of recorded trains and is not filtered by the day: it carries trains the day's timetable does not
          run. The line sits under the filters and on top of the results it describes, never above the form, so
          nobody reads it as a note about results that have not appeared yet. */}
      <p data-testid="rail-catalogue-note" className="text-xs font-bold leading-6 text-slate-600 dark:text-slate-300">{trEn('دي نتايج من الدليل المحفوظ في التطبيق، مش جدول النهارده: فيه قطارات هنا مش في جدول اليوم اللي فوق، وكل نتيجة بتقول متقراة ليوم كام.', lang)}</p>
      {results.length > 0 && <p data-testid="rail-result-count" className="text-xs font-bold text-slate-600 dark:text-slate-300"><bdi>{results.length}</bdi> {lang === 'en' ? 'journeys' : ts('رحلة')}</p>}
      {results.map(journey => {
        const stops = journey.stopsAr?.length > 1 ? journey.stopsAr : [journey.originAr || journey.origin, journey.destinationAr || journey.destination]
        return <article key={journey.key} className="space-y-2 border-t border-line pt-3 text-sm dark:border-night-line">
          <h4 className="font-extrabold">{trEn('قطار', lang)} <bdi>{journey.trainNumber}</bdi>{journey.trainTypeAr && ` · ${journey.trainTypeAr}`}</h4>
          <p>{journey.originAr || journey.origin} ← {journey.destinationAr || journey.destination}</p>
          {journey.segmentOnly && <p className="text-xs text-slate-600 dark:text-slate-300">{trEn('القطار بيعدّي على المحطتين في المسار المسجّل. اتأكد من الميعاد والسعر في الحجز الرسمي.', lang)}</p>}
          {/* The times were read for the catalogue's own day, not for the day typed in the field. */}
          {journey.priceTravelDate && <p className="text-xs text-slate-600 dark:text-slate-300">{trEn('المواعيد من قراءة يوم', lang)} <bdi>{arDate(journey.priceTravelDate)}</bdi>{journey.priceTravelDate < today ? ts(' — {pastDayNote}', {pastDayNote: trEn('اليوم ده عدّى، فدي مواعيد مسجلة مش مواعيد النهارده', lang)}) : ''}</p>}
          {journey.departAr && journey.arriveAr && <p>{trEn('قيام', lang)} <bdi>{journey.departAr}</bdi> · {trEn('وصول', lang)} <bdi>{journey.arriveAr}</bdi></p>}
          <details open={numberOnly || undefined} className="rounded-xl border border-line px-3 py-2 dark:border-night-line">
            <summary className="cursor-pointer font-bold">{trEn('محطات المسار المسجّل', lang)} ({stops.length})</summary>
            <ol className="mt-2 list-decimal space-y-1 ps-6">{stops.map((name, index) => <li key={index}>{name}</li>)}</ol>
          </details>
        </article>
      })}
    </>}
  </section>
}
