import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, Clock, ExternalLink, MapPin, Ticket } from 'lucide-react'
import DateInput from './ui/DateInput'
import { ActiveFiltersChip } from './ui/ActiveFiltersChip'
import { ENR_STATIONS, enrStationId } from '../data/enrStations.js'
import { trEn } from '../utils/i18nContent'
import {
  ENR_CLASS_ORDER, cairoReadStamp, enrClassAr, enrPlaceAr, enrSeatsLabel,
  boardCanShowRows, fetchEnrDay, fetchEnrTimetable, focusBlocksBoard, loadEnrStationNames, matchTripStops,
} from '../utils/enrDay.js'

const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
const clockCairo = value => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(value)
const timeCairo = iso => {
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? clockCairo(new Date(ms)) : ''
}
const durationAr = minutes => {
  if (!Number.isFinite(minutes) || minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return `${rest}د`
  return rest ? `${hours}س ${rest}د` : `${hours}س`
}
const classRank = name => {
  const at = ENR_CLASS_ORDER.indexOf(name)
  return at === -1 ? ENR_CLASS_ORDER.length : at
}
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-line bg-paper px-2 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night'
// Searching the station list the way a person types it: بلا تشكيل، وبأي شكل من أشكال الألف واله.
const searchKey = value => String(value ?? '')
  .normalize('NFKC')
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim()

// The trains tab opens here: every train the railway runs between two stations on one day, with its
// own seats and its own fares, read from the official booking engine. Nothing is cached and nothing is
// polled — the read happens when the route or the day changes, and the screen prints the minute it was
// read. A train's stop list comes from the railway's own day timetable and is accepted only when its
// boarding departure and alighting arrival match the times the booking answer printed for that train;
// anything that cannot be read says so in words instead of borrowing a number from somewhere else.
export default function EnrDayBoard({ lang = 'ar', focusStation = '' }) {
  const today = CAIRO_DAY.format(new Date())
  const [fromName, setFromName] = useState(() => enrStationId(focusStation)?.ar || 'القاهره')
  const [toName, setToName] = useState('الاسكندريه')
  const [date, setDate] = useState(today)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [klass, setKlass] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [picker, setPicker] = useState('')
  const [pickQ, setPickQ] = useState('')
  const [stops, setStops] = useState({})
  const [focusOverridden, setFocusOverridden] = useState(false)
  const run = useRef(0)

  // A station picked in the app-wide search arrives here as a name. When the booking engine does not know
  // that name the board drops the answer it was showing and says it cannot ask about the station: another
  // route's trains must never stay on the screen under a station nothing could match.
  useEffect(() => {
    const wanted = String(focusStation ?? '').trim()
    if (!wanted) return
    run.current += 1
    setBusy(false)
    setStops({})
    setKlass('')
    setAvailableOnly(false)
    setFocusOverridden(false)
    const station = enrStationId(wanted)
    if (!station) {
      setFromName('')
      setResult({ state: 'unlinked', readAt: new Date() })
      return
    }
    setResult(null)
    setFromName(station.ar)
  }, [focusStation])

  const fromStation = enrStationId(fromName)
  const toStation = enrStationId(toName)
  const sameStation = Boolean(fromStation && toStation && fromStation.id === toStation.id)
  const pastDate = Boolean(date && date < today)
  // A station from the app-wide search that the booking engine does not know blocks the board until the
  // person picks a route themselves: it says so instead of listing another route's trains underneath it.
  const focusActive = Boolean(String(focusStation ?? '').trim()) && !focusOverridden
  const focusBlocked = focusActive && focusBlocksBoard(focusStation)
  const canAsk = Boolean(fromStation && toStation && !sameStation && date && !pastDate && !focusBlocked)

  const ask = async () => {
    if (!canAsk) return
    const mine = ++run.current
    setBusy(true)
    setResult(null)
    const answer = await fetchEnrDay({ from: fromName, to: toName, date })
    if (mine !== run.current) return
    setResult(answer)
    setBusy(false)
  }

  // The board asks by itself: once when the tab opens (today, القاهرة ← الإسكندرية) and again whenever
  // the route or a whole day changes. A half-typed date is never sent to the railway.
  useEffect(() => {
    if (canAsk) ask()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromName, toName, date])

  const classesPresent = useMemo(() => {
    if (result?.state !== 'ok') return []
    const names = new Set(result.trains.flatMap(train => train.classes.map(row => row.name)))
    return [...names].sort((a, b) => classRank(a) - classRank(b) || a.localeCompare(b))
  }, [result])

  const rows = useMemo(() => {
    if (result?.state !== 'ok') return []
    const forClass = klass ? result.trains.filter(train => train.classes.some(row => row.name === klass)) : result.trains
    if (!availableOnly) return forClass
    return forClass.filter(train => (klass ? train.classes.find(row => row.name === klass)?.seats : train.seats) > 0)
  }, [result, klass, availableOnly])

  // The booking engine stops selling a day once its last train has gone, and it is the only day that
  // behaves that way. When today comes back empty, the next day is one tap away rather than something
  // the person has to work out from the explanation.
  const tomorrow = (() => {
    const at = new Date(`${today}T00:00:00Z`)
    at.setUTCDate(at.getUTCDate() + 1)
    return at.toISOString().slice(0, 10)
  })()
  const filtersOn = (klass ? 1 : 0) + (availableOnly ? 1 : 0)
  const clearFilters = () => { setKlass(''); setAvailableOnly(false) }
  const seatsText = seats => (lang === 'en' ? (seats === 1 ? '1 seat' : `${seats} seats`) : enrSeatsLabel(seats))
  // A route the person picks is their own answer to a station nothing could match, and the answer they were
  // looking at belongs to the route before it.
  const clearBoard = () => { setResult(null); setStops({}) }
  const pickStation = name => {
    setFocusOverridden(true)
    if (picker === 'from') setFromName(name)
    else setToName(name)
    setPicker('')
    setPickQ('')
    clearBoard()
  }
  const stationOptions = useMemo(() => {
    const q = searchKey(pickQ)
    return ENR_STATIONS.filter(station => !q || searchKey(station.ar).includes(q) || searchKey(station.en).includes(q))
  }, [pickQ])

  const stopsFor = async train => {
    const key = `${train.no}|${train.departIso}`
    if (stops[key]?.state && stops[key].state !== 'error') return
    setStops(current => ({ ...current, [key]: { state: 'loading' } }))
    const [timetable, names] = await Promise.all([
      fetchEnrTimetable(date),
      loadEnrStationNames().catch(() => null),
    ])
    if (timetable.state !== 'ok') {
      setStops(current => ({ ...current, [key]: { state: 'error' } }))
      return
    }
    const tripStops = matchTripStops(timetable.trips, train, fromStation.id, toStation.id)
    if (!tripStops) {
      setStops(current => ({ ...current, [key]: { state: 'nomatch' } }))
      return
    }
    setStops(current => ({ ...current, [key]: { state: 'ok', rows: tripStops, names, readAt: timetable.readAt } }))
  }

  const stopsBody = (entry, train) => {
    if (!entry) return null
    if (entry.state === 'loading') return <p role="status" className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('بنجيب مواعيد المحطات من الجدول الرسمي…', lang)}</p>
    if (entry.state === 'error') return <p role="status" className="mt-2 text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('الجدول الرسمي مارجّعش بيانات المحطات دلوقتي. جرّب تفتح المحطات تاني بعد شوية.', lang)}</p>
    if (entry.state === 'nomatch') return <p role="status" className="mt-2 text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('مش لاقيين مواعيد محطات القطار ده في جدول اليوم الرسمي، فمش بنعرضها. الحجز الرسمي تحت بيقولك المواعيد اللي بتبيعها السكة الحديد.', lang)}</p>
    const last = entry.rows.length - 1
    return <div className="mt-2 space-y-1">
      <ol className="space-y-1 text-xs">
        {entry.rows.map((row, index) => {
          const station = entry.names?.get(row.id)
          const name = enrPlaceAr(station?.ar || station?.en || '') || trEn('محطة', lang)
          const arrive = timeCairo(row.arriveIso)
          const depart = timeCairo(row.departIso)
          const pairs = []
          if (index === 0) {
            if (arrive && arrive !== depart) pairs.push([trEn('وصول', lang), arrive])
            if (depart) pairs.push([trEn('قيام', lang), depart])
          } else if (index === last) {
            if (arrive) pairs.push([trEn('وصول', lang), arrive])
          } else {
            if (arrive) pairs.push([trEn('وصول', lang), arrive])
            if (depart && depart !== arrive) pairs.push([trEn('قيام', lang), depart])
          }
          return <li key={`${row.id}-${index}`} className="flex items-baseline justify-between gap-2 border-t border-line/60 pt-1 dark:border-night-line/60">
            <span className="min-w-0 truncate font-bold">{name}</span>
            <span className="whitespace-nowrap text-slate-600 dark:text-slate-300">
              {pairs.map(([label, time], at) => <span key={label}>{at > 0 && ' · '}{label} <bdi dir="ltr">{time}</bdi></span>)}
            </span>
          </li>
        })}
      </ol>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('مواعيد المحطات من جدول السكة الحديد الرسمي، آخر قراءة', lang)} <bdi dir="ltr">{cairoReadStamp(entry.readAt)}</bdi>. {trEn('القطار ممكن يتأخر، فاتأكد قبل ما تتحرك.', lang)}</p>
    </div>
  }

  return <section data-testid="enr-day-board" aria-label={trEn('قطارات يوم من الحجز الرسمي', lang)} className="space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-1 text-base font-extrabold text-nile dark:text-white"><Ticket size={16} aria-hidden="true"/> {trEn('قطارات الخط من الحجز الرسمي', lang)}</h3>
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{['ok', 'empty', 'error'].includes(result?.state) && result.readAt && <>{trEn('آخر قراءة', lang)} <bdi dir="ltr">{cairoReadStamp(result.readAt)}</bdi></>}</p>
    </div>

    <div className="grid grid-cols-2 gap-2">
      {[['from', fromName, trEn('محطة القيام', lang)], ['to', toName, trEn('محطة النزول', lang)]].map(([kind, name, label]) => (
        <button key={kind} type="button" onClick={() => { setPickQ(''); setPicker(kind) }} data-testid={`enr-day-pick-${kind}`} className="flex min-w-0 flex-col items-start gap-0.5 rounded-2xl border border-line bg-paper px-3 py-2 text-start dark:border-night-line dark:bg-night">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span>
          <span className="flex w-full items-center justify-between gap-1">
            <span className="truncate font-extrabold text-nile dark:text-white">{name ? enrPlaceAr(name) : trEn('اختار محطة', lang)}</span>
            <MapPin size={12} aria-hidden="true" className="shrink-0 text-slate-400"/>
          </span>
        </button>
      ))}
    </div>

    <button type="button" onClick={() => { setFromName(toName); setToName(fromName); clearBoard() }} className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-brand dark:text-mint"><ArrowLeftRight size={14} aria-hidden="true"/> {trEn('بدّل المحطتين', lang)}</button>

    <div className="flex flex-wrap items-center gap-2">
      <DateInput aria-label={trEn('يوم السفر', lang)} value={date} onChange={event => { setDate(event.target.value); clearBoard() }} className="min-h-11 w-32 rounded-xl border border-line bg-paper px-2 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night" />
      <button type="button" onClick={ask} disabled={busy || !canAsk} data-testid="enr-day-refresh" className="min-h-11 rounded-xl bg-nile px-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-brand">
        {busy ? trEn('بنسأل الحجز الرسمي…', lang) : trEn('حدّث القراءة', lang)}
      </button>
    </div>

    {pastDate && <p role="alert" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('اختار النهارده أو يوم بعده.', lang)}</p>}
    {sameStation && <p className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('المحطة اللي بتركب منها هي نفسها اللي بتنزل فيها، فمفيش رحلة نسأل عنها.', lang)}</p>}

    {busy && <p role="status" data-testid="enr-day-busy" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('بنسأل موقع السكة الحديد عن كل قطارات اليوم ده…', lang)}</p>}

    {boardCanShowRows({ focusStation: focusActive ? focusStation : '', state: result?.state }) && <div className="space-y-2">
      {/* The number says what it counts: the trains the railway answered with, and — once a filter is on —
          how many of them are left. A filtered count labelled as the day's trains is a wrong number. */}
      <p data-testid="enr-day-count" className="text-sm font-extrabold">{filtersOn ? `${trEn('بيظهر', lang)} ${rows.length} ${trEn('من', lang)} ${result.trains.length} ${trEn('قطار', lang)}` : `${result.trains.length} ${trEn('قطار', lang)}`} · <bdi dir="ltr">{date.split('-').reverse().join('/')}</bdi> · {enrPlaceAr(fromName)} ← {enrPlaceAr(toName)}</p>
      <div className="flex flex-wrap gap-1.5">
        {['', ...classesPresent].map(name => (
          <button key={name || 'all'} type="button" onClick={() => setKlass(name)} aria-pressed={klass === name} className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ' + (klass === name ? 'bg-brand text-white' : 'border border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300')}>
            {name ? enrClassAr(name) : trEn('كل الدرجات', lang)}
          </button>
        ))}
        <button type="button" onClick={() => setAvailableOnly(value => !value)} aria-pressed={availableOnly} className={'min-h-9 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ' + (availableOnly ? 'bg-brand text-white' : 'border border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300')}>
          {trEn('مقاعد متاحة فقط', lang)}
        </button>
      </div>

      {!rows.length && <div className="space-y-2">
        <p role="status" data-testid="enr-day-filtered-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('مفيش قطار في اليوم ده بالاختيارات دي. جرّب تشيل الفلتر أو تغيّر الدرجة.', lang)}</p>
        <ActiveFiltersChip count={filtersOn} hasRows={rows.length > 0} onClear={clearFilters} lang={lang}/>
      </div>}
      {rows.map(train => {
        const shown = klass ? train.classes.filter(row => row.name === klass) : train.classes
        const key = `${train.no}|${train.departIso}`
        const entry = stops[key]
        return <article key={key} data-testid="enr-day-train" className="space-y-1 border-t border-line pt-2 dark:border-night-line">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-extrabold">
            <span>{trEn('قطار', lang)} <bdi dir="ltr">{train.no}</bdi></span>
            <span className="font-bold text-slate-700 dark:text-slate-200">{trEn('قيام', lang)} <bdi dir="ltr">{timeCairo(train.departIso)}</bdi> · {trEn('وصول', lang)} <bdi dir="ltr">{timeCairo(train.arriveIso)}</bdi></span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400"><Clock size={12} aria-hidden="true"/>{durationAr(train.durationMin)}</span>
          </p>
          {shown.map(row => (
            <p key={row.name} className="text-xs leading-6">
              {enrClassAr(row.name)} <bdi dir="ltr" className="text-slate-500 dark:text-slate-400">({row.name})</bdi> · {row.fare === null ? trEn('السعر على الموقع', lang) : <><bdi dir="ltr">{row.fare.toLocaleString('en-US')}</bdi> {trEn('ج', lang)}</>} · {row.seats === 0 ? <b className="text-red-700 dark:text-red-300">{trEn('التذاكر نفدت', lang)}</b> : seatsText(row.seats)}
            </p>
          ))}
          <details className="rounded-xl border border-line px-3 py-2 dark:border-night-line" onToggle={event => { if (event.currentTarget.open) stopsFor(train) }}>
            <summary className="cursor-pointer text-xs font-bold">{trEn('عرض المحطات', lang)}{entry?.state === 'ok' ? ` (${entry.rows.length})` : ''}</summary>
            {stopsBody(entry, train)}
          </details>
        </article>
      })}

      {result.skipped > 0 && <p data-testid="enr-day-skipped" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('{count} قطار في اليوم ده ماقدرناش نقرا مقاعده من الرد، فمش معروض هنا.', lang, { count: result.skipped })}</p>}

      <p data-testid="enr-day-attribution" className="text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('القطارات والمقاعد والأسعار دي من موقع السكة الحديد الرسمي، آخر قراءة', lang)} <bdi dir="ltr">{cairoReadStamp(result.readAt)}</bdi>. {trEn('المقاعد ممكن تتغيّر بعد القراءة، فاتأكد على الموقع وقت الحجز.', lang)}</p>
    </div>}

    {result?.state === 'empty' && <div className="space-y-2">
      <p data-testid="enr-day-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('الموقع الرسمي مارجّعش قطارات للخط والتاريخ ده', lang)}</b> — {trEn('ده مش معناه إن مفيش قطارات، ولا إن التذاكر نفدت: الموقع بيسيب التواريخ اللي لسه مش بيبيعها فاضية، وكذلك الأيام اللي قطاراتها قامت. جرّب يوم قريب من «يوم السفر» فوق، أو راجع الحجز الرسمي.', lang)}</p>
      {date === today && <button type="button" onClick={() => setDate(tomorrow)} data-testid="enr-day-tomorrow" className="min-h-11 rounded-xl bg-nile px-3 text-xs font-bold text-white dark:bg-brand">{trEn('جرّب بكرة', lang)}</button>}
    </div>}
    {result?.state === 'invalid' && <p data-testid="enr-day-invalid" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('الاختيارات دي مش بتكوّن رحلة نسأل عنها. اختار محطتين مختلفتين ويوم النهارده أو بعده.', lang)}</p>}

    {result?.state === 'unlinked' && <p data-testid="enr-day-unlinked" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> — {trEn('المحطة دي مش من المحطات المربوطة بالحجز الرسمي، فمش بنقدر نسأل عن قطاراتها.', lang)}</p>}

    {result?.state === 'error' && <p data-testid="enr-day-error" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{cairoReadStamp(result.readAt)}</bdi>) — {trEn('معرفناش نقرا قطارات اليوم ده من الحجز الرسمي دلوقتي، أو الرد جه بشكل مش متوقع. مفيش رقم بنعرضه.', lang)}</p>}

    <a href={result?.link || 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand dark:text-mint">{trEn('الحجز الرسمي للخط والتاريخ ده', lang)} <ExternalLink size={12} aria-hidden="true"/></a>

    {picker && <div onClick={() => setPicker('')} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={picker === 'from' ? trEn('محطة القيام', lang) : trEn('محطة النزول', lang)} onClick={event => event.stopPropagation()} className="flex max-h-[80vh] w-full max-w-md flex-col gap-2 rounded-t-3xl bg-white p-4 dark:bg-night-2 sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-nile dark:text-white">{picker === 'from' ? trEn('اختار محطة القيام', lang) : trEn('اختار محطة النزول', lang)}</h4>
          <button type="button" onClick={() => setPicker('')} aria-label={trEn('إغلاق', lang)} className="rounded-xl bg-slate-100 px-2 py-1 dark:bg-night">×</button>
        </div>
        <input autoFocus type="search" aria-label={trEn('اكتب اسم المحطة', lang)} value={pickQ} onChange={event => setPickQ(event.target.value)} placeholder={trEn('اكتب اسم المحطة', lang)} className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night"/>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {stationOptions.map(station => <button key={station.id} type="button" onClick={() => pickStation(station.ar)} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-bold hover:bg-slate-50 dark:hover:bg-night">
            <span>{enrPlaceAr(station.ar)}</span>
            <bdi dir="ltr" className="text-slate-400">{station.en}</bdi>
          </button>)}
          {!stationOptions.length && <p role="status" className="py-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{trEn('مفيش محطة بالاسم ده في المحطات اللي الحجز الرسمي بيعرفها. جرّب حروف أقل.', lang)}</p>}
        </div>
      </div>
    </div>}
  </section>
}
