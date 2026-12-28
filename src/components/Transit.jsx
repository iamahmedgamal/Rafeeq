import {isValidHttpsUrl} from '../utils/dataValidation'
import { getSavedLang } from '../utils/i18nData'
import { TRIP_LOG_LIMIT, appendTripLog, tripLogTotal } from '../utils/tripLog'
import EnrDatedSamples from './EnrDatedSamples'
import RailJourneyFinder from './RailJourneyFinder'
import EnrDayBoard from './EnrDayBoard'
import {LINE_INK,focusPan,routeOnMap} from '../utils/metroMapDraw'
import {METRO_MAP_SIZE} from '../data/metroMapPixels'
import TransportPrices from './TransportPrices'
import { enrSampleDays } from '../utils/enrSampleDays.js'
import { enrStationId } from '../data/enrStations.js'
import TrainsSearch from './TrainsSearch'
import TrainsFilters from './TrainsFilters'
import { mergeBusCatalog } from '../utils/busCatalog'
import { cairoTariffBusRows } from '../utils/cairoTariffBuses'
import { normalizeTransitFares } from '../utils/transitFarePublication'
import { mergeById } from '../utils/refMerge'
import { rowPasses } from '../utils/packValidation'
import { intercityFarePasses } from '../utils/intercityFareRule'
import { tripPricesFor } from '../utils/intercityTripPrice'
import intercityTripPrices from '../data/intercityTripPrices.json'
import { gizaBusRows } from '../utils/gizaLines'
import { ctaRouteCorrectionFor, mergeGizaLineCorrections } from '../utils/bundledTransitCorrections'
import { printedRouteForBusRow } from '../utils/cairoPrinted'
import { groupBusRuns } from '../utils/provenance.js'
import { BusFare, BusRouteDetail, BusProvenanceGroup, BusProvenanceNote, BusBadge, BusOperator, BusPrintedRoute, BusSourceStatus, BusSourceTierLine, CompactBusRow } from './BusRowParts'
import { METRO_LINE_STYLE as LINE_STYLE } from '../utils/metroPresentation'
import MetroRouteSummary from './MetroRouteSummary'
import { normalizeTransitHub, hubMatchesCity, hubMatchesSearch, hubLabelCollisions, hubLabelKey, placeAddsNothing } from '../utils/transitHubs'
import { SectionSwitch, EmptyState} from './ui/StateViews'
import GovTariffCard from './GovTariffCard'
import { createPortal } from 'react-dom'
import { useModal } from '../utils/useModal'
import { generateTransitRouteCardPng, shareOrDownloadPngBlob } from '../utils/familyCard'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { loadRefCollection } from '../utils/refCache'
import RefStatus from './RefStatus'
import { trEn } from '../utils/i18nContent'
import { getCurrentCoords, getLocationPermissionState } from '../utils/location'
import { isNativeApp, openAppSettings } from '../utils/nativeSystem'
import { nearestAcross, distanceLabel } from '../utils/nearest'
import { catalogSearchKey, hasCatalogCoordinates } from '../utils/catalogBrowse'
import { wordsMatch } from '../utils/searchWords'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { buildRouteShareCard, shareTextCard } from '../utils/shareCard'
import {Train,Navigation,Compass,MapPin,ArrowUpDown,Search,ExternalLink,Bookmark,Trash2,Clock,Ticket,Bus,X,Plus,MessageCircle,TramFront,Calculator,Route,Map as MapIcon, BookText, Coins, ChevronDown } from 'lucide-react'
import {SUPERJET_SAMPLE_24} from '../data/superjetSample24'
import BusLiveTrips from './BusLiveTrips'
import {SUPERJET_APP_NOTES} from '../data/superjetAppNotes'
import {METRO_LINES,METRO_STATIONS,solveMetroRoute,solveBrtRoute,solveLrtOrMonorailRoute,LRT_AND_MONORAIL,TRAIN_STATIONS,TRAIN_CLASSES,TRANSIT_SOURCES,BRT_ROUTE,MICROBUS_HUBS,PUBLIC_BUSES,METRO_SUBSCRIPTIONS,INTERCITY_BUSES} from '../data/transit'
import {routePriceLabel,routePriceDatesNote} from '../utils/routePrice'
import {haptic} from '../utils/haptics'
import { arabicCount, countIn, LINE_COUNT, STATION_COUNT, RECORD_COUNT, TRIP_COUNT } from '../utils/arabicCount'
import { dmyAge } from '../utils/readAge'
import { orderBusesByFare, busHasDocumentedFare } from '../utils/busFareOrder'
import { splitPrintedFare } from '../utils/fareDisplay'
import { scheduleLine } from '../utils/intercitySchedule'
import CommunityTransit from './CommunityTransit'
import TripPlanner from './TripPlanner'
import TransferTips from './TransferTips'
import NileBusCard from './NileBusCard'
import MicrobusLines from './MicrobusLines'
import {usePublishedConfig} from '../utils/publishedConfig'
import { fixHamza } from '../utils/arabicHamza'
import {normalizeAppContent,mergeMetroSubscriptionOverrides,mergeMetroLineOverrides,mergeMetroStationOverrides} from '../utils/appContent'
import {normalizeSiteContent} from '../utils/siteContent'
import { arDate, todayIso } from '../utils/dateFormat.js'
import {brtStationMapUrl} from '../utils/transitLinks'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)

// «الكل» is the sentinel every filter in this file starts on and compares against: the state seeds, the
// option lists and the predicates all use it. It is a value, not copy, so it is named once here. The chips
// and options that display it render this constant, so the filter and the label cannot drift apart.
const ALL = 'الكل'

// A link to the operator's own site names the operator. «موقع الشركة المذكور» tells a person nothing the card
// has not already said, and the company name is what they look for on a booking page.
const siteLabel = name => {
  const short = String(name || '').split(' (')[0].trim()
  return ts('موقع {company}', {company: short || ts('الشركة')})
}


function distKm(lat1,lng1,lat2,lng2){
  const r=d=>(d*Math.PI)/180,dLat=r(lat2-lat1),dLng=r(lng2-lng1)
  const a=Math.sin(dLat/2)**2+Math.cos(r(lat1))*Math.cos(r(lat2))*Math.sin(dLng/2)**2
  return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))
}

function findNearest(list,cb){
  const valid=(Array.isArray(list)?list:[]).filter(hasCatalogCoordinates)
  if(!valid.length){cb({error:ts('لا تتوفر حالياً إحداثيات موثوقة لهذا النوع من المواصلات، لذلك لن نعرض أقرب مكان بشكل تخميني.')});return}
  const pick=(lat,lng,fb=false)=>{
    let best=valid[0],min=Infinity
    valid.forEach(item=>{const d=distKm(lat,lng,Number(item.lat),Number(item.lng));if(d<min){min=d;best=item}})
    cb({item:best,km:min.toFixed(1),url:`https://www.google.com/maps/dir/?api=1&destination=${best.lat},${best.lng}`,fb})
  }
  getCurrentCoords().then(res=>{
    if(res.ok&&hasCatalogCoordinates(res))pick(res.lat,res.lng,false)
    else cb({error:res.error||ts('مش قادرين نحدد موقعك دلوقتي.')})
  }).catch(()=>cb({error:ts('مش قادرين نحدد موقعك دلوقتي.')}))
}


function ticketTier(count){
  if(count<=9)return{name:ts('تذكرة صفراء'),cls:'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'}
  if(count<=16)return{name:ts('تذكرة خضراء'),cls:'bg-emerald/15 text-nile dark:bg-emerald/25 dark:text-mint'}
  if(count<=23)return{name:ts('تذكرة حمراء'),cls:'bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200'}
  return{name:ts('تذكرة صفراء'),cls:'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-200'}
}

