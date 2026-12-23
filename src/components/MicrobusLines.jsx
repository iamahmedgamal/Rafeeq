import {useEffect,useMemo,useState} from 'react'
import {MICROBUS_LINES} from '../data/microbusLines'
import {loadRefCollection} from '../utils/refCache'
import {mergeMicrobusLineCorrections} from '../utils/bundledTransitCorrections'
import {trEn} from '../utils/i18nContent'
import SourcesLink from './SourcesLink'

// قسم الميكروباص: قائمة ببحث وفلتر مدينة. السطر الأول «من ← إلى»، وتحته الموقف والشارة.
// ممنوع أي سعر هنا: الأجرة اتشالت من الداتا خالص (أحمد، ٢٠ ديسمبر ٢٠٢٦) — التعريفة الرسمية مش اللي السواق بياخده.
// ولا لينك مصدر جنب السطر: المصادر في صفحة المصادر الواحدة، والزرار واحد تحت القسم.

export default function MicrobusLines({lang='ar'}){
  const [q,setQ]=useState('')
  const [city,setCity]=useState('')
  // A correction written in the dashboard is a transitData row of type microbusLine; it is layered over the bundled line
  // here, at read time. The bundled file is never edited, and a line with no correction is the line the source printed.
  const [remoteTransit,setRemoteTransit]=useState([])
  // The corrections are an overlay on the bundled lines, so a failed read is not a failed screen: the bundled line stands
  // and the screen says nothing it cannot back. What it must not do is leave an unhandled rejection behind (23 Dec 2026).
  useEffect(()=>{let live=true;loadRefCollection('transitData').then(r=>{if(live&&r&&r.length)setRemoteTransit(r)}).catch(()=>{});return()=>{live=false}},[])
  const lines=useMemo(()=>mergeMicrobusLineCorrections(MICROBUS_LINES,remoteTransit),[remoteTransit])
  const cities=useMemo(()=>[...new Set(lines.map(r=>r.city))].sort((a,b)=>a.localeCompare(b,'ar')),[lines])
  const rows=useMemo(()=>{
    const t=q.trim()
    return lines.filter(r=>(!city||r.city===city)&&(!t||(r.city+' '+r.stand+' '+r.standArea+' '+r.destination+' '+(r.via||'')).includes(t)))
  },[q,city,lines])
  return <div data-testid="microbus-section" className="w-full min-w-0 space-y-3">
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-nile dark:text-white">
          <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-brand"/>
          {trEn('ميكروباص بين المواقف',lang)}
        </h3>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('خطوط ميكروباص من مصادر منشورة (صحافة محلية)، مش من جهة رسمية. اتأكد من الموقف قبل التحرك.',lang)}</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input data-testid="microbus-search" aria-label={trEn('ابحث بموقف أو وجهة',lang)} placeholder={trEn('ابحث بموقف أو وجهة…',lang)} value={q} onChange={e=>setQ(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-paper px-3 text-xs dark:border-night-line dark:bg-night"/>
        <select data-testid="microbus-city" aria-label={trEn('فلتر المدينة',lang)} value={city} onChange={e=>setCity(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-paper px-2 text-xs dark:border-night-line dark:bg-night">
          <option value="">{trEn('كل المدن',lang)}</option>
          {cities.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <p role="status" data-testid="microbus-count" className="text-xs text-slate-500 dark:text-slate-400"><bdi className="rf-num">{rows.length}</bdi> {trEn('من',lang)} <bdi className="rf-num">{lines.length}</bdi> {trEn('خط',lang)}</p>
      <ul className="space-y-2">
        {rows.map((r,i)=><li key={`${r.city}|${r.stand}|${r.destination}|${i}`} data-testid="microbus-row" className="rounded-2xl border border-softgray bg-paper p-3 text-xs dark:border-night-line dark:bg-night">
          <p className="text-sm font-extrabold text-nile dark:text-white">{r.city} <span aria-hidden="true">←</span> {r.destination}</p>
          <p className="mt-1 text-slate-600 dark:text-slate-300">{trEn('الموقف:',lang)} {r.stand}{r.standArea?<span className="text-slate-500 dark:text-slate-400"> — {r.standArea}</span>:null}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span data-testid="microbus-badge" className="inline-flex items-center gap-1 rounded-full border border-brand bg-mint-wash px-2 py-0.5 text-xs font-bold text-nile dark:border-brand-light dark:text-white">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current"/>{trEn('غير رسمي',lang)}
            </span>
          </div>
        </li>)}
      </ul>
      {!rows.length&&<p className="rounded-2xl border border-softgray bg-paper p-3 text-xs text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">{trEn('مفيش خطوط مطابقة للبحث ده.',lang)}</p>}
      <div className="mt-1 flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>
    </div>
  </div>
}
