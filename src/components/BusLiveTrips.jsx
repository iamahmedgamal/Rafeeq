import { arDate } from '../utils/dateFormat.js'
import { getSavedLang } from '../utils/i18nData'
import { useEffect, useMemo, useState } from 'react'
import { Clock, Coins, ExternalLink, Search } from 'lucide-react'
import DateInput from './ui/DateInput'
import { trEn } from '../utils/i18nContent'
import { BUS_FARE_COVERAGE } from '../data/busFareCoverage'
import { loadTransportIndex } from '../utils/transportIndexSource'
import CairoTerminalsCard from './CairoTerminalsCard'
import { BUS_HANDOFFS, BUS_LIVE_OPERATORS, busClasses, busRouteStops, fareLine, fetchBusPlaces, fetchBusSeats, fetchBusTrips, seatCountsLine, seatsLine } from '../utils/liveBusTrips'
import { SEAT_SIZE, seatMapLayout } from '../utils/seatMapLayout'
import { latinDigits } from '../utils/digits'
import { fixHamza } from '../utils/arabicHamza'
import SourcesLink from './SourcesLink'
import { resolveBusClassName } from '../utils/busClassNames'
import busClassNames from '../data/busClassNames.json'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)
// A class is shown under the operator's own published name: Arabic where it publishes one, the published Latin name
// where it does not, and never a translation of ours. Filtering stays on the raw name the answer carried, so two
// names that would read the same in Arabic still select different trips.
const classLabel = (raw, operatorId) => resolveBusClassName(busClassNames.classes, raw, BUS_LIVE_OPERATORS.find(op => op.id === operatorId)?.name || operatorId)

const todayCairo = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const clockLabel = value => {
  const when = new Date(value)
  return Number.isNaN(when.getTime()) ? '' : new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(when)
}
const clockOf = value => (typeof value === 'string' && value.length >= 16 ? value.slice(11, 16) : '')
const dayOf = value => (typeof value === 'string' ? value.slice(0, 10) : '')
const durationLine = minutes => {
  if (!Number.isSafeInteger(minutes) || minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return ts('{minutes} دقيقة', {minutes: rest})
  return rest ? ts('{hours} س {minutes} د', {hours: hours, minutes: rest}) : ts('{hours} ساعة', {hours: hours})
}
const readLine = iso => {
  if (!iso) return ''
  try {
    // ar-EG on its own answers in Arabic-Indic digits (٠٤:٠٥), which the owner's ruling keeps out of the app: the locale
    // is pinned to Latin numerals while the rest of the line stays Arabic.
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(new Date(iso))
  } catch { return '' }
}

// Two searchable pickers over the operator's own station list, nothing renamed and nothing invented.
function PlacePicker({ label, value, places, onPick, placeholder, testId }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const chosen = places.find(place => place.id === value) || null
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const rows = needle
      ? places.filter(place => `${place.name} ${place.region || ''}`.toLowerCase().includes(needle))
      : places
    return rows.slice(0, 8)
  }, [places, query])
  return (
    <div className="relative">
      <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">{label}</label>
      <div className="relative">
        <Search size={14} className="absolute right-3 top-3 text-slate-400" aria-hidden="true" />
        <input
          data-testid={testId}
          value={open ? query : (chosen ? `${chosen.name}${chosen.region && chosen.region !== chosen.name ? ` — ${chosen.region}` : ''}` : '')}
          onChange={event => { setQuery(event.target.value); setOpen(true); if (value) onPick('') }}
          onFocus={() => { setQuery(''); setOpen(true) }}
          placeholder={placeholder}
          className="min-h-11 w-full rounded-2xl border border-line bg-paper pr-9 pl-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night"
        />
      </div>
      {open && matches.length > 0 && (
        <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-line bg-white shadow-lg dark:border-night-line dark:bg-night-2">
          {matches.map(place => (
            <button
              key={place.id}
              type="button"
              onClick={() => { onPick(place.id); setOpen(false); setQuery('') }}
              className="min-h-11 flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-xs font-bold hover:bg-paper dark:hover:bg-night"
            >
              <span>{fixHamza(place.name)}</span>
              {place.region && place.region !== place.name && <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{place.region}</span>}
            </button>
          ))}
        </div>
      )}
      {open && matches.length === 0 && (
        <p role="status" className="absolute z-20 mt-1 w-full rounded-2xl border border-line bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-lg dark:border-night-line dark:bg-night-2 dark:text-slate-400">{ts('مفيش محطة بالاسم ده في قايمة الشركة.')}</p>
      )}
    </div>
  )
}