// Intercity rows arrive as one flat catalogue. The page groups them by destination area so a long list reads as a
// few closed sections instead of hundreds of rows. A destination that is not in this table is never guessed into a
// region: it stays under «وجهات أخرى» so the gap shows instead of being hidden by a plausible label.
const IC_REGION_BY_CITY={
  'القاهرة':ts('القاهرة الكبرى'),'الجيزة':ts('القاهرة الكبرى'),'حلوان':ts('القاهرة الكبرى'),'6 أكتوبر':ts('القاهرة الكبرى'),'الشيخ زايد':ts('القاهرة الكبرى'),'العاصمة الإدارية':ts('القاهرة الكبرى'),'القاهرة الجديدة':ts('القاهرة الكبرى'),'التجمع':ts('القاهرة الكبرى'),
  'الإسكندرية':ts('الدلتا والإسكندرية'),'دمياط':ts('الدلتا والإسكندرية'),'المنصورة':ts('الدلتا والإسكندرية'),'طنطا':ts('الدلتا والإسكندرية'),'المحلة':ts('الدلتا والإسكندرية'),'كفر الشيخ':ts('الدلتا والإسكندرية'),'دمنهور':ts('الدلتا والإسكندرية'),'الزقازيق':ts('الدلتا والإسكندرية'),'بنها':ts('الدلتا والإسكندرية'),'شبين الكوم':ts('الدلتا والإسكندرية'),'ميت غمر':ts('الدلتا والإسكندرية'),'بلطيم':ts('الدلتا والإسكندرية'),'رأس البر':ts('الدلتا والإسكندرية'),'جمصة':ts('الدلتا والإسكندرية'),
  'السويس':ts('القناة وخليج السويس'),'الإسماعيلية':ts('القناة وخليج السويس'),'بورسعيد':ts('القناة وخليج السويس'),'راس سدر':ts('القناة وخليج السويس'),'العين السخنة':ts('القناة وخليج السويس'),'الجلالة':ts('القناة وخليج السويس'),'الزعفرانة':ts('القناة وخليج السويس'),'أبو زنيمة':ts('القناة وخليج السويس'),
  'شرم الشيخ':ts('سيناء'),'دهب':ts('سيناء'),'نويبع':ts('سيناء'),'طابا':ts('سيناء'),'تابا هايتس':ts('سيناء'),'نبق':ts('سيناء'),'سانت كاترين':ts('سيناء'),'العريش':ts('سيناء'),'رأس محمد':ts('سيناء'),
  'الغردقة':ts('البحر الأحمر'),'سفاجا':ts('البحر الأحمر'),'القصير':ts('البحر الأحمر'),'مرسى علم':ts('البحر الأحمر'),'الجونة':ts('البحر الأحمر'),'سهل حشيش':ts('البحر الأحمر'),'سوما باي':ts('البحر الأحمر'),'مكادي':ts('البحر الأحمر'),'الرويسات':ts('البحر الأحمر'),'المشربة':ts('البحر الأحمر'),'شلاتين':ts('البحر الأحمر'),'برنيس':ts('البحر الأحمر'),'رأس غارب':ts('البحر الأحمر'),
  'المنيا':ts('الصعيد'),'أسيوط':ts('الصعيد'),'سوهاج':ts('الصعيد'),'قنا':ts('الصعيد'),'الأقصر':ts('الصعيد'),'أسوان':ts('الصعيد'),'ملوي':ts('الصعيد'),'قوص':ts('الصعيد'),'إسنا':ts('الصعيد'),'أرمنت':ts('الصعيد'),'قفط':ts('الصعيد'),'جرجا':ts('الصعيد'),'طهطا':ts('الصعيد'),'نجع حمادي':ts('الصعيد'),'إدفو':ts('الصعيد'),'كوم أمبو':ts('الصعيد'),'دراو':ts('الصعيد'),'بني سويف':ts('الصعيد'),'الفشن':ts('الصعيد'),'مغاغة':ts('الصعيد'),'سمالوط':ts('الصعيد'),'أبو تيج':ts('الصعيد'),'ديروط':ts('الصعيد'),'منفلوط':ts('الصعيد'),'البلينا':ts('الصعيد'),'أخميم':ts('الصعيد'),
  'مرسى مطروح':ts('الساحل الشمالي ومطروح'),'العلمين':ts('الساحل الشمالي ومطروح'),'الضبعة':ts('الساحل الشمالي ومطروح'),'الساحل الشمالي':ts('الساحل الشمالي ومطروح'),'سيدي عبد الرحمن':ts('الساحل الشمالي ومطروح'),'الحمام':ts('الساحل الشمالي ومطروح'),'فوكة':ts('الساحل الشمالي ومطروح'),'السلوم':ts('الساحل الشمالي ومطروح'),'سيوة':ts('الساحل الشمالي ومطروح'),
  'الفيوم':ts('الفيوم'),
}
const IC_REGION_ORDER=['القاهرة الكبرى','الدلتا والإسكندرية','القناة وخليج السويس','سيناء','البحر الأحمر','الصعيد','الساحل الشمالي ومطروح','الفيوم','وجهات أخرى']
const IC_REGION_OTHER='وجهات أخرى'
const icCity=to=>String(to||'').split(/[/(]/)[0].trim()
const icRegionOf=to=>IC_REGION_BY_CITY[icCity(to)]||IC_REGION_OTHER
// One word for what kind of place a Cairo boarding point is, so the three Cairo entrances are not read as the same
// stop. The word describes the place the operator names, not a verified pickup bay.
const IC_FROM_KIND={'عدلي منصور (القاهرة)':ts('محطة'),'القاهرة (عبد المنعم رياض / التحرير)':ts('ميدان'),'القاهرة (رمسيس الجديد)':ts('موقف')}
const icFromLabel=from=>IC_FROM_KIND[from]?`${from} · ${IC_FROM_KIND[from]}`:from
export default function Transit({onOpenCommunity,onOpenSources,remoteCfg={},lang='ar',focus=null,onConsumeFocus}){
  const siteContent=usePublishedConfig('siteContent',normalizeSiteContent)
  const appContent=usePublishedConfig('appContent',normalizeAppContent)
  const metroLinesView=mergeMetroLineOverrides(METRO_LINES,appContent?.items)
  const metroStationsView=mergeMetroStationOverrides(METRO_STATIONS,appContent?.items)
  // The tab remembers which of its screens was open. Without this it reopened on its own default screen whenever it
  // remounted, so a person who had moved to another screen found themselves somewhere they had not chosen.
  const [sub,setSub]=useState(()=>{
    try{const saved=localStorage.getItem('rfq_transit_sub');if(saved&&['metro','trains','intercity','buses','community','brt','lrt','monorail'].includes(saved))return saved}catch{}
    return 'metro'
  })
  const [suggestSignal,setSuggestSignal]=useState(0)
  const [fromSt,setFromSt]=useState('')
  const [toSt,setToSt]=useState('')
  const [line4Choice,setIncLine4]=useState(null)
  const incLine4=line4Choice??remoteCfg.metroLine4Enabled===true
  const [nearest,setNearest]=useState(null)
  const [nearAll,setNearAll]=useState(null)
  const [nearAllBusy,setNearAllBusy]=useState(false)
  // The nearest list shows one row until it is asked for. The rest are one tap away, not gone.
  const [nearAllMore,setNearAllMore]=useState(false)
  // A location that could not be read is a state the screen has to explain, not an empty list.
  const [geoDenied,setGeoDenied]=useState(false)
  const [shareAspect,setShareAspect]=useState('16:9')
  const [shareStatus,setShareStatus]=useState('')
  const [sharePick,setSharePick]=useState(null)
  const shareTripCard=(card, filename, title)=>{setShareStatus('');setSharePick({card,filename,title})}
  const runShareTripCard=async (card, filename, title, aspect)=>{
    setShareStatus('');setShareAspect(aspect);setSharePick(null)
    try{
      const blob=await generateTransitRouteCardPng({...card,aspect})
      if(!blob)throw new Error('No transit PNG')
      await shareOrDownloadPngBlob(blob,filename,title,{preview:true})
    }catch{setShareStatus(ts('الصورة ما اتجهزتش. جرّب تاني.'))}
  }
  // One route, one day, one filter sheet for the whole trains tab. Before this each list carried its own
  // pickers, so two answers on the same screen could be about two different journeys.
  const [trainRoute,setTrainRoute]=useState(()=>({from:ts('القاهره'),to:ts('الاسكندريه'),date:todayIso()}))
  const [trainSearchTick,setTrainSearchTick]=useState(0)
  const [trainFilters,setTrainFilters]=useState({period:'all',klass:'all',sort:'time',boardKlass:'',availableOnly:false})
  const [boardClasses,setBoardClasses]=useState([])
  const [filtersOpen,setFiltersOpen]=useState(false)
  // A train station picked in the global search lands on the trains tab as the boarding station, because the
  // tab is a recorded station pair now and a free-text train query has nowhere to go.
  // The deep link's station is read on the first render too, so the tab can say straight away when the booking
  // engine has no station by that name instead of quietly dropping it.
  const [trainFocusQ,setTrainFocusQ]=useState(()=>focus?.sub==='trains'&&focus.query?focus.query:'')
  // A station chosen in the app-wide search lands in the tab's one search box, which every list reads.
  const focusStationName=String(trainFocusQ||'').trim()
  const focusStation=focusStationName?enrStationId(focusStationName):null
  // A station the booking engine does not know cannot become a route. It used to be dropped without a word, so
  // the tab looked like it had simply ignored the search; now the screen says so and leaves the route alone.
  const focusStationUnknown=Boolean(focusStationName)&&!focusStation
  useEffect(()=>{
    if(!focusStation)return
    setTrainRoute(cur=>cur.from===focusStation.ar?cur:{...cur,from:focusStation.ar})
  },[focusStation])
  const [remoteTransit,setRemoteTransit]=useState([])
  const [remoteIntercity,setRemoteIntercity]=useState([])
  const [icQ,setIcQ]=useState('')
  const [icCompany,setIcCompany]=useState(ALL)
  useEffect(()=>{loadRefCollection('transitData').then(r=>{if(r&&r.length)setRemoteTransit(r)});loadRefCollection('intercityData').then(r=>{if(r&&r.length)setRemoteIntercity(r)})},[])
  const [metroPanel,setMetroPanel]=useState(null)
  // The three metro tools sit behind one row, so the map and the station pickers lead the screen.
  const [metroTools,setMetroTools]=useState(false)
  const [metroMapSlide,setMetroMapSlide]=useState(false)
  const [metroMapOpen,setMetroMapOpen]=useState(false)
  const [metroZoom,setMetroZoom]=useState(1)
  const [metroPan,setMetroPan]=useState({x:0,y:0})
  // The map is drawn at a measured size so the overlay's own coordinates land on the drawing's markers.
  const [mapBox,setMapBox]=useState(null)
  const mapFrameRef=useRef(null)
  const mapFocusPending=useRef(false)
  const [touchState,setTouchState]=useState(null)
  const [hubCity,setHubCity]=useState(ALL)
  // The Delta's unit is the centre: a governorate chip can hold 28 terminals across 16 centres, so the
  // centre is the second level of navigation rather than a label on a 28-card scroll.
  const [hubCentre,setHubCentre]=useState(ALL)
  // Deep link from the global search: open the right sub-tab and pre-fill its own search/route field.
  useEffect(()=>{
    if(!focus||typeof focus!=='object')return
    const valid=['metro','community','buses','brt','lrt','monorail','trains','intercity']
    if(focus.sub==='monorail'){setSub('monorail');setLrtNet('monorail_east')}else if(valid.includes(focus.sub))setSub(focus.sub)
    if(focus.sub==='metro'&&focus.from)setFromSt(focus.from)
    if(focus.sub==='trains'&&focus.query)setTrainFocusQ(focus.query)
    if(focus.sub==='intercity'&&focus.query)setIcQ(focus.query)
    onConsumeFocus?.()
  },[focus])
  const [hubQ,setHubQ]=useState('')
  const [icFrom,setIcFrom]=useState(ALL)
  const [icTo,setIcTo]=useState(ALL)
  const [icOpen,setIcOpen]=useState({})
  const [tlLine,setTlLine]=useState('line1')
  const [paxReg,setPaxReg]=useState(1)
  const [paxSen,setPaxSen]=useState(0)
  const [paxDis,setPaxDis]=useState(0)
  const [brtQ,setBrtQ]=useState('')
  const [brtFrom,setBrtFrom]=useState(BRT_ROUTE.stations[0])
  const [brtTo,setBrtTo]=useState(BRT_ROUTE.stations[11])
  const brtFareValues=BRT_ROUTE.fares.map(f=>Number.parseFloat(f.price)).filter(Number.isFinite)
  const brtFareRange=brtFareValues.length?ts('{min} – {max} ج.م', {min: Math.min(...brtFareValues), max: Math.max(...brtFareValues)}):''
  const [lrtNet,setLrtNet]=useState(()=>{try{return localStorage.getItem('rfq_transit_sub')==='monorail'?'monorail_east':'lrt'}catch{return 'lrt'}})
  const [lrtFrom,setLrtFrom]=useState(ts('عدلي منصور'))
  const [lrtTo,setLrtTo]=useState(ts('مدينة الفنون والثقافة'))
  const [busQ,setBusQ]=useState('')
  const [busFareView,setBusFareView]=useState('all')
  const [picker,setPicker]=useState(null) // 'from' | 'to' | null
  const pickerRef=useModal(!!picker,()=>setPicker(null))
  // The station sheet opens at a usable height and can be dragged or tapped to take the full screen.
  const [sheetTall,setSheetTall]=useState(false)
  const sheetDrag=useRef(null)
  const metroToggleAt=useRef(0)
  const toggleMetroZoom=()=>{
    const now=Date.now()
    if(now-metroToggleAt.current<700)return
    metroToggleAt.current=now
    if(metroZoom>1){setMetroZoom(1);setMetroPan({x:0,y:0})}else setMetroZoom(2.5)
  }
  const metroMapRef=useModal(metroMapOpen,()=>setMetroMapOpen(false))
  // Opening the map on the boarding station: the frame is measured first, because the overlay's pixel positions
  // are meaningless until we know how large the drawing is on this screen.
  const openMetroMap=()=>{setMetroZoom(1);setMetroPan({x:0,y:0});setTouchState(null);window.__rfqMetroTap=0;mapFocusPending.current=true;setMetroMapOpen(true)}
  useEffect(()=>{
    if(!metroMapOpen||!mapFrameRef.current)return
    const rect=mapFrameRef.current.getBoundingClientRect()
    const fit=Math.min(rect.width/METRO_MAP_SIZE.width,rect.height/METRO_MAP_SIZE.height)
    if(fit>0)setMapBox({width:Math.round(METRO_MAP_SIZE.width*fit),height:Math.round(METRO_MAP_SIZE.height*fit)})
  },[metroMapOpen])
  const [stQ,setStQ]=useState('')
  const [stLine,setStLine]=useState('all')
  const [saved,setSaved]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_metro_saved')||'[]');return Array.isArray(v)?v:[]}catch{return []}})
  const [recentRoutes,setRecentRoutes]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_metro_recent')||'[]');return Array.isArray(v)?v:[]}catch{return []}})
  const [tripLogs,setTripLogs]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_transit_expense_log')||'[]');return Array.isArray(v)?v:[]}catch{return []}})
  const [tripLogArchive,setTripLogArchive]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('rfq_transit_expense_log_archive')||'null');return v&&typeof v==='object'?{cost:Number(v.cost)||0,count:Number(v.count)||0}:{cost:0,count:0}}catch{return {cost:0,count:0}}})

  const logTripExpense=(label,cost)=>{
    const amount=typeof cost==='number'?cost:typeof cost==='string'&&cost.trim()?Number(cost):NaN
    if(!Number.isFinite(amount)||amount<0)return false
    haptic(10)
    const entry={id:'tr_'+Date.now(),label,cost:amount,at:new Date().toISOString()}
    const {logs:next,dropped}=appendTripLog(tripLogs,entry)
    setTripLogs(next)
    try{localStorage.setItem('rfq_transit_expense_log',JSON.stringify(next))}catch{}
    if(dropped.length){const add=dropped.reduce((sum,row)=>sum+(Number(row.cost)||0),0);const archive={cost:Number((tripLogArchive.cost+add).toFixed(2)),count:tripLogArchive.count+dropped.length};setTripLogArchive(archive);try{localStorage.setItem('rfq_transit_expense_log_archive',JSON.stringify(archive))}catch{}
      // The rows that left the list are still on the account, and the restore would put them back and
      // count their money twice against the archived total. Their cost already lives in the archive.
      import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',dropped,'rfq_transit_expense_log')).catch(()=>{})}
    return true
  }

  // A cloud row that carries the id of a bundled row is that record edited: field by field, through the same row
  // rules as every other cloud row, and a merge that fails leaves the bundled row alone.
  const remoteHubs=remoteTransit.filter(x=>x.type==='hub')
  const allHubs=mergeById(MICROBUS_HUBS,remoteHubs,{validate:row=>rowPasses('transitData',row)}).map(normalizeTransitHub)
  // Only the rows whose name and stand are shared by another row need their town printed; every other card stays as it is.
  const hubLabelClash=hubLabelCollisions(allHubs)
  // The transport authority's 149 printed lines used to sit in the bundle with nobody reading them. They join the
  // picker here, and the dashboard's published fares replace the printed one line by line; a refused publication
  // leaves the bundled fare standing.
  const publishedCtaFares=usePublishedConfig('cairoBusTariff',normalizeTransitFares)
  // A dashboard correction for a bundled table is a layer over the row, never an edit to it: the Giza lines get their
  // correction merged here, and a CTA printed route correction travels on the bus row that joins to it so the card
  // reads it without every component learning about the collection. A row that carries a correction and no source
  // never reaches this point: ROW_RULES.transitData refuses it before it is cached.
  const allBuses=useMemo(()=>[...mergeBusCatalog(PUBLIC_BUSES,remoteTransit),...mergeGizaLineCorrections(gizaBusRows(),remoteTransit),...cairoTariffBusRows(publishedCtaFares)].map(row=>{const printed=printedRouteForBusRow(row);const correction=printed?ctaRouteCorrectionFor(remoteTransit,printed.id):null;return correction?{...row,printedRouteCorrection:correction}:row}).filter(b=>!b.hidden),[remoteTransit,publishedCtaFares])
  const busQn=busQ.trim().toLowerCase()
  const busMatches=useMemo(()=>allBuses.filter(b=>!busQn||`${b.no} ${b.type} ${b.route}`.toLowerCase().includes(busQn)),[allBuses,busQn])
  // The grid opens on the lines whose fare was read most recently, so the first cards on screen carry a price
  // a person can use; the rows without one keep the catalog order underneath them.
  const busShown=useMemo(()=>orderBusesByFare(busFareView==='fare'?busMatches.filter(busHasDocumentedFare):busMatches),[busMatches,busFareView])
  const busRuns=useMemo(()=>groupBusRuns(busShown),[busShown])
  const metroLocations=new Map(remoteTransit.filter(x=>x.type==='metro'&&hasCatalogCoordinates(x)).map(s=>[s.name,s]))
  const allMetro=metroStationsView.map(station=>{
    const location=metroLocations.get(station.name)
    return location?{...station,lat:location.lat,lng:location.lng}:station
  })

  const route=fromSt&&toSt&&fromSt!==toSt?solveMetroRoute(fromSt,toSt,incLine4):null
  // What the drawing can honestly carry for this route: segments only between markers that exist, and a list of
  // the stations it cannot place so the map can say so instead of quietly drawing a shorter line.
  const mapRoute=route?routeOnMap(route.steps):null
  useEffect(()=>{
    if(!metroMapOpen||!mapBox||!mapFocusPending.current)return
    mapFocusPending.current=false
    const board=mapRoute?.board
    if(!board?.pixel)return
    setMetroZoom(2.5)
    setMetroPan(focusPan(board.station,{width:mapBox.width,height:mapBox.height,zoom:2.5}))
  },[metroMapOpen,mapBox,mapRoute])
  const brtSolved=solveBrtRoute(brtFrom,brtTo)
  const lrtSolved=solveLrtOrMonorailRoute(lrtNet,lrtFrom,lrtTo)

  useEffect(()=>{
    if(!route||fromSt===toSt)return
    setRecentRoutes(prev=>{
      const key=`${fromSt}←${toSt}`
      if(prev[0]?.key===key)return prev
      const next=[{key,from:fromSt,to:toSt},...prev.filter(x=>x.key!==key)].slice(0,3)
      try{localStorage.setItem('rfq_metro_recent',JSON.stringify(next))}catch{}
      return next
    })
  },[fromSt,toSt,incLine4])
  const routedLines=Object.values(metroLinesView).filter(line=>incLine4||line.id!=='line4')
  const routedStations=new Set(routedLines.flatMap(line=>[...line.stations,...(line.branch||[])]))
  const visibleStations=allMetro.filter(station=>routedStations.has(station.name))
  const pickerStations=visibleStations.filter(s=>{
    if(stLine!=='all'&&!s.lines.includes(stLine))return false
    if(!wordsMatch(s.name,stQ))return false
    return true
  })
  const tier=route?ticketTier(route.count):null

  const saveTrip=()=>{
    if(!route)return
    haptic(12)
    const id=`${route.from}_${route.to}`
    if(saved.some(x=>x.id===id))return
    const next=[{id,from:route.from,to:route.to,count:route.count,fare:route.fare},...saved]
    setSaved(next);try{localStorage.setItem('rfq_metro_saved',JSON.stringify(next))}catch{}
  }
  // The same recovery the prayers card offers: after a hard denial, retrying the permission does
  // nothing, so on Android the button opens the app's settings instead; on the web it re-asks.
  const grantTransitLocation=async()=>{
    if(isNativeApp()&&await getLocationPermissionState()==='denied'){await openAppSettings();return}
    locateAnyTransit()
  }
  const locateAnyTransit=async()=>{
    haptic(10);setNearAllBusy(true);setNearAll(null);setNearAllMore(false)
    const res=await getCurrentCoords()
    if(!res.ok){setGeoDenied(true);setNearAll({error:res.error||ts('مش قادرين نحدد موقعك دلوقتي.')});setNearAllBusy(false);return}
    setGeoDenied(false)
    const hits=nearestAcross([
      {kind:'metro',label:ts('مترو'),items:metroStationsView},
      {kind:'trains',label:ts('قطار'),items:TRAIN_STATIONS},
      {kind:'lrt',label:'LRT',items:LRT_AND_MONORAIL.find(n=>n.id==='lrt')?.stations||[]},
      {kind:'monorail',label:ts('مونوريل'),items:LRT_AND_MONORAIL.filter(n=>n.id.startsWith('monorail')).flatMap(n=>n.stations)},
      {kind:'microbus',label:ts('ميكروباص'),items:allHubs.map(h=>({name:h.hub,lat:h.lat,lng:h.lng}))}
    ],res.lat,res.lng,{perKind:1,total:3})
    setNearAll(hits.length?{hits}:{error:ts('لا تتوفر حالياً إحداثيات موثوقة للمواصلات القريبة للمقارنة.')})
    setNearAllBusy(false)
  }
  const filteredBrt=BRT_ROUTE.stations.filter(s=>wordsMatch(s,brtQ))
  const totalLoggedSpend=tripLogTotal(tripLogs,tripLogArchive)

  return <div className="space-y-4">
    <RefStatus compact lang={lang} names={['transitData','intercityData']} onRefreshed={out=>{if(out[0]?.ok)setRemoteTransit(out[0].docs||[]);if(out[1]?.ok)setRemoteIntercity(out[1].docs||[])}}/>
    {/* Trip planner entry (Ahmed, 17 Dec 2026): one destination, every recorded way there.
        It sits above the section chips without joining them, so the locked section order
        and its eight chips stay exactly as they were. */}
    <button type="button" data-testid="trip-planner-entry" aria-expanded={sub==='planner'}
      onClick={()=>{haptic(8);setSub(sub==='planner'?'metro':'planner')}}
      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl bg-nile px-4 py-3 text-right text-white shadow-sm">
      <span className="inline-flex items-center gap-2 text-sm font-extrabold"><Route size={16} aria-hidden="true"/>{ts('مخطط رحلة — عايز تروح فين؟')}</span>
      <span className="text-xs font-semibold text-mint">{ts('قطار وأتوبيس وميكروباص ومترو في مكان واحد')}</span>
    </button>
    {sub==='planner'&&<TripPlanner/>}
    <SectionSwitch label={trEn('نوع المواصلة',lang)} value={sub} grid
      onChange={key=>{haptic(8);setSub(key);try{localStorage.setItem('rfq_transit_sub',key)}catch{};if(key==='lrt')setLrtNet('lrt');if(key==='monorail')setLrtNet('monorail_east')}}
      options={ [['metro',trEn('المترو',lang),Navigation],['trains',trEn('القطارات',lang),Search],['intercity',trEn('سوبر جيت',lang),Bus],['buses',trEn('النقل العام',lang),Bus],['community',trEn('مواقف وميكروباص',lang),MapPin],['brt',trEn('الترددي BRT',lang),Bus],['lrt',trEn('قطار العاصمة',lang),Train],['monorail',trEn('المونوريل',lang),Train]] } />
    {(sub==='community'||sub==='buses')&&<p data-testid="tab-scope-line" className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{sub==='community'?ts('خطوط مقترحة من الناس ونصايح تحويل، وأتوبيس النيل، ودليل المواقف الكبرى والميكروباصات.'):ts('خطوط النقل العام والخطوط المغذية المسجّلة في القاهرة والجيزة.')}</p>}
    {sub!=='planner'&&<div className="space-y-2 px-1">
      <div data-testid="transit-mini-actions" className="flex flex-wrap items-center gap-1.5">
        <button onClick={locateAnyTransit} aria-label={ts("الأقرب ليا من كل المواصلات")} disabled={nearAllBusy} className={"inline-flex min-h-11 min-w-0 flex-1 basis-[calc(50%-0.375rem)] whitespace-nowrap min-[380px]:basis-0 items-center justify-center gap-1 rounded-full px-2 text-xs font-bold disabled:opacity-60 "+(nearAll?.hits?"bg-brand text-white":"border border-line bg-transparent text-nile dark:border-night-line dark:text-slate-200")}><Compass size={15}/>{nearAllBusy?ts('بنحدد...'):ts('الأقرب ليا')}</button>
        {['community','trains','lrt','monorail','metro'].includes(sub)&&<button onClick={()=>{
          haptic(10)
          setNearest(null)
          const pool = sub==='community'
            ? allHubs.map(h=>({name:h.hub,lat:h.lat,lng:h.lng}))
            : sub==='trains'
              ? TRAIN_STATIONS
              : sub==='lrt'
                ? (LRT_AND_MONORAIL.find(n=>n.id==='lrt')?.stations||[])
                : sub==='monorail'
                  ? LRT_AND_MONORAIL.filter(n=>n.id.startsWith('monorail')).flatMap(n=>n.stations)
                  : sub==='metro'
                    ? visibleStations
                    : []
          findNearest(pool,r=>{setNearest(r);if(r.item&&sub==='metro')setFromSt(r.item.name)})
        }} className="inline-flex min-h-11 min-w-0 flex-1 basis-[calc(50%-0.375rem)] whitespace-nowrap min-[380px]:basis-0 items-center justify-center gap-1 rounded-full border border-line bg-transparent px-2 text-xs font-bold text-nile dark:border-night-line dark:text-slate-200"><Compass size={15}/>{sub==='community'?ts('أقرب موقف ليا'):ts('أقرب محطة')}</button>}
        {sub!=='community'&&<button aria-label={ts("اقترح خط مواصلات")} onClick={()=>{haptic(8);setSub('community');setSuggestSignal(x=>x+1)}} className="inline-flex min-h-11 min-w-0 flex-1 basis-[calc(50%-0.375rem)] whitespace-nowrap min-[380px]:basis-0 items-center justify-center gap-1 rounded-full border border-line bg-transparent px-2 text-xs font-bold text-nile dark:border-night-line dark:text-slate-200"><Plus size={12}/>{ts('اقترح خط')}</button>}
      </div>
      {/* The row used to carry three jobs at once: finding the nearest stop, picking a station, suggesting a line,
          and the community. The community is a way out of the screen, not a fourth transit tool, so it gets its own
          row under them, the same treatment «ورقك» got (Ahmed, 9 Dec). */}
      {onOpenCommunity&&<button data-testid="transit-community-exit" onClick={onOpenCommunity} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 text-xs font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-mint"><span className="inline-flex items-center gap-1.5"><MessageCircle size={14} aria-hidden="true"/>{trEn('اسأل مجرب',lang)}</span><span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{trEn('خطوط وتجارب الناس',lang)}</span></button>}
    </div>}

    {/* The governorate microbus/taxi tariff is the transport tab's home block. On the trains screen it pushed the
        train search below the fold (695px at 390, 829px at 320), so the tab read as the transport home instead of
        the trains screen. It stays on every other screen. */}
    {sub!=='trains'&&sub!=='metro'&&sub!=='planner'&&<GovTariffCard lang={lang}/>}

    {nearest&&nearest.error&&<div className="rf-page-enter rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{nearest.error}</div>}
    {nearest&&nearest.item&&<div data-m-done="" className="rf-page-enter rounded-2xl bg-emerald/10 border border-emerald/30 p-3 text-xs flex items-center justify-between flex-wrap gap-2">
      <span className="font-bold">{ts("أقرب مكان مناسب لموقعك:")}{" "}{nearest.item.name} ({nearest.km}{" "}{ts("كم)")}</span>
      <a href={nearest.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><MapPin size={13}/>{ts('ودّيني للمحطة')}</a>
    </div>}

    {(geoDenied||nearAll?.error)&&<div data-testid="transit-location-notice" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">{geoDenied||nearAll?.error?<><p className="font-bold">{ts('تعذر تحديد موقعك. فعّل الـ GPS واسمح للمتصفح أو رفيق بالوصول للموقع.')}</p><p className="mt-1">{ts('وتقدر تختار الموقف أو المحطة بنفسك من القوائم تحت، وكل حاجة على الشاشة شغالة من غير الموقع.')}</p>{nearAll?.error&&<p className="mt-1 opacity-80">{nearAll.error}</p>}<button type="button" onClick={grantTransitLocation} disabled={nearAllBusy} className="mt-2 min-h-11 rounded-lg bg-brand px-4 text-xs font-bold text-white disabled:opacity-60">{isNativeApp()?ts('افتح الإعدادات وفعّل الموقع'):ts('اسمح من إعدادات المتصفح')}</button>{!isNativeApp()&&<p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">{ts('من شريط العنوان فوق: اضغط على علامة القفل واسمح بالموقع، وبعدين اضغط الزرار ده تاني.')}</p>}</>:<><p className="font-bold">{ts('محتاجين نعرف مكانك نبدأ منه.')}</p><p className="mt-1">{ts('هنجيب أقرب موقف أو محطة ليك، وتقدر كمان تختار بنفسك من القوائم تحت.')}</p><button type="button" onClick={locateAnyTransit} disabled={nearAllBusy} className="mt-2 min-h-11 rounded-lg bg-brand px-4 text-xs font-bold text-white disabled:opacity-60">{nearAllBusy?ts('بنحدد...'):ts('حدّد موقعي')}</button></>}</div>}
    {nearAll?.hits&&<div className="rf-page-enter space-y-2 rounded-2xl border border-emerald/30 bg-emerald/10 p-3" data-testid="nearest-any-transit">
      <p className="text-xs font-extrabold text-nile dark:text-white">{ts('أقرب مواصلات لموقعك دلوقتي')} <span className="font-semibold text-slate-500 dark:text-slate-400">{ts('(مسافة خط مستقيم تقريبية)')}</span></p>
      <ul className="space-y-1.5">{(nearAllMore?nearAll.hits:nearAll.hits.slice(0,1)).map((h,hi)=><li key={h.kind+':'+h.name} {...(hi===0?{"data-m-done":""}:{})} className="flex h-12 items-center justify-between gap-2 rounded-xl bg-white/80 px-3 text-xs dark:bg-night-2/80">
        <span className="flex min-w-0 items-center gap-2"><span className="shrink-0 rounded-full bg-mint-wash px-2 py-0.5 text-xs font-extrabold text-brand dark:bg-brand/15 dark:text-mint">{h.label}</span><span className="min-w-0 flex-1 truncate font-bold" title={h.name}>{h.name}</span><span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400" dir="ltr">{distanceLabel(h.km,lang)}</span></span>
        <a href={h.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white"><MapPin size={13}/>{ts('ودّيني')}</a>
      </li>)}</ul>
      {nearAll.hits.length>1&&<button type="button" aria-expanded={nearAllMore} onClick={()=>setNearAllMore(v=>!v)} className="flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-emerald/40 bg-white/70 px-3 text-xs font-extrabold text-nile dark:border-night-line dark:bg-night-2/70 dark:text-white">{nearAllMore?ts('اقفل الأقرب'):ts('باقي الأقرب (')+(nearAll.hits.length-1)+')'}<ChevronDown size={14} aria-hidden="true" className={'transition-transform '+(nearAllMore?'rotate-180':'')}/></button>}
    </div>}

    {sub==='metro'&&<div className="space-y-4">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        {/* The last three routes were already saved to rfq_metro_recent on every route change and never shown.
            One tap puts a route back in the two fields instead of picking both stations again. */}
        {recentRoutes.length>0&&<div>
          <p className="mb-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{ts('آخر خطوط جربتها')}</p>
          <div className="flex flex-wrap gap-1.5">{recentRoutes.map(r=><button key={r.key} type="button" onClick={()=>{haptic(8);setFromSt(r.from);setToSt(r.to)}} className="min-h-11 rounded-full border border-softgray bg-paper px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-night dark:text-slate-200">{ts('من')} <bdi dir="auto">{r.from}</bdi> {ts('لـ')} <bdi dir="auto">{r.to}</bdi></button>)}</div>
        </div>}
        <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center">
          <button onClick={()=>{haptic(6);setStQ('');setStLine('all');setPicker('from')}} className="min-h-11 sm:col-span-5 flex items-center justify-between rounded-2xl border border-softgray bg-paper px-3.5 py-2.5 text-right dark:border-night-line dark:bg-night">
            {fromSt
              ?<div><span className="block text-xs text-slate-600 dark:text-slate-400">{ts('محطة الركوب')}</span><span className="text-sm font-extrabold leading-6 text-nile dark:text-white">{fromSt}</span></div>
              :<span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{ts('اختار محطة الركوب')}</span>}
            <Search size={14} className="text-brand"/>
          </button>
          <button onClick={()=>{haptic(8);const t=fromSt;setFromSt(toSt);setToSt(t)}} className="min-h-11 min-w-11 mx-auto my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-night active:scale-95 transition-transform sm:col-span-1 sm:my-0 sm:h-auto sm:w-auto sm:rounded-xl sm:p-2.5" aria-label={ts("تبديل")}><ArrowUpDown size={15}/></button>
          <button onClick={()=>{haptic(6);setStQ('');setStLine('all');setPicker('to')}} className="min-h-11 sm:col-span-5 flex items-center justify-between rounded-2xl border border-softgray bg-paper px-3.5 py-2.5 text-right dark:border-night-line dark:bg-night">
            {toSt
              ?<div><span className="block text-xs text-slate-600 dark:text-slate-400">{ts('محطة النزول')}</span><span className="text-sm font-extrabold leading-6 text-nile dark:text-white">{toSt}</span></div>
              :<span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{ts('اختار محطة النزول')}</span>}
            <Search size={14} className="text-brand"/>
          </button>
        </div>
        <details className="text-xs"><summary className="min-h-11 cursor-pointer select-none font-bold text-slate-500 dark:text-slate-400">{ts('خيارات إضافية')}</summary>
        <label className="mt-2 flex min-h-11 items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={incLine4} onChange={e=>setIncLine4(e.target.checked)} className="accent-brand"/>
          <span>{ts('تضمين محطات الخط الرابع (قيد التنفيذ: حدائق الأشجار - الهرم - الفسطاط)')}</span>
        </label></details>
      </div>

      {!route&&<p role="status" className="rounded-3xl bg-white p-4 text-center text-xs leading-6 text-slate-600 shadow-sm dark:bg-night-2 dark:text-slate-300">{fromSt&&toSt&&fromSt===toSt?ts('محطة الركوب والنزول نفس المحطة. اختار محطتين مختلفتين.'):ts('اختار من أنهي محطة هتركب وفين هتنزل، وهنحسبلك المسار والأجرة وعدد المحطات.')}</p>}
      {route&&<MetroRouteSummary key={`${route.from}:${route.to}`} route={route} tier={tier} stations={metroStationsView}
        onShare={async()=>{const noteTxt=route.interchanges?.length?ts('تبديل في محطة {stations}', {stations: route.interchanges.map(ic=>ic.station).join(ts(' ثم '))}):ts('مسار مباشر على نفس الخط بدون تبديل');const blob=await generateTransitRouteCardPng({title:tier?.name||ts('مترو القاهرة الكبرى'),from:route.from,to:route.to,price:route.fare,stationsCount:route.count,mins:route.minutes,note:noteTxt});await shareOrDownloadPngBlob(blob,`rafeeq-route-${route.from}-${route.to}.png`,ts('مسار {from} إلى {to} — رفيق', {from: route.from, to: route.to}))}}
        onExpense={()=>logTripExpense(ts('مترو: {from} ← {to}', {from: route.from, to: route.to}),route.fare)} onSave={saveTrip}/>}
      {route&&<button type="button" data-testid="route-share-card" onClick={()=>shareTextCard(buildRouteShareCard({title:tier?.name||ts('مترو القاهرة الكبرى'),from:route.from,to:route.to,price:route.fare,sourceLabel:ts('الهيئة القومية للأنفاق'),sourceUrl:'https://www.nat.gov.eg/',date:TRANSIT_SOURCES?.metro?.verifiedAt}),ts('مسار {from} إلى {to}', {from: route.from, to: route.to}))} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald/15 px-3 text-xs font-bold text-brand-ink">{ts('شارك المسار على واتساب')}</button>}

      <div className="rounded-3xl bg-white p-3 shadow-sm dark:bg-night-2 space-y-2">
        <button type="button" onClick={()=>setMetroMapSlide(v=>!v)} className="flex min-h-11 w-full items-center justify-between gap-2 text-right">
          <span className="text-xs font-extrabold text-nile dark:text-mint"><MapIcon size={14} className="ml-1 inline" aria-hidden="true"/> {ts('خريطة مترو القاهرة')}</span>
          <span className="rounded-xl bg-brand/10 px-3 py-1 text-xs font-bold text-brand-ink">{metroMapSlide?ts('إخفاء الخريطة ▲'):ts('عرض الخريطة ▼')}</span>
        </button>
        {metroMapSlide&&<div className="space-y-2 pt-1">
          <button type="button" onClick={openMetroMap} className="min-h-11 block w-full overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {/* Provenance: this map image is user-supplied, not from the Cairo Metro authority. */}
            <img src="/cairo-metro-map-2024.jpg" alt={ts("خريطة مترو القاهرة")} className="w-full max-h-64 object-cover object-top"/>
          </button>
          <button type="button" onClick={openMetroMap} className="min-h-11 w-full rounded-xl bg-paper py-1.5 text-xs font-bold text-brand dark:bg-night">{ts('اضغط على الخريطة للتكبير ملء الشاشة')} <Search size={12} className="inline-block" aria-hidden="true"/></button>
        </div>}
      </div>
      <button type="button" aria-expanded={metroTools} onClick={() => setMetroTools(v => !v)} className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-line bg-white px-3 text-xs font-extrabold text-nile dark:border-night-line dark:bg-night-2 dark:text-white"><span>{ts('أدوات المترو')}</span><ChevronDown size={14} aria-hidden="true" className={'transition-transform '+(metroTools ? 'rotate-180' : '')}/></button>
      {metroTools&&<div className="grid grid-cols-3 gap-1.5">
        <button type="button" onClick={() => setMetroPanel(p => p === 'calc' ? null : 'calc')} className={'min-h-11 rounded-2xl border px-2 py-2.5 text-center text-xs leading-tight font-extrabold ' + (metroPanel === 'calc' ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-white')}><Calculator size={14} className="mx-auto mb-0.5 block" aria-hidden="true"/>{ts('احسب تكلفة مشوارك')}</button>
        <button type="button" onClick={() => setMetroPanel(p => p === 'subs' ? null : 'subs')} className={'min-h-11 rounded-2xl border px-2 py-2.5 text-center text-xs leading-tight font-extrabold ' + (metroPanel === 'subs' ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-white')}><Ticket size={14} className="mx-auto mb-0.5 block" aria-hidden="true"/>{ts('باقات المترو')}</button>
        <button type="button" onClick={() => setMetroPanel(p => p === 'timeline' ? null : 'timeline')} className={'min-h-11 rounded-2xl border px-2 py-2.5 text-center text-xs leading-tight font-extrabold ' + (metroPanel === 'timeline' ? 'border-brand bg-brand/10 text-brand' : 'border-line bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-white')}><Route size={14} className="mx-auto mb-0.5 block" aria-hidden="true"/>{ts('مسار الخطوط')}</button>
      </div>}
      {metroPanel === 'calc' && route && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 text-xs">
          <p className="font-extrabold text-nile dark:text-mint">{ts("حاسبة تكلفة التذاكر (")}{fromSt} ← {toSt})</p>
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
            {[[ts('الجمهور'), paxReg, setPaxReg, route.fare], [ts('كبار السن (60–70 سنة)'), paxSen, setPaxSen, Math.max(4, Math.round(route.fare * 0.5))], [ts('أصحاب الهمم'), paxDis, setPaxDis, 5]].map(([lbl, val, fn, unit]) => (
              <div key={lbl} className="rounded-2xl bg-paper p-2 text-center dark:bg-night space-y-1">
                <p className="font-bold text-xs">{lbl} ({unit}{" "}{ts("ج)")}</p>
                <div className="flex items-center justify-center gap-2">
                  <button type="button" onClick={() => fn(Math.max(0, val - 1))} className="h-11 w-11 rounded-full bg-white text-base font-bold shadow-sm dark:bg-night-2">-</button>
                  <span className="font-extrabold tabular-nums">{val}</span>
                  <button type="button" onClick={() => fn(val + 1)} className="h-11 w-11 rounded-full bg-brand text-base font-bold text-white">+</button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mint-wash px-3 py-2 font-extrabold text-brand-ink dark:bg-brand/15 dark:text-mint">
            <span>{ts("الإجمالي:")}{" "}{(paxReg * route.fare) + (paxSen * Math.max(4, Math.round(route.fare * 0.5))) + (paxDis * 5)}{" "}{ts("جنيه")}</span>
            <button
              type="button"
              onClick={() => logTripExpense(ts('مترو: {from} ← {to}', {from: fromSt, to: toSt}), (paxReg * route.fare) + (paxSen * Math.max(4, Math.round(route.fare * 0.5))) + (paxDis * 5))}
              className="min-h-11 inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-white"
            >
              <Plus size={12}/> {ts('سجل في مصاريف مشاويري')}
            </button>
          </div>
        </div>
      )}
      {metroPanel === 'subs' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold text-nile dark:text-mint">{ts('اشتراكات المترو وقطار العاصمة الرسمية (شهري / ربع سنوي / سنوي)')}</p>
            <a href="https://files2.mobilitycairo.com/s3fs-public/documents/V2024.05.14%20V1_%20Subscription%20Guide%20.pdf" target="_blank" rel="noreferrer" className="text-xs font-bold text-brand underline">{ts('دليل الاشتراكات PDF ↗')}</a>
          </div>
          {mergeMetroSubscriptionOverrides(METRO_SUBSCRIPTIONS, appContent?.items).map(g => (
            <div key={g.group} className="rounded-2xl bg-paper p-2.5 dark:bg-night space-y-1">
              <p className="font-extrabold text-xs text-brand">{g.group}</p>
              {g.items.map(it => <div key={it.label} className="text-xs"><div className="flex justify-between"><span>{it.label}</span><span className="font-bold">{it.price}</span></div>{(it.note||it.contentSource)&&<p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{it.note}{it.contentSource&&<>  <bdi dir="ltr">{it.contentSource.date}</bdi></>}</p>}</div>)}
            </div>
          ))}
        </div>
      )}
      {metroPanel === 'timeline' && (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 text-xs">
          <div className="flex gap-1.5">
            {[['line1',ts('الخط الأول')],['line2',ts('الخط الثاني')],['line3',ts('الخط الثالث')]].map(([lid,llbl]) => { const col=LINE_STYLE[lid].color; return (
              <button key={lid} type="button" onClick={() => setTlLine(lid)} className={'min-h-11 flex-1 whitespace-nowrap rounded-xl py-1.5 font-extrabold text-xs ' + (tlLine === lid ? 'text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')} style={tlLine === lid ? { backgroundColor: col } : undefined}>{llbl}</button>
            )})}
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-2 border-r-2" style={{ borderColor: LINE_STYLE[tlLine].color }}>
            {metroStationsView.filter(s => s.lines.includes(tlLine)).map(s => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <span className="font-bold">● {fixHamza(s.name)}</span>
                {s.lines.length > 1 && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand-ink dark:bg-brand/15 dark:text-mint">{ts('محطة تبادلية')}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {!!saved.length&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
        <p className="text-xs font-bold">{ts('مشاويرك المحفوظة:')}</p>
        {saved.map(t=><div key={t.id} onClick={()=>{haptic(8);setFromSt(t.from);setToSt(t.to)}} className="flex justify-between items-center rounded-2xl bg-paper p-3 text-xs cursor-pointer dark:bg-night active:scale-[0.99] transition-transform">
          <span className="font-semibold">{t.from} ← {t.to} ({t.fare}{" "}{ts("ج ·")}{" "}{arabicCount(t.count,STATION_COUNT)})</span>
          <button onClick={e=>{e.stopPropagation();const nx=saved.filter(x=>x.id!==t.id);setSaved(nx);try{localStorage.setItem('rfq_metro_saved',JSON.stringify(nx))}catch{}}} aria-label={ts("حذف المشوار المحفوظ")} className="grid min-h-11 min-w-11 shrink-0 place-items-center text-slate-400 hover:text-red-600"><Trash2 size={14} aria-hidden="true"/></button>
        </div>)}
      </div>}

      {!!tripLogs.length&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-extrabold text-nile dark:text-mint"><BookText size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/>{" "}{lang==='en' ? <>My trip expenses ({tripLogs.length})</> : <>سجل مصاريف مشاويري ({arabicCount(tripLogs.length,TRIP_COUNT)})</>}</span>
          <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-extrabold text-brand-ink">{ts("الإجمالي:")}{" "}{totalLoggedSpend}{" "}{ts("ج.م")}</span>
        </div>
        {tripLogArchive.count>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{ts("آخر")}{" "}{TRIP_LOG_LIMIT}{" "}{ts("رحلة محفوظة بالتفصيل؛")}{" "}{arabicCount(tripLogArchive.count,TRIP_COUNT)}{" "}{ts("أقدم محسوبة في الإجمالي.")}</p>}
        <div className="max-h-36 overflow-y-auto space-y-1">
          {tripLogs.map(lg=>(
            <div key={lg.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-1.5 dark:bg-night">
              <span className="font-semibold">{lg.label}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-brand">{lg.cost}{" "}{ts("ج")}</span>
                <button type="button" onClick={()=>{const nx=tripLogs.filter(x=>x.id!==lg.id);setTripLogs(nx);try{localStorage.setItem('rfq_transit_expense_log',JSON.stringify(nx))}catch{}
                  // Same reason as the basket: a row that only stops being here is a row the restore
                  // brings back. The delete has to reach the account as a tombstone, not as a gap.
                  import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',[lg],'rfq_transit_expense_log')).catch(()=>{})}} aria-label={ts("حذف سجل المصروف")} className="grid min-h-11 min-w-11 shrink-0 place-items-center text-slate-400 hover:text-rose-600"><Trash2 size={12} aria-hidden="true"/></button>
              </div>
            </div>
          ))}
        </div>
      </div>}

    </div>}

    {sub==='brt'&&<div className="w-full min-w-0 space-y-3">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {/* The route name sat inside a 40px circle meant for an icon, so a long name spilled over the line
                under it. It is a heading now, with the meta line under it. */}
            <h3 className="text-base font-extrabold text-nile dark:text-white">{BRT_ROUTE.name}</h3>
            <p className="text-xs text-slate-500">{countIn(lang, BRT_ROUTE.stations.length, STATION_COUNT, {one:'station', many:'stations'})}{" "}{ts("في بياناتنا · طول المسار")}{" "}{BRT_ROUTE.lengthKm}{" "}{ts("كم · 24 ساعة على 3 دوريات (صفحة بوابة محافظة القاهرة، آخر تحديث على الصفحة: يونيو 2026، اتقرأت 09/12/2026)")}</p>
          </div>
          <span className="rounded-full bg-mint-wash px-2.5 py-1 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{brtFareRange}</span>
        </div>
        <div className="rounded-2xl bg-paper p-3 dark:bg-night space-y-2.5 text-xs">
          <p className="font-extrabold text-nile dark:text-mint"><Calculator size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {ts('حاسبة مسار وتذكرة الأتوبيس الترددي')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select value={brtFrom} onChange={e=>setBrtFrom(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-white p-2 text-xs font-bold dark:border-night-line dark:bg-night-2">
              {BRT_ROUTE.stations.map(s=><option key={s} value={s}>{ts("من:")}{" "}{s}</option>)}
            </select>
            <select value={brtTo} onChange={e=>setBrtTo(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-white p-2 text-xs font-bold dark:border-night-line dark:bg-night-2">
              {BRT_ROUTE.stations.map(s=><option key={s} value={s}>{ts("إلى:")}{" "}{s}</option>)}
            </select>
          </div>
          {(BRT_ROUTE.stationHints?.[brtFrom]||BRT_ROUTE.stationHints?.[brtTo])&&<p className="text-xs text-slate-500">{[BRT_ROUTE.stationHints?.[brtFrom]&&ts('من {station}: {hint}', {station: brtFrom, hint: BRT_ROUTE.stationHints[brtFrom]}),BRT_ROUTE.stationHints?.[brtTo]&&ts('إلى {station}: {hint}', {station: brtTo, hint: BRT_ROUTE.stationHints[brtTo]})].filter(Boolean).join(' · ')}</p>}
          {brtSolved&&(
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2.5 dark:bg-night-2">
              <div className="flex flex-wrap items-center gap-2">
                {brtSolved.fare!=null
                  ?<span className="rounded-full bg-brand px-3 py-1 font-extrabold text-white">{ts("التذكرة:")}{" "}{brtSolved.fare}{" "}{ts("ج.م")}</span>
                  :<span className="rounded-full bg-slate-200 px-3 py-1 font-extrabold text-slate-600 dark:bg-night dark:text-slate-300">{ts('التذكرة: راجع المحطة')}</span>}
                <span className="font-bold">{countIn(lang, brtSolved.count, STATION_COUNT, {one:'station', many:'stations'})} · ~{ts("{minutes} دقيقة", {minutes: brtSolved.minutes})}</span>
              </div>
              {brtSolved.fare!=null&&<button type="button" onClick={()=>logTripExpense(ts('ترددي BRT: {from} ← {to}', {from: brtFrom, to: brtTo}),brtSolved.fare)} className="min-h-11 rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand-ink">{ts('+ سجل التكلفة')}</button>}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BRT_ROUTE.fares.map(f=><span key={f.label} className="rounded-xl bg-paper px-2.5 py-1 text-xs font-bold dark:bg-night">{f.label}: <span className="text-brand">{f.price}</span></span>)}
          {BRT_ROUTE.faresNote&&<span className="text-xs text-slate-500 dark:text-slate-400">{BRT_ROUTE.faresNote}</span>}
        </div>
        <input value={brtQ} onChange={e=>setBrtQ(e.target.value)} placeholder={ts("ابحث باسم محطة الأتوبيس الترددي (مثال: عدلي منصور، المعادي، المريوطية)...")} className="min-h-11 w-full rounded-xl border border-softgray bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night"/>
      </div>
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-0">
        {filteredBrt.map((s,idx)=><div key={s} className="flex items-stretch gap-3">
          <div className="flex flex-col items-center w-4 shrink-0">
            <span className="mt-1.5 h-3 w-3 rounded-full bg-brand shrink-0"/>
            {idx<filteredBrt.length-1&&<span className="w-0.5 flex-1 my-0.5 bg-brand/40 min-h-[14px]"/>}
          </div>
          <div className="flex flex-1 items-center justify-between gap-2 pb-2.5"><div className="min-w-0"><p className="text-xs font-semibold">{idx+1}. {s}{BRT_ROUTE.stationHints?.[s]?` (${BRT_ROUTE.stationHints[s]})`:""}</p>{BRT_ROUTE.stationHints?.[s]&&<p className="mt-0.5 text-xs text-slate-500">{BRT_ROUTE.stationHints[s]}</p>}</div>{brtStationMapUrl(s)&&<a href={brtStationMapUrl(s)} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-paper px-2 py-0.5 text-xs font-bold text-brand dark:bg-night">{ts('موقعها ↗')}</a>}</div>
        </div>)}
      </div>
    </div>}

    {(sub==='lrt'||sub==='monorail')&&<div className="w-full min-w-0 space-y-3">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 text-xs">
        <p className="font-extrabold text-nile dark:text-mint"><TramFront size={16} className="mr-1 inline" aria-hidden="true"/>{ts('حاسبة رحلات قطار العاصمة والمونوريل')}</p>
        <div className="flex flex-wrap gap-1.5">
          {LRT_AND_MONORAIL.map(n=>(
            <button key={n.id} type="button" onClick={()=>{setLrtNet(n.id);setLrtFrom(n.stations[0]?.name||'');setLrtTo(n.stations[Math.min(5,n.stations.length-1)]?.name||'')}} className={'min-h-11 rounded-xl px-3 py-1.5 text-xs font-bold '+(lrtNet===n.id?'bg-brand text-white':'bg-paper text-nile dark:bg-night dark:text-slate-300')}>
              {n.id==='lrt'?ts('قطار العاصمة'):n.id==='monorail_east'?ts('مونوريل شرق النيل'):ts('مونوريل غرب النيل')}
            </button>
          ))}
        </div>
        {(()=>{
          const curNet=LRT_AND_MONORAIL.find(n=>n.id===lrtNet)||LRT_AND_MONORAIL[0]
          return <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select value={lrtFrom} onChange={e=>setLrtFrom(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-paper p-2 text-xs font-bold dark:border-night-line dark:bg-night">
              {curNet.stations.map(s=><option key={s.name} value={s.name}>{ts("من:")}{" "}{fixHamza(s.name)}</option>)}
            </select>
            <select value={lrtTo} onChange={e=>setLrtTo(e.target.value)} className="min-h-11 rounded-xl border border-softgray bg-paper p-2 text-xs font-bold dark:border-night-line dark:bg-night">
              {curNet.stations.map(s=><option key={s.name} value={s.name}>{ts("إلى:")}{" "}{fixHamza(s.name)}</option>)}
            </select>
          </div>
        })()}
        {lrtSolved&&(
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper p-2.5 dark:bg-night">
              <div className="flex flex-wrap items-center gap-2">
                {lrtSolved.fare===null
                  ?<span className="rounded-full bg-slate-200 px-3 py-1 font-extrabold text-slate-600 dark:bg-night dark:text-slate-300">{lang==='en' ? <>Fare for {lrtSolved.operatorLabel} is not published on an official page</> : <>تعريفة {lrtSolved.operatorLabel} مش معلنة على صفحة رسمية</>}</span>
                  :<span className="rounded-full bg-brand px-3 py-1 font-extrabold text-white">{ts("تذكرة")}{" "}{lrtSolved.operatorLabel}: {lrtSolved.fare}{" "}{ts("ج.م")}</span>}
                <span className="font-bold">{countIn(lang, lrtSolved.count, STATION_COUNT, {one:'station', many:'stations'})} · ~{ts("{minutes} دقيقة", {minutes: lrtSolved.minutes})}</span>
              </div>
              {lrtSolved.fare!==null&&<button type="button" onClick={()=>logTripExpense(`${lrtSolved.from} ← ${lrtSolved.to}`,lrtSolved.fare)} className="min-h-11 rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand-ink">{ts('+ سجل التكلفة')}</button>}
            </div>
            {lrtSolved.otherFareUnpublished&&<p data-testid="lrt-interchange-note" className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('{stations} تبادلية مع المونوريل، وتعريفة المونوريل مش معلنة على صفحة رسمية — السعر فوق تذكرة {operator} لوحده، ولو كملت بالمونوريل دي تذكرة تانية.', {stations: lrtSolved.interchangeStations.join(ts('، ')), operator: ts(lrtSolved.operatorLabel)})}</p>}
          </div>
        )}
      </div>
      {LRT_AND_MONORAIL.map(n=><div key={n.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 text-xs">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 text-base font-extrabold leading-6 text-nile dark:text-white">{n.name}</h3>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-mint-wash px-3 py-1 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{countIn(lang, n.stations.length, STATION_COUNT, {one:'station', many:'stations'})}</span>
        </div>
        {n.fares&&<p className="text-brand font-bold">{n.fares}</p>}
        {n.faresUnannounced&&<p data-testid="lrt-fare-unannounced" className="font-bold text-ink/80 dark:text-white/80">{ts('التعريفة مش معلنة على صفحة رسمية.')}</p>}
        {n.faresPageUrl&&<p data-testid="lrt-fare-page" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('آخر صفحة رسمية اتقرأت:')} <a href={n.faresPageUrl} target="_blank" rel="noreferrer" className="underline">{ts('صفحة المونوريل على بوابة محافظة القاهرة')}</a>{ts('، ')} <bdi dir="auto">{arDate(n.faresPageReadAt, lang)}</bdi> {ts('— بتنشر المحطات ومش بتنشر التعريفة.')}</p>}
        {n.hours&&<p className="text-ink/80 dark:text-white/80">{n.hours}</p>}
        <div className="flex flex-wrap gap-4">{n.stations.map((s,i)=>{const hasXY=hasCatalogCoordinates(s);const Tag=hasXY?'a':'span';return <Tag key={i} {...(hasXY?{href:`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`,target:'_blank',rel:'noreferrer'}:{})} title={s.hub||s.name} className="relative inline-flex items-center gap-1 rounded-xl bg-paper border border-slate-200 px-2.5 py-1.5 font-semibold after:absolute after:inset-x-0 after:-inset-y-[7px] after:content-[''] dark:bg-night dark:border-night-line"><MapPin size={12} className="text-brand"/><span>{fixHamza(s.name)}</span>{s.hub&&<span className="rounded bg-amber-100 px-1 text-xs font-bold text-amber-800">{ts('تبادلية')}</span>}</Tag>})}</div>
      </div>)}
    </div>}

    {sub==='community'&&(()=>{
      // A governorate chip appears when that governorate has at least one SOURCED hub, not when it has
      // a hub: a chip over an unsourced card would advertise coverage the app does not have.
      const hubCities=[ALL,...[...new Set(allHubs.filter(h=>h.verification&&h.verification.source).map(h=>h.city).filter(Boolean))]]
      const centreList=(()=>{const seen=[];for(const h of allHubs){if(!hubMatchesCity(h,hubCity)||!h.centre)continue;if(!seen.includes(h.centre))seen.push(h.centre)}return seen})()
      const fHubs=allHubs.filter(h=>hubMatchesCity(h,hubCity)&&hubMatchesSearch(h,hubQ)&&(hubCentre===ALL||h.centre===hubCentre)).slice().sort((a,b)=>(a.centreOrder??999)-(b.centreOrder??999))
      // The Delta's unit is the CENTRE, not the city: Zagazig has eight terminals and every other
      // centre has one or two, so a flat list of 28 is grouped by the centre the directory files them under.
      const centreCount=(()=>{const m={};for(const h of fHubs){const k=h.centre||'';m[k]=(m[k]||0)+1}return m})()
      const groupByCentre=Object.keys(centreCount).filter(k=>k).length>1
      const citySourced=(()=>{const m={};for(const h of allHubs){if(h.city&&h.verification&&h.verification.source)m[h.city]=(m[h.city]||0)+1}return m})()
      // One caveat belongs to the source, not to every card: when the cards on screen all come from the
      // same document, the sentence and its URL are said once above the grid instead of eight times inside it.
      const sharedSource=(()=>{const srcs=[];for(const h of fHubs){const src=h.verification&&h.verification.source;if(src)srcs.push(src)}
        return srcs.length>1&&srcs.every(x=>x===srcs[0])?fHubs.find(h=>h.verification.source===srcs[0]).verification:null})()
      return <div className="w-full min-w-0 space-y-4">
        <CommunityTransit openSignal={suggestSignal} activeMode={sub} lang={lang}/>
        <TransferTips/>
        <NileBusCard/>
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-sm text-nile dark:text-white flex items-center gap-1.5"><Bus size={16} className="text-brand"/>{ts("دليل المواقف الكبرى والميكروباصات (")}{arabicCount(fHubs.length,RECORD_COUNT)})</h3>
          </div>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('سجلات مرجعية قد تتكرر فيها أسماء المواقف، ومش ضمان لتشغيل الخطوط حاليًا. راجع المكان والخط قبل التحرك.')}</p>
          <input value={hubQ} onChange={e=>setHubQ(e.target.value)} placeholder={ts("ابحث باسم الموقف أو الوجهة...")} className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs outline-none focus:border-brand dark:border-night-line dark:bg-night"/>
          <div className="flex flex-wrap gap-1.5">
            {hubCities.map(c=><button key={c} type="button" onClick={()=>{setHubCity(c);setHubCentre(ALL)}} className={'inline-flex min-h-11 items-center rounded-full px-3 py-1 text-xs font-bold '+(hubCity===c?'bg-brand text-white':'bg-paper text-nile dark:bg-night dark:text-slate-300')}>{c===ALL?c:`${c} · ${citySourced[c]||0}`}</button>)}
          </div>
          {centreList.length>1&&<select aria-label={ts("اختار المركز")} value={hubCentre} onChange={e=>setHubCentre(e.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold outline-none focus:border-brand dark:border-night-line dark:bg-night">
            <option value={ALL}>{ts("كل المراكز (")}{centreList.length})</option>
            {centreList.map(c=><option key={c} value={c}>{c}</option>)}
          </select>}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {fHubs.map((h,i)=><Fragment key={h.uiKey}>{groupByCentre&&(i===0||fHubs[i-1].centre!==h.centre)&&<div className="sm:col-span-2 mt-2 text-xs font-extrabold text-nile dark:text-white">{(h.centre||ts('بدون مركز'))} · {centreCount[h.centre||'']||1}{" "}{ts("موقف")}</div>}<div key={h.uiKey} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1.5 dark:border-night-line dark:bg-night">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-nile dark:text-white">{h.hub}</span>
                <span className="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand-ink">{h.locationLabel}</span>
              </div>
              {h.place&&!placeAddsNothing(h.place,h.hub)&&<p className="text-xs font-semibold text-nile dark:text-slate-200">{h.place}</p>}
              {hubLabelClash.has(hubLabelKey(h))&&h.centre&&<p data-testid="hub-centre" className="text-xs font-semibold text-slate-600 dark:text-slate-300">{h.centre}</p>}
              {h.verification&&h.verification.source
                ? <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">{ts("الخطوط:")}{" "}{(h.routes||[]).join(' · ')}</p>
                : <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">{ts('مفيش مصدر رسمي للموقف ده لحد الآن، فالخطوط والاتجاهات مش معروضة.')}</p>}
              <div className="flex items-start justify-between gap-2 text-xs text-slate-500 pt-0.5">
                <span className="min-w-0">{h.fareVerifiedAt?<>{ts('الأجرة:')} <strong className="text-brand">{h.fare}</strong></>:ts('الأجرة غير موثقة حالياً')}</span>
                {h.verification&&h.verification.source&&h.lat&&h.lng&&<a href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`} target="_blank" rel="noreferrer" className="shrink-0 whitespace-nowrap font-bold text-brand underline">{ts('الاتجاهات ↗')}</a>}
              </div>
              {h.unconfirmed&&!(h.verification&&h.verification.status==='official')&&!(sharedSource&&h.verification&&h.verification.source===sharedSource.source)&&<p data-testid="hub-unconfirmed" className="text-xs text-amber-800 dark:text-amber-200">{ts('بيانات الموقف مش من جهة رسمية — راجع المحطة قبل ما تتحرك.')}</p>}
              {h.contentEdit&&<p data-testid="hub-manual-entry" className="text-xs text-amber-800 dark:text-amber-200">{ts("تعديل يدوي ·")}{" "}{arDate(h.contentEdit.sourceDate, lang)}{ts(". راجع المحطة قبل التحرك.")}</p>}
              {h.note&&h.verification&&h.verification.source&&!(sharedSource&&h.verification.source===sharedSource.source)&&<p className="text-xs text-slate-400">{h.note}</p>}
            </div></Fragment>)}
          </div>
        </div>
      </div>
    })()}
    {sub==='buses'&&<div className="w-full min-w-0 space-y-3">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-nile dark:text-white flex items-center gap-1.5"><Bus size={16} className="text-brand"/>{ts("أتوبيسات النقل العام ومواصلات مصر (")}{arabicCount(allBuses.length,LINE_COUNT)})</h3>
            <p className="text-xs text-slate-500">{ts('الخطوط مرجعية، واللي ليه أجرة موثقة حديثة فوق. اتأكد من تشغيل الخط قبل التحرك.')}</p>
          </div>
          <input value={busQ} onChange={e=>setBusQ(e.target.value)} placeholder={ts("ابحث برقم الأتوبيس أو المنطقة...")} className="min-h-11 w-full sm:w-56 rounded-xl border border-line bg-paper px-3 py-1.5 text-xs outline-none focus:border-brand dark:border-night-line dark:bg-night"/>
        </div>
        <div data-testid="bus-fare-filter" className="flex flex-wrap gap-1.5">
          {[['all',ts('كل الخطوط')],['fare',ts('الأجرة موثقة')]].map(([key,label])=><button key={key} type="button" onClick={()=>setBusFareView(key)} className={'inline-flex min-h-11 items-center rounded-full px-3 py-1 text-xs font-bold '+(busFareView===key?'bg-brand text-white':'bg-paper text-nile dark:bg-night dark:text-slate-300')}>{label}</button>)}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {busRuns.length===0&&<p data-testid="bus-search-empty" className="rounded-2xl border border-softgray bg-paper p-3 text-xs leading-5 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">{busFareView==='fare'?ts('مفيش خط بالأجرة الموثقة في البحث ده. جرّب تمسح البحث أو ترجّع الفلتر على «كل الخطوط».'):ts('مفيش خط بالرقم أو المنطقة دي. جرّب رقم تاني، أو امسح البحث وشوف كل الخطوط.')}</p>}
          {busRuns.map(run=><Fragment key={`run:${run.key}:${run.rows[0].id||run.rows[0].no}`}>
            <BusProvenanceGroup note={run.groupNote}/>
            {run.rows.map(b=>b.compact?<CompactBusRow key={b.id||b.no} row={b}/>:(
            <div key={b.id||`${b.no}|${b.from}|${b.to}`} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1 dark:border-night-line dark:bg-night">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <BusBadge row={b}/>
                  <BusOperator row={b}/>
                </span>
                <BusFare row={b}/>
              </div>
              {String(b.route||'').trim()?<p className="text-xs text-slate-600 dark:text-slate-300 leading-5">{b.route}<BusSourceTierLine row={b}/></p>:<BusSourceTierLine row={b}/>}
              <BusRouteDetail row={b}/>
              <BusPrintedRoute row={b}/>
              {b.note&&b.sourceTier!=='community'&&<p className="text-xs text-slate-500 dark:text-slate-400">{b.note}</p>}
              {b.contentEdit&&<p data-testid="bus-manual-entry" className="text-xs text-amber-800 dark:text-amber-200">{ts('تعديل يدوي ·')} <bdi dir="auto" className="whitespace-nowrap">{arDate(b.contentEdit.sourceDate, lang)}</bdi>{ts('. المصدر القديم مش تأكيد للمسار الجديد.')}</p>}
              {b.unconfirmed&&!b.contentEdit&&b.sourceTier!=='community'&&<p data-testid="bus-unconfirmed" className="text-xs text-amber-800 dark:text-amber-200">{ts('بيانات الخط مش من جهة رسمية — راجع المحطة قبل ما تتحرك.')}</p>}
              <BusSourceStatus row={b}/>
              {b.sourceTier!=='community'&&<BusProvenanceNote row={b} grouped={!!run.groupNote}/>}
            </div>
            ))}
          </Fragment>)}
        </div>
      </div>
    </div>}
    {sub==='community'&&<MicrobusLines lang={lang}/>}
    {['trains','intercity'].includes(sub)&&shareStatus&&<p role="alert" className="text-xs text-red-700 dark:text-red-300">{shareStatus}</p>}
    {sharePick&&<div role="dialog" aria-modal="true" aria-label={ts("شكل بطاقة المشاركة")} data-testid="share-aspect-sheet" onClick={()=>setSharePick(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3">
      <div onClick={e=>e.stopPropagation()} className="w-full max-w-md space-y-2 rounded-3xl bg-white p-4 dark:bg-night-2">
        <p className="text-sm font-extrabold text-nile dark:text-white">{ts('شكل البطاقة')}</p>
        <div className="grid grid-cols-2 gap-2">{[['16:9',ts('عريض')],['1:1',ts('مربع')],['4:5',ts('طولي')],['9:16',ts('ستوري')]].map(([ratio,name])=><button key={ratio} type="button" onClick={()=>runShareTripCard(sharePick.card,sharePick.filename,sharePick.title,ratio)} className={'min-h-11 rounded-xl px-3 text-xs font-bold '+(shareAspect===ratio?'bg-nile text-white dark:bg-brand-deep':'bg-paper text-nile dark:bg-night dark:text-slate-100')}>{name} <bdi dir="ltr">{ratio}</bdi></button>)}</div>
        <button type="button" onClick={()=>setSharePick(null)} className="min-h-11 w-full rounded-xl border border-line text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{ts('إلغاء')}</button>
      </div>
    </div>}
    {/* 9 Dec, the eye pass: on the metro screen the governorate tariff card sat above the station picker, so
        the first thing a rider met was a decree table instead of «من فين لـ فين». It closes the metro screen now. */}
    {sub==='metro'&&<GovTariffCard lang={lang}/>}
    {sub==='trains'&&<div className="w-full min-w-0 space-y-3">
      {/* The tab opens on the railway's own day board for today: every train on the route, its seats in
          each class, its fares, and its stops with their times. The recorded reads of 22–24 November are
          folded under it and say which days they hold, so nobody reads an old read as today's timetable. */}
      {focusStationUnknown&&<p role="alert" data-testid="trains-focus-unknown" className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{ts('مش لاقيين محطة اسمها «')}<bdi>{focusStationName}</bdi>{ts('» في محطات الحجز الرسمي، فالمسار اللي تحت زي ما هو. اختار المحطة من صندوق البحث.')}</p>}
      <TrainsSearch lang={lang} from={trainRoute.from} to={trainRoute.to} date={trainRoute.date}
        onChange={patch=>setTrainRoute(cur=>({...cur,...patch}))}
        onSearch={()=>setTrainSearchTick(n=>n+1)}
        onOpenFilters={()=>setFiltersOpen(true)}
        filterCount={(trainFilters.period!=='all'?1:0)+(trainFilters.klass!=='all'?1:0)+(trainFilters.sort!=='time'?1:0)+(trainFilters.boardKlass?1:0)+(trainFilters.availableOnly?1:0)}/>
      <EnrDayBoard lang={lang} fromName={trainRoute.from} toName={trainRoute.to} date={trainRoute.date}
        klass={trainFilters.boardKlass} availableOnly={trainFilters.availableOnly} searchTick={trainSearchTick}
        trainNotes={siteContent?.trainNotes}
        onClasses={setBoardClasses}
        onKlass={name=>setTrainFilters(cur=>({...cur,boardKlass:name}))}
        onClearFilters={()=>setTrainFilters(cur=>({...cur,boardKlass:'',availableOnly:false}))}
        onDateChange={next=>setTrainRoute(cur=>({...cur,date:next}))}/>
      <RailJourneyFinder lang={lang} from={trainRoute.from} to={trainRoute.to} date={trainRoute.date} searchTick={trainSearchTick}/>
      <details className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night-2">
        <summary className="min-h-11 cursor-pointer text-sm font-extrabold text-nile dark:text-white">{trEn('القراءات المسجّلة من الموقع الرسمي', lang)}{enrSampleDays()?` (${enrSampleDays()})`:ts(' (أيام سابقة)')}</summary>
        <div className="mt-3 space-y-3">
          <EnrDatedSamples period={trainFilters.period} klass={trainFilters.klass} sort={trainFilters.sort} fromName={trainRoute.from} toName={trainRoute.to} remoteRows={remoteTransit}/>
        </div>
      </details>
      <TrainsFilters lang={lang} open={filtersOpen} onClose={()=>setFiltersOpen(false)} value={trainFilters} boardClasses={boardClasses} readClasses={TRAIN_CLASSES}
        onChange={patch=>setTrainFilters(cur=>({...cur,...patch}))}
        onClear={()=>setTrainFilters({period:'all',klass:'all',sort:'time',boardKlass:'',availableOnly:false})}/>
    </div>}

    {picker&&<div onClick={()=>setPicker(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div ref={pickerRef} role="dialog" aria-modal="true" aria-label={picker==='from'?ts('محطة الركوب'):ts('محطة النزول')} onClick={e=>e.stopPropagation()} style={{height:sheetTall?'92vh':'70vh'}} className="rf-sheet-panel flex max-h-[92vh] w-full max-w-md flex-col rounded-t-3xl bg-white p-4 shadow-xl dark:bg-night-2 sm:rounded-3xl space-y-3">
        <div role="button" tabIndex={0} aria-label={ts("اسحب القائمة لتكبيرها أو تصغيرها")}
          onPointerDown={e=>{sheetDrag.current={y:e.clientY}}}
          onPointerMove={e=>{if(!sheetDrag.current)return;const dy=e.clientY-sheetDrag.current.y;if(dy<-40){setSheetTall(true);sheetDrag.current=null}else if(dy>40){setSheetTall(false);sheetDrag.current=null}}}
          onPointerUp={()=>{sheetDrag.current=null}}
          onPointerCancel={()=>{sheetDrag.current=null}}
          onClick={()=>setSheetTall(v=>!v)}
          className="mx-auto mb-1 flex h-6 w-16 shrink-0 cursor-grab touch-none items-center justify-center rounded-full bg-slate-200 dark:bg-night">
          <span className="h-1.5 w-10 rounded-full bg-slate-400 dark:bg-slate-500"/>
        </div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold">{picker==='from'?ts('اختر محطة الركوب'):ts('اختر محطة النزول')}</h3>
          <button onClick={()=>setPicker(null)} className="min-h-11 rounded-xl bg-slate-100 p-1.5 dark:bg-night" aria-label={ts("إغلاق")}><X size={16}/></button>
        </div>
        <div className="rf-field flex items-center gap-2 rounded-xl border border-softgray bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
          <Search size={15} className="text-slate-400"/>
          <input autoFocus type="search" aria-label={ts("اسم محطة المترو")} value={stQ} onChange={e=>setStQ(e.target.value)} placeholder={ts("اكتب اسم المحطة...")} className="min-h-11 w-full bg-transparent text-xs outline-none"/>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[['all',ts('الكل')],['line1',ts('الخط 1')],['line2',ts('الخط 2')],['line3',ts('الخط 3')],...(incLine4?[['line4',ts('الخط 4')]]:[])].map(([lk,ll])=>
            <button key={lk} onClick={()=>setStLine(lk)} className={'inline-flex min-h-11 items-center rounded-full px-3 py-1 text-xs font-bold '+(stLine===lk?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{ll}</button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto space-y-1">
          {pickerStations.map(s=><button key={s.name} onClick={()=>{haptic(8);if(picker==='from')setFromSt(s.name);else setToSt(s.name);setPicker(null)}} className="min-h-11 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-xs font-bold hover:bg-paper dark:hover:bg-night">
            <span>{fixHamza(s.name)}</span>
            <span className="flex gap-1">{s.lines.map(l=><span key={l} className={'h-2.5 w-2.5 rounded-full '+(LINE_STYLE[l]?.dot||'bg-slate-400')}/>)}</span>
          </button>)}
          {!pickerStations.length&&<p role="status" className="py-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{stQ.trim()?ts('مفيش محطة بالاسم ده. جرّب حروف أقل.'):ts('مفيش محطات على الخط ده. اختار «الكل».')}</p>}
        </div>
      </div>
    </div>}

    {sub==='intercity'&&(()=>{
      const allIc=mergeById(INTERCITY_BUSES,remoteIntercity,{validate:(row,cloud)=>rowPasses('intercityData',row)&&intercityFarePasses(cloud||row)})
      // الحقول الناقصة في الصف بالاسم، عشان البطاقة تقول الناقص إيه بدل ما القارئ يخمّنه.
      const icMissingFields=x=>[x.fareVerifiedAt?null:ts('السعر'),String(x.stations||'').trim()?null:ts('المحطات'),x.scheduleVerifiedAt?null:ts('المواعيد')].filter(Boolean)
      // صف من غير سعر موثّق ومن غير محطات مش بيفيد حد: بيتشال من القسم خالص.
      // اللي عنده سعر ومحطات وناقصه المواعيد بيفضل ظاهر، وعليه وسم «بيانات ناقصة».
      const visibleIc=allIc.filter(x=>x.fareVerifiedAt||String(x.stations||'').trim())
      const companies=[ALL,...Array.from(new Set(visibleIc.map(x=>x.company).filter(Boolean)))]
      const froms=[ALL,...Array.from(new Set(visibleIc.map(x=>x.from).filter(Boolean)))]
      const tos=[ALL,...Array.from(new Set(visibleIc.map(x=>x.to).filter(Boolean)))]
      const filtered=visibleIc.filter(x=>{
        if(icCompany!==ALL&&x.company!==icCompany)return false
        if(icFrom!==ALL&&x.from!==icFrom)return false
        if(icTo!==ALL&&x.to!==icTo)return false
        return wordsMatch([x.company,x.route,x.to,x.from].filter(Boolean).join(' '),icQ)
      })
      const icNarrowed=!!icQ.trim()||icFrom!==ALL||icTo!==ALL||icCompany!==ALL
      const icGroups=IC_REGION_ORDER.map(name=>({name,rows:filtered.filter(x=>icRegionOf(x.to)===name)})).filter(g=>g.rows.length)
      return <div className="w-full min-w-0 space-y-3">
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-nile dark:text-mint">{ts('أتوبيسات السفر بين المحافظات')}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ts('كل شركات الأتوبيس بين المحافظات — اختر من وإلى أو ابحث بالشركة')}</p>
            </div>
            {!icQ.trim()&&<span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand-ink">{arabicCount(filtered.length,LINE_COUNT)}</span>}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select value={icFrom} onChange={e=>setIcFrom(e.target.value)} className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
              {froms.map(f=><option key={f} value={f}>{f===ALL?ts('من: الكل'):ts('من: {from}', {from: icFromLabel(f)})}</option>)}
            </select>
            <select value={icTo} onChange={e=>setIcTo(e.target.value)} className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
              {tos.map(t=><option key={t} value={t}>{t===ALL?ts('إلى: الكل'):ts('إلى: {to}', {to: t})}</option>)}
            </select>
            <select value={icCompany} onChange={e=>setIcCompany(e.target.value)} className="min-h-11 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night">
              {companies.map(c=><option key={c} value={c}>{c===ALL?ts('الشركة: الكل'):c}</option>)}
            </select>
          </div>
          <div className="relative">
            <Search size={15} className="absolute right-3 top-3 text-slate-400"/>
            <input value={icQ} onChange={e=>setIcQ(e.target.value)} placeholder={ts("ابحث باسم مدينة أو شركة...")} className="min-h-11 w-full rounded-2xl border border-line bg-paper pr-9 pl-3 py-2 text-xs dark:border-night-line dark:bg-night"/>
          </div>
          {froms.some(f=>f!==ALL&&IC_FROM_KIND[f])&&<p data-testid="intercity-cairo-entrances" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('الكلمة اللي بعد اسم المدخل بتقول نوع المكان: موقف (موقف أتوبيسات) · محطة (محطة مترو أو سكة حديد) · ميدان. المدخل اللي من غير كلمة هو نقطة القيام اللي الشركة كتبتها من غير تحديد مدخل، فاتأكد منه قبل التحرك.')}</p>}
        </div>
        {!filtered.length&&<div role="status" data-testid="intercity-empty"><EmptyState title={ts("مفيش خط بالسكة دي.")} description={ts("جرّب تمسح البحث أو ترجّع الفلاتر على «الكل».")} action={<button type="button" onClick={()=>setIcQ('')} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-xs font-bold text-white">{ts('امسح البحث')}</button>}/></div>}
                {icGroups.map(g=>{const open=icNarrowed||!!icOpen[g.name];return <section key={g.name} data-testid="intercity-section" className="rounded-3xl bg-white p-3 shadow-sm dark:bg-night-2">
          <button type="button" onClick={()=>{haptic(6);setIcOpen(o=>({...o,[g.name]:!o[g.name]}))}} aria-expanded={open} className="min-h-11 flex w-full items-center justify-between gap-2 px-1 py-1 text-right">
            <span className="text-sm font-extrabold text-nile dark:text-mint">{g.name}</span>
            <span className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">{arabicCount(g.rows.length,LINE_COUNT)}<ChevronDown size={16} aria-hidden="true" className={'transition-transform '+(open?'rotate-180':'')}/></span>
          </button>
          {open&&<div className="mt-2 space-y-2">
          {orderBusesByFare(g.rows).map(item=><div key={item.id} className="rounded-2xl border border-line bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-sm text-nile dark:text-white">{item.company}</span>
            <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/15">{item.badge}</span>
          </div>
          {icMissingFields(item).length>0&&<p data-testid="intercity-incomplete" className="rounded-xl bg-amber-50 px-2 py-1 text-xs font-bold leading-5 text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">{ts("بيانات ناقصة:")}{" "}{icMissingFields(item).join(' · ')}{" "}{ts("— الباقي على موقع الشركة.")}</p>}
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{item.route}</p>{item.contentEdit?.verification==='unconfirmed'?<p data-testid="intercity-manual-entry" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{ts('اتعدّلت يدويًا ولسه ما اتأكدتش ·')} <bdi>{arDate(item.contentEdit.sourceDate, lang)}</bdi>{ts('. مش تأكيد سعر أو مقاعد أو جدول دائم.')}</p>:null}{item.catalogBatch&&<p className="text-xs text-amber-800 dark:text-amber-200">{ts('نص مسار من استيراد إداري مراجع، مش تأكيد جدول دائم أو سعر أو مقاعد.')}</p>}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {/* The number leads and its provenance sits under it in grey: a person reads «كام» first, then
                where the number came from. The note prints on the card, never behind a tap. */}
            {(()=>{const fd=splitPrintedFare(item.fare);return item.fareVerifiedAt
              ? <div data-testid="intercity-fare" className="w-full min-w-0">
                  <p data-testid="intercity-fare-amount" className="text-lg font-extrabold leading-7 text-nile dark:text-mint"><Coins size={15} className="ml-1 inline-block align-[-2px] text-brand" aria-hidden="true"/>{fd.amount}</p>
                  {/* The note prints without its parentheses: a wrapped parenthetical in an RTL line puts the
                      opening bracket at one edge and the closing one at the other, which reads as broken text.
                      A short qualifier and the day it priced need no brackets. */}
                  <p data-testid="intercity-fare-note" className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{fd.note.replace(/^\(|\)$/g,'')}{isValidHttpsUrl(item.sourceUrl)?null:<>{' '}{ts("· اتقرأت")}{" "}<bdi dir="auto">{arDate(item.fareVerifiedAt, lang)}</bdi></>}</p>
                  {item.fareDetail?<details className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <summary className="min-h-11 cursor-pointer font-bold">{ts('تفاصيل الدرجات')}</summary>
                    <p data-testid="intercity-fare-detail" className="mt-1 leading-5">{item.fareDetail}</p>
                  </details>:null}
                </div>
              : <strong className="text-brand">{ts('السعر الحالي غير موثق — راجع موقع الشركة')}</strong>})()}
          {(()=>{const tp=tripPricesFor(item,intercityTripPrices);if(!tp)return null
            return <div data-testid="intercity-trip-price" className="w-full rounded-xl border border-line bg-paper p-2 text-xs leading-6 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">
              <p className="font-bold text-nile dark:text-mint">{ts('سعر الرحلة · يوم')} <bdi dir="auto">{arDate(tp.travelDate, lang)}</bdi> {ts('· اتقرا')} <bdi dir="auto">{arDate(String(tp.readAt).slice(0,10))}</bdi></p>
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {tp.trips.map((t,i)=><li key={`${t.time}-${t.class || (t.price_from_egp ? 'from' : '')}-${i}`} className="whitespace-nowrap"><bdi dir="ltr">{t.time}</bdi> · {t.class ? <>{t.class} · <b className="text-brand">{t.price}</b> {ts('ج')}</> : <>{ts('من')} <b className="text-brand">{t.price_from_egp}</b> {ts('ج')}</>}</li>)}
              </ul>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{ts('سعر الرحلة مش أجرة الخط: ده سعر قيام يوم')} <bdi dir="auto">{arDate(tp.travelDate, lang)}</bdi> {ts('من بحث الشركة الرسمي، بيتغير ويتشال أول ما اليوم يعدّي.')}</p>
            </div>})()}
            <span data-testid="intercity-schedule">{scheduleLine(item)}</span>
            {routePriceLabel(item)&&<span data-testid="route-start-price" className="w-full font-bold text-amber-800 dark:text-amber-200">{routePriceLabel(item)}{routePriceDatesNote(item)&&<span data-testid="route-start-price-dates" className="block text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">{routePriceDatesNote(item)}</span>}</span>}
            {item.duration&&<span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true"/>{item.duration}</span>}
            {item.unconfirmed&&<span data-testid="intercity-unconfirmed" className="text-amber-800 dark:text-amber-200">{ts('بيانات الخط مش من جهة رسمية — راجع الشركة قبل ما تتحرك.')}</span>}
          </div>
          {(()=>{const n=SUPERJET_APP_NOTES[item.id];if(!n)return null;const m=SUPERJET_SAMPLE_24.meta
            // Every branch is a dictionary sentence with placeholders: the note used to be an Arabic template literal
            // inside a screen that switches language, so an English reader got the whole paragraph in Arabic (22 Dec).
            const money=(lo,hi)=>lo===hi?ts('{lo} ج.م',{lo}):ts('{lo} إلى {hi} ج.م',{lo,hi})
            const txt=n.k==='quote'?ts('في موقع الحجز الرسمي يوم {travelDate} (اتقرا {readOn}): {price} لراكب واحد ({rides} رحلة في النتيجة). عينة يوم واحد، مش سعر ثابت ولا تأكيد إن فيه مقاعد.',{travelDate:arDate(m.travelDate, lang),readOn:dmyAge(m.observedOn),price:money(n.lo,n.hi),rides:n.rides})
              :n.k==='multi'?ts('بحث موقع الحجز الرسمي ليوم {travelDate} (اتقرا {readOn}) لكل وجهة لوحدها من نقطة القيام المعروفة: {parts}. النتيجة الفاضية مش دليل إن الخط موقوف، والسعر عينة يوم واحد.',{travelDate:arDate(m.travelDate, lang),readOn:dmyAge(m.observedOn),parts:n.parts.map(([to,st,fare,dep])=>st==='quote'?ts('{to}: {fare} ج.م لراكب واحد، قيام {dep}',{to,fare,dep}):st==='catalog'?ts('{to}: مش مسجلة كمدينة في الموقع',{to}):ts('{to}: نتيجة فاضية',{to})).join(' · ')})
              :n.k==='empty'?ts('بحث موقع الحجز الرسمي ليوم {travelDate} (اتقرا {readOn}) رجّع نتيجة فاضية للخط ده. ده مش دليل إن الخط موقوف، راجع الموقع لتاريخ رحلتك.', {travelDate: arDate(m.travelDate, lang), readOn: dmyAge(m.observedOn)})
              :ts('المدينة دي مش مسجلة كمدينة رئيسية في موقع الحجز الرسمي وقت القراءة ({readOn})، فمفيش سعر مؤكد من هناك.', {readOn: dmyAge(m.observedOn)})
            return <p data-testid="superjet-app-note" className="rounded-xl bg-paper p-2 text-xs leading-relaxed text-slate-600 dark:bg-night dark:text-slate-300">{txt}</p>})()}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {isValidHttpsUrl(item.url)&&<a href={item.url} target="_blank" rel="noreferrer" className="min-h-11 inline-flex items-center gap-1 rounded-xl bg-paper px-3 py-2 text-xs font-bold text-brand hover:bg-brand/10 dark:bg-night"><ExternalLink size={12}/>{siteLabel(item.company)}</a>}
            <button type="button" onClick={()=>shareTripCard({title:item.company,from:item.from,to:item.to,price:item.fareVerifiedAt?item.fare:undefined,duration:item.duration,schedule:item.scheduleVerifiedAt?item.schedule:ts('راجع موقع الشركة'),note:item.route,modeLabel:ts('رحلات الأتوبيس')},`rafeeq-bus-${item.id||'route'}.png`,ts('{company} — رفيق', {company: item.company}))} className="min-h-11 inline-flex items-center gap-1 rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold text-brand-ink">{ts('معاينة البطاقة')}</button>
          </div>
        </div>)}
          </div>}
        </section>})}
      </div>
    })()}
    {sub==='intercity'&&<BusLiveTrips/>}
    {sub==='intercity'&&<TransportPrices kind="bus"/>}
    {metroMapOpen&&createPortal(<div ref={metroMapRef} role="dialog" aria-modal="true" aria-label={ts("خريطة مترو القاهرة")} onClick={()=>setMetroMapOpen(false)} style={{height:'100dvh',paddingTop:'max(12px, env(safe-area-inset-top))',paddingBottom:'max(12px, env(safe-area-inset-bottom))'}} className="fixed inset-x-0 top-0 z-[140] flex flex-col bg-black px-3 select-none">
      <div onClick={e=>e.stopPropagation()} className="flex flex-wrap items-center justify-between gap-2 pb-2.5 text-white">
        <span className="text-xs font-extrabold truncate"><MapIcon size={14} className="ml-1 inline" aria-hidden="true"/> {ts('خريطة مترو القاهرة (اسحب وكبّر بإصبعين)')}</span>
        <div className="flex shrink-0 items-center gap-1.5" dir="ltr">
          <button type="button" onClick={()=>setMetroZoom(z=>{const nz=Math.max(1,Number((z-0.4).toFixed(2)));if(nz===1)setMetroPan({x:0,y:0});return nz})} className="min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white active:bg-white/25">−</button>
          <button type="button" onClick={()=>{setMetroZoom(1);setMetroPan({x:0,y:0})}} className="min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white active:bg-white/25">{Math.round(metroZoom*100)}%</button>
          <button type="button" onClick={()=>setMetroZoom(z=>Math.min(5,Number((z+0.5).toFixed(2))))} className="min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white active:bg-white/25">+</button>
          <button type="button" onClick={()=>setMetroMapOpen(false)} className="min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm active:bg-rose-700" dir="rtl">{ts('✕ إغلاق')}</button>
        </div>
      </div>
      <div
        onClick={e=>e.stopPropagation()}
        onDoubleClick={toggleMetroZoom}
        onTouchStart={e=>{
          if(e.touches.length===2){
            const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)
            setTouchState({mode:'pinch',startDist:Math.max(10,d),startZoom:metroZoom})
          }else if(e.touches.length===1){
            setTouchState({mode:'pan',startX:e.touches[0].clientX-metroPan.x,startY:e.touches[0].clientY-metroPan.y})
          }
        }}
        onTouchMove={e=>{
          if(!touchState)return
          if(touchState.mode==='pinch'&&e.touches.length===2){
            const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)
            const nextZ=Math.min(5,Math.max(1,Number((touchState.startZoom*(d/touchState.startDist)).toFixed(2))))
            setMetroZoom(nextZ)
            if(nextZ===1)setMetroPan({x:0,y:0})
          }else if(touchState.mode==='pan'&&e.touches.length===1&&metroZoom>1){
            setMetroPan({x:e.touches[0].clientX-touchState.startX,y:e.touches[0].clientY-touchState.startY})
          }
        }}
        onTouchEnd={e=>{
          setTouchState(null)
          if(e.touches.length===0&&e.changedTouches.length===1&&touchState&&touchState.mode==='pan'){
            const now=Date.now();const last=window.__rfqMetroTap||0;window.__rfqMetroTap=now
            if(now-last<300){window.__rfqMetroTap=0;toggleMetroZoom()}
          }
        }}
        style={{touchAction:'none'}}
        className="flex-1 min-h-0 overflow-hidden rounded-2xl bg-white/5 flex items-center justify-center relative"
        ref={mapFrameRef}
      >
        <div
          style={{width:mapBox?mapBox.width:undefined,height:mapBox?mapBox.height:undefined,transform:`translate3d(${metroPan.x}px, ${metroPan.y}px, 0) scale(${metroZoom})`,transformOrigin:'center center'}}
          className="relative transition-transform duration-75"
        >
          <img
            src="/cairo-metro-map-hires.png"
            alt={ts("خريطة مترو القاهرة")}
            draggable={false}
            className="block h-full w-full object-contain"
          />
          {mapRoute&&mapBox&&<svg viewBox={`0 0 ${METRO_MAP_SIZE.width} ${METRO_MAP_SIZE.height}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {mapRoute.segments.map((segment,index)=><line key={index} x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y} stroke={LINE_INK[segment.line]||'#111827'} strokeWidth={14} strokeLinecap="round" opacity={0.85}/>)}
            {mapRoute.board?.pixel&&<circle cx={mapRoute.board.pixel.x} cy={mapRoute.board.pixel.y} r={30} fill="#ffffff" stroke="#0a7d4f" strokeWidth={12}/>}
            {mapRoute.alight?.pixel&&<circle cx={mapRoute.alight.pixel.x} cy={mapRoute.alight.pixel.y} r={30} fill="#ffffff" stroke="#b4232a" strokeWidth={12}/>}
          </svg>}
        </div>
      </div>
      {/* Three sentences, each printed only when it is true of this drawing and this route. */}
      <p data-testid="metro-map-provenance" className="pt-2 text-center text-xs leading-5 text-white/70">{ts('الخريطة اللي تحت مرسومة ومرفوعة من المستخدم، مش صادرة من مشغّل المترو.')}</p>
      {mapRoute&&mapRoute.missing.length>0&&<p data-testid="metro-map-unmarked" className="text-center text-xs leading-5 text-amber-300">{ts('الرسمة مش بتحدد كل المحطات، فالمسار مرسوم على المحطات اللي عليها علامة بس.')}</p>}
      {mapRoute&&mapRoute.line4&&<p data-testid="metro-map-line4" className="text-center text-xs leading-5 text-amber-300">{ts('الرسمة دي مش فيها الخط الرابع.')}</p>}
    </div>,document.body)}
    <p className="mt-4 text-center text-xs leading-5 text-slate-600 dark:text-slate-400">{ts("الأسعار والمواعيد قد تتغير، راجع الجهة الرسمية.")}{onOpenSources?<> <button type="button" onClick={onOpenSources} className="font-bold text-brand underline">{ts('المصادر')}</button></>:null}</p>
  </div>
}

