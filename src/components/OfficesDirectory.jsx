import {useEffect,useRef,useState,useMemo} from 'react'
import {isValidHttpsUrl} from '../utils/dataValidation'
import {arDate} from '../utils/dateFormat.js'
import {OFFICE_CATS_BY_SERVICE,HIDDEN_OFFICE_CATS} from '../utils/officeCats'
import {usePublishedConfig} from '../utils/publishedConfig'
import {normalizeAppContent} from '../utils/appContent'
import {uiTextMap} from '../utils/uiText'
import {trEn, officeDisplayName} from '../utils/i18nContent'
import { fixHamza } from '../utils/arabicHamza'
import {collection,doc,getDocFromServer,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
import {OFFICE_PAGE_LIMIT,OFFICE_SOURCE_TIMEOUT_MS,mergeOfficeRows,officeSliceFilters,officeSliceText} from '../utils/officeCatalogSource'
import {officeRowVisible} from '../utils/officeCorrections'
import {publishedPoint} from '../utils/coordQuality'
import {PUBLISHED_ADDRESSES} from '../data/publishedAddresses'
import {withPublishedAddress} from '../utils/publishedAddress'
import PlaceLocationQuality from './PlaceLocationQuality'
import {latinDigitsDeep} from '../utils/digits.js'

const CAT_LABEL={civil:'الأحوال المدنية',traffic:'المرور',tax:'الضرائب',courts:'المحاكم'}
const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
// The rows carry a read day as yyyy-mm-dd. A bare year is not a day, so it prints nothing; a real day prints in words.

// A read that takes longer than this is a failed read for the screen, not a spinner that never ends.
function withTimeout(read, ms = OFFICE_SOURCE_TIMEOUT_MS) {
  let timer
  return Promise.race([
    Promise.resolve().then(read),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('office-source-timeout')), ms) })
  ]).finally(() => clearTimeout(timer))
}

