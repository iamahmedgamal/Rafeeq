import { englishUiText } from '../utils/englishUiText.js'
import {createPortal} from 'react-dom'
import {usePublishedConfig} from '../utils/publishedConfig'
import {uiTextMap} from '../utils/uiText'
import {normalizeAppContent} from '../utils/appContent'
import {mergePlaceOverrides} from '../utils/placeContent'
import {useEffect,useRef,useState,useMemo} from 'react'
import {PLACES_BY_SERVICE} from '../data/places'
import {getCurrentCoords} from '../utils/location'
import {getPlaceStatus,placeGovernorate} from '../utils/placeStatus'
import {placeHoursPublished,placeHoursText,placeHoursDetailText} from '../utils/placeHours'
import {haptic} from '../utils/haptics'
import {placeMapUrl,placePinVerified,placePinSourceLabel,placePinHasSource,nearestPlace,officesToggleLabel} from '../utils/placeDiscovery'
import {isValidHttpsUrl} from '../utils/dataValidation'
import {placePhoneIsSourced} from '../utils/placesSchema'
import {telHref} from '../utils/telHref'
import CatalogEvidence from './ui/CatalogEvidence'
import PlaceLocationQuality from './PlaceLocationQuality'
import {resolveLocationDisplay,locationFootnote} from '../utils/coordQuality'
import { fixHamza } from '../utils/arabicHamza'
import {MapPin,Phone,ExternalLink,X} from 'lucide-react'
import {arDate} from '../utils/dateFormat.js'
import {trEn} from '../utils/i18nContent'
export default function Places({id,lang='ar',autoLocate=0}){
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
  const [favPlaces,setFavPlaces]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_fav_places')||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch{return []}})
  const [sheetValue,setSheet]=useState(null)
  // مسار المكان غير الرسمي: تحذير قبل فتح الاتجاهات، مرة واحدة لكل مكان (مش كل ضغطة).
  const [warnRoute,setWarnRoute]=useState(null)
  const routeWarnSeen=id=>{try{return (JSON.parse(localStorage.getItem('rfq_route_warn_ok')||'[]')||[]).includes(id)}catch{return false}}
  const markRouteWarnSeen=id=>{try{const v=new Set(JSON.parse(localStorage.getItem('rfq_route_warn_ok')||'[]')||[]);v.add(id);localStorage.setItem('rfq_route_warn_ok',JSON.stringify([...v]))}catch{}}
  const sheet=sheetValue?list.find(row=>row.id===sheetValue.id)||null:null
  useEffect(()=>{if(sheetValue&&!list.some(row=>row.id===sheetValue.id))setSheet(null)},[list,sheetValue])
  const favoriteKey=place=>'place:'+place.id
  const placeIsFavorite=place=>favPlaces.includes(favoriteKey(place))||favPlaces.includes(place.name)||!!place.originalPlaceName&&favPlaces.includes(place.originalPlaceName)
  const toggleFavPlace=(e,place)=>{e?.stopPropagation?.();const next=placeIsFavorite(place)?favPlaces.filter(x=>x!==favoriteKey(place)&&x!==place.name&&x!==place.originalPlaceName):[...favPlaces,favoriteKey(place)];setFavPlaces(next);try{localStorage.setItem('rfq_fav_places',JSON.stringify(next))}catch{}}

  useEffect(()=>{
    setFavPlaces(previous=>{const next=[...new Set(previous.map(value=>{const place=list.find(p=>p.id&&(value===p.name||value===p.originalPlaceName));return place?'place:'+place.id:value}))];if(JSON.stringify(next)===JSON.stringify(previous))return previous;try{localStorage.setItem('rfq_fav_places',JSON.stringify(next))}catch{}return next})
  },[list])

  // Opening a sheet adds one history entry so the phone's back gesture closes the sheet instead of leaving the screen.
  // Closing with the X or the overlay has to take that entry back, otherwise every sheet opened leaves an empty press
  // behind and the back button does nothing several times before it leaves the screen (22 Dec 2026).
  const sheetPushed=useRef(false)
  const closeSheet=()=>{if(sheetPushed.current){sheetPushed.current=false;try{window.history.back();return}catch{}}setSheet(null)}
  useEffect(()=>{
    if(!sheet)return
    try{window.history.pushState({rfqSheet:true},'');sheetPushed.current=true}catch{}
    const onPop=()=>{sheetPushed.current=false;setSheet(null)}
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[sheetValue])

  const locate=async()=>{
    haptic(10);setLocBusy(true);setLocErr('')
    const res=await getCurrentCoords()
    if(!res.ok){setLocErr(res.error);setLocBusy(false);return}
    const best=nearestPlace(list,res.lat,res.lng)
    if(!best){setLocErr(tx('places-locate-error'));setLocBusy(false);return}
    setNearest({lat:res.lat,lng:res.lng});setLocBusy(false)
  }
  // «أقرب مكتب ليا» on the service page opens this fold and asks for the nearest office straight away:
  // the person asked for the nearest one, not for a list to choose from.
  useEffect(()=>{if(autoLocate)locate()},[autoLocate])
  // The early return sits after every hook: an instance drawn once with an empty list and then with rows used to change
  // its hook count and die on «Rendered fewer hooks than expected».
  if(!list?.length)return null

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
      <div><p className="font-bold">{nearest.p.name} ({nearest.km.toFixed(1)}{" "}{englishUiText("كم خط مستقيم تقريبًا", lang)})</p><p className="text-slate-600 dark:text-slate-300">{placeHoursText(nearest.p)}</p></div>
      {resolveLocationDisplay(nearest.p).mapMode==='pin'&&placeMapUrl(nearest.p)&&<a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-2 font-bold text-white" href={placeMapUrl(nearest.p)} target="_blank" rel="noreferrer"><MapPin size={13}/>{tx('places-route')}</a>}
    </div>}
    {list.length>1&&<button onClick={()=>{haptic(6);setShowAll(v=>!v)}} className="text-xs font-bold text-brand underline dark:text-mint">{showAll?tx('places-hide-branches'):officesToggleLabel(filteredList.length,list.length)}</button>}
    {!!list.length&&<div className="space-y-2">
      {/* A chip filters the rows, so pressing one opens them. While the list was collapsed a press changed the
          filter and nothing on screen, which reads as a chip that did nothing. */}
      {list.length>1&&<div className="flex flex-wrap gap-1.5">
        {govs.map(g=><button key={g} onClick={()=>{haptic(6);setGov(g);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(gov===g?'bg-nile text-white dark:bg-brand':'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{g}</button>)}
        <button onClick={()=>{haptic(6);setEveOnly(v=>!v);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(eveOnly?'bg-nile text-white dark:bg-brand':'bg-slate-100 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{tx('places-evening-filter')}</button>
        <button onClick={()=>{haptic(6);setFavOnly(v=>!v);setShowAll(true)}} className={'inline-flex min-h-11 items-center rounded-full px-2.5 py-1 text-xs font-bold transition-colors '+(favOnly?'bg-brand text-white':'bg-mint-wash text-brand dark:bg-night-2 dark:text-mint')}>{trEn('المفضلة', lang)} ({favCount})</button>
      </div>}
      <div className="space-y-1.5">
        {(showAll?filteredList:filteredList.slice(0,1)).map((p)=>{
          const st=getPlaceStatus(p.hours)
          const hasHours=placeHoursPublished(p)
          return <div key={p.id} onClick={()=>{haptic(8);setSheet(p)}} className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-softgray bg-white p-2.5 transition-all active:scale-[0.99] dark:border-night-line dark:bg-night-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-bold">{fixHamza(p.name)}</p>
                {st.isEvening&&<span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-nile dark:bg-night dark:text-slate-200">{tx('places-evening-badge')}</span>}
              </div>
              <PlaceLocationQuality place={p} areaLabel={placeGovernorate(p)} lang={lang} showHint={false} testId="place-row-quality"/>
              {hasHours&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"><span className="block truncate">{placeHoursText(p)}</span></p>}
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

    {sheet&&createPortal(<div onClick={closeSheet} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div onClick={e=>e.stopPropagation()} className="rf-sheet-panel max-h-[90dvh] overflow-y-auto w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3">
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600 sm:hidden"/>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{placeGovernorate(sheet)}</span>
            <h4 className="mt-1.5 text-sm font-extrabold text-nile dark:text-white">{sheet.name}</h4>
          </div>
          <button onClick={closeSheet} className="rounded-xl bg-slate-100 p-1.5 dark:bg-slate-700" aria-label={tx('places-close')}><X size={16}/></button>
        </div>
        {sheet.address&&<p className="text-xs">{trEn('العنوان:', lang)} {sheet.address}</p>}
        <p className="text-xs text-slate-600 dark:text-slate-300">{placeHoursDetailText(sheet)}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
          <div><CatalogEvidence record={sheet} suppressUnknown={placePinHasSource(sheet)}/></div>
          <button type="button" onClick={e=>toggleFavPlace(e,sheet)} className="font-bold text-brand dark:text-mint">{placeIsFavorite(sheet)?tx('places-fav-on'):tx('places-fav-off')}</button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {/* Main, 10 Dec: one phone affordance per sheet. A verified pin keeps the plain number chip; an unverified one
              gets the labelled «اتصل بالمكتب» below, and that button carries the digits so nothing is lost. */}
          {telHref(sheet.phone)&&placePinVerified(sheet)&&<a href={telHref(sheet.phone)} className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-paper border border-softgray px-4 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line" dir="ltr"><Phone size={14}/>{sheet.phone}</a>}
          {resolveLocationDisplay(sheet).mapMode==='pin'&&placeMapUrl(sheet)&&(resolveLocationDisplay(sheet).badge.key==='unofficial'
            ?<button type="button" data-testid="place-route-unofficial" onClick={()=>{haptic(6);if(routeWarnSeen(sheet.id)){window.open(placeMapUrl(sheet),'_blank','noopener')}else setWarnRoute(sheet.id)}} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 py-2.5 text-xs font-bold text-white"><MapPin size={14}/>{tx('places-route')}</button>
            :<a href={placeMapUrl(sheet)} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 py-2.5 text-xs font-bold text-white"><MapPin size={14}/>{tx('places-route')}</a>)}
          {isValidHttpsUrl(sheet.url)&&<a href={sheet.url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1 rounded-2xl bg-paper border border-softgray px-3 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line"><ExternalLink size={14}/>{tx('places-website')}</a>}
          {telHref(sheet.phone)&&!placePhoneIsSourced(sheet)&&<p data-testid="place-phone-unconfirmed" className="w-full text-xs leading-5 text-amber-800 dark:text-amber-200">{trEn('الرقم مش من الجهة نفسها — اتصل وتأكد', lang)}</p>}
        </div>
        {warnRoute===sheet.id&&<div data-testid="unofficial-route-warning" role="alert" className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <p className="font-extrabold">{trEn('النقطة دي من بيانات المستخدمين، مش من جهة رسمية.', lang)}</p>
          <p>{trEn('المكان ممكن يكون متسجّل في مكان تاني أو مش موجود. راجع العنوان قبل ما تتحرك، وافتح الخريطة بس لو انت موافق.', lang)}</p>
          <div className="flex flex-wrap gap-2">
            <a data-testid="unofficial-route-confirm" href={placeMapUrl(sheet)} target="_blank" rel="noreferrer" onClick={()=>{haptic(8);markRouteWarnSeen(sheet.id);setWarnRoute(null)}} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-3 text-xs font-bold text-white">{trEn('فهمت، افتح الاتجاهات', lang)}</a>
            <button type="button" data-testid="unofficial-route-cancel" onClick={()=>{haptic(6);setWarnRoute(null)}} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-amber-400 px-3 text-xs font-bold">{trEn('إلغاء', lang)}</button>
          </div>
        </div>}
        <PlaceLocationQuality place={sheet} areaLabel={placeGovernorate(sheet)} lang={lang} testId="place-sheet-quality"/>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{locationFootnote(sheet,placeGovernorate(sheet),lang)}</p>
        {resolveLocationDisplay(sheet).mapMode==='pin'
          ?(placePinVerified(sheet)
            ?<div className="space-y-1.5">
              <p data-testid="place-coordinate-note" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{trEn('المصدر: ', lang)}{placePinSourceLabel(sheet)}{' · '}{arDate(sheet.coordinateVerifiedAt)}</p>
              {sheet.coordinateNote&&<details data-testid="place-coordinate-why-verified" className="text-xs leading-5 text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">{trEn('ليه؟', lang)}</summary><p className="mt-1">{sheet.coordinateNote?sheet.coordinateNote+' · ':''}{trEn('باقي الحقول مش مؤكدة تلقائيًا.', lang)}</p></details>}
            </div>
            :<div className="space-y-1.5">
              <p data-testid="place-coordinate-unverified" className="text-xs font-semibold leading-5 text-amber-800 dark:text-amber-200">{trEn('النقطة مش من مصدر منشور للمكان — راجع المكتب أو اتصل قبل ما تروح', lang)}</p>
              {telHref(sheet.phone)&&<a data-testid="place-call-office" href={telHref(sheet.phone)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night"><Phone size={14}/>{trEn('اتصل بالمكتب', lang)}<span dir="ltr" className="font-normal opacity-70">{sheet.phone}</span></a>}
              {sheet.coordinateNote&&<details data-testid="place-coordinate-why" className="text-xs leading-5 text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">{trEn('ليه؟', lang)}</summary><p className="mt-1">{sheet.coordinateNote}</p></details>}
            </div>)
          :<div className="space-y-1.5" data-testid="place-coordinate-not-a-pin">
            {telHref(sheet.phone)&&<a data-testid="place-call-office" href={telHref(sheet.phone)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night"><Phone size={14}/>{trEn('اتصل بالمكتب', lang)}<span dir="ltr" className="font-normal opacity-70">{sheet.phone}</span></a>}
            {sheet.coordinateNote&&<details data-testid="place-coordinate-why" className="text-xs leading-5 text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">{trEn('ليه؟', lang)}</summary><p className="mt-1">{sheet.coordinateNote}</p></details>}
          </div>}
      </div>
    </div>,document.body)}
  </div>
}
