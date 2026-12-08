import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, Clock, ExternalLink, Ticket } from 'lucide-react'
import DateInput from './ui/DateInput'
import { ENR_STATIONS, enrStationId } from '../data/enrStations.js'
import { trEn } from '../utils/i18nContent'
import { ENR_CLASS_ORDER, enrClassAr, enrSeatsLabel, fetchEnrDay } from '../utils/enrDay.js'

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

// Every train the railway runs between two stations on one day, with its own seats and its own fares,
// read from the official booking engine when the person taps. Nothing is cached and nothing is polled.
// The screen never borrows a number from another day, another segment or another train: an answer that
// cannot be read says «التوافر مش متأكد», and an empty answer says the railway returned nothing for that
// route and date — which is not the same as "no trains" and not the same as "sold out".
export default function EnrDayBoard({ lang = 'ar', focusStation = '' }) {
  const today = CAIRO_DAY.format(new Date())
  const [fromName, setFromName] = useState(() => enrStationId(focusStation)?.ar || '')
  const [toName, setToName] = useState('')
  const [date, setDate] = useState(today)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [klass, setKlass] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)

  // A station picked in the global search arrives here as a name; it becomes the boarding station when
  // it is one the booking engine knows.
  useEffect(() => {
    const name = enrStationId(focusStation)?.ar || ''
    if (name) setFromName(name)
  }, [focusStation])

  const sameStation = Boolean(fromName && toName && fromName === toName)
  const pastDate = Boolean(date && date < today)
  const canAsk = Boolean(fromName && toName && !sameStation && date && !pastDate)

  const ask = async () => {
    if (busy || !canAsk) return
    setBusy(true)
    setResult(null)
    setKlass('')
    const answer = await fetchEnrDay({ from: fromName, to: toName, date })
    setResult(answer)
    setBusy(false)
  }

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

  const seatsText = seats => {
    if (lang === 'en') return seats === 1 ? '1 seat' : `${seats} seats`
    return enrSeatsLabel(seats)
  }

  return <section data-testid="enr-day-board" aria-label={trEn('قطارات يوم من الحجز الرسمي', lang)} className="space-y-3 rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-1 text-base font-extrabold text-nile dark:text-white"><Ticket size={16} aria-hidden="true"/> {trEn('قطارات اليوم من الحجز الرسمي', lang)}</h3>
      {result?.link && <a href={result.link} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand px-3 text-xs font-bold text-white">{trEn('الحجز الرسمي', lang)} <ExternalLink size={12} aria-hidden="true"/></a>}
    </div>
    <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('اختار محطة القيام ومحطة الوصول واليوم، وهنسأل موقع السكة الحديد الرسمي عن كل قطار شغّال على الخط ده: مقاعده في كل درجة وسعر كل درجة. القراءة وقت ما تدوس، وممكن تاخد كام ثانية.', lang)}</p>

    <div className="grid grid-cols-2 gap-2">
      <select aria-label={trEn('محطة القيام', lang)} value={fromName} onChange={event => { setFromName(event.target.value); setResult(null) }} className={field}>
        <option value="">{trEn('من: اختار محطة', lang)}</option>
        {ENR_STATIONS.map(station => <option key={station.id} value={station.ar}>{station.ar}</option>)}
      </select>
      <select aria-label={trEn('محطة الوصول', lang)} value={toName} onChange={event => { setToName(event.target.value); setResult(null) }} className={field}>
        <option value="">{trEn('إلى: اختار محطة', lang)}</option>
        {ENR_STATIONS.map(station => <option key={station.id} value={station.ar}>{station.ar}</option>)}
      </select>
    </div>

    {(fromName || toName) && <button type="button" onClick={() => { setFromName(toName); setToName(fromName); setResult(null) }} className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-brand dark:text-mint"><ArrowLeftRight size={14} aria-hidden="true"/> {trEn('بدّل المحطتين', lang)}</button>}

    <div className="flex flex-wrap items-center gap-2">
      <DateInput aria-label={trEn('يوم السفر', lang)} value={date} min={today} onChange={event => { setDate(event.target.value); setResult(null) }} className="min-h-11 w-32 rounded-xl border border-line bg-paper px-2 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night" />
      <button type="button" onClick={ask} disabled={busy || !canAsk} className="min-h-11 rounded-xl bg-nile px-3 text-xs font-bold text-white disabled:opacity-50 dark:bg-brand">
        {busy ? trEn('بنسأل الحجز الرسمي…', lang) : trEn('اعرض قطارات اليوم ده', lang)}
      </button>
    </div>

    {pastDate && <p role="alert" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('اختار النهارده أو يوم بعده.', lang)}</p>}
    {sameStation && <p className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('المحطة اللي بتركب منها هي نفسها اللي بتنزل فيها، فمفيش رحلة نسأل عنها.', lang)}</p>}

    {busy && <p role="status" data-testid="enr-day-busy" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{trEn('بنسأل موقع السكة الحديد عن كل قطارات اليوم ده…', lang)}</p>}

    {result?.state === 'ok' && <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p data-testid="enr-day-count" className="text-sm font-extrabold">{rows.length} {trEn('قطار', lang)} · <bdi dir="ltr">{date.split('-').reverse().join('/')}</bdi></p>
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi></p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {['', ...classesPresent].map(name => (
          <button key={name || 'all'} type="button" onClick={() => setKlass(name)} className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ' + (klass === name ? 'bg-brand text-white' : 'border border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300')}>
            {name ? enrClassAr(name) : trEn('كل الدرجات', lang)}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => setAvailableOnly(value => !value)} aria-pressed={availableOnly} className={'min-h-9 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ' + (availableOnly ? 'bg-brand text-white' : 'border border-line bg-paper text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300')}>
        {trEn('مقاعد متاحة فقط', lang)}
      </button>

      {!rows.length && <p role="status" data-testid="enr-day-filtered-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('مفيش قطار في اليوم ده بالاختيارات دي. جرّب تشيل الفلتر أو تغيّر الدرجة.', lang)}</p>}

      {rows.map(train => {
        const shown = klass ? train.classes.filter(row => row.name === klass) : train.classes
        return <article key={`${train.no}-${train.departIso}`} data-testid="enr-day-train" className="space-y-1 border-t border-line pt-2 dark:border-night-line">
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
        </article>
      })}

      {result.skipped > 0 && <p data-testid="enr-day-skipped" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('{count} قطار في اليوم ده ماقدرناش نقرا مقاعده من الرد، فمش معروض هنا.', lang, {count: result.skipped})}</p>}

      <p data-testid="enr-day-attribution" className="text-xs leading-5 text-slate-600 dark:text-slate-300">{trEn('القطارات والمقاعد والأسعار دي من موقع السكة الحديد الرسمي، آخر قراءة الساعة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>. {trEn('المقاعد ممكن تتغيّر بعد القراءة، فاتأكد على الموقع وقت الحجز.', lang)}</p>
    </div>}

    {result?.state === 'empty' && <p data-testid="enr-day-empty" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('الموقع الرسمي مارجّعش قطارات للخط والتاريخ ده', lang)}</b> — {trEn('ده مش معناه إن مفيش قطارات، ولا إن التذاكر نفدت: الموقع بيسيب التواريخ اللي لسه مش بيبيعها فاضية، وكذلك الأيام اللي قطاراتها قامت. جرّب يوم قريب من «يوم السفر» فوق، أو راجع الحجز الرسمي.', lang)}</p>}

    {result?.state === 'invalid' && <p data-testid="enr-day-invalid" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{trEn('الاختيارات دي مش بتكوّن رحلة نسأل عنها. اختار محطتين مختلفتين ويوم النهارده أو بعده.', lang)}</p>}

    {result?.state === 'unlinked' && <p data-testid="enr-day-unlinked" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> — {trEn('المحطة دي مش من المحطات المربوطة بالحجز الرسمي، فمش بنقدر نسأل عن قطاراتها.', lang)}</p>}

    {result?.state === 'error' && <p data-testid="enr-day-error" className="text-xs leading-6 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>) — {trEn('معرفناش نقرا قطارات اليوم ده من الحجز الرسمي دلوقتي، أو الرد جه بشكل مش متوقع. مفيش رقم بنعرضه.', lang)}</p>}

    <a href={result?.link || 'https://obs.enr.gov.eg/o-city/obs/enr/railway/en/booktickets'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand dark:text-mint">{trEn('الحجز الرسمي للخط والتاريخ ده', lang)} <ExternalLink size={12} aria-hidden="true"/></a>
  </section>
}
