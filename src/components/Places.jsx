import {createPortal} from 'react-dom'
import {usePublishedConfig} from '../utils/publishedConfig'
import {uiTextMap} from '../utils/uiText'
import {normalizeAppContent} from '../utils/appContent'
import {mergePlaceOverrides} from '../utils/placeContent'
import {useEffect,useState,useMemo} from 'react'
import {PLACES_BY_SERVICE} from '../data/places'
import {getCurrentCoords} from '../utils/location'
import {getPlaceStatus,placeGovernorate} from '../utils/placeStatus'
import {placeHoursPublished,placeHoursText,placeHoursDetailText} from '../utils/placeHours'
import {haptic} from '../utils/haptics'
import {placeMapUrl,placePinVerified,nearestPlace,officesToggleLabel} from '../utils/placeDiscovery'
import {isValidHttpsUrl} from '../utils/dataValidation'
import {placePhoneIsSourced} from '../utils/placesSchema'
import {telHref} from '../utils/telHref'
import CatalogEvidence from './ui/CatalogEvidence'
import {MapPin,Phone,ExternalLink,X} from 'lucide-react'
import {arDate} from '../utils/dateFormat.js'
import {trEn} from '../utils/i18nContent'
export default function Places({id,lang='ar'}){
  const content=usePublishedConfig('appContent',normalizeAppContent)
  const tx=uiTextMap(content)
  const list=useMemo(()=>mergePlaceOverrides(PLACES_BY_SERVICE[id]||[],content.items,id),[id,content.items])
  const [nearestValue,setNearest]=useState(null)
  const nearest=nearestValue?nearestPlace(list,nearestValue.lat,nearestValue.lng):null
  const [locBusy,setLocBusy]=useState(false)
  const [locErr,setLocErr]=useState('')
  const [showAll,setShowAll]=useState(false)
  // «الكل» is not a chip label. The state starts on it and the filter below compares against it,
  // so a dashboard edit would leave the comparison looking for a string nothing can produce.
  // A sentinel value stays in code; the governorate chips themselves come from the data.
  const [gov,setGov]=useState('الكل')
  const [eveOnly,setEveOnly]=useState(false)
  const [favOnly,setFavOnly]=useState(false)
  const [favPlaces,setFavPlaces]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_fav_places')||'[]')}catch{return []}})
  const [sheetValue,setSheet]=useState(null)
  const sheet=sheetValue?list.find(row=>row.id===sheetValue.id)||null:null
  useEffect(()=>{if(sheetValue&&!list.some(row=>row.id===sheetValue.id))setSheet(null)},[list,sheetValue])
  const favoriteKey=place=>'place:'+place.id
  const placeIsFavorite=place=>favPlaces.includes(favoriteKey(place))||favPlaces.includes(place.name)||!!place.originalPlaceName&&favPlaces.includes(place.originalPlaceName)
  const toggleFavPlace=(e,place)=>{e?.stopPropagation?.();const next=placeIsFavorite(place)?favPlaces.filter(x=>x!==favoriteKey(place)&&x!==place.name&&x!==place.originalPlaceName):[...favPlaces,favoriteKey(place)];setFavPlaces(next);try{localStorage.setItem('rfq_fav_places',JSON.stringify(next))}catch{}}

  useEffect(()=>{
    setFavPlaces(previous=>{const next=[...new Set(previous.map(value=>{const place=list.find(p=>p.id&&(value===p.name||value===p.originalPlaceName));return place?'place:'+place.id:value}))];if(JSON.stringify(next)===JSON.stringify(previous))return previous;try{localStorage.setItem('rfq_fav_places',JSON.stringify(next))}catch{}return next})
  },[list])

  useEffect(()=>{
    if(!sheet)return
    try{window.history.pushState({rfqSheet:true},'')}catch{}
    const onPop=()=>setSheet(null)
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[sheetValue])

  if(!list?.length)return null
  const locate=async()=>{
    haptic(10);setLocBusy(true);setLocErr('')
    const res=await getCurrentCoords()
    if(!res.ok){setLocErr(res.error);setLocBusy(false);return}
    const best=nearestPlace(list,res.lat,res.lng)
    if(!best){setLocErr(tx('places-locate-error'));setLocBusy(false);return}
    setNearest({lat:res.lat,lng:res.lng});setLocBusy(false)
  }

  const textEvidence=record=><>{record?.placeServiceSource&&<p data-testid="place-service-source" className="text-xs leading-5 text-amber-800 dark:text-amber-200">{trEn('ربط المكتب بالخدمة تعديل إداري غير مؤكد رسميًا', lang)} · <bdi dir="auto">{arDate(record.placeServiceSource.date)}</bdi> · <a href={record.placeServiceSource.url} target="_blank" rel="noreferrer" className="underline">{trEn('مصدر ربط الخدمة', lang)}</a></p>}{record?.placeTextSource&&<p data-testid="place-text-source" className="text-xs leading-5 text-amber-800 dark:text-amber-200">{trEn('تعديل إداري بمصدر للحقول:', lang)} {record.placeTextSource.fields.map(key=>trEn({name:'الاسم',lat:'خط العرض التقريبي',lng:'خط الطول التقريبي',address:'العنوان',hours:'المواعيد',phone:'الهاتف',url:'الموقع'}[key], lang)).join('، ')} · <bdi dir="auto">{arDate(record.placeTextSource.date)}</bdi> · <a href={record.placeTextSource.url} target="_blank" rel="noreferrer" className="underline">{trEn('مصدر التعديل', lang)}</a>. {trEn('مش تأكيد رسمي أو توثيق للإحداثيات.', lang)}</p>}</>
  const govs=['الكل',...Array.from(new Set(list.map(p=>placeGovernorate(p))))]
  const filteredList=list.filter(p=>{
    if(gov!=='الكل'&&placeGovernorate(p)!==gov)return false
    if(eveOnly&&!getPlaceStatus(p.hours).isEvening)return false
    if(favOnly&&!placeIsFavorite(p))return false
    return true
  })

  const favScope=list.filter(p=>(gov==='الكل'||placeGovernorate(p)===gov)&&(!eveOnly||getPlaceStatus(p.hours).isEvening))
  const favCount=favScope.filter(placeIsFavorite).length
  return <div className="space-y-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button onClick={locate} disabled={locBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white active:scale-[0.98] transition-transform">
        <MapPin size={14}/>{locBusy?tx('places-locating'):tx('places-nearest-button')}
      </button>
    </div>
    {locErr&&<div role="status" className="rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><p>{locErr}</p><button type="button" onClick={locate} className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-3 text-xs font-bold text-white">{trEn('حاول تاني', lang)}</button></div>}
    {nearest&&<div className="flex flex-col items-stretch gap-2 rounded-xl border border-emerald/40 sm:flex-row sm:items-center sm:justify-between bg-emerald/10 p-2.5 text-xs">
      <div><p className="font-bold">{nearest.p.name} ({nearest.km.toFixed(1)} كم خط مستقيم تقريبًا)</p><p className="text-slate-600 dark:text-slate-300">{placeHoursText(nearest.p)} · <span className="text-amber-700 dark:text-amber-200">{trEn(placeHoursPublished(nearest.p)?'دبوس المكتب ومواعيده محتاجين تأكيد، مش تقدير لوقت القيادة':'دبوس المكتب محتاج تأكيد، مش تقدير لوقت القيادة', lang)}</span></p>{textEvidence(nearest.p)}</div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-2 font-bold text-white" href={placeMapUrl(nearest.p)} target="_blank" rel="noreferrer"><MapPin size={13}/>{placePinVerified(nearest.p)?tx('places-route'):tx('places-search-map')}</a>
    </div>}
    {list.length>1&&<button onClick={()=>{haptic(6);setShowAll(v=>!v)}} className="text-xs font-bold text-brand underline dark:text-mint">{showAll?tx('places-hide-branches'):officesToggleLabel(filteredList.length,list.length)}</button>}
    {!!list.length&&<div className="space-y-2">
      {/* A chip filters the rows, so pressing one opens them. While the list was collapsed a press changed the
          filter and nothing on screen, which reads as a chip that did nothing. */}
      {list.length>1&&<div className="flex flex-wrap gap-1.5">
        {govs.map(g=><button key={g} onClick={()=>{haptic(6);setGov(g);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(gov===g?'bg-nile text-white dark:bg-brand':'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{g}</button>)}
        <button onClick={()=>{haptic(6);setEveOnly(v=>!v);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(eveOnly?'bg-amber-600 text-white':'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300')}>{tx('places-evening-filter')}</button>
        <button onClick={()=>{haptic(6);setFavOnly(v=>!v);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(favOnly?'bg-brand text-white':'bg-mint-wash text-brand dark:bg-night-2 dark:text-mint')}>{trEn('⭐ المفضلة', lang)} ({favCount})</button>
      </div>}
      <div className="space-y-1.5">
        {(showAll?filteredList:filteredList.slice(0,1)).map((p,i)=>{
          const st=getPlaceStatus(p.hours)
          const hasHours=placeHoursPublished(p)
          return <div key={i} onClick={()=>{haptic(8);setSheet(p)}} className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-softgray bg-white p-2.5 transition-all active:scale-[0.99] dark:border-night-line dark:bg-night-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-bold">{p.name}</p>
                {st.isEvening&&<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{tx('places-evening-badge')}</span>}
              </div>
              {hasHours&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"><span className="block truncate">{placeHoursText(p)}</span><span className="mt-0.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{trEn('مواعيد منشورة، مش متأكدين منها', lang)}</span></p>}
            </div>
            <span className="mt-0.5 shrink-0 self-start rounded-xl bg-paper px-2.5 py-1.5 text-xs font-bold text-nile dark:bg-night dark:text-mint">{tx('places-details')}</span>
          </div>
        })}
        {!filteredList.length&&<p className="text-xs text-slate-500 py-2">{tx('places-no-match')}</p>}
      </div>
    </div>}
    {/* The caveat belongs to the distance above it. With no location there is no distance, so the sentence used to
        sit alone under a list that showed none and read as a leftover. */}
    {nearest&&<p className="text-xs text-slate-500 dark:text-slate-400">{trEn('المسافة خط مستقيم تقريبي، اتصل بالمكتب قبل ما تتحرك.', lang)}</p>}

    {sheet&&createPortal(<div onClick={()=>setSheet(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div onClick={e=>e.stopPropagation()} className="rf-sheet-panel max-h-[90dvh] overflow-y-auto w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3">
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600 sm:hidden"/>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{placeGovernorate(sheet)}</span>
            <h4 className="mt-1.5 text-sm font-extrabold text-nile dark:text-white">{sheet.name}</h4>
          </div>
          <button onClick={()=>setSheet(null)} className="rounded-xl bg-slate-100 p-1.5 dark:bg-slate-700" aria-label={tx('places-close')}><X size={16}/></button>
        </div>
        {sheet.address&&<p className="text-xs">{trEn('العنوان:', lang)} {sheet.address}</p>}
        <p className="text-xs text-slate-600 dark:text-slate-300">{placeHoursDetailText(sheet)}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
          <div><CatalogEvidence record={sheet}/>{textEvidence(sheet)}</div>
          <button type="button" onClick={e=>toggleFavPlace(e,sheet)} className="font-extrabold text-amber-600 dark:text-brass">{placeIsFavorite(sheet)?tx('places-fav-on'):tx('places-fav-off')}</button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {telHref(sheet.phone)&&<a href={telHref(sheet.phone)} className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-paper border border-softgray px-4 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line" dir="ltr"><Phone size={14}/>{sheet.phone}</a>}
          <a href={placeMapUrl(sheet)} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 py-2.5 text-xs font-bold text-white"><MapPin size={14}/>{placePinVerified(sheet)?tx('places-route'):tx('places-search-name')}</a>
          {isValidHttpsUrl(sheet.url)&&<a href={sheet.url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1 rounded-2xl bg-paper border border-softgray px-3 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line"><ExternalLink size={14}/>{tx('places-website')}</a>}
          {telHref(sheet.phone)&&!placePhoneIsSourced(sheet)&&<p data-testid="place-phone-unconfirmed" className="w-full text-xs leading-5 text-amber-800 dark:text-amber-200">{trEn('الرقم غير مؤكد، اتصل وتأكد', lang)}</p>}
        </div>
        <p data-testid="place-coordinate-note" className="text-xs leading-5 text-amber-800 dark:text-amber-200">{sheet.coordinateNote?sheet.coordinateNote+' · ':''}{trEn(placePinVerified(sheet)?'دبوس الإحداثيات له مصدر وتاريخ مستقلان. باقي الحقول مش مؤكدة تلقائيًا.':'الإحداثيات تقريبية وغير مؤكدة. البحث بالاسم والعنوان، مش توجيه مباشر للدبوس.', lang)}</p>
      </div>
    </div>,document.body)}
  </div>
}
