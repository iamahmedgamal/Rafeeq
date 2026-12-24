import {useMemo,useState} from 'react'
import {OFFICE_COUNTS,OFFICE_TOTAL} from '../data/officesIndex'
import {rowPoint} from '../utils/coordQuality'
import {PUBLISHED_ADDRESSES} from '../data/publishedAddresses'
import {hasPublishedAddress,publishedAddressText} from '../utils/publishedAddress'
import PlaceLocationQuality from './PlaceLocationQuality'
import {trEn, officeDisplayName} from '../utils/i18nContent'
import SourcesLink from './SourcesLink'
import {latinDigitsDeep} from '../utils/digits.js'
import {governorateOf} from '../data/officesGovernorate.js'

// ترتيب الأقسام زي ما اتحدد. العدد جاي من ملف الأعداد، مش من تحميل الصفوف.
const ORDER=[
  {cat:'labour',label:'مكاتب العمل'},
  {cat:'insurance',label:'التأمينات'},
  {cat:'notary',label:'الشهر العقاري'},
  {cat:'health',label:'الصحة'},
  {cat:'electricity',label:'الكهرباء'},
  {cat:'traffic',label:'المرور'},
  {cat:'water',label:'المياه'},
  {cat:'directorate',label:'المديريات'},
  {cat:'gas',label:'الغاز'},
  {cat:'civil',label:'الأحوال المدنية'},
  {cat:'tax',label:'الضرائب'}
]
const EXTRA_LABEL={health_teaching:'مستشفيات تعليمية',labour_training:'تدريب العمالة',moss:'التضامن الاجتماعي',rta:'الضرائب العقارية',police:'الشرطة',school:'مدارس (دليل المكاتب)',passport:'الجوازات',government:'جهات حكومية',ambulance:'الإسعاف',post:'البريد',labour_abroad:'العمل بالخارج',courts:'المحاكم',other:'أقسام تانية'}
const PAGE=40

// قسم من الملف القديم + الصفوف اللي المصدر الرسمي بينشر إحداثيها لنفس القسم، في قايمة واحدة.
const withExtra=(base,cat)=>()=>Promise.all([base(),import('../data/offices/officialPlacesExtra.js')]).then(([m,x])=>({ROWS:[...m.ROWS,...x.ROWS.filter(r=>r.cat===cat)]}))

// الصفوف بتتحمّل عند فتح القسم بس، ملف لوحده لكل قسم.
const LOADERS={
  labour:()=>import('../data/offices/labour.js'),insurance:withExtra(()=>import('../data/offices/insurance.js'),'insurance'),
  notary:()=>import('../data/offices/notary.js'),health:()=>import('../data/offices/health.js'),
  electricity:()=>import('../data/offices/electricity.js'),rta:withExtra(()=>import('../data/offices/rta.js'),'rta'),
  water:withExtra(()=>import('../data/offices/water.js'),'water'),directorate:()=>import('../data/offices/directorate.js'),
  gas:()=>import('../data/offices/gas.js'),civil:()=>import('../data/offices/civil.js'),
  tax:()=>import('../data/offices/tax.js'),health_teaching:()=>import('../data/offices/health_teaching.js'),
  labour_training:()=>import('../data/offices/labour_training.js'),moss:()=>import('../data/offices/moss.js'),
  police:()=>import('../data/offices/police.js'),school:()=>import('../data/offices/school.js'),
  passport:()=>import('../data/offices/passport.js'),traffic:withExtra(()=>import('../data/offices/traffic.js'),'traffic'),government:()=>import('../data/offices/government.js'),
  ambulance:()=>import('../data/offices/ambulance.js'),post:()=>import('../data/offices/post.js'),
  labour_abroad:()=>import('../data/offices/labour_abroad.js'),
  // المحاكم قسم كامل جاي من ملف المصادر الرسمية، مالوش ملف قسم قديم.
  courts:()=>import('../data/offices/officialPlacesExtra.js').then(m=>({ROWS:m.ROWS.filter(r=>r.cat==='courts')}))
}

