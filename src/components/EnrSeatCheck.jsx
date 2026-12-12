import { useMemo, useState } from 'react'
import { ExternalLink, Ticket } from 'lucide-react'
import DateInput from './ui/DateInput'
import { ENR_STATIONS, enrStationId } from '../data/enrStations.js'
import SourcesLink from './SourcesLink'
import { trEn } from '../utils/i18nContent'
import { arDate } from '../utils/dateFormat'
import { enrRouteLink, enrTrainNumber, fetchEnrSeats } from '../utils/enrSeats.js'

const todayCairo = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const clockCairo = value => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(value)

// Live seats for one train, asked of the railway's own booking site when the person taps.
// Nothing here is cached and nothing is polled. Every state says «التوافر مش متأكد» unless a count
// actually came back for this train, this date and these two stations, and every state carries the
// time of the read that produced it.
export default function EnrSeatCheck({ train, from, to, cardDate, lang = 'ar' }) {
  // The card this sits in is a recorded trip with a date of its own, and the check belongs to that date:
  // a seat count for today printed under a fare from 23/11 describes a different trip. When the card's day
  // has gone there is nothing left to ask, so the check is hidden. The card says so in words, with the date
  // that passed, and the link that stays is labelled as today's booking and points at today: a booking page
  // for a dead date has nothing to sell, so the label must not claim the dead date.
  const today = todayCairo()
  const earliest = cardDate || today
  const cardDatePassed = Boolean(cardDate) && cardDate < today
  const [date, setDate] = useState(earliest)
  // The caller may pass a route key in ENR's English («CAIRO»); the dropdown speaks the app's Arabic.
  const [fromName, setFromName] = useState(() => enrStationId(from)?.ar || '')
  const [toName, setToName] = useState(() => enrStationId(to)?.ar || '')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const number = enrTrainNumber(train?.no ?? train)
  const canAsk = Boolean(date && date >= earliest && fromName && toName && fromName !== toName)
  const link = useMemo(() => enrRouteLink({ from: fromName, to: toName, date }), [fromName, toName, date])

  const ask = async () => {
    if (busy || !canAsk) return
    setBusy(true)
    setResult(null)
    const answer = await fetchEnrSeats({ from: fromName, to: toName, trainNumber: number, date })
    setResult(answer)
    setBusy(false)
  }

  if (!number) return null
  if (cardDatePassed) return (
    <div data-testid="enr-seat-check-past" className="space-y-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
      <p data-testid="enr-seat-past-warning" className="leading-5 text-amber-800 dark:text-amber-200">
        {trEn('تاريخ الكارت ده فات:', lang)} <bdi dir="auto">{arDate(cardDate)}</bdi>{trEn('، فمفيش مقاعد تتقرا له: الحجز الرسمي بيسأل عن الأيام اللي لسه بتتباع. عشان كده الفحص اتشال من الكارت، واللينك اللي تحت بيفتح حجز نفس الخط بتاريخ النهارده.', lang)}
      </p>
      <a href={enrRouteLink({ from: enrStationId(from)?.ar || '', to: enrStationId(to)?.ar || '', date: today })} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand dark:text-mint">{trEn('الحجز الرسمي لليوم', lang)} <ExternalLink size={12} aria-hidden="true"/></a>
    </div>
  )

  return (
    <div data-testid="enr-seat-check" className="space-y-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
      <p className="flex items-center gap-1 font-bold"><Ticket size={14} aria-hidden="true"/> {trEn('مقاعد متاحة من موقع الحجز الرسمي', lang)}</p>
      <fieldset disabled={busy} className="min-w-0 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <select aria-label={trEn('محطة قيام القطار للحجز', lang)} value={fromName} onChange={event => { setFromName(event.target.value); setResult(null) }} className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs dark:border-night-line dark:bg-night-2">
            <option value="">{trEn('من: اختار محطة', lang)}</option>
            {ENR_STATIONS.map(station => <option key={station.id} value={station.ar}>{station.ar}</option>)}
          </select>
          <select aria-label={trEn('محطة وصول القطار للحجز', lang)} value={toName} onChange={event => { setToName(event.target.value); setResult(null) }} className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs dark:border-night-line dark:bg-night-2">
            <option value="">{trEn('إلى: اختار محطة', lang)}</option>
            {ENR_STATIONS.map(station => <option key={station.id} value={station.ar}>{station.ar}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateInput aria-label={trEn('تاريخ السفر للمقاعد', lang)} value={date} min={earliest} onChange={event => { setDate(event.target.value); setResult(null) }} className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs dark:border-night-line dark:bg-night-2"/>
          <button type="button" onClick={ask} disabled={busy || !canAsk} className="rounded-lg bg-nile px-3 py-1.5 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400 dark:bg-brand">
            {busy ? trEn('بنسأل الحجز الرسمي…', lang) : trEn('اعرف المقاعد المتاحة', lang)}
          </button>
        </div>
        {fromName && toName && fromName === toName && <p className="leading-5 text-amber-800 dark:text-amber-200">{trEn('المحطة اللي بتركب منها هي نفسها اللي بتنزل فيها، فمفيش رحلة نسأل عنها.', lang)}</p>}
      </fieldset>

      {result?.state === 'ok' && (
        <div data-testid="enr-seat-ok" className="space-y-1">
          {result.classes.map(row => (
            <p key={row.name} className="leading-5">
              <bdi dir="ltr">{row.name}</bdi>: {row.price === null ? trEn('السعر على الموقع', lang) : <><bdi dir="ltr">{row.price.toLocaleString('en-US')}</bdi> {trEn('ج', lang)}</>} · {!Number.isSafeInteger(row.seats) || row.seats < 0 ? trEn('عدد المقاعد مش معروف', lang) : row.seats === 0 ? <b className="text-red-700 dark:text-red-300">{trEn('التذاكر نفدت', lang)}</b> : <><bdi dir="ltr">{row.seats}</bdi> {trEn('مقعد على الجزء اللي انت مسافر فيه', lang)}</>}
            </p>
          ))}
          <p data-testid="enr-seat-attribution" className="leading-5 text-slate-600 dark:text-slate-300">{trEn('الأرقام دي على الجزء اللي انت مسافر فيه من', lang)} {fromName} {trEn('لـ', lang)} {toName}، {trEn('في يوم', lang)} <bdi dir="auto">{arDate(date)}</bdi>. {trEn('آخر قراءة الساعة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>. {trEn('المقاعد ممكن تتغيّر بعد القراءة، فاتأكد وقت الحجز.', lang)} <SourcesLink lang={lang} className="text-xs" /></p>
        </div>
      )}

      {result?.state === 'not_found' && (
        <p data-testid="enr-seat-not-found" className="leading-5 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>) — {trEn('مالقيناش القطار ده على الحجز في التاريخ ده. ده مش معناها إن المقاعد خلصت.', lang)}</p>
      )}

      {result?.state === 'unlinked' && (
        <p data-testid="enr-seat-unlinked" className="leading-5 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>) — {trEn('المحطة دي مش من المحطات المربوطة بالحجز الرسمي، فمش بنقدر نسأل عن مقاعدها.', lang)}</p>
      )}

      {result?.state === 'zone' && (
        <p data-testid="enr-seat-zone" className="leading-5 text-amber-800 dark:text-amber-200"><b>{trEn('الحجز الأونلاين غير متاح', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>) — {trEn('«صعيد مصر» نقطة سعرية مش محطة صعود، ومفيش ليها كوتة أونلاين. احجز من الشباك.', lang)}</p>
      )}

      {result?.state === 'error' && (
        <p data-testid="enr-seat-error" className="leading-5 text-amber-800 dark:text-amber-200"><b>{trEn('التوافر مش متأكد', lang)}</b> ({trEn('آخر قراءة', lang)} <bdi dir="ltr">{clockCairo(result.readAt)}</bdi>) — {trEn('معرفناش نقرا المقاعد من الحجز الرسمي دلوقتي، أو الرد جه بشكل مش متوقع. مفيش رقم بنعرضه.', lang)}</p>
      )}

      <p data-testid="enr-seat-nationality" className="leading-5 text-slate-600 dark:text-slate-300">
        {trEn('الحجز الرسمي للمصريين بس: الموقع نفسه بيقول إن حجز الجنسيات التانية لسه تحت التنفيذ، والأسعار اللي فوق مش شاملة أي خدمات إضافية.', lang)}
      </p>
      <a href={result?.link || link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand dark:text-mint">{trEn('الحجز الرسمي للخط والتاريخ ده', lang)} <ExternalLink size={12} aria-hidden="true"/></a>
    </div>
  )
}
