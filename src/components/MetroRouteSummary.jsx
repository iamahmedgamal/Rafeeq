import { englishUiText } from '../utils/englishUiText.js'
import { useId, useState } from 'react'
import { getSavedLang } from '../utils/i18nData'
import { trEn } from '../utils/i18nContent'
import { ArrowDown, ArrowLeft, Bookmark, ChevronDown, ChevronUp, Clock, Image, MapPin, Plus, Ticket, Train } from 'lucide-react'
import { METRO_LINE_STYLE, metroRouteLegs } from '../utils/metroPresentation'
import { arabicCount, BETWEEN_COUNT } from '../utils/arabicCount'
import { INTERCHANGE_COUNT } from '../utils/arabicCount'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

export default function MetroRouteSummary({ route, tier, stations = [], onShare, onSave, onExpense }) {
  const [expanded, setExpanded] = useState(false)
  // Share, save and log-cost all leave the screen (a card render, a storage write, a sheet). Two presses before the first
  // finished produced two cards or two entries, and the button never said it was working (23 Dec 2026).
  const [busy, setBusy] = useState(false)
  const run = handler => async () => {
    if (busy || typeof handler !== 'function') return
    setBusy(true)
    try { await handler() } finally { setBusy(false) }
  }
  const stationsId = useId()
  const legs = metroRouteLegs(route)
  const hasIntermediate = legs.some(leg => leg.stations.length > 2)
  const planned = legs.some(leg => leg.line === 'line4')
  return <section aria-label={ts("ملخص مسار المترو")} className="rf-route-card overflow-hidden rounded-3xl border border-line bg-white shadow-sm dark:border-night-line dark:bg-night-2">
    <header className="space-y-4 bg-nile p-4 text-white sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-bold text-white/75"><Train size={15}/>{ts('ملخص مشوارك')}</p>
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{route.interchanges.length ? arabicCount(route.interchanges.length, INTERCHANGE_COUNT) : ts('مباشر بدون تبديل')}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="min-w-0"><p className="mb-1 text-xs text-white/65">{ts('من محطة')}</p><h3 className="break-words text-base font-extrabold leading-7">{route.from}</h3></div>
        <ArrowLeft size={20} className="text-mint" aria-hidden="true"/>
        <div className="min-w-0"><p className="mb-1 text-xs text-white/65">{ts('إلى محطة')}</p><p className="break-words text-base font-extrabold leading-7">{route.to}</p></div>
      </div>
    </header>
    <div className="space-y-4 p-4 sm:p-5">
      <dl className="grid grid-cols-3 divide-x divide-x-reverse divide-line rounded-2xl bg-paper py-3 text-center dark:divide-night-line dark:bg-night">
        {[{ label: ts('التذكرة المسجلة'), value: route.fare==null ? ts('مش معلنة على صفحة رسمية') : ts('{fare} ج.م', {fare: route.fare}), Icon: Ticket }, { label: ts('مدة تقديرية'), value: `${route.minutes} د`, Icon: Clock }, { label: ts('محطات المسار'), value: route.count, Icon: Train }].map(({ label, value, Icon }) => <div key={label} className="min-w-0 px-1"><dt className="flex items-center justify-center gap-1 text-xs leading-5 text-slate-600 dark:text-slate-400"><Icon size={12}/>{label}</dt><dd className="mt-1 text-base font-extrabold tabular-nums text-nile dark:text-white">{value}</dd></div>)}
      </dl>
      {tier && <p className={'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ' + tier.cls}><Ticket size={12}/>{tier.name}</p>}
      <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">{ts('التكلفة حسب التعريفة المسجلة بالتطبيق، راجع التعريفة المعلنة بالمحطة. المدة تقريبية ولا تشمل الانتظار. العدد يشمل محطتي الركوب والنزول.')}</p>
      {planned && <p role="note" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{ts('مسار تخطيطي يشمل الخط الرابع قيد التنفيذ، مش رحلة تشغيل حالية على الخط الرابع.')}</p>}
      <div className="flex flex-wrap gap-2 border-b border-line pb-4 dark:border-night-line">
        <button type="button" onClick={run(onShare)} disabled={busy} aria-busy={busy} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-bold text-white"><Image size={14}/>{ts('بطاقة المشوار')}</button>
        <button type="button" onClick={run(onSave)} disabled={busy} aria-busy={busy} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-xs font-bold text-nile dark:border-night-line dark:text-mint"><Bookmark size={14}/>{ts('حفظ المشوار')}</button>
        <button type="button" onClick={run(onExpense)} disabled={busy} aria-busy={busy} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold text-brand dark:text-mint"><Plus size={14}/>{ts('سجل التكلفة')}</button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-extrabold text-nile dark:text-white">{ts('خطوات الرحلة')}</h4>
        {hasIntermediate && <button type="button" aria-expanded={expanded} aria-controls={stationsId} onClick={() => setExpanded(v => !v)} className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-brand dark:text-mint">{expanded ? ts('طي المحطات') : ts('كل المحطات')}{expanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button>}
      </div>
      <ol id={stationsId} className="space-y-3">
        {legs.map((leg, index) => {
          const style = METRO_LINE_STYLE[leg.line] || METRO_LINE_STYLE.line1
          return <li key={`${leg.line}-${index}`} className="rf-route-step" style={{ animationDelay: `${Math.min(index,9)*70}ms` }}>
            {index > 0 && <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"><ArrowDown size={15} className="mt-1 shrink-0"/><p>{ts('بدّل في')} <strong>{leg.stations[0]}</strong> {ts('إلى')} <strong>{style.label}</strong>{englishUiText(": امشِ للمنصة التانية، استنى القطر الجاي، والتذكرة اللي فوق سعرها للمشوار كله مش لكل خط.")}</p></div>}
            <div className="rounded-2xl border border-line p-3 dark:border-night-line">
              <div className="mb-3 flex items-center justify-between gap-2"><span className={'rounded-lg px-2.5 py-1 text-xs font-extrabold ' + style.badge}>{index + 1} · {style.label}</span><span className="text-xs text-slate-500">{index === 0 ? ts('ابدأ من هنا') : ts('بعد التبديل')}</span></div>
              <ol className="relative me-1 space-y-0 border-s-[3px] ps-4" style={{ borderColor: style.color }}>
                {leg.stations.map((name, stationIndex) => {
                  const first = stationIndex === 0, last = stationIndex === leg.stations.length - 1
                  if (!expanded && !first && !last) return stationIndex === 1 ? <li key="intermediate" className="py-2 text-xs text-slate-500 dark:text-slate-400">{arabicCount(leg.stations.length - 2,BETWEEN_COUNT)}</li> : null
                  return <li key={`${name}-${stationIndex}`} className={'relative flex items-start justify-between gap-2 ' + (last ? '' : 'pb-3')}><span aria-hidden="true" className="absolute -start-[23px] top-1 h-3 w-3 rounded-full border-2 bg-white dark:bg-night-2" style={{ borderColor: style.color }}/><p className={'min-w-0 text-xs leading-6 ' + (first || last ? 'font-extrabold text-nile dark:text-white' : 'text-slate-600 dark:text-slate-300')}>{name}</p>{(first || last) && <span className="shrink-0 pt-1 text-xs text-slate-500">{first ? index === 0 ? ts('ركوب') : ts('اركب هنا') : index === legs.length - 1 ? ts('نزول') : ts('بدّل هنا')}</span>}</li>
                })}
              </ol>
            </div>
          </li>
        })}
      </ol>
      <div className="flex flex-wrap gap-2 border-t border-line pt-3 dark:border-night-line">{[{ label: ts('اتجاه محطة الركوب'), name: route.from }, { label: ts('اتجاه محطة النزول'), name: route.to }].map(item => {
        const station = stations.find(station => station.name === item.name)
        return station && Number.isFinite(Number(station.lat)) && Number.isFinite(Number(station.lng)) ? <a key={item.label} href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-paper px-3 text-xs font-bold text-nile dark:bg-night dark:text-mint"><MapPin size={13}/>{item.label}</a> : null
      })}</div>
    </div>
  </section>
}
