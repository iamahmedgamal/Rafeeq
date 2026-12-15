import {useMemo,useState} from 'react'
import {MICROBUS_LINES} from '../data/microbusLines'
import {trEn} from '../utils/i18nContent'

// قسم الميكروباص: قائمة ببحث وفلتر مدينة. السطر الأول «من ← إلى»، وتحته الموقف والشارة والمصادر.
// ممنوع أي سعر هنا: الأجرة في الداتا موسومة suggestedFareEGP/«suggested» ومالهاش أي عرض في الشاشة.
const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}

export default function MicrobusLines({lang='ar'}){
  const [q,setQ]=useState('')
  const [city,setCity]=useState('')
  const cities=useMemo(()=>[...new Set(MICROBUS_LINES.map(r=>r.city))].sort((a,b)=>a.localeCompare(b,'ar')),[ ])
  const rows=useMemo(()=>{
    const t=q.trim()
    return MICROBUS_LINES.filter(r=>(!city||r.city===city)&&(!t||(r.city+' '+r.stand+' '+r.standArea+' '+r.destination+' '+(r.via||'')).includes(t)))
  },[q,city])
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
      <p role="status" data-testid="microbus-count" className="text-xs text-slate-500 dark:text-slate-400"><bdi className="rf-num">{rows.length}</bdi> {trEn('من',lang)} <bdi className="rf-num">{MICROBUS_LINES.length}</bdi> {trEn('خط',lang)}</p>
      <ul className="space-y-2">
        {rows.map((r,i)=><li key={`${r.city}|${r.stand}|${r.destination}|${i}`} data-testid="microbus-row" className="rounded-2xl border border-softgray bg-paper p-3 text-xs dark:border-night-line dark:bg-night">
          <p className="text-sm font-extrabold text-nile dark:text-white">{r.city} <span aria-hidden="true">←</span> {r.destination}</p>
          <p className="mt-1 text-slate-600 dark:text-slate-300">{trEn('الموقف:',lang)} {r.stand}{r.standArea?<span className="text-slate-500 dark:text-slate-400"> — {r.standArea}</span>:null}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span data-testid="microbus-badge" className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current"/>{trEn('غير رسمي',lang)}
            </span>
            {(r.sources||[]).map((u,k)=><a key={k} href={u} target="_blank" rel="noopener noreferrer" className="text-[11px] underline">{trEn('المصدر',lang)} {k+1}{hostOf(u)?` · ${hostOf(u)}`:''}</a>)}
          </div>
        </li>)}
      </ul>
      {!rows.length&&<p className="rounded-2xl border border-softgray bg-paper p-3 text-xs text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">{trEn('مفيش خطوط مطابقة للبحث ده.',lang)}</p>}
    </div>
  </div>
}