export default function OfficesDirectory({id,lang='ar'}){
  const cat0=OFFICE_CATS_BY_SERVICE[id],cat=HIDDEN_OFFICE_CATS.includes(cat0)?undefined:cat0
  const tx=uiTextMap(usePublishedConfig('appContent',normalizeAppContent))
  const [rows,setRows]=useState([])
  const [state,setState]=useState('idle')
  const [bundle,setBundle]=useState(false)
  const [more,setMore]=useState(false)
  const [serverCount,setServerCount]=useState(null)
  const [group,setGroup]=useState('')
  const [q,setQ]=useState('')
  const [showAll,setShowAll]=useState(false)
  const [warnRoute,setWarnRoute]=useState('')
  const cursor=useRef(null),epoch=useRef(0),lock=useRef(false)
  // The bundled directory is the fallback, not the source: it loads only when the server read fails.
  // عنوان منشور على نطاق جهة بياخد أولوية على العنوان الفاضي، ومصدره بيفضل معاه
  const loadBundle=()=>import('../data/officesDirectory').then(m=>m.OFFICES_DIRECTORY.map(r=>latinDigitsDeep(withPublishedAddress(r,PUBLISHED_ADDRESSES[r.id])))).catch(()=>[])
  // A fresh read replaces whatever is running: the select that changes the governorate hands over its own value, and a
  // read still in flight is invalidated by the epoch below rather than left to finish and paint the old governorate.
  const loadSlice=async(append=false,nextGroup)=>{
    if(!cat||(append&&(lock.current||!cursor.current)))return
    lock.current=true
    const request=++epoch.current
    const after=append?cursor.current:null
    const wantedGroup=nextGroup===undefined?group:nextGroup
    if(!append){setState('loading');setRows([]);setBundle(false);setMore(false);cursor.current=null}
    try{
      const filters=officeSliceFilters({cat,governorate:wantedGroup})
      const snap=await withTimeout(()=>getDocsFromServer(query(collection(db,'officesDirectory'),...filters.map(f=>where(f.field,'==',f.value)),orderBy('name'),limit(OFFICE_PAGE_LIMIT+1),...(after?[startAfter(after)]:[]))))
      if(request!==epoch.current)return
      // A row deleted from the dashboard is a document marked `deleted`, kept so the next catalog sync does not put it
      // back. The reader is where that rule is applied, for the server page and the bundled fallback alike.
      // The cursor follows the documents read, not the rows left after the hidden ones are dropped: a page holding a
      // deleted row used to step the cursor back one document, and a page that was hidden entirely left it undefined so
      // «حمّل دفعة تانية» did nothing.
      const docs=snap.docs.slice(0,OFFICE_PAGE_LIMIT)
      const page=docs.map(d=>latinDigitsDeep({...d.data(),id:d.id})).filter(officeRowVisible)
      // A successful read that returns nothing means the server holds no offices yet, which is not a failure. The
      // screen shows the bundled directory and says that is what it is showing, instead of claiming a read failed.
      if(!docs.length&&!append){
        const all=await loadBundle()
        if(request!==epoch.current)return
        setRows((all||[]).filter(r=>r.cat===cat&&!r.hidden&&officeRowVisible(r)))
        setBundle(true);setState('empty');setMore(false);cursor.current=null
        return
      }
      cursor.current=docs.length?docs[docs.length-1]:null
      setRows(old=>mergeOfficeRows(append?old:[],page))
      setMore(snap.docs.length>OFFICE_PAGE_LIMIT)
      setState('ready')
      if(!append)setServerCount(null)
      if(!append)getDocFromServer(doc(db,'officesDirectory','count')).then(d=>{const c=d.exists()?Number(d.data()?.count):NaN;if(Number.isFinite(c))setServerCount(c)}).catch(()=>{})
    }catch{
      if(request!==epoch.current)return
      // A failed server read is stated, and the bundled directory fills the screen so the section is still usable.
      const all=await loadBundle()
      if(request!==epoch.current)return
      setRows((all||[]).filter(r=>r.cat===cat&&!r.hidden&&officeRowVisible(r)))
      setBundle(true);setState('failed');setMore(false);cursor.current=null
    }finally{
      if(request===epoch.current)lock.current=false
    }
  }
  const load=e=>{if(!e.target.open)return;if(state==='idle'||state==='failed')loadSlice(false)}
  const mine=useMemo(()=>rows.filter(r=>r.cat===cat&&!r.hidden),[rows,cat])
  // A row may carry no group at all: the health and electricity office lists are kept for a future fill, and their
  // rows have no governorate or region. A missing group prints nothing rather than a dash or a placeholder word.
  const govOf=r=>r.governorate||r.group
  const groupOptions=useMemo(()=>[...new Set(mine.map(govOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')),[mine])
  const shown=useMemo(()=>{const t=q.trim();return mine.filter(r=>(!group||govOf(r)===group)&&(!t||(r.name+' '+r.address).includes(t)))},[mine,group,q])
  const hasAnyPoint=useMemo(()=>shown.some(r=>!!publishedPoint(r.id)),[shown])
  useEffect(()=>{setShowAll(false)},[group,cat])
  if(!cat)return null
  return <details data-testid="offices-directory" onToggle={load} className="rounded-2xl border border-slate-200/80 bg-white p-3 text-xs dark:border-night-line dark:bg-night-2">
    <summary className="cursor-pointer font-extrabold text-nile dark:text-white">{trEn(CAT_LABEL[cat], lang)} · {trEn('باقي المحافظات (قائمة بدون خريطة)', lang)}</summary>
    {state==='failed'&&<p role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-amber-800 dark:text-amber-200">
      <span>{tx('offices-load-error')}</span>
      {/* Closing and reopening the panel retried, which nobody would guess: the sentence now carries the action it means. */}
      <button type="button" onClick={() => loadSlice(false)} className="min-h-9 rounded-lg border border-amber-300 px-2 font-bold dark:border-amber-800">{trEn('جرّب تاني', lang)}</button>
    </p>}
    {state==='loading'&&<p role="status" className="mt-2 text-slate-500">{tx('offices-loading')}</p>}
    {(state==='ready'||state==='failed')&&<div className="mt-2 space-y-2">
      <p className="leading-6 text-slate-500 dark:text-slate-400">{trEn('مكاتب مؤكدة من مصدر رسمي أو من مصدرين. مفيش لها موقع على الخريطة، وبعضها من غير مواعيد أو تليفون. راجع المكتب قبل ما تروح.', lang)}</p>
      <p data-testid="offices-no-coordinates" className="rounded-xl bg-slate-100 px-2.5 py-2 text-xs leading-6 text-slate-700 dark:bg-white/10 dark:text-slate-200">{trEn(hasAnyPoint?'بعض المكاتب في القايمة دي ليها نقطة منشورة (غير رسمية) والتاني لأ. النقطة اللي مالهاش مصدر رسمي متاخدش كدبوس مؤكد، والعنوان هو اللي تعتمد عليه.':'مفيش إحداثيات لأي مكتب في القايمة دي: مفيش دبوس ولا اتجاهات، والاسم والعنوان هما اللي تعتمد عليهم. لو محتاج أقرب مكتب بموقع، استخدم «أقرب مكتب ليا».', lang)}</p>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label={cat==='tax'?tx('offices-region-label'):tx('offices-governorate-label')} value={group} onChange={e=>{const next=e.target.value;setGroup(next);loadSlice(false,next)}} className="min-h-11 rounded-xl border border-slate-300 bg-white px-2 dark:border-night-line dark:bg-night"><option value="">{cat==='tax'?tx('offices-all-regions'):tx('offices-all-governorates')}</option>{groupOptions.map(g=><option key={g} value={g}>{g}</option>)}</select>
        <input aria-label={tx('offices-search-label')} placeholder={tx('offices-search-placeholder')} value={q} onChange={e=>setQ(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-2 dark:border-night-line dark:bg-night"/>
      </div>
      <p role="status" className="text-slate-500 dark:text-slate-400">{officeSliceText({state,loaded:mine.length,total:serverCount,searching:!!q.trim(),more,bundle})}</p>
      <p className="text-slate-500 dark:text-slate-400"><bdi className="rf-num">{shown.length}</bdi> {trEn('من', lang)} <bdi className="rf-num">{mine.length}</bdi></p>
      <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
        {(showAll?shown:shown.slice(0,60)).map(r=>{const links=(r.sources||[]).filter(s=>s.linkShown!==false&&isValidHttpsUrl(s.url)).slice(0,2);const point=publishedPoint(r.id);const mapUrl=point?`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`:null;return <li key={r.id} className="rounded-xl border border-slate-200/80 p-2.5 dark:border-night-line">
          <div className="flex items-start justify-between gap-2"><b className="min-w-0 break-words text-[13px]">{lang==='en'?officeDisplayName(r,lang):fixHamza(r.name)}</b><span className={'shrink-0 rounded-full px-2 py-0.5 text-xs font-bold '+(r.official?'bg-brand/15 text-brand':'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300')}>{r.official?trEn('مصدر رسمي', lang):trEn('أكتر من مصدر', lang)}</span></div>
          {(r.governorate||r.group)&&<p className="mt-0.5 text-slate-500 dark:text-slate-400">{r.governorate||r.group}</p>}
          {r.address&&<p className="mt-1 break-words">{r.address}</p>}
          {r.publishedAddress&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{trEn('العنوان من:', lang)} <a href={r.publishedAddress.src} target="_blank" rel="noopener noreferrer" className="underline">{trEn('كتيب وزارة العدل — الشهر العقاري والتوثيق', lang)}</a> <bdi className="rf-num">· {trEn('ص', lang)} {r.publishedAddress.page}</bdi></p>}
          {r.hours&&<p className="mt-1">{trEn('المواعيد:', lang)} {r.hours}</p>}
          {r.phone&&<p className="mt-1">{trEn('تليفون:', lang)} <bdi dir="ltr">{r.phone}</bdi></p>}
          {point
            ?<div className="mt-1 space-y-1">
              <PlaceLocationQuality place={{...r,lat:point.lat,lng:point.lng,coord_quality:point.q,category:point.c}} lang={lang} testId="office-row-quality"/>
              <p className="flex flex-wrap gap-x-3 text-xs">{point.c==='community'&&warnRoute!==r.id
                ?<button type="button" data-testid="office-route-unofficial" onClick={()=>setWarnRoute(r.id)} className="font-bold underline">{trEn('ابدأ المسار', lang)}</button>
                :point.c!=='community'&&<a data-testid="office-map-link" href={mapUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">{trEn('ابدأ المسار', lang)}</a>}<a data-testid="office-point-source" href={point.src} target="_blank" rel="noopener noreferrer" className="underline">{trEn('مصدر النقطة', lang)}{hostOf(point.src)?` · ${hostOf(point.src)}`:''}</a></p>
              {point.c==='community'&&warnRoute===r.id&&<div data-testid="office-route-warning" role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-2 leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"><p className="font-extrabold">{trEn('النقطة دي غير رسمية، من بيانات المستخدمين.', lang)}</p><p>{trEn('راجع العنوان قبل ما تتحرك، وافتح الاتجاهات بس لو انت موافق.', lang)}</p><p className="flex gap-3"><a data-testid="office-route-confirm" href={mapUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">{trEn('فهمت، افتح الاتجاهات', lang)}</a><button type="button" onClick={()=>setWarnRoute('')} className="font-bold underline">{trEn('إلغاء', lang)}</button></p></div>}
            </div>
            :<p data-testid="office-no-map" className="mt-1 text-xs text-slate-500 dark:text-slate-400">{trEn('مفيش موقع على الخريطة للمكتب ده — الاسم والعنوان فوق هما اللي تعتمد عليهم.', lang)}</p>}
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs">{links.map((s,i)=><a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{trEn('المصدر', lang)} {i+1}{hostOf(s.url)?` · ${hostOf(s.url)}`:''}{arDate(s.checkedAt)?` (${arDate(s.checkedAt)})`:''}</a>)}</p>{!links.length&&<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{trEn('مفيش رابط مصدر للمكتب ده. اتأكد قبل ما تروح.', lang)}</p>}
        </li>})}
      </ul>
      {shown.length>60&&<button type="button" onClick={()=>setShowAll(v=>!v)} className="min-h-11 w-full rounded-xl border border-slate-300 py-2 font-bold text-brand dark:border-night-line">{showAll?trEn('اعرض أول 60 بس', lang):`${trEn('عرض باقي النتائج', lang)} (${shown.length-60})`}</button>}
      {more&&<button type="button" onClick={()=>loadSlice(true)} className="min-h-11 w-full rounded-xl border border-slate-300 py-2 font-bold text-brand dark:border-night-line">{trEn('حمّل دفعة تانية من الشريحة', lang)}</button>}
      {!shown.length&&<p className="text-slate-500">{tx('offices-no-results')}</p>}
    </div>}
  </details>
}
