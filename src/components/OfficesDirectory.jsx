import {useState,useMemo} from 'react'
import {isValidHttpsUrl} from '../utils/dataValidation'
import {OFFICE_CATS_BY_SERVICE,HIDDEN_OFFICE_CATS} from '../utils/officeCats'
import {usePublishedConfig} from '../utils/publishedConfig'
import {normalizeAppContent} from '../utils/appContent'
import {uiTextMap} from '../utils/uiText'
import {trEn} from '../utils/i18nContent'

// Offices we have no map pin for. Plain list by governorate (or tax region), with the source and its date on every row.
const CAT_LABEL={civil:'سجلات مدنية',traffic:'مرور',tax:'مأموريات ضرائب',courts:'محاكم'}
const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
const dmy=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?`${m[3]}/${m[2]}/${m[1]}`:(/^\d{4}$/.test(String(s||''))?String(s):'')}

export default function OfficesDirectory({id,lang='ar'}){
  const cat0=OFFICE_CATS_BY_SERVICE[id],cat=HIDDEN_OFFICE_CATS.includes(cat0)?undefined:cat0
  const tx=uiTextMap(usePublishedConfig('appContent',normalizeAppContent))
  const [rows,setRows]=useState(null)
  const [err,setErr]=useState(false)
  const [group,setGroup]=useState('')
  const [q,setQ]=useState('')
  const [showAll,setShowAll]=useState(false)
  const load=e=>{if(!e.target.open||rows||err)return;import('../data/officesDirectory').then(m=>setRows(m.OFFICES_DIRECTORY)).catch(()=>setErr(true))}
  const mine=useMemo(()=>(rows||[]).filter(r=>r.cat===cat&&!r.hidden),[rows,cat])
  // A row may carry no group at all: the health and electricity office lists are kept for a future fill, and their
  // rows have no governorate or region. A missing group prints nothing rather than a dash or a placeholder word.
  const groups=useMemo(()=>[...new Set(mine.map(r=>r.group).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),[mine])
  const shown=useMemo(()=>{const t=q.trim();return mine.filter(r=>(!group||r.group===group)&&(!t||(r.name+' '+r.address).includes(t)))},[mine,group,q])
  if(!cat)return null
  return <details data-testid="offices-directory" onToggle={load} className="rounded-2xl border border-slate-200/80 bg-white p-3 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer font-extrabold text-nile dark:text-white">{trEn(CAT_LABEL[cat], lang)} · {trEn('باقي المحافظات (قائمة بدون خريطة)', lang)}</summary>
    {err&&<p role="alert" className="mt-2 text-rose-700 dark:text-rose-300">{tx('offices-load-error')}</p>}
    {!rows&&!err&&<p role="status" className="mt-2 text-slate-500">{tx('offices-loading')}</p>}
    {rows&&<div className="mt-2 space-y-2">
      <p className="leading-6 text-slate-500 dark:text-slate-400">{trEn('مكاتب مؤكدة من مصدر رسمي أو من مصدرين. مفيش لها موقع على الخريطة، وبعضها من غير مواعيد أو تليفون. راجع المكتب قبل ما تروح.', lang)}</p>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={cat==='tax'?tx('offices-region-label'):tx('offices-governorate-label')} value={group} onChange={e=>setGroup(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-2 dark:border-night-line dark:bg-night"><option value="">{cat==='tax'?tx('offices-all-regions'):tx('offices-all-governorates')}</option>{groups.map(g=><option key={g} value={g}>{g}</option>)}</select>
        <input aria-label={tx('offices-search-label')} placeholder={tx('offices-search-placeholder')} value={q} onChange={e=>setQ(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-2 dark:border-night-line dark:bg-night"/>
      </div>
      <p className="text-slate-500 dark:text-slate-400"><bdi className="rf-num">{shown.length}</bdi> {trEn('من', lang)} <bdi className="rf-num">{mine.length}</bdi></p>
      <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
        {(showAll?shown:shown.slice(0,60)).map(r=>{const links=(r.sources||[]).filter(s=>s.linkShown!==false&&isValidHttpsUrl(s.url)).slice(0,2);return <li key={r.id} className="rounded-xl border border-slate-200/80 p-2.5 dark:border-night-line">
          <div className="flex items-start justify-between gap-2"><b className="min-w-0 break-words text-[13px]">{r.name}</b><span className={'shrink-0 rounded-full px-2 py-0.5 text-xs font-bold '+(r.official?'bg-brand/15 text-brand':'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300')}>{r.official?trEn('مصدر رسمي', lang):trEn('أكتر من مصدر', lang)}</span></div>
          {r.group&&<p className="mt-0.5 text-slate-500 dark:text-slate-400">{r.group}</p>}
          {r.address&&<p className="mt-1 break-words">{r.address}</p>}
          {r.hours&&<p className="mt-1">{trEn('المواعيد:', lang)} {r.hours}</p>}
          {r.phone&&<p className="mt-1">{trEn('تليفون:', lang)} <bdi dir="ltr">{r.phone}</bdi></p>}
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs">{links.map((s,i)=><a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{trEn('المصدر', lang)} {i+1}{hostOf(s.url)?` · ${hostOf(s.url)}`:''}{dmy(s.checkedAt)?` (${dmy(s.checkedAt)})`:''}</a>)}</p>{!links.length&&<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{trEn('مفيش رابط مصدر للمكتب ده. اتأكد قبل ما تروح.', lang)}</p>}
        </li>})}
      </ul>
      {shown.length>60&&<button type="button" onClick={()=>setShowAll(v=>!v)} className="min-h-11 w-full rounded-xl border border-slate-300 py-2 font-bold text-brand dark:border-night-line">{showAll?trEn('اعرض أول 60 بس', lang):`${trEn('عرض باقي النتائج', lang)} (${shown.length-60})`}</button>}
      {!shown.length&&<p className="text-slate-500">{tx('offices-no-results')}</p>}
    </div>}
  </details>
}
