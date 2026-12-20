import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Bus, Clock, ExternalLink, MapPin, Route, Train } from 'lucide-react'
import { INTERCITY_BUSES, METRO_STATIONS, MICROBUS_HUBS, TRAINS, solveMetroRoute } from '../data/transit'
import { planTrip, plannerPlaces } from '../utils/tripPlanner'
import { trEn } from '../utils/i18nContent'
import { getSavedLang } from '../utils/i18nData'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { haptic } from '../utils/haptics'
import { loadRefCollection } from '../utils/refCache'
import { mergeTrainCorrections } from '../utils/bundledTransitCorrections'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

// A train whose price was never read carries the words «غير مؤكد» in its price field, and the badge above
// already says exactly that. Printing the same words a second time under the badge reads like a second,
// different problem, so the price line stays away and the badge carries the one message.
const PRICE_IS_UNCONFIRMED = /^\s*غير مؤكد\s*$/

// Trip planner (Ahmed, 17 Dec 2026): pick where you are going and when, and
// every recorded way to get there sits on one screen — trains, coaches by
// company, microbus stands, metro. Times and prices print exactly as the
// data recorded them, with the day they were read; a mode with nothing
// recorded for the route says so instead of disappearing.
export default function TripPlanner() {
  // A train correction written in the dashboard is a transitData row of type trainService; it is layered over the
  // bundled timetable here, at read time, so a corrected departure or fare reaches the planner with no new build.
  const [remoteTransit, setRemoteTransit] = useState([])
  useEffect(() => { loadRefCollection('transitData').then(rows => { if (rows && rows.length) setRemoteTransit(rows) }) }, [])
  const trains = useMemo(() => mergeTrainCorrections(TRAINS, remoteTransit), [remoteTransit])
  const data = useMemo(() => ({ trains, coaches: INTERCITY_BUSES, hubs: MICROBUS_HUBS, metroStations: METRO_STATIONS }), [trains])
  const places = useMemo(() => plannerPlaces(data), [data])
  const [from, setFrom] = useState('القاهرة')
  const [to, setTo] = useState('سوهاج')
  const [time, setTime] = useState('')
  const atMinutes = useMemo(() => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(time)
    return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null
  }, [time])
  const plan = useMemo(() => planTrip(data, { from, to, atMinutes }), [data, from, to, atMinutes])
  const metro = useMemo(() => (plan.metro ? solveMetroRoute(plan.metro.from, plan.metro.to) : null), [plan.metro])
  const asked = from.trim() && to.trim() && from.trim() !== to.trim()
  const nothing = asked && !plan.trains.length && !plan.coaches.length && !plan.microbus.length && !metro

  const field = 'min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm font-bold dark:border-night-line dark:bg-night'
  const groupTitle = (icon, label, count) => (
    <div className="flex items-center justify-between gap-2 px-1">
      <h4 className="inline-flex items-center gap-1.5 text-sm font-extrabold text-nile dark:text-mint">{icon}{label}</h4>
      <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand-ink">{count}</span>
    </div>
  )
  const emptyLine = (text) => <p className="rounded-2xl border border-line bg-paper p-3 text-xs leading-6 text-slate-500 dark:border-night-line dark:bg-night dark:text-slate-400">{text}</p>

  return <div className="space-y-3" data-testid="trip-planner">
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
      <div>
        <h3 className="inline-flex items-center gap-1.5 font-extrabold text-base text-nile dark:text-mint"><Route size={17} aria-hidden="true" />{ts('مخطط رحلة')}</h3>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{ts('قول رايح فين وإمتى، وهنوريك كل الطرق المسجلة: قطار وأتوبيس سفر وميكروباص ومترو.')}</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-bold text-slate-500 dark:text-slate-400">{ts('منين؟')}
          <input value={from} onChange={(e) => setFrom(e.target.value)} list="trip-planner-places" className={field} placeholder={ts('مدينة أو محطة')} />
        </label>
        <label className="space-y-1 text-xs font-bold text-slate-500 dark:text-slate-400">{ts('رايح فين؟')}
          <input value={to} onChange={(e) => setTo(e.target.value)} list="trip-planner-places" className={field} placeholder={ts('مدينة أو محطة')} />
        </label>
        <label className="space-y-1 text-xs font-bold text-slate-500 dark:text-slate-400">{ts('عايز تتحرك حوالين الساعة كام؟')}
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </label>
      </div>
      <datalist id="trip-planner-places">{places.map((p) => <option key={p} value={p} />)}</datalist>
      <button type="button" onClick={() => { haptic(8); setFrom(to); setTo(from) }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold text-brand-ink">
        <ArrowUpDown size={14} aria-hidden="true" />{ts('بدّل الاتجاه')}
      </button>
      <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{ts('المواعيد والأسعار زي ما اتسجلت من مصادرها وبيوم قراءتها، ومش تأكيد إنها شغالة في يوم سفرك. اتأكد قبل ما تتحرك.')}</p>
    </div>

    {nothing && emptyLine(ts('مفيش طريق مسجل عندنا بين المكانين دول لسه. جرّب اسم مدينة أقرب أو محطة رئيسية.'))}

    {asked && !nothing && <section className="space-y-2" data-testid="planner-trains">
      {groupTitle(<Train size={15} aria-hidden="true" />, ts('القطارات'), plan.trains.length)}
      {!plan.trains.length && emptyLine(ts('مفيش قطار مسجل بيعدي على المكانين دول بالترتيب ده.'))}
      {plan.trains.map((t, i) => <div key={`${t.no}-${i}`} className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-sm text-nile dark:text-white">{ts('قطار')} {t.no} · {t.type}</span>
          {t.nextAfterDesired && <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/15">{ts('أقرب قيام بعد وقتك')}</span>}
          {t.unconfirmed && <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/15">{ts('السعر: راجع الشركة')}</span>}
        </div>
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{t.boardAt} ← {t.alightAt}</p>
        <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Clock size={13} aria-hidden="true" />{ts(t.boardIsOrigin ? 'قيام' : 'قيام أول الخط')} {t.dep} · {ts(t.alightIsTerminus ? 'وصول' : 'وصول آخر الخط')} {t.arr}</p>
        {t.price && !PRICE_IS_UNCONFIRMED.test(String(t.price)) && <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{t.price}</p>}
        {(t.sampleDate || t.checkedAt) && <p className="text-xs text-slate-400">{ts('اتسجل ليوم')} {t.sampleDate || t.checkedAt}</p>}
      </div>)}
    </section>}

    {asked && !nothing && <section className="space-y-2" data-testid="planner-coaches">
      {groupTitle(<Bus size={15} aria-hidden="true" />, ts('أتوبيسات السفر'), plan.coaches.length)}
      {!plan.coaches.length && emptyLine(ts('مفيش شركة أتوبيس مسجلة على الخط ده.'))}
      {plan.coaches.map((c) => <div key={c.id} className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-extrabold text-sm text-nile dark:text-white">{c.company}</span>
          {c.badge && <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/15">{c.badge}</span>}
        </div>
        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{c.route || `${c.from} ← ${c.to}`}</p>
        {c.schedule && <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{c.schedule}</p>}
        {c.duration && <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Clock size={13} aria-hidden="true" />{c.duration}</p>}
        {c.fare && <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{c.fare}</p>}
        {c.scheduleVerifiedAt && <p className="text-xs text-slate-400">{ts('اتسجل ليوم')} {c.scheduleVerifiedAt}</p>}
        {isValidHttpsUrl(c.url) && <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-paper px-3 py-2 text-xs font-bold text-brand hover:bg-brand/10 dark:bg-night"><ExternalLink size={12} aria-hidden="true" />{ts('موقع الشركة والحجز')}</a>}
      </div>)}
    </section>}

    {asked && !nothing && <section className="space-y-2" data-testid="planner-microbus">
      {groupTitle(<MapPin size={15} aria-hidden="true" />, ts('مواقف وميكروباص'), plan.microbus.length)}
      {!plan.microbus.length && emptyLine(ts('مفيش موقف ميكروباص مسجل بيطلع للوجهة دي من هنا.'))}
      {plan.microbus.map((h, i) => <div key={`${h.hub}-${h.city}-${i}`} className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 space-y-1.5">
        <p className="font-extrabold text-sm text-nile dark:text-white">{h.hub}</p>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{h.routes.join(' · ')}</p>
        {h.unofficial && <p className="text-xs text-slate-400">{ts('مصدر مجتمعي غير رسمي — اتأكد من التشغيل قبل ما تتحرك')}</p>}
      </div>)}
    </section>}

    {asked && metro && <section className="space-y-2" data-testid="planner-metro">
      {groupTitle(<Train size={15} aria-hidden="true" />, ts('المترو'), 1)}
      <div className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2 space-y-1.5">
        <p className="font-extrabold text-sm text-nile dark:text-white">{metro.from} ← {metro.to}</p>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
          {metro.count} {ts('محطة')} · {metro.minutes} {ts('دقيقة تقريبًا')} · {metro.fare} {ts('ج.م')}
          {metro.interchanges?.length ? ` · ${ts('تبديل في')} ${metro.interchanges.map((x) => x.station || x).join('، ')}` : ''}
        </p>
      </div>
    </section>}
  </div>
}