function Row({r,lang}){
  const [warn,setWarn]=useState(false)
  const point=rowPoint(r)
  const pub=PUBLISHED_ADDRESSES[r.id]
  const address=r.address||publishedAddressText(pub)
  return <li data-testid="office-all-row" className="rounded-xl border border-slate-200/80 p-2.5 dark:border-night-line">
    <b className="block break-words text-[13px]">{officeDisplayName(r,lang)}</b>
    {(r.governorate||r.group)&&<p className="mt-0.5 text-slate-500 dark:text-slate-400">{r.governorate||r.group}</p>}
    {address&&<p className="mt-1 break-words">{address}</p>}
    {hasPublishedAddress(pub)&&!r.address&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{trEn('العنوان من:',lang)} <a href={pub.src} target="_blank" rel="noopener noreferrer" className="underline">{trEn('كتيب وزارة العدل',lang)}</a> <bdi className="rf-num">· {trEn('ص',lang)} {pub.page}</bdi></p>}
    {point&&<div className="mt-1 space-y-1">
      <PlaceLocationQuality place={{...r,lat:point.lat,lng:point.lng,coord_quality:point.q,category:point.c}} lang={lang} showHint={false} testId="office-all-quality"/>
      {point.c==='community'&&!warn
        ?<button type="button" data-testid="office-all-route-unofficial" onClick={()=>setWarn(true)} className="text-xs font-bold underline">{trEn('ابدأ المسار',lang)}</button>
        :point.c==='community'
        ?<span data-testid="office-all-route-warning" role="alert" className="block rounded-xl border border-amber-300 bg-amber-50 p-2 leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">{trEn('النقطة دي غير رسمية، من بيانات المستخدمين. راجع العنوان قبل ما تتحرك.',lang)} <a data-testid="office-all-map" href={`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`} target="_blank" rel="noopener noreferrer" className="font-bold underline">{trEn('فهمت، افتح الاتجاهات',lang)}</a> <button type="button" onClick={()=>setWarn(false)} className="font-bold underline">{trEn('إلغاء',lang)}</button></span>
        :<a data-testid="office-all-map" href={`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold underline">{trEn('ابدأ المسار',lang)}</a>}
    </div>}
  </li>
}

export default function OfficesDirectoryAll({lang='ar'}){
  const sections=useMemo(()=>{
    const out=[]
    for(const o of ORDER){const n=OFFICE_COUNTS[o.cat];if(n)out.push({cat:o.cat,label:o.label,count:n})}
    const listed=new Set(ORDER.map(o=>o.cat))
    const rest=Object.entries(OFFICE_COUNTS).filter(([c,n])=>n&&!listed.has(c)).map(([cat,count])=>({cat,label:EXTRA_LABEL[cat]||cat,count})).sort((a,b)=>b.count-a.count)
    return [...out,...rest]
  },[])
  const [open,setOpen]=useState('')
  const [rows,setRows]=useState({})
  const [shown,setShown]=useState({})
  const load=cat=>{
    if(rows[cat]||!LOADERS[cat])return
    LOADERS[cat]().then(m=>setRows(v=>({...v,[cat]:m.ROWS.map(row=>latinDigitsDeep({...row,governorate:governorateOf(row)}))}))).catch(()=>setRows(v=>({...v,[cat]:[]})))
  }
  const toggle=(cat,isOpen)=>{if(isOpen){setOpen(cat);setShown(v=>v[cat]?v:{...v,[cat]:PAGE});load(cat)}else if(open===cat)setOpen('')}
  return <details data-testid="offices-all" className="rounded-2xl border border-line bg-white px-3 py-2 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer select-none font-extrabold text-nile dark:text-white">{trEn('دليل المكاتب',lang)} <bdi className="rf-num">· {OFFICE_TOTAL}</bdi></summary>
    <div className="mt-1 flex justify-end"><SourcesLink lang={lang} className="text-xs" /></div>
    <div className="mt-2 space-y-1.5">
      {sections.map(s=>{
        const list=rows[s.cat]
        const withPoint=list?list.filter(r=>rowPoint(r)).length:null
        return <details key={s.cat} data-testid={`office-section-${s.cat}`} open={open===s.cat} onToggle={e=>toggle(s.cat,e.currentTarget.open)} className="rounded-xl border border-slate-200/80 px-2.5 py-2 dark:border-night-line">
          <summary className="flex cursor-pointer items-center justify-between gap-2 font-bold text-nile dark:text-white"><span>{trEn(s.label,lang)}</span><bdi className="rf-num text-slate-500">{s.count}</bdi></summary>
          {open===s.cat&&<div className="mt-2">
            {!list&&<p className="text-slate-500">{trEn('بيتحمّل…',lang)}</p>}
            {list&&!list.length&&<p role="status" data-testid="office-section-empty" className="rounded-xl bg-slate-100 px-2.5 py-2 leading-6 text-slate-700 dark:bg-white/10 dark:text-slate-200">{trEn('مفيش مكاتب منشورة في القسم ده لسه.',lang)}</p>}
            {list&&!!list.length&&<p data-testid="office-section-note" className="rounded-xl bg-slate-100 px-2.5 py-2 leading-6 text-slate-700 dark:bg-white/10 dark:text-slate-200">{withPoint
              ? trEn('الصفوف اللي عليها شارة ليها موقع منشور. الباقي الاسم والعنوان هو اللي تعتمد عليه.',lang)
              : trEn('مكاتب القسم ده بلا موقع على الخريطة، الاسم والعنوان هو اللي تعتمد عليه.',lang)}</p>}
            {list&&<ul className="mt-2 space-y-2">{list.slice(0,shown[s.cat]||PAGE).map(r=><Row key={r.id} r={r} lang={lang}/>)}</ul>}
            {list&&list.length>(shown[s.cat]||PAGE)&&<button type="button" onClick={()=>setShown(v=>({...v,[s.cat]:(v[s.cat]||PAGE)+PAGE}))} className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 py-2 font-bold text-brand dark:border-night-line">{trEn('اعرض المزيد',lang)}</button>}
          </div>}
        </details>
      })}
    </div>
  </details>
}
