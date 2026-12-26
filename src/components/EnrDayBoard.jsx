import { durationAr } from '../utils/durationAr.js'
import { getSavedLang } from '../utils/i18nData'
import SourcesLink from './SourcesLink'
import { arDate } from '../utils/dateFormat'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Clock, ExternalLink, Ticket } from 'lucide-react'
import { ActiveFiltersChip } from './ui/ActiveFiltersChip'
import { fetchEnrSeats } from '../utils/enrSeats.js'
import { enrJourneyKey, enrTripKey, createEnrRequestGuard } from '../utils/enrJourneyScope.js'
import { enrStationId } from '../data/enrStations.js'
import { trEn } from '../utils/i18nContent'
import { trainNoteFor } from '../utils/siteContent'
import ShareCardButton from './ShareCardButton'
import { trainCardSpec } from '../utils/shareCardSpecs'
import {
  ENR_CLASS_ORDER, cairoReadWords, cairoStamp, dayHasNothingOnSale, enrClassAr, enrPlaceAr, enrPlaceName, enrSeatsLabel,
  boardCanShowRows, fetchEnrDay, fetchEnrTimetable, loadEnrStationNames, matchTripStops, timetableRouteTrips,
} from '../utils/enrDay.js'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

const BOOKING_URL = 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
const clockCairo = value => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(value)
const timeCairo = iso => {
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? clockCairo(new Date(ms)) : ''
}
const classRank = name => {
  const at = ENR_CLASS_ORDER.indexOf(name)
  return at === -1 ? ENR_CLASS_ORDER.length : at
}
// The class chips that sit centred at the top of the answer, in the booking app's shape.
const classChip = on => `min-h-11 whitespace-nowrap rounded-full border px-3 text-xs font-bold ${on ? 'border-brand bg-brand text-white' : 'border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300'}`
// The trains tab opens here: every train the railway runs between two stations on one day, with its
// own seats and its own fares, read from the official booking engine. Nothing is cached and nothing is
// polled — the read happens when the route or the day changes, and the screen prints the minute it was
// read. A train's stop list comes from the railway's own day timetable and is accepted only when its
// boarding departure and alighting arrival match the times the booking answer printed for that train;
// anything that cannot be read says so in words instead of borrowing a number from somewhere else.
// A note the dashboard published for this train, on the card it belongs to. Renders nothing at all when there is no
// note: a heading with no sentence under it is worse than silence. The note carries no source line: Ahmed, 9 Dec,
// «هشيلهم من كل الشاشات، وأخلي صفحة المصادر هي المرجع الوحيد» — the citation lives on the sources page this screen
// already links to, and noInlineSourceLines.test.mjs holds that.
export function TrainNoteRow({ note }) {
  if (!note?.note) return null
  return <p data-testid="enr-day-train-note" className="mt-2 break-words rounded-xl bg-amber-50 px-2 py-1.5 text-xs leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
    {note.note}
  </p>
}