// Live intercity buses for one day, read from the operator's own endpoint when the person asks.
// Nothing is polled and nothing is cached: every state carries the time of the read that produced it,
// and every state that has no count says «التوافر مش متأكد» instead of borrowing one.
export default function BusLiveTrips({ lang = 'ar' }) {
  const [operator, setOperator] = useState('gobus')
  // The bus set the app is actually showing, so the coverage line can tell whether its numbers still describe it.
  const [coverageIsCurrent, setCoverageIsCurrent] = useState(false)
  useEffect(() => {
    let alive = true
    const storage = (() => { try { return window.localStorage } catch { return null } })()
    loadTransportIndex({ fetchImpl: typeof fetch === 'function' ? fetch : null, storage,
      bundled: () => import('../data/transportPrices.index.json').then(m => m.default || m) })
      .then(out => {
        if (!alive) return
        const dates = out.index?.buses?.dates || []
        const newest = dates.length ? dates[dates.length - 1] : ''
        setCoverageIsCurrent(!!newest && newest === BUS_FARE_COVERAGE.travelDate)
      })
      .catch(() => { if (alive) setCoverageIsCurrent(false) })
    return () => { alive = false }
  }, [])
  const [network, setNetwork] = useState(null)
  const [networkFailed, setNetworkFailed] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [date, setDate] = useState(todayCairo())
  const [className, setClassName] = useState('')
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState(null)
  const [openStops, setOpenStops] = useState('')
  const [seatOpen, setSeatOpen] = useState('')
  const [seatAnswer, setSeatAnswer] = useState(null)
  const [seatBusy, setSeatBusy] = useState('')

  // A seat map is asked for when the person taps, never on mount and never on a timer: it is true for
  // the moment it was read, and a count nobody asked for is a count that is already old.
  const askSeats = async trip => {
    if (seatOpen === trip.id) { setSeatOpen(''); setSeatAnswer(null); return }
    setSeatOpen(trip.id); setSeatAnswer(null); setSeatBusy(trip.id)
    const result = await fetchBusSeats({ operator: trip.operator, tripDataId: trip.tripDataId, tripSubDataId: trip.tripSubDataId }).catch(() => ({ state: 'error' }))
    setSeatBusy('')
    setSeatAnswer({ tripId: trip.id, ...result })
  }

  useEffect(() => {
    let live = true
    setNetwork(null); setNetworkFailed(false); setFrom(''); setTo(''); setAnswer(null); setOpenStops(''); setSeatOpen(''); setSeatAnswer(null); setSeatBusy('')
    fetchBusPlaces(operator).then(result => {
      if (!live) return
      if (result.state === 'ok') setNetwork(result)
      else setNetworkFailed(true)
    })
    return () => { live = false }
  }, [operator])

  const places = network?.places || []
  const routes = network?.routes || []
  const classes = busClasses(answer?.state === 'ok' ? answer.trips : [])
  const shown = (answer?.state === 'ok' ? answer.trips : []).filter(trip => !className || trip.className === className)
  // A station the operator lists but does not sell from online is a real dead end, and the empty
  // answer has to say so in its own words instead of letting the person think the line is dead.
  const unsoldStations = operator === 'gobus'
    ? [places.find(place => place.id === from), places.find(place => place.id === to)].filter(place => place && place.sells === false)
    : []
  const canAsk = Boolean(from && to && from !== to && date && date >= todayCairo())

  const ask = async () => {
    if (busy || !canAsk) return
    setBusy(true); setAnswer(null); setOpenStops('')
    const result = await fetchBusTrips({ operator, from, to, date })
    setAnswer(result)
    setBusy(false)
  }

  return (
    <div data-testid="bus-live" className="w-full min-w-0 space-y-3">
      <div className="flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-nile dark:text-mint">{trEn('أتوبيسات السفر — قراءة مباشرة من الشركة', lang)}</h3>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('اختار الشركة والمحطتين واليوم، واقرأ الرحلات والأسعار والمقاعد من موقع الشركة نفسه وقت ما تطلبها.')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {BUS_LIVE_OPERATORS.map(op => (
            <button
              key={op.id}
              type="button"
              onClick={() => setOperator(op.id)}
              aria-pressed={operator === op.id}
              className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-extrabold ' + (operator === op.id ? 'bg-brand text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}
            >{op.nameAr}</button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <PlacePicker label={ts("من")} value={from} places={places} onPick={setFrom} placeholder={ts("ابحث باسم المحطة")} testId="bus-live-from" />
          <PlacePicker label={ts("إلى")} value={to} places={places} onPick={setTo} placeholder={ts("ابحث باسم المحطة")} testId="bus-live-to" />
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">{ts('يوم السفر')}</label>
            <DateInput data-testid="bus-live-date" value={date} min={todayCairo()} onChange={event => setDate(event.target.value)} className="w-full rounded-2xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night" />
          </div>
        </div>
        {networkFailed && <p role="status" className="text-xs font-semibold text-amber-800 dark:text-amber-200">{ts('قايمة محطات الشركة مش راضية تفتح دلوقتي. جرّب تاني، أو احجز من موقع الشركة اللي تحت.')}</p>}
        <button
          type="button"
          onClick={ask}
          disabled={!canAsk || busy}
          className="min-h-11 w-full rounded-2xl bg-brand px-3 py-2.5 text-xs font-extrabold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400"
        >{busy ? ts('بنسأل موقع الشركة…') : ts('اعرض رحلات اليوم ده')}</button>
        {!canAsk && <p className="text-xs text-slate-500 dark:text-slate-400">{ts('اختار محطتين مختلفتين ويوم من النهاردة أو بعده.')}</p>}
      </div>

      {classes.length > 1 && (
        <div className="flex flex-wrap gap-2" data-testid="bus-live-classes">
          <button type="button" onClick={() => setClassName('')} aria-pressed={!className} className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-extrabold ' + (!className ? 'bg-brand text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{ts('كل الدرجات')}</button>
          {classes.map(name => (
            <button key={name} type="button" onClick={() => setClassName(name)} aria-pressed={className === name} className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-extrabold ' + (className === name ? 'bg-brand text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{classLabel(name, operator)}</button>
          ))}
        </div>
      )}

      {answer?.state === 'error' && (
        <div data-testid="bus-live-error" className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-200">{ts('موقع الشركة مردّش علينا دلوقتي، فالتوافر مش متأكد.')}</p>
          <a href={BUS_LIVE_OPERATORS.find(op => op.id === operator)?.site} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand underline dark:text-mint">{trEn('افتح موقع الشركة الرسمي', lang)} <ExternalLink size={12} aria-hidden="true" /></a>
        </div>
      )}

      {answer?.state === 'ok' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{shown.length}{" "}{ts("رحلة يوم")}{" "}<bdi dir="auto">{arDate(date)}</bdi></p>
            {readLine(answer.readAt) && <p className="text-xs text-slate-500 dark:text-slate-400">{ts("اتقرأ من موقع الشركة")}{" "}{readLine(answer.readAt)}</p>}
          </div>
          {answer.windowClosed && <p role="status" data-testid="bus-live-window" className="rounded-2xl bg-paper p-3 text-xs font-semibold leading-6 text-slate-600 dark:bg-night dark:text-slate-300">{ts('الشركة بتفتح البيع لنافذة حوالي 30 يوم قدام. اليوم ده برّاها، فمفيش قراءة بنعملها — ده مش معناها إن الخط موقوف.')}</p>}
          {!shown.length && <p role="status" data-testid="bus-live-empty" className="rounded-2xl bg-paper p-3 text-xs font-semibold leading-6 text-slate-600 dark:bg-night dark:text-slate-300">{ts('مفيش رحلات ظاهرة بالشكل ده. ده مش دليل إن الخط موقوف — يمكن اليوم ده مفيش رحلة أو الحجز لسه مفتحش. راجع موقع الشركة للتأكيد.')}</p>}
          {!shown.length && unsoldStations.length > 0 && <p data-testid="bus-live-unsold" className="rounded-2xl bg-amber-50 p-3 text-xs font-semibold leading-6 text-amber-900 dark:bg-night dark:text-amber-200">{ts("ومحطة «")}{unsoldStations.map(place => place.name).join(ts('» و«'))}{ts("» الشركة بتعرضها في قايمتها بس مش بتعرض البيع منها أونلاين، فممكن تفضل فاضية على طول. جرّب محطة تانية في نفس المدينة.")}</p>}
          {shown.map(trip => {
            const stops = busRouteStops(routes, trip.routeId)
            const nextDay = trip.arriveAt && dayOf(trip.arriveAt) !== dayOf(trip.departAt)
            return (
              <div key={trip.id} data-testid="bus-live-trip" className="rounded-2xl border border-line bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-nile dark:text-white">{clockOf(trip.departAt)} ← {trip.arriveAt ? clockOf(trip.arriveAt) : ts('وقت الوصول مش معروف')}{nextDay ? ts(' (اليوم اللي بعده)') : ''}</span>
                  <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/15">{trip.className ? classLabel(trip.className, operator) : ts('الدرجة مش معلنة على موقعهم')}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span><Coins size={13} className="ml-1 inline-block align-[-2px]" aria-hidden="true" /> <strong className="text-brand">{fareLine(trip.fareEgp)}</strong></span>
                  {trip.durationMin && <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" />{durationLine(trip.durationMin)}</span>}
                  <span data-testid="bus-live-seats" className={trip.seatsLeft === 0 ? 'font-bold text-rose-700 dark:text-rose-300' : 'font-bold'}>{seatsLine(trip.seatsLeft, trip.seatsTotal, lang)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={answer.bookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand-ink">{trEn('احجز في موقع الشركة', lang)} <ExternalLink size={12} aria-hidden="true" /></a>
                  {trip.operator === 'gobus' && trip.tripDataId && trip.tripSubDataId && (
                    <button type="button" data-testid="bus-seat-ask" onClick={() => askSeats(trip)} disabled={seatBusy === trip.id} className="min-h-11 rounded-xl bg-paper px-3 py-1.5 text-xs font-bold text-brand disabled:opacity-60 dark:bg-night">
                      {seatBusy === trip.id ? ts('بنقرأ المقاعد...') : seatOpen === trip.id ? ts('اقفل المقاعد') : ts('اعرض المقاعد')}
                    </button>
                  )}
                  {stops.length > 0 && (
                    <button type="button" onClick={() => setOpenStops(openStops === trip.id ? '' : trip.id)} className="min-h-11 rounded-xl bg-paper px-3 py-1.5 text-xs font-bold text-brand dark:bg-night">
                      {openStops === trip.id ? ts('اقفل المحطات') : ts('عرض المحطات')}
                    </button>
                  )}
                </div>
                {seatOpen === trip.id && seatAnswer?.tripId === trip.id && (() => {
                  // The bus as the operator draws it: every seat at the position its own answer gave it. A failed read
                  // draws no grid at all - an empty bus picture would be a map we made up (Ahmed, 22 Dec 2026).
                  const layout = seatAnswer.state === 'ok' ? seatMapLayout(seatAnswer.seats) : null
                  return <div data-testid="bus-seat-map" className="space-y-2 rounded-xl bg-white p-2 text-xs dark:bg-night-2">
                    {seatAnswer.state === 'ok' && layout && layout.cells.length > 0 ? <>
                      <div data-testid="bus-seat-grid" dir="ltr" className="relative mx-auto rounded-2xl border border-line bg-paper p-2 dark:border-night-line dark:bg-night" style={{ width: layout.width + 16, height: layout.height + 16 }}>
                        {layout.cells.map(cell => (
                          <span key={cell.no} data-testid="bus-seat" data-taken={cell.taken ? 'yes' : 'no'} title={cell.priceEgp ? ts('{no} · {price} ج.م', { no: cell.no, price: cell.priceEgp }) : String(cell.no)}
                            className={cell.taken
                              ? 'absolute flex items-center justify-center rounded-lg bg-slate-200 text-slate-400 line-through dark:bg-night-2 dark:text-slate-500'
                              : 'absolute flex items-center justify-center rounded-lg bg-mint-wash font-bold text-brand-ink dark:bg-mint/20 dark:text-mint'}
                            style={{ left: cell.left, top: cell.top, width: SEAT_SIZE - 6, height: SEAT_SIZE - 6 }}>
                            {latinDigits(cell.no)}
                          </span>
                        ))}
                        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs text-slate-400">{ts('مقدمة الأتوبيس')}</span>
                      </div>
                      <p className="font-bold">{seatCountsLine(seatAnswer.counts, lang)}</p>
                      <p className="text-slate-500 dark:text-slate-400">{ts('آخر قراءة: {time} — المقاعد بتتغير، حدّث قبل ما تنزل.', { time: clockLabel(seatAnswer.readAt) })}</p>
                      <button type="button" onClick={() => askSeats(trip)} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-3 font-bold text-brand dark:border-night-line dark:text-mint">{ts('حدّث الخريطة')}</button>
                    </> : <div className="space-y-1">
                      <p className="font-bold">{ts('التوافر مش متأكد')}</p>
                      <p className="text-slate-500 dark:text-slate-400">{ts('مقدرناش نقرا خريطة المقاعد دلوقتي، ومش هنرسم خريطة مش من عند الشركة.')}</p>
                      <a href={trip.bookUrl || BUS_LIVE_OPERATORS.find(op => op.id === trip.operator)?.site} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-brand underline dark:text-mint">{ts('الحجز على موقع الشركة')}</a>
                    </div>}
                  </div>
                })()}
                {openStops === trip.id && stops.length > 0 && (
                  <ol data-testid="bus-live-stops" className="space-y-1 rounded-xl bg-white p-2 text-xs dark:bg-night-2">
                    {stops.map((stop, index) => (
                      <li key={`${trip.id}-${stop.name}-${index}`} className="flex items-center justify-between gap-2">
                        <span className="font-bold">{stop.name}</span>
                        <span className="text-slate-500 dark:text-slate-400">{stop.canBoard ? ts('تركب') : ''}{stop.canBoard && stop.canAlight ? ' · ' : ''}{stop.canAlight ? ts('تنزل') : ''}</span>
                      </li>
                    ))}
                    <li className="pt-1 text-xs text-slate-500 dark:text-slate-400">{ts('الشركة بتنشر ترتيب المحطات بس، مش ميعاد الوصول والقيام عند كل محطة.')}</li>
                  </ol>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* 18 Dec 2026 (Ahmed): the coverage numbers are counted at build time from the set that was bundled then.
          Once the index can arrive from the network, printing them beside a newer set would put a stale number on
          the screen — so the line only appears when the set the numbers describe is the set that was read. */}
      {coverageIsCurrent && <p data-testid="bus-fare-coverage" className="rounded-3xl bg-white p-3 text-xs leading-6 text-slate-500 shadow-sm dark:bg-night-2 dark:text-slate-400">{" "}{ts("أسعار")}{" "}{BUS_FARE_COVERAGE.operatorAr}{" "}{ts("المتوثقة عندنا بتغطي")}{" "}{BUS_FARE_COVERAGE.pairsCovered}{" "}{ts("خط من")}{" "}{BUS_FARE_COVERAGE.pairsPossible}{" "}{ts("خط ممكن على شبكتهم (")}{BUS_FARE_COVERAGE.stationsSellable}{" "}{ts("محطة بتتبيع أونلاين من")}{" "}{BUS_FARE_COVERAGE.stationsListed}{ts("، قايمة المشغل المقروءة يوم")}{" "}{arDate(BUS_FARE_COVERAGE.stationsListedReadAt)}{ts(")، اتقرت من موقعهم يوم")}{" "}{arDate(BUS_FARE_COVERAGE.readAt)}{" "}{ts("لرحلات")}{" "}{arDate(BUS_FARE_COVERAGE.travelDate)}{ts("، وهو يوم السفر الوحيد اللي جوباص ظاهر فيه عندنا. اللي مش مغطى بنقوله مش مغطى، ومش بنحط له رقم.")}{" "}</p>}

      <div data-testid="bus-handoffs" className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
        <h4 className="text-xs font-extrabold text-nile dark:text-mint">{ts('شركات مفيش قراءة مباشرة لمصدرها')}</h4>
        {BUS_HANDOFFS.map(item => (
          <div key={item.id} className="rounded-2xl bg-paper p-2.5 dark:bg-night space-y-1">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{ts(item.nameAr)}</p>
            <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts(item.whyAr)}. {ts('مفيش أرقام بنعرضها من عندنا.')}</p>
            <a href={item.bookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand underline dark:text-mint">{ts(item.bookLabelAr)} <ExternalLink size={12} aria-hidden="true" /></a>
          </div>
        ))}
      </div>

      <CairoTerminalsCard lang={lang} />
    </div>
  )
}
