import {useMemo,useState} from 'react'
import {publishedPoint} from '../utils/coordQuality'
import {PUBLISHED_ADDRESSES} from '../data/publishedAddresses'
import PlaceLocationQuality from './PlaceLocationQuality'
import {isValidHttpsUrl} from '../utils/dataValidation'
import {trEn} from '../utils/i18nContent'

// ترتيب الأقسام زي ما اتحدد: الخدمات الأكتر استخدامًا الأول، وبعدها الأقسام التانية بالعدد.
const ORDER=[
  {cat:'labour',label:'مكاتب العمل'},
  {cat:'insurance',label:'التأمينات'},
  {cat:'notary',label:'الشهر العقاري'},
  {cat:'health',label:'الصحة'},
  {cat:'electricity',label:'الكهرباء'},
  {cat:'rta',label:'المرور'},
  {cat:'water',label:'المياه'},
  {cat:'directorate',label:'المديريات'},
  {cat:'gas',label:'الغاز'},
  {cat:'civil',label:'الأحوال المدنية'},
  {cat:'tax',label:'الضرائب'}
]
const EXTRA_LABEL={health_teaching:'مستشفيات تعليمية',labour_training:'تدريب العمالة',moss:'القوى العاملة',police:'الشرطة',school:'مدارس (دليل المكاتب)',passport:'الجوازات',government:'جهات حكومية',ambulance:'الإسعاف',post:'البريد',labour_abroad:'العمل بالخارج',courts:'المحاكم',traffic:'المرور (مكاتب)'}
const PAGE=40

function Row({r,lang}){
  const point=publishedPoint(r.id)
  const pub=PUBLISHED_ADDRESSES[r.id]
  const address=r.address||pub?.address||''
  const links=(r.sources||[]).filter(s=>s.linkShown!==false&&isValidHttpsUrl(s.url)).slice(0,1)
  return <li data-testid="office-all-row" className="rounded-xl border border-slate-200/80 p-2.5 dark:border-night-line">
    <b className="block break-words text-[13px]">{r.name}</b>
    {r.group&&<p className="mt-0.5 text-slate-500 dark:text-slate-400">{r.group}</p>}
    {address&&<p className="mt-1 break-words">{address}</p>}
    {pub&&!r.address&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{trEn('العنوان من:',lang)} <a href={pub.src} target="_blank" rel="noopener noreferrer" className="underline">{trEn('كتيب وزارة العدل',lang)}</a> <bdi className="rf-num">· {trEn('ص',lang)} {pub.page}</bdi></p>}
    {point
      ?<div className="mt-1 space-y-1">
        <PlaceLocationQuality place={{...r,lat:point.lat,lng:point.lng,coord_quality:point.q,category:point.c}} lang={lang} showHint={false} testId="office-all-quality"/>
        <a data-testid="office-all-map" href={`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold underline">{trEn('افتح الخريطة',lang)}</a>
      </div>
      :<p data-testid="office-all-nomap" className="mt-1 text-xs text-slate-500 dark:text-slate-400">{trEn('مفيش موقع على الخريطة — الاسم والعنوان هو اللي تعتمد عليه.',lang)}</p>}
    {links.map((s,i)=><a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs underline">{trEn('المصدر',lang)}</a>)}
  </li>
}

export default function OfficesDirectoryAll({lang='ar'}){
  const [rows,setRows]=useState(null)
  const [open,setOpen]=useState('')
  const [shown,setShown]=useState({})
  const load=()=>{if(rows)return;import('../data/officesDirectory').then(m=>setRows(m.OFFICES_DIRECTORY)).catch(()=>setRows([]))}
  const sections=useMemo(()=>{
    if(!rows)return []
    const by={}
    for(const r of rows){const c=r.cat||'';if(!c)continue;(by[c]=by[c]||[]).push(r)}
    const out=[]
    for(const o of ORDER){const list=by[o.cat];if(list&&list.length){out.push({cat:o.cat,label:o.label,list});delete by[o.cat]}}
    const rest=Object.entries(by).map(([cat,list])=>({cat,label:EXTRA_LABEL[cat]||cat,list})).sort((a,b)=>b.list.length-a.list.length)
    return [...out,...rest.filter(s=>s.list.length)]
  },[rows])
  const total=rows?rows.length:0
  return <details data-testid="offices-all" onToggle={e=>{if(e.currentTarget.open)load()}} className="rounded-2xl border border-line bg-white px-3 py-2 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer select-none font-extrabold text-nile dark:text-white">{trEn('دليل المكاتب',lang)}{total?<bdi className="rf-num"> · {total}</bdi>:null}</summary>
    {!rows&&<p className="mt-2 text-slate-500">{trEn('بيتحمّل…',lang)}</p>}
    {rows&&<div className="mt-2 space-y-1.5">
      {sections.map(s=><details key={s.cat} data-testid={`office-section-${s.cat}`} open={open===s.cat} onToggle={e=>{if(e.currentTarget.open){setOpen(s.cat);setShown(v=>v[s.cat]?v:{...v,[s.cat]:PAGE})}else if(open===s.cat)setOpen('')}} className="rounded-xl border border-slate-200/80 px-2.5 py-2 dark:border-night-line">
        <summary className="flex cursor-pointer items-center justify-between gap-2 font-bold text-nile dark:text-white"><span>{trEn(s.label,lang)}</span><bdi className="rf-num text-slate-500">{s.list.length}</bdi></summary>
        {open===s.cat&&<ul className="mt-2 space-y-2">{s.list.slice(0,shown[s.cat]||PAGE).map(r=><Row key={r.id} r={r} lang={lang}/>)}</ul>}
        {open===s.cat&&s.list.length>(shown[s.cat]||PAGE)&&<button type="button" onClick={()=>setShown(v=>({...v,[s.cat]:(v[s.cat]||PAGE)+PAGE}))} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 py-2 font-bold text-brand dark:border-night-line">{trEn('اعرض المزيد',lang)}</button>}
      </details>)}
    </div>}
  </details>
}