export default function EnrDayBoard({ lang = 'ar', fromName: fromProp, toName: toProp, date: dateProp, klass: klassProp = '', availableOnly = false, searchTick = 0, onClasses, onKlass, onClearFilters, onDateChange, trainNotes = {} }) {
  const today = CAIRO_DAY.format(new Date())
  // The route and the day belong to the tab's one search box, not to this board: two lists on one screen must
  // never answer about two different journeys. The board only asks the question.
  const [fromName] = useState(ts('القاهره'))
  const [toName] = useState(ts('الاسكندريه'))
  const [dateState, setDate] = useState(today)
  const fromNameValue = fromProp ?? fromName
  const toNameValue = toProp ?? toName
  const date = dateProp ?? dateState
  const klass = klassProp
  const [busy, setBusy] = useState(false)
  const [resultState, setResult] = useState(null)
  const [stops, setStops] = useState({})
  const [stopsSelection, setStopsSelection] = useState(null)
  // Which sold train has its live seat check open. One at a time: two open checks on one screen are two answers to
  // the same question, and the brief puts the seat check inside the card it belongs to.
  const [seats, setSeats] = useState({})
  // The day's own timetable, so the screen can show every train the railway runs today and not only the
  // ones still on sale. Cached per date in enrDay, and it also warms the stop lists.
  const [timetableState, setTimetable] = useState(null)
  // A failed timetable is not an empty day: the retry asks the railway again instead of leaving the screen on
  // the booking answer for good.
  const [timetableTry, setTimetableTry] = useState(0)
  const requests = useRef(createEnrRequestGuard())

  const fromStation = enrStationId(fromNameValue)
  const toStation = enrStationId(toNameValue)
  const sameStation = Boolean(fromStation && toStation && fromStation.id === toStation.id)
  const pastDate = Boolean(date && date < today)
  // One route, one day, one answer: the board asks about the route the tab's search box holds and nothing else
  // can narrow or block it from outside.
  const canAsk = Boolean(fromStation && toStation && !sameStation && date && !pastDate)
  const journeyKey = enrJourneyKey(fromStation?.id ?? fromNameValue, toStation?.id ?? toNameValue, date)
  // Route/date are part of every visible result, even before the route-change effect runs.
  const result = resultState?.journeyKey === journeyKey ? resultState.answer : null
  const timetable = timetableState?.date === date && canAsk ? timetableState.answer : null
  const stopsTrain = stopsSelection?.journeyKey === journeyKey ? stopsSelection.train : null
  const setStopsTrain = train => setStopsSelection(train ? {journeyKey, train} : null)

  // The day's timetable is read beside the booking answer, not instead of it: it is what lets the screen
  // show the trains the booking engine has stopped selling today.
  useEffect(() => {
    if (!canAsk) { setTimetable(null); return }
    let live = true
    fetchEnrTimetable(date).then(answer => { if (live) setTimetable({ date, answer }) }).catch(() => { if (live) setTimetable({ date, answer: { state: 'error', trips: [] } }) })
    return () => { live = false }
  }, [date, canAsk, timetableTry])

  const ask = async () => {
    if (!canAsk) return
    const mine = requests.current.begin()
    setBusy(true)
    setResult(null)
    setStops({})
    setSeats({})
    setStopsTrain(null)
    const answer = await fetchEnrDay({ from: fromNameValue, to: toNameValue, date })
    if (!requests.current.accepts(mine)) return
    setResult({ journeyKey, answer })
    setBusy(false)
  }

  // The board asks by itself: once when the tab opens (today, القاهرة ← الإسكندرية) and again whenever
  // the route or a whole day changes. A half-typed date is never sent to the railway.
  useEffect(() => {
    if (canAsk) ask()
    else { requests.current.invalidate(); setBusy(false); setResult(null); setStops({}); setSeats({}); setStopsTrain(null) }
    // Invalidate the old request even if the next route is invalid or the board unmounts.
    return () => { requests.current.invalidate() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromNameValue, toNameValue, date, searchTick, canAsk])

  const classesPresent = useMemo(() => {
    if (result?.state !== 'ok') return []
    const names = new Set(result.trains.flatMap(train => train.classes.map(row => row.name)))
    return [...names].sort((a, b) => classRank(a) - classRank(b) || a.localeCompare(b))
  }, [result])

  // The sheet's class chips are the classes this answer actually carries, so it never offers a filter that
  // cannot match a single train.
  useEffect(() => { onClasses?.(classesPresent) }, [classesPresent])

  const rows = useMemo(() => {
    if (result?.state !== 'ok') return []
    const forClass = klass ? result.trains.filter(train => train.classes.some(row => row.name === klass)) : result.trains
    if (!availableOnly) return forClass
    return forClass.filter(train => (klass ? train.classes.find(row => row.name === klass)?.seats : train.seats) > 0)
  }, [result, klass, availableOnly])

  // The whole day, once the timetable is in: every trip the railway runs between these two stations, each
  // with the booking row that sells it when there is one. The booking answer stops listing a train once it
  // is no longer on sale — on the day itself that can be a third of the day — so the ones it cannot sell are
  // shown with the timetable's own times and say they are not on sale, instead of vanishing from a list that
  // claims to be the day. No price is ever borrowed for them.
  const dayRows = useMemo(() => {
    // The day comes from the railway's timetable, never from the booking answer. An empty or failed answer only
    // means nothing is on sale right now: the day can still hold 25 trains, and hiding them behind that answer
    // is the wrong number this screen was showing.
    if (timetable?.state !== 'ok') return null
    const onSale = result?.state === 'ok' ? result.trains : []
    const trips = timetableRouteTrips(timetable.trips, fromStation?.id, toStation?.id)
      .filter(trip => cairoStamp(trip.departIso).slice(0, 10) === date)
    if (!trips.length) return null
    const sold = new Map(onSale.map(train => [`${train.no}|${cairoStamp(train.departIso)}`, train]))
    const merged = trips.map(trip => ({ ...trip, booked: sold.get(`${trip.no}|${cairoStamp(trip.departIso)}`) || null }))
    const seen = new Set(merged.filter(row => row.booked).map(row => row.booked))
    for (const train of onSale) if (!seen.has(train)) merged.push({ no: train.no, departIso: train.departIso, arriveIso: train.arriveIso, durationMin: train.durationMin, booked: train })
    merged.sort((a, b) => Date.parse(a.departIso) - Date.parse(b.departIso) || a.no.localeCompare(b.no))
    return merged
  }, [result, timetable, fromStation, toStation, date])
  // A filter narrows what the booking answer sells, so it also hides the trains it cannot answer for.


  // The booking engine stops selling a day once its last train has gone, and it is the only day that
  // behaves that way. When today comes back empty, the next day is one tap away rather than something
  // the person has to work out from the explanation.
  const tomorrow = (() => {
    const at = new Date(`${today}T00:00:00Z`)
    at.setUTCDate(at.getUTCDate() + 1)
    return at.toISOString().slice(0, 10)
  })()
  const filtersOn = (klass ? 1 : 0) + (availableOnly ? 1 : 0)
  // The railway answering zero for every train of the day is how a segment it is not selling online looks,
  // and it is not «التذاكر نفدت» on 45 trains. Said once above the list, and the class rows say «مفيش مقاعد
  // معروضة» instead of «نفدت».
  const allZero = result?.state === 'ok' && result.allZero === true
  // A filter narrows what the booking answer sells, so it also hides the trains it cannot answer for.
  const shownRows = dayRows && !filtersOn ? dayRows : rows.map(train => ({ no: train.no, departIso: train.departIso, arriveIso: train.arriveIso, durationMin: train.durationMin, booked: train }))
  // Two lists, not one: the trains a person can actually book come first, and the rest of the day's
  // timetable follows under its own heading. A screen that opens on six «مش معروض للبيع» cards is
  // complete and useless at the same time.
  const soldRows = shownRows.filter(row => row.booked)
  const otherRows = shownRows.filter(row => !row.booked)
  const clearFilters = () => onClearFilters?.()
  const seatsText = seats => (lang === 'en' ? (seats === 1 ? '1 seat' : `${seats} seats`) : enrSeatsLabel(seats))
  // A route the person picks is their own answer to a station nothing could match, and the answer they were
  // looking at belongs to the route before it.
  const clearBoard = () => { requests.current.invalidate(); setBusy(false); setResult(null); setStops({}); setSeats({}); setStopsTrain(null) }
  const stopsFor = async train => {
    const key = enrTripKey(journeyKey, train)
    if (stops[key]?.state && stops[key].state !== 'error') return
    const mine = requests.current.snapshot()
    setStops(current => ({ ...current, [key]: { state: 'loading' } }))
    const [timetable, names] = await Promise.all([
      fetchEnrTimetable(date),
      loadEnrStationNames().catch(() => null),
    ])
    if (!requests.current.accepts(mine)) return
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
    // A stop list we could not read leaves the person with nowhere to go, so both dead ends carry the official
    // booking page for this route and day beside them.
    if (entry.state === 'error' || entry.state === 'nomatch') return <div className="mt-2">
      <p role="status" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{entry.state === 'error'
        ? trEn('الجدول الرسمي مارجّعش بيانات المحطات دلوقتي. جرّب تفتح المحطات تاني بعد شوية.', lang)
        : trEn('مش لاقيين مواعيد محطات القطار ده في جدول اليوم الرسمي، فمش بنعرضها. الحجز الرسمي بيقولك المواعيد اللي بتبيعها السكة الحديد.', lang)}</p>
      <a href={result?.link || BOOKING_URL} target="_blank" rel="noreferrer" data-testid="enr-stops-booking" className="mt-1 inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand underline dark:text-mint">{trEn('افتح الحجز الرسمي للخط والتاريخ ده', lang)} <ExternalLink size={12} aria-hidden="true"/></a>
    </div>
    const last = entry.rows.length - 1
    return <div className="mt-2 space-y-1">
      <ol className="space-y-1 text-xs">
        {entry.rows.map((row, index) => {
          const station = entry.names?.get(row.id)
          const name = enrPlaceName(station?.ar || station?.en || '', lang) || trEn('محطة', lang)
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
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('مواعيد المحطات من جدول السكة الحديد الرسمي، آخر قراءة', lang)} <bdi dir="auto">{cairoReadWords(entry.readAt)}</bdi>. {trEn('القطار ممكن يتأخر، فاتأكد قبل ما تتحرك.', lang)}</p>
    </div>
  }

  // The day's timetable is the day. Until it arrives the board must not show the booking answer as if it were
  // the day: that answer lists only the trains on sale right now, so a 25-train day read as 12 cards.
  const dayPending = canAsk && timetable?.state !== 'ok' && timetable?.state !== 'error'
  const dayFailed = canAsk && timetable?.state === 'error'
  const soldCount = result?.state === 'ok' ? result.trains.length : 0
  // When not one train of the day is on sale, «مش معروض للبيع دلوقتي» is the same sentence on every card and the
  // card has nothing else to show for it. Said once above the list, the cards keep the one thing they carry:
  // the train, its departure, its arrival and how long it takes. The decision itself is in enrDay.js, because a
  // filter that matched nothing and a booking answer we never read both empty the list without meaning it.
  const nothingOnSale = dayHasNothingOnSale({ dayRows, filtersOn, bookingState: result?.state, soldCount })

  return <section data-testid="enr-day-board" aria-label={trEn('قطارات يوم من الحجز الرسمي', lang)} className="space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-1 text-base font-extrabold text-nile dark:text-white"><Ticket size={16} aria-hidden="true"/> {trEn('قطارات الخط من الحجز الرسمي', lang)}</h3>
      <div className="flex items-center gap-1.5">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{['ok', 'empty', 'error'].includes(result?.state) && result.readAt && <>{trEn('آخر قراءة', lang)} <bdi dir="auto">{cairoReadWords(result.readAt)}</bdi></>}</p>
        {['ok', 'empty', 'error'].includes(result?.state) && <button type="button" onClick={clearBoard} data-testid="enr-day-clear" className="min-h-11 shrink-0 rounded-xl border border-line px-3 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{trEn('امسح النتيجة', lang)}</button>}
      </div>
    </div>

    {pastDate && <p role="alert" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('اختار النهارده أو يوم بعده.', lang)}</p>}
    {sameStation && <p className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('المحطة اللي بتركب منها هي نفسها اللي بتنزل فيها، فمفيش رحلة نسأل عنها.', lang)}</p>}

    {busy && <p role="status" data-testid="enr-day-busy" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('بنسأل موقع السكة الحديد عن كل قطارات اليوم ده…', lang)}</p>}

    {dayPending && <div data-testid="enr-day-loading" role="status" className="space-y-2">
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('بنجيب رحلات اليوم من جدول السكة الحديد…', lang)}</p>
      {[0, 1, 2].map(slot => <div key={slot} className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-night" aria-hidden="true" />)}
    </div>}

    {dayFailed && <div className="space-y-2">
      <p role="alert" data-testid="enr-day-timetable-failed" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('تعذّر جلب رحلات اليوم من جدول السكة الحديد.', lang)}</p>
      <button type="button" onClick={() => setTimetableTry(tryNo => tryNo + 1)} data-testid="enr-day-timetable-retry" className="min-h-11 rounded-xl border border-line px-3 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{trEn('جرّب تاني', lang)}</button>
    </div>}

    {!dayPending && (dayRows || boardCanShowRows({ state: result?.state })) && <div className="space-y-2">
      {/* The filters Ahmed asked for sit centred at the top, in the booking app's shape: one row of class chips
          under the search box, so narrowing the day is one tap instead of a sheet. The chips are the classes
          this answer actually carries, so none of them can match nothing. The full sheet stays one tap away. */}
      {classesPresent.length > 1 && <div data-testid="trains-class-chips" role="group" aria-label={trEn('درجة القطار', lang)} className="flex flex-wrap items-center justify-center gap-1.5">
        <button type="button" onClick={() => onKlass?.('')} aria-pressed={!klass} className={classChip(!klass)}>{trEn('الكل', lang)}</button>
        {classesPresent.map(name => <button key={name} type="button" onClick={() => onKlass?.(name)} aria-pressed={klass === name} className={classChip(klass === name)}>{enrClassAr(name)}</button>)}
      </div>}
      {/* The number says what it counts: the trains the railway answered with, and — once a filter is on —
          how many of them are left. A filtered count labelled as the day's trains is a wrong number. */}
      <p data-testid="enr-day-count" className="text-sm font-extrabold">{filtersOn ? ts('{showing} {shown} {of} {total} {trains}', {showing: trEn('بيظهر', lang), shown: rows.length, of: trEn('من', lang), total: soldCount, trains: trEn('قطار', lang)}) : dayRows ? (soldCount ? ts('{count} {tripsInDaySchedule} · {onSaleCount} {ofThemOnSale}', {count: dayRows.length, tripsInDaySchedule: trEn('رحلة في جدول اليوم', lang), onSaleCount: soldCount, ofThemOnSale: trEn('منهم معروضين للبيع', lang)}) : ts('{clock} {ampm}', {clock: dayRows.length, ampm: trEn('رحلة في جدول اليوم', lang)})) : ts('{clock} {ampm}', {clock: soldCount, ampm: trEn('قطار معروض للبيع دلوقتي', lang)})} · <bdi dir="auto">{arDate(date)}</bdi></p>
      {filtersOn > 0 && !rows.length && <div className="space-y-2">
        <p role="status" data-testid="enr-day-filtered-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('مفيش قطار في اليوم ده بالاختيارات دي. جرّب تشيل الفلتر أو تغيّر الدرجة.', lang)}</p>
        <ActiveFiltersChip count={filtersOn} hasRows={rows.length > 0} onClear={clearFilters} lang={lang}/>
      </div>}
      {soldRows.length > 0 && <p data-testid="enr-day-sold-head" className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{dayRows ? trEn('معروضة للبيع', lang) : trEn('المعروض للبيع دلوقتي', lang)}</p>}
      {allZero && <p data-testid="enr-day-all-zero" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('الموقع الرسمي راجع بصفر مقاعد على كل قطارات الجزء ده في اليوم ده. ده مش معناه إن القطارات مليانة: ممكن الجزء ده مش معروض للحجز أونلاين أصلاً. اتأكد من الحجز الرسمي أو من الشباك.', lang)}</p>}
      {/* When nothing is on sale the day is still the day: say why the cards carry no seat rows instead of
          letting the screen look like it could not reach the railway. */}
      {nothingOnSale && <p data-testid="enr-day-none-on-sale" className="text-sm font-bold leading-6 text-slate-700 dark:text-slate-200">{trEn('مفيش رحلات معروضة للبيع دلوقتي على الموقع الرسمي، ودي رحلات اليوم من جدول السكة الحديد.', lang)}</p>}
      {soldRows.map(row => (train => {
        const shown = klass ? train.classes.filter(row => row.name === klass) : train.classes
        const key = enrTripKey(journeyKey, train)
        const entry = stops[key]
        return <article key={key} data-testid="enr-day-train" className="rounded-2xl border border-line bg-paper p-3 dark:border-night-line dark:bg-night">
          {/* The times are the biggest thing on the card: that is the question a passenger has. The number and
              the class rows follow it, and the stops are one tap away instead of a fold inside every card. */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-end gap-1.5">
              <span className="flex flex-col"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('قيام', lang)}</span><bdi dir="ltr" className="text-2xl font-extrabold leading-none text-nile dark:text-white">{timeCairo(train.departIso)}</bdi></span>
              <span aria-hidden="true" className="text-slate-400 rtl:-scale-x-100">→</span>
              <span className="flex flex-col"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('وصول', lang)}</span><bdi dir="ltr" className="text-2xl font-extrabold leading-none text-nile dark:text-white">{timeCairo(train.arriveIso)}</bdi></span>
            </div>
            <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand-ink dark:bg-mint/10 dark:text-mint">{trEn('قطار', lang)} <bdi dir="ltr">{train.no}</bdi></span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>{enrPlaceName(fromNameValue, lang)} ← {enrPlaceName(toNameValue, lang)}</span>
            {durationAr(train.durationMin) && <><span aria-hidden="true">·</span><span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true"/>{durationAr(train.durationMin)}</span></>}
          </p>
          <TrainNoteRow note={trainNoteFor({ trainNotes }, train.no)}/>
          <div className="mt-2 divide-y divide-line/70 dark:divide-night-line/70">
            {shown.map(row => (
              <div key={row.name} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                <span className="min-w-0 truncate font-bold">{enrClassAr(row.name)}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <bdi dir="ltr" className="font-extrabold">{row.fare === null ? trEn('على الموقع', lang) : <>{row.fare.toLocaleString('en-US')} {trEn('ج.م', lang)}</>}</bdi>
                  {row.seats === 0
                    ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 dark:bg-night dark:text-slate-400">{allZero ? trEn('مفيش مقاعد معروضة', lang) : trEn('نفدت', lang)}</span>
                    : <span className="text-slate-500 dark:text-slate-400">{seatsText(row.seats)}</span>}
                </span>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => { stopsFor(train); setStopsTrain(train) }} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-line px-2 text-xs font-bold text-brand dark:border-night-line dark:text-mint min-[420px]:w-[calc(50%-0.25rem)]">
            {trEn('محطات القطار ومواعيدها', lang)}{entry?.state === 'ok' ? ` (${entry.rows.length})` : ''}
          </button>
          <button type="button" data-testid="enr-day-seatcheck" disabled={seats[key]?.busy} onClick={async () => {
            if (seats[key]?.busy) return
            const mine = requests.current.snapshot()
            setSeats(cur => ({ ...cur, [key]: { busy: true } }))
            const answer = await fetchEnrSeats({ from: fromNameValue, to: toNameValue, trainNumber: train.no, date })
            if (!requests.current.accepts(mine)) return
            setSeats(cur => ({ ...cur, [key]: { busy: false, answer } }))
          }} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-xl bg-brand/10 px-2 text-xs font-bold text-brand-ink dark:bg-mint/10 dark:text-mint min-[420px]:ms-2 min-[420px]:w-[calc(50%-0.25rem)]">
            <Ticket size={14} aria-hidden="true"/> {trEn(seats[key]?.busy ? ts('بنسأل الموقع الرسمي…') : ts('اتأكد من المقاعد دلوقتي'), lang)}
          </button>
          <ShareCardButton className="mt-2" label={trEn('شارك القطار', lang)} filename={`rafeeq-train-${train.no}.png`} title={`${trEn('قطار', lang)} ${train.no}`} spec={() => trainCardSpec({ no: train.no, from: enrPlaceAr(fromNameValue), to: enrPlaceAr(toNameValue), dateLabel: arDate(date), depart: timeCairo(train.departIso), arrive: timeCairo(train.arriveIso), duration: durationAr(train.durationMin), classes: shown.filter(row => row.fare !== null).map(row => ({ label: enrClassAr(row.name), value: `${row.fare.toLocaleString('en-US')} ${trEn('ج.م', lang)}` })) })} />
          {seats[key]?.answer && (() => {
            const answer = seats[key].answer
            // Cairo time, like every other clock on this card: a device set elsewhere was showing a read time that was not the
            // operator's, next to a line the person reads as evidence.
            const readAt = answer.readAt ? clockCairo(new Date(answer.readAt)) : ''
            if (answer.state !== 'ok') return <p data-testid="enr-day-seats" className="mt-2 rounded-xl bg-amber-50 p-2 text-xs leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{trEn('التوافر مش متأكد', lang)}{readAt ? ts(' · {lastRead} {readAt}', {lastRead: trEn('آخر قراءة', lang), readAt: readAt}) : ''} · <a href={answer.link} target="_blank" rel="noreferrer" className="font-bold underline">{trEn('الحجز الرسمي', lang)}</a></p>
            return <div data-testid="enr-day-seats" className="mt-2 space-y-1 rounded-xl bg-mint-wash p-2 text-xs dark:bg-night">
              {answer.classes.map(row => <p key={row.name} className="flex items-center justify-between gap-2"><span className="font-bold">{enrClassAr(row.name)}</span><span className="font-extrabold">{seatsText(row.seats)}</span></p>)}
              <p className="flex items-center justify-between gap-2 pt-1 text-slate-600 dark:text-slate-300"><span>{trEn('آخر قراءة', lang)} <bdi dir="ltr">{readAt}</bdi></span><a href={answer.link} target="_blank" rel="noreferrer" className="font-bold text-brand underline dark:text-mint">{trEn('الحجز الرسمي', lang)}</a></p>
            </div>
          })()}
        </article>
      })(row.booked))}

      {otherRows.length > 0 && <>
        <p data-testid="enr-day-timetable-head" className="mt-1 text-xs font-extrabold text-slate-500 dark:text-slate-400">{trEn('في جدول اليوم بس', lang)}</p>
        <p data-testid="enr-day-timetable-note" className="text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('مواعيدها من جدول السكة الحديد الرسمي، آخر قراءة', lang)} <bdi dir="auto">{cairoReadWords(timetable?.readAt)}</bdi>. {trEn('مفيش سعر ولا مقاعد ليها في رد الحجز، فمفيش رقم بنعرضه.', lang)}</p>
        {otherRows.map(row => <article key={`tt-${row.no}|${row.departIso}`} data-testid="enr-day-train-timetable" className="rounded-2xl border border-dashed border-line bg-white px-3 py-2 dark:border-night-line dark:bg-night-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-end gap-1.5">
              <span className="flex flex-col"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('قيام', lang)}</span><bdi dir="ltr" className="text-base font-extrabold leading-none text-nile dark:text-white">{timeCairo(row.departIso)}</bdi></span>
              <span aria-hidden="true" className="text-slate-400 rtl:-scale-x-100">→</span>
              <span className="flex flex-col"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('وصول', lang)}</span><bdi dir="ltr" className="text-base font-extrabold leading-none text-nile dark:text-white">{timeCairo(row.arriveIso)}</bdi></span>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-night dark:text-slate-300">{trEn('قطار', lang)} <bdi dir="ltr">{row.no}</bdi></span>
          </div>
          <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">{[durationAr(row.durationMin), nothingOnSale ? '' : trEn('مش معروض للبيع دلوقتي', lang)].filter(Boolean).join(' · ')}</p>
          <TrainNoteRow note={trainNoteFor({ trainNotes }, row.no)}/>
          <ShareCardButton className="mt-2" label={trEn('شارك القطار', lang)} filename={`rafeeq-train-${row.no}.png`} title={`${trEn('قطار', lang)} ${row.no}`} spec={() => trainCardSpec({ no: row.no, from: enrPlaceAr(fromNameValue), to: enrPlaceAr(toNameValue), dateLabel: arDate(date), depart: timeCairo(row.departIso), arrive: timeCairo(row.arriveIso), duration: durationAr(row.durationMin), classes: [] })} />
        </article>)}
      </>}

      {result?.skipped > 0 && <p data-testid="enr-day-skipped" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('{count} قطار في اليوم ده ماقدرناش نقرا مقاعده من الرد، فمش معروض هنا.', lang, { count: result.skipped })}</p>}

      <p data-testid="enr-day-attribution" className="text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('القطارات والمقاعد والأسعار دي، آخر قراءة', lang)} <bdi dir="auto">{cairoReadWords(result?.readAt || timetable?.readAt)}</bdi>. {trEn('المقاعد ممكن تتغيّر بعد القراءة، فاتأكد وقت الحجز.', lang)} <SourcesLink lang={lang} className="text-xs" /></p>
    </div>}

    {result?.state === 'empty' && <div className="space-y-2">
      <p data-testid="enr-day-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('الموقع الرسمي مارجّعش قطارات للخط والتاريخ ده', lang)}</b> — {trEn('ده مش معناه إن مفيش قطارات، ولا إن التذاكر نفدت: الموقع بيسيب التواريخ اللي لسه مش بيبيعها فاضية، وكذلك الأيام اللي قطاراتها قامت. جرّب يوم قريب من «يوم السفر» فوق، أو راجع الحجز الرسمي.', lang)}</p>
      {date === today && <button type="button" onClick={() => onDateChange?.(tomorrow)} data-testid="enr-day-tomorrow" className="min-h-11 rounded-xl bg-nile px-3 text-xs font-bold text-white dark:bg-brand">{trEn('جرّب بكرة', lang)}</button>}
    </div>}
    {result?.state === 'invalid' && <p data-testid="enr-day-invalid" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('الاختيارات دي مش بتكوّن رحلة نسأل عنها. اختار محطتين مختلفتين ويوم النهارده أو بعده.', lang)}</p>}

    {result?.state === 'unlinked' && <p data-testid="enr-day-unlinked" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> — {trEn('المحطة دي مش من المحطات المربوطة بالحجز الرسمي، فمش بنقدر نسأل عن قطاراتها.', lang)}</p>}

    {result?.state === 'error' && <p data-testid="enr-day-error" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="auto">{cairoReadWords(result.readAt)}</bdi>) — {trEn('معرفناش نقرا قطارات اليوم ده من الحجز الرسمي دلوقتي، أو الرد جه بشكل مش متوقع. مفيش رقم بنعرضه.', lang)}</p>}

    <a href={result?.link || 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand dark:text-mint">{trEn('الحجز الرسمي للخط والتاريخ ده', lang)} <ExternalLink size={12} aria-hidden="true"/></a>

    {/* Portaled to the body like the trains search sheets: a position:fixed box inside the tab's transformed
        page container (rf-page-enter carries a transform) is laid out against that box, not the screen, so this
        sheet was opening 14,000px down the page and the person saw nothing when they tapped the button. */}
    {stopsTrain && createPortal(<div onClick={() => setStopsTrain(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={trEn('محطات القطار ومواعيدها', lang)} data-testid="enr-day-stops-sheet" onClick={event => event.stopPropagation()} className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-white dark:bg-night-2 sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-night-line">
          <div>
            <p className="text-base font-extrabold text-nile dark:text-white">{trEn('محطات القطار', lang)} <bdi dir="ltr">{stopsTrain.no}</bdi></p>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{enrPlaceName(fromNameValue, lang)} ← {enrPlaceName(toNameValue, lang)} · <bdi dir="auto">{arDate(date)}</bdi></p>
          </div>
          <button type="button" onClick={() => setStopsTrain(null)} aria-label={trEn('إغلاق', lang)} className="grid min-h-11 min-w-11 place-items-center rounded-xl bg-slate-100 px-2.5 py-1 text-sm dark:bg-night">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{stopsBody(stops[enrTripKey(journeyKey, stopsTrain)], stopsTrain)}</div>
      </div>
    </div>, document.body)}

  </section>
}
