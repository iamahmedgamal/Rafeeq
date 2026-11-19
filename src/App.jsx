import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from './utils/familyCard'
import AiAssistant from './components/AiAssistant'
import { autoScheduleStartupReminders, requestAllNotificationPermissions } from './utils/notificationPrefs'
import { EN_EMERGENCY, pickLang, trEn } from './utils/i18nContent'
import { apiUrl } from './utils/apiBase'
import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {addDoc,collection,deleteDoc,doc,getDoc,getDocs,onSnapshot,limit,orderBy,query,serverTimestamp,setDoc,updateDoc,where} from 'firebase/firestore'
import {onAuthStateChanged} from 'firebase/auth'
import {googleErrorText,signInWithGoogle,signOutEverywhere} from './utils/googleAuth'
import {wipeVault} from './utils/vaultCrypto'
import NotificationHealth from './components/NotificationHealth'
import SiteLanding from './site/SiteLanding'
import {openNotificationSettings} from './utils/nativeSystem'
import {addRanges,formatFeeRange,parseFeeRange} from './utils/fees'
import {decideUpdateUi,releaseNotes,shouldShowWhatsNew} from './utils/releases'
import {Gift,Copy,Palette,RefreshCw,LogOut,Trash2,Volume2,Smartphone,ArrowLeft,CheckSquare,Square,ShoppingBag,Landmark,Siren,User,Sun,Moon,ChevronDown,ChevronLeft,ChevronRight,ExternalLink,Phone,Download,MapPin,Lock,Baby,Train,BookOpen,GraduationCap,Globe,Search,MessageSquare,HelpCircle,Bell,Home,Star,ArrowUpDown,ArrowUp,ArrowDown,ShieldCheck,X,Target,Share2,Zap,Heart,Users,Syringe,Pill,Calendar,FileText,FolderOpen,TrendingUp,CheckCircle2,Clock,ArrowRight,LayoutGrid} from 'lucide-react'
import {auth,db,enablePush,ensureAuth,log,onForegroundPush,syncUser} from './firebase'
import {BUILTIN,EMERGENCY} from './data/services'
import {PLACES_BY_SERVICE} from './data/places'
import {VARIANTS,VARIANTS_NOTE} from './data/variants'
import {SCHOOLS,SCHOOL_PORTALS} from './data/schools'
import {EMBASSIES} from './data/abroad'
import {SURAHS} from './data/worship'
import {METRO_STATIONS,MICROBUS_HUBS} from './data/transit'
import {DEV_NAME,INSTAPAY,PAYPAL,APK_URL,VAPID_KEY} from './config'
import {useAuthRole} from './adminAuth'
const Admin=lazy(()=>import('./Admin'))
import LifeTimeline from './components/LifeTimeline'
import {fetchCairoWeather} from './utils/freeApis'
import {getServiceGovernance} from './data/governance'
import {canReplyToTicket,getTicketStatusMeta} from './utils/tickets'
import {LoadingState,StatusBadge} from './components/ui/StateViews'
import ProGate from './components/ProGate'
import SubscriptionCard from './components/SubscriptionCard'
import {useSubscription} from './utils/pro'
import {filterMessagesForUser,getOrInitFirstSeenMs} from './utils/inboxFilter'
import {APP_BUILD,APP_VERSION,applyOtaOrStoreUpdate,checkForAppUpdate,downloadAndInstallApk,openUpdateInBrowser} from './utils/updater'
import {WIDGET_DEFS,buildWidgetSnapshot,syncAllWidgets} from './utils/widgets'
import BillCalculator from './components/BillCalculator'
import {getPlaceStatus,getGovernorate} from './utils/placeStatus'
import {haptic,HAPTIC_LEVELS,getHapticLevel,setHapticLevel} from './utils/haptics'
import {playNotificationChime,playReplySound} from './utils/soundFx'
import {ensurePermission,isNative,syncGroup} from './utils/reminders'
import {getCurrentCoords} from './utils/location'
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import {useAppLang} from './utils/i18n'
import {ADHAN_STYLES,APP_TONES,MUEZZINS,SMART_NOTIF_CATEGORIES,getNotifPrefs,getNotificationPermissionState,previewAdhanSound,previewRafeeqChime,saveNotifPrefs,scheduleSmartNotifications,scheduleTestNotification,stopAdhanPreview,syncRemoteAudioConfig} from './utils/notificationPrefs'
import {getNextPrayer,getFastingReminder,getPrayerIntervalProgress} from './utils/worshipHelpers'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS,GENDERS,PRO_NAME_COLORS,getTierForPoints,normalizeUsername,pickDefaultAvatar,referralCodeForUid,suggestUsername} from './utils/communityProfile'
import {FAMILY_VACCINES} from './data/family'
import AvatarSvg from './components/AvatarSvg'
import SectionTutorial,{hasTutorial} from './components/SectionTutorial'
import { getPlaceFreshness, normalizePlace, haversineKm } from './utils/placesSchema'
import {InstaPayLogo,PayPalLogo} from './components/PayBrandLogos'
const Vault=lazy(()=>import('./components/Vault'))
const Family=lazy(()=>import('./components/Family'))
const Community=lazy(()=>import('./components/Community'))
const Transit=lazy(()=>import('./components/Transit'))
const Worship=lazy(()=>import('./components/Worship'))
const Schools=lazy(()=>import('./components/Schools'))
const Abroad=lazy(()=>import('./components/Abroad'))
const Goals=lazy(()=>import('./components/Goals'))

const ls={
  get:k=>{try{return localStorage.getItem(k)}catch{return null}},
  set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}},
  getJson:(k,fb)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):fb}catch{return fb}}
}

function useTheme(){
  const [theme,setTheme]=useState(ls.get('theme')||'light')
  useEffect(()=>{
    const mq=window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply=()=>{
      const dark=theme==='dark'||theme==='amoled'||(theme==='system'&&!!mq?.matches)
      const root=document.documentElement
      root.classList.toggle('dark',dark)
      root.classList.toggle('amoled',theme==='amoled')
      // status bar / browser chrome follows the surface
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='amoled'?'#000000':dark?'#091D20':'#F4F7F5')
    }
    apply();ls.set('theme',theme)
    if(theme==='system'&&mq){mq.addEventListener?.('change',apply);return()=>mq.removeEventListener?.('change',apply)}
  },[theme])
  return {theme,setTheme}
}

function Logo({s=56}){return <img src="/icon.svg" width={s} height={s} alt="شعار رفيق" className="shrink-0 rounded-[28%] border border-transparent dark:border-night-line"/>}

// The public website lives in src/site/SiteLanding.jsx
function Landing(props){return <SiteLanding {...props}/>}

function distKm(a,b,c,d){const r=x=>(x*Math.PI)/180,dl=r(c-a),dn=r(d-b),k=Math.sin(dl/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(dn/2)**2;return 6371*2*Math.atan2(Math.sqrt(k),Math.sqrt(1-k))}

function Places({id}){
  const list=PLACES_BY_SERVICE[id]
  const [nearest,setNearest]=useState(null)
  const [locBusy,setLocBusy]=useState(false)
  const [locErr,setLocErr]=useState('')
  const [showAll,setShowAll]=useState(false)
  const [gov,setGov]=useState('الكل')
  const [eveOnly,setEveOnly]=useState(false)
  const [favOnly,setFavOnly]=useState(false)
  const [favPlaces,setFavPlaces]=useState(()=>{try{return JSON.parse(localStorage.getItem('rfq_fav_places')||'[]')}catch{return []}})
  const [sheet,setSheet]=useState(null)
  const toggleFavPlace=(e,name)=>{e?.stopPropagation?.();const next=favPlaces.includes(name)?favPlaces.filter(x=>x!==name):[...favPlaces,name];setFavPlaces(next);try{localStorage.setItem('rfq_fav_places',JSON.stringify(next))}catch{}}

  useEffect(()=>{
    if(!sheet)return
    try{window.history.pushState({rfqSheet:true},'')}catch{}
    const onPop=()=>setSheet(null)
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[sheet])

  if(!list?.length)return null
  const locate=async()=>{
    haptic(10);setLocBusy(true);setLocErr('')
    const res=await getCurrentCoords()
    if(!res.ok){setLocErr(res.error);setLocBusy(false);return}
    let best=list[0],min=Infinity
    list.forEach(p=>{const d=distKm(res.lat,res.lng,p.lat,p.lng);if(d<min){min=d;best=p}})
    setNearest({p:best,km:min.toFixed(1),fb:false});setLocBusy(false)
  }

  const govs=['الكل',...Array.from(new Set(list.map(p=>getGovernorate(p.name))))]
  const filteredList=list.filter(p=>{
    if(gov!=='الكل'&&getGovernorate(p.name)!==gov)return false
    if(eveOnly&&!getPlaceStatus(p.hours).isEvening)return false
    if(favOnly&&!favPlaces.includes(p.name))return false
    return true
  })

  return <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-night/50">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">أقرب مكتب ليك</h3>
      <button onClick={locate} disabled={locBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white active:scale-[0.98] transition-transform">
        <MapPin size={14}/>{locBusy?'بنحدد موقعك...':'وجّهني لأقرب مكتب لموقعي الآن'}
      </button>
    </div>
    {locErr&&<p className="rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{locErr}</p>}
    {nearest&&<div className="flex items-center justify-between gap-2 rounded-xl border border-emerald/40 bg-emerald/10 p-2.5 text-xs">
      <div><p className="font-bold">{nearest.p.name} ({nearest.km} كم · ~{Math.max(2,Math.round((Number(nearest.km)/28)*60))} د بالسيارة)</p><p className="text-slate-600 dark:text-slate-300">{nearest.p.hours} · <span className="text-brand font-bold">محدّث وموثق</span></p></div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-2 font-bold text-white" href={`https://www.google.com/maps/dir/?api=1&destination=${nearest.p.lat},${nearest.p.lng}`} target="_blank" rel="noreferrer"><MapPin size={13}/>ابدأ المسار</a>
    </div>}
    <button onClick={()=>{haptic(6);setShowAll(v=>!v)}} className="text-xs font-bold text-brand underline dark:text-emerald">{showAll?'إخفاء باقي الفروع':`عرض كل المكاتب المسجلة (${list.length})`}</button>
    {showAll&&<div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {govs.map(g=><button key={g} onClick={()=>{haptic(6);setGov(g)}} className={'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors '+(gov===g?'bg-nile text-white dark:bg-brand':'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{g}</button>)}
        <button onClick={()=>{haptic(6);setEveOnly(v=>!v)}} className={'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors '+(eveOnly?'bg-amber-600 text-white':'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300')}>فترة مسائية</button>
        <button onClick={()=>{haptic(6);setFavOnly(v=>!v)}} className={'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors '+(favOnly?'bg-brand text-white':'bg-mint-wash text-brand dark:bg-night-2 dark:text-mint')}>⭐ المفضلة ({favPlaces.length})</button>
      </div>
      <div className="space-y-1.5">
        {filteredList.map((p,i)=>{
          const st=getPlaceStatus(p.hours)
          return <div key={i} onClick={()=>{haptic(8);setSheet(p)}} className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-softgray bg-white p-2.5 transition-all active:scale-[0.99] dark:border-night-line dark:bg-night-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-xs font-bold">{p.name}</p>
                {st.isOpen===true&&<span className="rounded-full bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-brand dark:text-mint">{st.label}</span>}
                {st.isOpen===false&&<span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950/50 dark:text-rose-300">{st.label}</span>}
                {st.isEvening&&<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">مسائي</span>}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">{p.hours}</p>
            </div>
            <span className="shrink-0 rounded-xl bg-paper px-2.5 py-1.5 text-[11px] font-bold text-nile dark:bg-night dark:text-mint">التفاصيل</span>
          </div>
        })}
        {!filteredList.length&&<p className="text-xs text-slate-500 py-2">لا توجد فروع مطابقة للفلتر الحالي.</p>}
      </div>
    </div>}
    <p className="text-[11px] text-slate-500 dark:text-slate-400">الدبابيس والمواعيد من خرائط جوجل وممكن تتغير، اتأكد قبل ما تتحرك.</p>

    {sheet&&<div onClick={()=>setSheet(null)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div onClick={e=>e.stopPropagation()} className="rf-sheet-panel w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3">
        <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600 sm:hidden"/>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-[10px] font-bold text-nile dark:bg-brand/20 dark:text-mint">{getGovernorate(sheet.name)}</span>
            <h4 className="mt-1.5 text-sm font-extrabold text-nile dark:text-white">{sheet.name}</h4>
          </div>
          <button onClick={()=>setSheet(null)} className="rounded-xl bg-slate-100 p-1.5 dark:bg-slate-700" aria-label="إغلاق"><X size={16}/></button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">المواعيد: {sheet.hours}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-[11px] dark:bg-night">
          <span className="font-bold text-brand dark:text-mint">✓ بيانات موثقة المصدر ({getPlaceFreshness({verifiedAt:'2026-11-17'}).label})</span>
          <button type="button" onClick={e=>toggleFavPlace(e,sheet.name)} className="font-extrabold text-amber-600 dark:text-brass">{favPlaces.includes(sheet.name)?'★ محفوظ في المفضلة':'☆ حفظ في المفضلة'}</button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${sheet.lat},${sheet.lng}`} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-4 py-2.5 text-xs font-bold text-white"><MapPin size={14}/>افتح في الخرائط</a>
          {sheet.phone&&<a href={'tel:'+sheet.phone} className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-paper border border-softgray px-4 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line" dir="ltr"><Phone size={14}/>{sheet.phone}</a>}
          {sheet.url&&<a href={sheet.url} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1 rounded-2xl bg-paper border border-softgray px-3 py-2.5 text-xs font-bold dark:bg-night dark:border-night-line"><ExternalLink size={14}/>الموقع</a>}
        </div>
      </div>
    </div>}
  </div>
}

const SVC_PRIORITY=['id-card','birth-cert','criminal-record','passport','driving','driving-renew','family-record','marriage-doc','military-cert','passport-renew','id-lost','address-change','death-cert','insurance','travel-permit','work-stub','ration-card','integrated-card','post-services','poison-centers']
const SVC_CATS={
  'أحوال مدنية':['id-card','birth-cert','family-record','marriage-doc','death-cert','id-lost','address-change','criminal-record'],
  'مرور':['driving','driving-renew'],
  'جوازات وتجنيد':['passport','passport-renew','military-cert','travel-permit'],
  'تأمينات وتموين':['insurance','work-stub','ration-card','integrated-card','post-services','poison-centers']
}
const DOC_DEPS=[['ميلاد','birth-cert'],['بطاقة','id-card'],['قيد عائلي','family-record'],['زواج','marriage-doc'],['وفاة','death-cert'],['فيش','criminal-record'],['تجنيد','military-cert'],['جيش','military-cert'],['تأمين','insurance'],['جواز','passport'],['رخصة','driving'],['تموين','ration-card'],['إقامة','address-change']]

const lsJ=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
const lsS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const feeNum=p=>{const n=parseInt(String(p).replace(/[^\d]/g,''),10);return isNaN(n)?null:n}
const cardCls='rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2'

function Services({initialId,onClearInitial,remoteCfg={},onOpenCommunity,lang='ar'}){
  const [items,setItems]=useState(BUILTIN),[openId,setOpenId]=useState(initialId||null),[stack,setStack]=useState([]),[view,setView]=useState('list')
  const [q,setQ]=useState(''),[cat,setCat]=useState('الكل')
  const [favs,setFavs]=useState(()=>{const v=ls.getJson('rafeeq_fav_services',[]);return Array.isArray(v)?v:[]})
  const [feePick,setFeePick]=useState({})
  const toggleFav=(e,id)=>{e?.stopPropagation?.();haptic(8);const next=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];setFavs(next);ls.set('rafeeq_fav_services',JSON.stringify(next))}
  const [varPick,setVarPick]=useState(()=>lsJ('rfq_svc_var',{})),[docHave,setDocHave]=useState(()=>lsJ('rfq_svc_have',{})),[trips,setTrips]=useState(()=>{const v=lsJ('rfq_trips',[]);return Array.isArray(v)?v:[]})
  useEffect(()=>{if(initialId){setOpenId(initialId);setStack([]);setView('list');onClearInitial?.()}},[initialId])
  useEffect(()=>{getDocs(collection(db,'services')).then(s=>{if(!s.empty){const fs=s.docs.map(d=>({...d.data(),id:d.id}));setItems([...BUILTIN.map(b=>({...b,...(fs.find(x=>x.id===b.id)||{})})),...fs.filter(x=>!BUILTIN.some(b=>b.id===x.id))])}}).catch(()=>{})},[])
  useEffect(()=>lsS('rfq_svc_var',varPick),[varPick]);useEffect(()=>lsS('rfq_svc_have',docHave),[docHave]);useEffect(()=>lsS('rfq_trips',trips),[trips])
  const byId=id=>items.find(x=>x.id===id)
  const sorted=[...items].sort((a,b)=>{const ia=SVC_PRIORITY.indexOf(a.id),ib=SVC_PRIORITY.indexOf(b.id);return (ia===-1?99:ia)-(ib===-1?99:ib)})
  const nq=norm(q)
  const filtered=sorted.filter(s=>(cat==='الكل'||SVC_CATS[cat]?.includes(s.id))&&(!nq||(norm(s.name).includes(nq)||norm(pickLang(s,'name',lang)).includes(nq))||(VARIANTS[s.id]||[]).some(v=>norm(v.name).includes(nq))))
  const findDep=(t,cur)=>{const m=DOC_DEPS.find(([kw,tid])=>tid!==cur&&t.includes(kw));return m?byId(m[1]):null}
  const goSvc=id=>{setStack(s=>[...s,openId]);setOpenId(id);setView('list')}
  const back=()=>{if(stack.length){setOpenId(stack[stack.length-1]);setStack(s=>s.slice(0,-1))}else setOpenId(null)}
  const varsOf=s=>VARIANTS[s.id]||[]
  const curVarOf=s=>varsOf(s).find(v=>v.id===varPick[s.id])
  const docsOf=(s,v)=>(v&&v.docs)||s.docs||[],stepsOf=(s,v)=>(v&&v.steps)||s.steps||[],feesOf=(s,v)=>(v&&v.fees)||s.fees||[]
  const dk=(s,v,i)=>`${s.id}.${v?v.id:'x'}.${i}`
  const tripKey=(s,v)=>`${s.id}.${v?v.id:'x'}`
  const inTrip=(s,v)=>trips.some(t=>t.k===tripKey(s,v))
  const toggleTrip=(s,v)=>{haptic(10);setTrips(t=>inTrip(s,v)?t.filter(x=>x.k!==tripKey(s,v)):[...t,{k:tripKey(s,v),svc:s.id,v:v?v.id:null,fee:feePick[s.id]||0}])}
  const doc=(t,i,have,s,v)=>{const key=dk(s,v,i),dep=findDep(t,s.id)
    return <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-night-line">
      <button onClick={()=>setDocHave(p=>({...p,[key]:!p[key]}))} className="flex items-center gap-2 text-right">{docHave[key]?<CheckSquare size={18} className="text-emerald"/>:<Square size={18}/>}<span className={docHave[key]?'line-through opacity-60':''}>{t}</span></button>
      {dep&&!docHave[key]&&<button onClick={()=>goSvc(dep.id)} className="rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-brand dark:text-emerald">إزاي أطلعها؟</button>}
    </div>}

  if(view==='trips'){
    const rows=trips.map(t=>({t,s:byId(t.svc)})).filter(r=>r.s).map(r=>({...r,v:varsOf(r.s).find(x=>x.id===r.t.v)}))
    const missing={}
    rows.forEach(({s,v})=>docsOf(s,v).forEach((d,i)=>{if(!docHave[dk(s,v,i)]){(missing[d]=missing[d]||[]).push(s)}}))
    let total=0,unknown=0
    rows.forEach(({t,s,v})=>{const f=feesOf(s,v)[t.fee]||feesOf(s,v)[0];const n=f?feeNum(f.price):null;if(n===null)unknown++;else total+=n})
    return <div className="space-y-3">
      <div className={cardCls+' flex items-center justify-between gap-2'}><button onClick={()=>setView('list')} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">رجوع</button><h2 className="flex-1 text-sm font-bold">مشاويري</h2></div>
      {!rows.length&&<p className={cardCls+' text-sm text-slate-500'}>مفيش مشاوير لسه. افتح أي مصلحة، اختار اللي عايز تعمله، واضغط "ضيف لمشاويري".</p>}
      {rows.map(({t,s,v})=>{const ds=docsOf(s,v),done=ds.filter((_,i)=>docHave[dk(s,v,i)]).length,f=feesOf(s,v)[t.fee]||feesOf(s,v)[0]
        return <div key={t.k} className={cardCls+' space-y-1.5 text-sm'}>
          <p className="font-bold">{s.name}{v?` — ${v.name}`:''}</p>
          <p className="text-xs text-slate-500">الأوراق: {done} من {ds.length}{f?` · الرسوم: ${f.label} ${f.price} ج`:''}</p>
          <div className="flex gap-2 pt-1 text-xs"><button onClick={()=>{if(v)setVarPick(p=>({...p,[s.id]:v.id}));goSvc(s.id)}} className="rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-brand dark:text-emerald">افتح</button><button onClick={()=>setTrips(x=>x.filter(y=>y.k!==t.k))} className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">شيل</button></div>
        </div>})}
      {!!rows.length&&<div className={cardCls+' space-y-2 text-xs'}>
        <p className="text-sm font-bold">إجمالي الرسوم المتوقعة: {total} ج{unknown?` + ${unknown} رسوم غير محددة`:''}</p>
        <p className="text-slate-500">الرقم تقديري حسب الفئة اللي اخترتها، والأسعار بتتغير فراجعها قبل الدفع.</p>
        <button onClick={()=>{haptic(10);const txt='مشاويري من تطبيق رفيق:\n'+rows.map(r=>'• '+r.s.name+(r.v?' ('+r.v.name+')':'')).join('\n')+'\nإجمالي الرسوم التقديرية: '+total+' ج\nالأوراق الناقصة: '+(Object.keys(missing).length?Object.keys(missing).join('، '):'كل الأوراق جاهزة');if(isNative()){import('@capacitor/share').then(({Share})=>Share.share({title:'مشاويري من رفيق',text:txt})).catch(()=>window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'))}else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')}} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white"><Share2 size={14}/>مشاركة مشواري واتساب</button>
        <div><p className="mb-1 text-sm font-bold">الأوراق الناقصة ({Object.keys(missing).length})</p>
          {Object.keys(missing).length?<ul className="space-y-1.5">{Object.entries(missing).map(([d,ss])=>{const dep=findDep(d,'')
            return <li key={d} className="flex items-center justify-between gap-2"><span>{d}{ss.length>1?` (مطلوبة في ${ss.length} مشاوير)`:''}</span>{dep&&<button onClick={()=>goSvc(dep.id)} className="shrink-0 rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-brand dark:text-emerald">إزاي أطلعها؟</button>}</li>})}</ul>:<p className="font-bold text-emerald">كل الأوراق جاهزة معاك.</p>}
        </div></div>}
    </div>}

  const cur=openId?byId(openId):null
  if(cur){
    const vs=varsOf(cur),v=curVarOf(cur)
    const ds=docsOf(cur,v),fs=feesOf(cur,v),st=stepsOf(cur,v),pf=fs[feePick[cur.id]||0]||fs[0]
    const doneDocs=ds.filter((_,i)=>docHave[dk(cur,v,i)]).length
    const activeStep=vs.length&&!v?1:(doneDocs===0?2:(doneDocs<ds.length?3:(inTrip(cur,v)?5:4)))
    const estDuration=(v&&v.duration)||cur.duration||'3 - 7 أيام'
    const nearestOffice=cur.office||((PLACES_BY_SERVICE[cur.id]||[])[0]?.n)||'أقرب مكتب'
    return <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button onClick={back} aria-label="رجوع" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white text-nile shadow-sm dark:border-night-line dark:bg-night-2 dark:text-white"><ArrowRight size={18}/></button>
        <div className="text-center">
          <h2 className="text-lg font-extrabold text-nile dark:text-white">{lang==='en'?'Step-by-Step Document Prep':'خلينا نجهز الورق خطوة بخطوة'}</h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{lang==='en'?pickLang(cur,'name',lang):'خدمة '+cur.name}</p>
        </div>
        <button onClick={()=>{setView('trips')}} className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-3 py-1.5 text-[11px] font-bold text-brand dark:text-mint"><ShoppingBag size={13}/>{trips.length}</button>
      </div>

      {/* 5-Step Progress Stepper */}
      <div className="px-2">
        <div className="flex items-center justify-between">
          {[1,2,3,4,5].map((n,idx)=><div key={n} className="flex flex-1 items-center last:flex-none">
            <div className={'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold transition-all rf-num '+(n<=activeStep?'bg-brand text-white shadow-sm':'bg-slate-200 text-slate-500 dark:bg-night-line dark:text-slate-400')}>{n}</div>
            {idx<4&&<div className={'mx-1 h-0.5 flex-1 rounded-full '+(n<activeStep?'bg-brand':'bg-slate-200 dark:bg-night-line')}/>}
          </div>)}
        </div>
        <p className="mt-2 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400 rf-num">الخطوة {activeStep} من 5</p>
      </div>

      {!!vs.length&&<div className="grid grid-cols-3 gap-2">
        {vs.map(x=>{const isAct=v&&v.id===x.id;return <button key={x.id} onClick={()=>x.goto?goSvc(x.goto):setVarPick(p=>({...p,[cur.id]:x.id}))} className={'flex flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white p-3 text-center transition-all dark:bg-night-2 '+(isAct?'border-2 border-brand bg-brand/10 text-nile shadow-sm dark:bg-brand/20 dark:text-white':'border-slate-200/80 text-slate-600 dark:border-night-line dark:text-slate-300')}>
          <span className={'grid h-8 w-8 place-items-center rounded-xl '+(isAct?'bg-brand text-white':'bg-paper text-brand dark:bg-night')}><FileText size={16}/></span>
          <span className="text-xs font-extrabold leading-snug">{x.name}</span>
          {x.goto&&<span className="text-[9px] font-bold text-brand">صفحة مستقلة</span>}
        </button>})}
      </div>}

      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2 space-y-4 text-sm leading-7">
        {cur.online&&<p className="rounded-2xl bg-paper p-3 text-xs font-medium text-nile dark:bg-night dark:text-mint">{pickLang(cur,'online',lang)}</p>}
        {(!vs.length||v)&&<>
          {!!ds.length&&<div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-xl bg-brand/15 text-brand"><FileText size={15}/></span><h3 className="text-sm font-extrabold text-nile dark:text-white">راجع المستندات</h3></div>
              <span className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-night rf-num">{doneDocs} / {ds.length}</span>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/70 dark:divide-night-line dark:border-night-line">
              {ds.map((d,i)=>{const key=dk(cur,v,i),checked=!!docHave[key],dep=findDep(d,cur.id)
                return <div key={key} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <button type="button" onClick={()=>{haptic(6);setDocHave(p=>({...p,[key]:!p[key]}))}} className="flex flex-1 items-center justify-between gap-2 text-right">
                    <span className={'text-xs font-bold '+(checked?'text-slate-400 line-through':'text-nile dark:text-slate-100')}>{d}</span>
                    {checked
                      ?<span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-extrabold text-white"><CheckCircle2 size={11}/>معايا</span>
                      :<span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600"/>}
                  </button>
                  {dep&&!checked&&<button type="button" onClick={()=>goSvc(dep.id)} className="shrink-0 rounded-lg bg-brand/10 px-2 py-1 text-[10px] font-bold text-brand">إزاي أطلعها؟</button>}
                </div>})}
            </div>
          </div>}

          {!!fs.length&&<div><h3 className="mb-1.5 text-xs font-extrabold text-nile dark:text-white">سرعة الاستخراج والرسوم (جنيه)</h3><div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">{fs.map((x,i)=>{const on=(feePick[cur.id]||0)===i;return <button key={i} onClick={()=>setFeePick(p=>({...p,[cur.id]:i}))} className={'flex justify-between rounded-2xl border px-3 py-2 text-xs rf-num '+(on?'border-brand bg-brand/10 font-bold text-nile dark:text-white':'border-slate-200 dark:border-night-line')}><span>{x.label}</span><span>{x.price}</span></button>})}</div></div>}
          {!!st.length&&<div><h3 className="mb-1 text-xs font-extrabold text-nile dark:text-white">الخطوات</h3><ol className="list-decimal pr-5 text-xs leading-6 text-slate-600 dark:text-slate-300">{st.map((d,i)=><li key={i}>{d}</li>)}</ol></div>}

          {/* Smart Fees Total & Dynamic Duration */}
          {(()=>{
            const baseRange=parseFeeRange(pf?.price)
            const extraRange=ds.reduce((acc,d,i)=>{
              if(docHave[dk(cur,v,i)])return acc
              const dep=findDep(d,cur.id)
              const r=parseFeeRange(dep?.fees?.[0]?.price)
              return r?addRanges(acc,r):acc
            },{min:0,max:0})
            const extraDocsFee=extraRange.max
            const dynDur=(()=>{
              const lbl=String(pf?.label||'')
              const m=lbl.match(/\(([^)]+)\)/)
              if(m)return m[1]
              if(lbl.includes('فوري'))return 'فورية (نفس اليوم)'
              return estDuration
            })()
            const totalRange=baseRange?addRanges(baseRange,extraRange):null
            return <>
              {ds.length>0&&extraDocsFee>0&&<div className="rounded-2xl border border-brand/25 bg-brand/5 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                <span className="font-bold text-nile dark:text-mint">إجمالي تقديري (الإجراء + أوراق ناقصة):</span>
                <span className="font-extrabold text-brand rf-num">{formatFeeRange(totalRange)}</span>
              </div>}
              <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 rounded-2xl border border-slate-200/80 bg-paper py-2.5 text-center dark:divide-night-line dark:border-night-line dark:bg-night">
                <div className="px-2"><p className="text-[10px] text-slate-500">{extraDocsFee>0?'الإجمالي التقديري':'الرسوم'}</p><p className="mt-0.5 text-xs font-extrabold text-nile dark:text-white rf-num">{formatFeeRange(totalRange)}</p></div>
                <div className="px-2"><p className="text-[10px] text-slate-500">المدة المتوقعة</p><p className="mt-0.5 text-xs font-extrabold text-nile dark:text-white">{dynDur}</p></div>
            <div className="px-2"><p className="text-[10px] text-slate-500">الجهة المختصة</p><p className="mt-0.5 text-[11px] font-extrabold text-brand leading-4">{cur.source||'مصلحة حكومية'}</p></div>
              </div></>
          })()}

          <button onClick={()=>toggleTrip(cur,v)} className={'w-full rounded-2xl px-4 py-3 text-xs font-bold '+(inTrip(cur,v)?'bg-slate-100 text-nile dark:bg-slate-700 dark:text-white':'border border-brand/40 bg-brand/10 text-brand')}>{inTrip(cur,v)?'شيل من مشاويري ✓':'ضيف لمشاويري'}</button>
          <div id="svc-places"><Places id={cur.id}/></div>
          {v&&v.note&&<p className="text-xs text-amber-700 dark:text-amber-300">{v.note}</p>}
          {vs.length>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{VARIANTS_NOTE}</p>}
          {cur.note&&<p className="text-xs text-slate-500 dark:text-slate-400">{cur.note}</p>}
          {(() => { const g = getServiceGovernance(cur.id); return (
            <div className="rounded-xl border border-softgray bg-cream p-3 text-xs dark:border-night-line dark:bg-night">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink dark:text-softgray">المصدر: {cur.source || g.sourceLabel}</span>
                <span className="rounded-full bg-mint/50 px-2 py-0.5 text-[10px] font-bold text-navy dark:bg-emerald/20 dark:text-mint">
                  {g.feeType === 'official' ? 'رسوم رسمية' : 'تقدير استرشادي — راجع الجهة'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">آخر مراجعة: {cur.verifiedAt || g.lastVerified} · المراجعة القادمة: {g.nextReview}</p>
            </div>
          ) })()}
          <Report s={cur}/>
          {cur.link&&<a className="inline-flex items-center gap-1 text-emerald underline" href={cur.link} target="_blank" rel="noreferrer">الرابط الرسمي<ExternalLink size={14}/></a>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" onClick={()=>{const txt=[`*${cur.name}* (عبر تطبيق رفيق — https://rafeeq-eg.vercel.app/)`,cur.docs?.length?`الأوراق: ${cur.docs.slice(0,5).join('، ')}`:'',cur.fees?.length?`الرسوم: ${cur.fees.slice(0,4).join('، ')}`:'',cur.link?`الرابط الرسمي: ${cur.link}`:''].filter(Boolean).join('\n');window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`,'_blank','noopener,noreferrer')}} className="inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-1.5 text-xs font-bold text-brand">شارك المصلحة على واتساب</button>
            <button type="button" onClick={async()=>{const blob=await generateServiceSummaryCardPng(cur);await shareOrDownloadPngBlob(blob,`rafeeq-service-${cur.id||'guide'}.png`,`خلاصة ${cur.name} — رفيق`)}} className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-sm">📸 بطاقة المصلحة (صورة بهوية رفيق)</button>
          </div>
        </>}
      </div>
    </div>}

  return <div className="space-y-3">
    <div className={cardCls+' space-y-2.5'}>
      <div className="space-y-2">
        <input className="w-full rounded-2xl border border-slate-200 bg-paper px-3.5 py-2.5 text-sm outline-none focus:border-brand dark:border-night-line dark:bg-night" placeholder="دوّر على المصلحة أو نوع الطلب..." value={q} onChange={e=>setQ(e.target.value)}/>
        <div className="flex items-center gap-2">
          <button onClick={()=>setView('trips')} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand/15 px-3 py-2 text-xs font-bold text-brand dark:text-mint"><ShoppingBag size={14}/>مشاويري ({trips.length})</button>
          {onOpenCommunity&&<button onClick={onOpenCommunity} className='inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-paper px-3 py-2 text-xs font-bold text-nile dark:bg-night dark:text-mint'>غرفة المصالح</button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">{['الكل',...Object.keys(SVC_CATS)].map(c=><button key={c} onClick={()=>setCat(c)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold '+(cat===c?'bg-brand text-white':'bg-slate-100 dark:bg-slate-700')}>{c}</button>)}</div>
    </div>
    {[...filtered].sort((a,b)=>(favs.includes(b.id)?1:0)-(favs.includes(a.id)?1:0)).map(s=>{const isFav=favs.includes(s.id);return <div key={s.id} onClick={()=>{setStack([]);setOpenId(s.id)}} className={cardCls+' flex w-full cursor-pointer items-center justify-between gap-2 text-right font-bold'}>
      <span className="flex-1">{s.name}{varsOf(s).length>0&&<span className="block text-[11px] font-normal text-slate-500">{varsOf(s).length} أنواع طلب</span>}</span>
      <button onClick={e=>toggleFav(e,s.id)} aria-label="تثبيت في المفضلة" className={'rounded-lg p-1.5 '+(isFav?'text-gold':'text-slate-300 dark:text-slate-600')}><Star size={16} fill={isFav?'currentColor':'none'}/></button>
      <span className="rounded-xl bg-emerald/15 px-3 py-1 text-xs text-brand dark:text-emerald">افتح</span>
    </div>})}
  </div>
}

function Emergency({lang='ar',extra=[]}){
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[...EMERGENCY,...(Array.isArray(extra)?extra:[])].map(([n,p,d])=>{const enE=lang==='en'?EN_EMERGENCY[p]:null;return <a key={p} href={'tel:'+p} className="flex items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2"><div><p className="font-bold text-sm">{enE?enE.n:n}</p>{(enE?.d||d)&&<p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{enE?enE.d:d}</p>}</div><span className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald/10 px-3 py-1.5 text-xs font-bold text-brand dark:text-emerald" dir="ltr"><Phone size={14}/>{p}</span></a>})}</div>
}

function PfSheet({open,onClose,title,children}){
  useEffect(()=>{
    if(!open)return
    const prev=document.body.style.overflow
    document.body.style.overflow='hidden'
    try{history.pushState({rfqPfSheet:true},'')}catch{}
    const k=e=>{if(e.key==='Escape')onClose()}
    const onPop=()=>{onClose()}
    addEventListener('keydown',k)
    addEventListener('popstate',onPop)
    return()=>{document.body.style.overflow=prev;removeEventListener('keydown',k);removeEventListener('popstate',onPop)}
  },[open,onClose])
  if(!open)return null
  // portal: the page wrapper and the tab bar would otherwise clip or cover the sheet
  return createPortal(<div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
    <div onClick={e=>e.stopPropagation()} className="rf-sheet-up max-h-[88vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[26px] bg-white px-4 pb-8 pt-3 dark:bg-night-2 sm:rounded-[26px]">
      <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-night-line sm:hidden"/>
      <div className="sticky -top-3 z-10 -mx-4 mb-3 flex items-center justify-between bg-white px-4 py-2 dark:bg-night-2"><h2 className="text-base font-bold text-nile dark:text-white">{title}</h2><button type="button" onClick={onClose} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-full bg-paper text-slate-500 dark:bg-night dark:text-slate-300"><X size={17}/></button></div>
      {children}
    </div>
  </div>,document.body)
}
function PfGroup({id,title,children,note}){
  return <section id={id} className="mb-5 scroll-mt-20">
    {title&&<h2 className="mb-2 px-1 text-[12px] font-bold tracking-wide text-slate-500 dark:text-slate-400">{title}</h2>}
    <div className="overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">{children}</div>
    {note&&<p className="mt-1.5 px-1 text-[11px] leading-5 text-slate-400">{note}</p>}
  </section>
}
function PfRow({icon:I,label,hint,onClick,href,danger,badge,end}){
  const inner=<>
    <span className={'grid h-9 w-9 shrink-0 place-items-center rounded-xl '+(danger?'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300':'bg-mint-wash text-brand dark:bg-brand/15 dark:text-brand-light')}><I size={17}/></span>
    <span className="min-w-0 flex-1 text-start">
      <span className={'block text-[14px] font-semibold '+(danger?'text-rose-700 dark:text-rose-300':'text-nile dark:text-white')}>{label}</span>
      {hint&&<span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{hint}</span>}
    </span>
    {badge>0&&<span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">{badge}</span>}
    {end===undefined?<ChevronLeft size={17} className="shrink-0 text-slate-300 ltr:rotate-180 dark:text-slate-500"/>:end}
  </>
  const cls='flex w-full items-center gap-3 border-b border-line px-4 py-3 last:border-0 transition-colors hover:bg-paper active:bg-paper dark:border-night-line dark:hover:bg-night'
  return href?<a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>:<button type="button" onClick={onClick} className={cls}>{inner}</button>
}
function PfSegment({value,onChange,options}){
  return <div className="flex gap-1 rounded-2xl bg-paper p-1 dark:bg-night">{options.map(([k,l,I])=><button key={k} type="button" onClick={()=>{haptic(6);onChange(k)}} aria-pressed={value===k} className={'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition-colors '+(value===k?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-500 dark:text-slate-400')}>{I&&<I size={14}/>}{l}</button>)}</div>
}

function Profile({theme,setTheme,appTheme="classic",setAppTheme=()=>{},showPush,onOpenSupport,unreadSupport=0,remoteCfg={},lang="ar",setLang=()=>{}}){
  const en=lang==='en'
  const [themeMsg,setThemeMsg]=useState('')
  const [testBusy,setTestBusy]=useState(false)
  const [au,setAu]=useState(auth.currentUser),[aerr,setAerr]=useState(''),[gBusy,setGBusy]=useState(false)
  const [nprefs,setNprefs]=useState(()=>getNotifPrefs())
  const [hapticLvl,setHapticLvl]=useState(()=>getHapticLevel())
  const {isPro:profIsPro}=useSubscription()
  const [cName,setCName]=useState('')
  const [cAv,setCAv]=useState('av_1')
  const [cGen,setCGen]=useState('unspecified')
  const [cMsg,setCMsg]=useState('')
  const [cBusy,setCBusy]=useState(false)
  const [cStats,setCStats]=useState({points:0,badges:[],customTag:null,referralsCount:0})
  const [cUsername,setCUsername]=useState('')
  const [cColor,setCColor]=useState('')
  const [cFrame,setCFrame]=useState('default')
  const [sheet,setSheet]=useState(null)
  const [testMsg,setTestMsg]=useState('')
  const [previewPlaying,setPreviewPlaying]=useState(false)
  const [updMsg,setUpdMsg]=useState('')
  const [delOpen,setDelOpen]=useState(false)
  const closeSheet=()=>{setSheet(null);if(previewPlaying){stopAdhanPreview();setPreviewPlaying(false)}}
  const updPref=next=>{haptic(6);setNprefs(next);saveNotifPrefs(next);if(next.family===false||next.smartFamily==='off')syncGroup('fam',[]).catch(()=>{});if(next.general===false||next.smartServices==='off')syncGroup('vault',[]).catch(()=>{});if(isNative())autoScheduleStartupReminders(remoteCfg?.smartNotificationTemplates).catch(()=>{})}
  useEffect(()=>onAuthStateChanged(auth,u=>{
    setAu(u)
    if(u?.uid){
      getDoc(doc(db,'communityProfiles',u.uid)).then(sn=>{
        if(sn.exists()){const d=sn.data();setCName(d.displayName||u.displayName||'');setCUsername(d.username||suggestUsername(u.displayName,u.email,u.uid));setCAv(d.avatarId||pickDefaultAvatar(u.uid).id);setCGen(d.gender||'unspecified');setCColor(d.nameColor||'');setCFrame(d.frameId||'default');setCStats({points:d.points||0,badges:d.badges||[],customTag:d.customTag||null,referralCode:d.referralCode||'',referredBy:d.referredBy||'',referralsCount:Number(d.referralsCount||0)})}
        else{setCName(u.displayName||u.email?.split('@')[0]||'');setCUsername(suggestUsername(u.displayName,u.email,u.uid));setCAv(pickDefaultAvatar(u.uid).id);setCGen('unspecified')}
      }).catch(()=>{})
    }
  }),[])
  const saveCommunityProf=async e=>{
    e.preventDefault();if(!au?.email||cBusy)return
    setCBusy(true);setCMsg('')
    try{
      const tok=await au.getIdToken()
      const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'update_profile',displayName:cName,username:cUsername,avatarId:cAv,frameId:cFrame,gender:cGen,nameColor:cColor})})
      const j=await r.json().catch(()=>({}))
      if(r.ok&&j.ok){setCMsg('تم حفظ ملفك وتحديث منشوراتك بنجاح.');window.dispatchEvent(new CustomEvent('rfq_profile_updated',{detail:j.profile}));setSheet(null)}else setCMsg(j.error||'تعذر الحفظ')
    }catch(err){setCMsg(err.message)}finally{setCBusy(false)}
  }
  const deleteAccount=async()=>{setDelOpen(false);setCMsg('جاري حذف الحساب والبيانات…');try{const u=auth.currentUser;if(u){const tok=await u.getIdToken();const r=await fetch(apiUrl('/api/account'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok}`},body:JSON.stringify({action:'delete_account',confirm:true})});if(!r.ok)throw new Error('delete failed')}await wipeVault();try{localStorage.clear()}catch{};await signOutEverywhere().catch(()=>{});setCMsg('تم حذف حسابك وكل بياناتك نهائياً.')}catch{setCMsg('تعذر إكمال الحذف تلقائياً. أرسل لنا طلب حذف وسننفذه خلال 7 أيام عمل.');window.open('/delete-account.html','_blank')}}
  const checkUpdates=async()=>{setUpdMsg('جاري الفحص...');const u=await checkForAppUpdate();const rb=Number(remoteCfg.latestBuild||0);if(u){setUpdMsg(`يتوفر إصدار أحدث (${u.version})`);const ok=await downloadAndInstallApk(u.apkUrl||remoteCfg.apkUrl,p=>setUpdMsg(`جاري تحميل التحديث ${p}%...`));if(ok==='needs_permission'){setUpdMsg('اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط مرة أخرى.');return}if(typeof ok==='string'&&ok.startsWith('error:')){setUpdMsg('تعذر تنزيل التحديث داخل التطبيق ('+ok.slice(6)+'). تأكد من الإنترنت وحاول مجدداً.');return}if(!ok)applyOtaOrStoreUpdate(u,remoteCfg.playStoreUrl||remoteCfg.apkUrl)}else if(rb>APP_BUILD){setUpdMsg(`يتوفر إصدار أحدث (Build ${rb})`);const info={version:remoteCfg.latestVersion||String(rb),build:rb,bundleUrl:remoteCfg.bundleUrl||'',apkUrl:remoteCfg.playStoreUrl||remoteCfg.apkUrl};const ok=await downloadAndInstallApk(info.apkUrl,p=>setUpdMsg(`جاري تحميل التحديث ${p}%...`));if(!ok)applyOtaOrStoreUpdate(info,remoteCfg.playStoreUrl||remoteCfg.apkUrl)}else{setUpdMsg('أنت على أحدث إصدار ✓')}}

  const tier=getTierForPoints(cStats.points||0)
  const myRefCode=cStats.referralCode||(au?.uid&&au?.email?referralCodeForUid(au.uid):'')
  const shareBase=(remoteCfg?.shareMessage||'أنا بستخدم تطبيق رفيق — تطبيق مصري شامل للمصالح الحكومية، المواصلات، المصحف أوفلاين، ورعاية الأسرة! نزّله من هنا واستخدم كود الدعوة بتاعي {CODE} عشان تاخد نقط هدية فوراً:').replace(/\{CODE\}/g,myRefCode)
  const shareLink=(remoteCfg?.shareUrl||(remoteCfg?.playStoreEnabled&&remoteCfg?.playStoreUrl)||'https://rafeeq-eg.vercel.app/')
  const shareApp=async()=>{try{if(window?.Capacitor?.isNativePlatform?.()){const {Share}=await import('@capacitor/share');await Share.share({title:'تطبيق رفيق',text:shareBase,url:shareLink,dialogTitle:'مشاركة تطبيق رفيق'});return}}catch{}try{if(navigator.share){await navigator.share({title:'تطبيق رفيق',text:shareBase,url:shareLink});return}}catch{}navigator.clipboard?.writeText(`${shareBase}\n${shareLink}`);setCMsg('تم نسخ رسالة المشاركة والرابط ✓')}
  const prayersOn=Object.values(nprefs.prayers||{}).filter(v=>v!=='off').length
  const themeName=(APP_THEMES.find(t=>t.id===appTheme)||{}).label||''
  const socials=[['فيسبوك',remoteCfg.fbUrl],['إنستجرام',remoteCfg.igUrl],['تيك توك',remoteCfg.ttUrl],['يوتيوب',remoteCfg.ytUrl]].filter(([,u])=>u)

  return <div className="rf-profile mx-auto max-w-2xl">
    {showPush&&<section id="pf-account" aria-label="حسابك وبروفايلك" className="mb-5 scroll-mt-20">
      {au?.email?<div className="overflow-hidden rounded-[24px] border border-line bg-white dark:border-night-line dark:bg-night-2">
        <div className="relative bg-nile px-4 pb-4 pt-5 text-white">
          <div className="pointer-events-none absolute inset-0 opacity-[0.14]" style={{background:'radial-gradient(circle at 85% 0%,#5fd3b6 0,transparent 55%)'}}/>
          <div className="relative flex items-center gap-3.5">
            <div className="shrink-0 rounded-full ring-4 ring-white/15"><AvatarSvg avatarId={cAv} frameId={cFrame} isPro={profIsPro} size="md"/></div>
            <div className="min-w-0 flex-1">
              <p className={'truncate text-lg font-extrabold '+(profIsPro&&cColor?'rf-glow-name':'')} style={profIsPro&&cColor?{color:cColor}:{color:'#fff'}}>{cName||au.displayName||'ملفك الشخصي'}</p>
              {cUsername&&<p className="truncate text-[12px] font-semibold text-mint" dir="ltr" style={{textAlign:'start'}}>@{cUsername}</p>}
              <p className="truncate text-[11px] text-white/60" dir="ltr" style={{textAlign:'start'}}>{au.email}</p>
            </div>
            <button type="button" onClick={()=>setSheet('edit')} className="shrink-0 rounded-xl bg-white/12 px-3 py-2 text-[12px] font-bold text-white ring-1 ring-white/20 hover:bg-white/20">{en?'Edit':'تعديل'}</button>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center rtl:divide-x-reverse dark:divide-night-line dark:border-night-line">
          <div className="px-2 py-3"><p className="rf-num text-lg font-extrabold text-nile dark:text-white">{cStats.points||0}</p><p className="text-[11px] text-slate-500">{en?'Points':'نقطة'}</p></div>
          <div className="px-2 py-3"><p className={'mx-auto inline-block rounded-full px-2.5 py-0.5 text-[12px] font-bold '+tier.bg+' '+tier.text}>{tier.label}</p><p className="mt-1 text-[11px] text-slate-500">{en?'Level':'المستوى'}</p></div>
          <div className="px-2 py-3"><p className="rf-num text-lg font-extrabold text-nile dark:text-white">{cStats.referralsCount||0}</p><p className="text-[11px] text-slate-500">{en?'Invites':'دعوة'}</p></div>
        </div>
        {!!cStats.badges.length&&<div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-3 dark:border-night-line">{cStats.badges.map(b=>BADGE_DEFS[b]&&<span key={b} className={'rounded-full px-2 py-0.5 text-[10px] font-bold '+BADGE_DEFS[b].color}>{BADGE_DEFS[b].label}</span>)}</div>}
        {myRefCode&&<div className="p-4">
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-brand/40 bg-mint-wash/50 p-3 dark:bg-brand/10">
            <Gift size={20} className="shrink-0 text-brand"/>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-nile dark:text-white">{en?'Your invite code':'كود الدعوة بتاعك'}</p>
              <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">{en?`Friend gets ${remoteCfg?.communityPointsRules?.referralInvitee??5} pts & you get ${remoteCfg?.communityPointsRules?.referralInviter??15} pts`:`صاحبك ياخد ${remoteCfg?.communityPointsRules?.referralInvitee??5} نقط وانت تاخد ${remoteCfg?.communityPointsRules?.referralInviter??15}`}</p>
            </div>
            <button type="button" onClick={()=>{navigator.clipboard?.writeText(myRefCode);haptic(8);setCMsg('تم نسخ كود الدعوة ✓')}} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-2.5 py-1.5 font-mono text-[13px] font-extrabold tracking-wider text-brand shadow-sm dark:bg-night-2" dir="ltr" aria-label="نسخ كود الدعوة">{myRefCode}<Copy size={13}/></button>
          </div>
          <button type="button" onClick={shareApp} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-[13px] font-bold text-white"><Share2 size={15}/>{en?'Share Rafeeq with friends':'شارك رفيق مع صحابك'}</button>
        </div>}
        {cMsg&&<p role="status" className="border-t border-line px-4 py-2.5 text-[12px] font-bold text-brand dark:border-night-line dark:text-mint">{cMsg}</p>}
      </div>
      :<div className="rounded-[24px] border border-line bg-white p-5 text-center dark:border-night-line dark:bg-night-2">
        <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15"><User size={26}/></span>
        <h2 className="text-base font-bold text-nile dark:text-white">{en?'Sign in to Rafeeq':'سجّل دخولك'}</h2>
        <p className="mx-auto mb-4 mt-1 max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">التطبيق شغال من غير حساب. لو سجّلت بجوجل هتوصلك ردودنا ورسائلك على أي جهاز، وتاخد كود دعوة ونقط.</p>
        <button disabled={gBusy} onClick={async()=>{setAerr('');setGBusy(true);try{await signInWithGoogle()}catch(e){setAerr(googleErrorText(e))}finally{setGBusy(false)}}} className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white py-3.5 text-base font-extrabold text-nile shadow-sm ring-1 ring-slate-300 active:scale-[0.98] disabled:opacity-60 dark:bg-night dark:text-white dark:ring-night-line">
          <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.1.8-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          {gBusy?'جاري الدخول...':'المتابعة بجوجل'}
        </button>
        {aerr&&<p className="mt-2 text-xs text-red-600">{aerr}</p>}
        {cMsg&&<p className="mt-2 text-xs font-bold text-brand">{cMsg}</p>}
      </div>}
    </section>}

    <section id="pf-notif" className="mb-5 scroll-mt-20">
      <h2 className="mb-2 px-1 text-[12px] font-bold tracking-wide text-slate-500 dark:text-slate-400">{en?'Notifications':'الإشعارات'}</h2>
      <NotificationHealth/>
      <div className="mt-2.5 overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">
        <PfRow icon={Bell} label={en?'Prayer alerts & sounds':'تنبيهات الصلاة والنغمات'} hint={`${prayersOn} من 5 صلوات · ${nprefs.adhanStyle==='silent'?'صامت':'صوتي'}`} onClick={()=>setSheet('notif')}/>
      </div>
    </section>

    <PfGroup id="pf-look" title={en?'Appearance & language':'المظهر واللغة'}>
      <div className="space-y-3 border-b border-line p-4 dark:border-night-line">
        <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Mode':'الوضع'}</p>
        <PfSegment value={theme} onChange={setTheme} options={[['light',en?'Light':'فاتح',Sun],['dark',en?'Dark':'غامق',Moon],['amoled',en?'Black':'أسود',Moon],['system',en?'Auto':'تلقائي',Smartphone]]}/>
        <p className="pt-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Language':'اللغة'}</p>
        <PfSegment value={lang} onChange={setLang} options={[['ar','العربية'],['en','English']]}/>
        <p className="pt-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Touch vibration (Haptic)':'اهتزاز اللمس (Haptic)'}</p>
        <PfSegment value={hapticLvl} onChange={v=>{const next=setHapticLevel(v,true);setHapticLvl(next)}} options={HAPTIC_LEVELS.map(h=>[h.id,h.label])}/>
      </div>
      <PfRow icon={Palette} label={en?'Color themes':'ثيمات الألوان'} hint={themeName} onClick={()=>setSheet('themes')}/>
    </PfGroup>

    <PfGroup id="pf-app" title={en?'Help':'المساعدة'}>
      {onOpenSupport&&<PfRow icon={MessageSquare} label="تواصل معانا والرسائل" hint={en?'Questions, problems, suggestions':'سؤال، مشكلة، أو اقتراح'} badge={unreadSupport} onClick={onOpenSupport}/>}
      <PfRow icon={RefreshCw} label={en?'Check for updates':'التحقق من التحديثات'} hint={updMsg||`v${APP_VERSION}`} onClick={checkUpdates}/>
      <PfRow icon={ShieldCheck} label={en?'Privacy policy':'سياسة الخصوصية'} hint={en?'Local encryption & data rights':'خصوصية بياناتك وحذف الحساب'} onClick={()=>setSheet('privacy')}/>
    </PfGroup>

    <section id="pf-support" className="mb-5 scroll-mt-20">
      <h2 className="mb-2 px-1 text-[12px] font-bold tracking-wide text-slate-500 dark:text-slate-400">{en?'Support Rafeeq':'ادعم رفيق'}</h2>
      <div className="rounded-[20px] border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
        <p className="mb-3 flex items-start gap-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300"><Heart size={16} className="mt-1 shrink-0 text-rose-500"/>رفيق مجاني ومن غير إعلانات مزعجة. لو فادك، أي دعم بسيط بيفرق، ولو مش قادر فمشاركته مع صحابك كفاية.</p>
        <div className="flex gap-2">
          <a className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-xs font-bold text-white" href={INSTAPAY} target="_blank" rel="noreferrer"><InstaPayLogo/>إنستا باي</a>
          <a className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-paper py-2.5 text-xs font-bold text-nile dark:bg-night dark:text-white" href={PAYPAL} target="_blank" rel="noreferrer"><PayPalLogo/>PayPal</a>
        </div>
        {!!socials.length&&<div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3 dark:border-night-line">{socials.map(([l,u])=><a key={l} href={u} target="_blank" rel="noreferrer" className="rounded-lg bg-paper px-3 py-1.5 text-[11px] font-bold text-nile dark:bg-night dark:text-slate-200">{l}</a>)}</div>}
      </div>
    </section>

    {showPush&&au?.email&&<PfGroup title={en?'Account':'الحساب'}>
      <PfRow icon={LogOut} label={en?'Sign out':'تسجيل خروج'} onClick={()=>signOutEverywhere()} end={null}/>
      <PfRow icon={Trash2} danger label={en?'Delete my account & data':'حذف حسابي وبياناتي'} hint="نهائي ومش بيرجع" onClick={()=>setDelOpen(true)} end={null}/>
    </PfGroup>}
    <ConfirmModal open={delOpen} danger title="حذف الحساب والبيانات" message="هل أنت متأكد من حذف حسابك وبياناتك السحابية نهائياً؟ لا يمكن التراجع عن هذا الإجراء." confirmText="نعم، احذف نهائياً" onCancel={()=>setDelOpen(false)} onConfirm={deleteAccount}/>
    <p className="pb-2 text-center text-[11px] text-slate-400" dir="ltr">Rafeeq v{APP_VERSION} · build {APP_BUILD}</p>

        <PfSheet open={sheet==='widgets'} onClose={closeSheet} title={en?'Home screen widgets':'ويدجت الشاشة الرئيسية'}>
      <div className="space-y-3 text-xs">
        <p className="rounded-2xl bg-paper px-3 py-2.5 leading-6 text-slate-600 dark:bg-night dark:text-slate-300">
          {en?'Long-press your Android home screen → Widgets → Rafeeq to add any of these 4 widgets:':'اضغط مطولاً على شاشة الموبايل الرئيسية ← الويدجت (Widgets) ← رفيق لإضافة أي من الـ 4 ويدجت:'}
        </p>
        <div className="space-y-2">
          {WIDGET_DEFS.map(w=><div key={w.id} className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night">
            <p className="font-extrabold text-nile dark:text-white">{w.title}</p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{w.desc}</p>
          </div>)}
        </div>
        <button type="button" onClick={async()=>{const r=await syncAllWidgets();setCMsg(r.ok?'تمت مزامنة بيانات الويدجت بنجاح ✓':'تعذرت المزامنة');closeSheet()}} className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">تحديث ومزامنة بيانات الويدجت الآن</button>
      </div>
    </PfSheet>
    <PfSheet open={sheet==='edit'} onClose={closeSheet} title={en?'Edit profile':'تعديل البروفايل'}>
      <form onSubmit={saveCommunityProf} className="space-y-4">
        <div className="flex justify-center"><AvatarSvg avatarId={cAv} frameId={cFrame} isPro={profIsPro} size="md"/></div>
        <label className="block"><span className="mb-1 block text-[12px] font-semibold text-slate-500">الاسم الظاهر للناس</span><input value={cName} onChange={e=>setCName(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm dark:border-night-line dark:bg-night"/></label>
        <label className="block"><span className="mb-1 block text-[12px] font-semibold text-slate-500">اسم المستخدم</span><input value={cUsername} onChange={e=>setCUsername(normalizeUsername(e.target.value))} dir="ltr" placeholder="username" className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm dark:border-night-line dark:bg-night"/></label>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">النوع</p><div className="flex flex-wrap gap-1.5">{GENDERS.map(g=><button type="button" key={g.id} onClick={()=>setCGen(g.id)} className={'rounded-xl px-3 py-1.5 text-[12px] font-bold '+(cGen===g.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{g.label}</button>)}</div></div>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">الصورة الرمزية</p>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7">{[...AVATARS.filter(a=>!a.vipOnly||a.id===cAv),...(Array.isArray(remoteCfg?.customAvatars)?remoteCfg.customAvatars.filter(ca=>ca.public||ca.url===cAv).map(ca=>({id:ca.url,proOnly:false,vipOnly:false})):[])].map(a=>{const lk=a.proOnly&&!profIsPro;return <button type="button" key={a.id} disabled={lk} onClick={()=>setCAv(a.id)} className={'relative flex flex-col items-center rounded-xl p-1 '+(cAv===a.id?'bg-mint-wash ring-2 ring-brand dark:bg-brand/15':'')+(lk?' opacity-40':'')}><AvatarSvg avatarId={a.id} frameId={cFrame} isPro={a.proOnly} size="sm"/>{a.proOnly&&<span className="mt-0.5 rounded bg-nile px-1 text-[8px] font-bold text-brass">{a.vipOnly?'VIP':'PRO'}</span>}</button>})}</div>
        </div>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">الإطار</p><div className="flex flex-wrap gap-1.5">{AVATAR_FRAMES.filter(f=>!f.vipOnly||f.id===cFrame).map(f=>{const lk=f.proOnly&&!profIsPro;return <button type="button" key={f.id} disabled={lk} onClick={()=>setCFrame(f.id)} className={'rounded-xl px-2.5 py-1.5 text-[11px] font-bold '+(cFrame===f.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')+(lk?' opacity-40':'')}>{f.label}{f.proOnly?' ★':''}</button>})}</div></div>
        {profIsPro&&<div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">لون الاسم المتوهج (Pro)</p><div className="flex flex-wrap gap-1.5">{PRO_NAME_COLORS.map(nc=><button type="button" key={nc.id} onClick={()=>setCColor(nc.hex)} className={'rounded-xl bg-paper px-2.5 py-1.5 text-[11px] font-bold dark:bg-night '+(cColor===nc.hex?'ring-2 ring-brand':'')} style={nc.hex?{color:nc.hex}:undefined}>{nc.label}</button>)}</div></div>}
        {cMsg&&<p className="text-[12px] font-bold text-brand">{cMsg}</p>}
        <button type="submit" disabled={cBusy} className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white disabled:opacity-60">{cBusy?'جاري الحفظ...':'حفظ'}</button>
      </form>
    </PfSheet>

    <PfSheet open={sheet==='notif'} onClose={closeSheet} title="تنبيهات الصلاة والنغمات">
      <div className="space-y-4 text-xs">
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">كل صلاة</p><button type="button" onClick={()=>updPref({...nprefs,prayers:{Fajr:'off',Dhuhr:'off',Asr:'off',Maghrib:'off',Isha:'off'}})} className="shrink-0 whitespace-nowrap rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">كتم الكل</button></div>
          <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {[['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']].map(([k,lbl])=>(
              <div key={k} className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 last:border-0 dark:border-night-line">
                <span className="text-[13px] font-bold">{lbl}</span>
                <div className="flex gap-1 rounded-xl bg-paper p-0.5 dark:bg-night">
                  {[['adhan','صوت'],['silent','صامت'],['off','إيقاف']].map(([m,ml])=>(
                    <button key={m} type="button" onClick={()=>updPref({...nprefs,prayers:{...nprefs.prayers,[k]:m}})} className={'rounded-lg px-2.5 py-1 font-bold transition-colors '+((nprefs.prayers?.[k]||'adhan')===m?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-500 dark:text-slate-400')}>{ml}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">نمط التنبيه</p>
            <button type="button" onClick={async()=>{if(previewPlaying){stopAdhanPreview();setPreviewPlaying(false);return}setTestMsg('');setPreviewPlaying(true);const r=await previewAdhanSound(nprefs.muezzin,nprefs.adhanStyle,()=>setPreviewPlaying(false),'Fajr');if(!r?.ok){setPreviewPlaying(false);setTestMsg(r?.reason==='silent'?'الوضع صامت حالياً.':'تعذر تشغيل الصوت، تأكد من رفع صوت الجهاز.')}}} className="shrink-0 whitespace-nowrap flex items-center gap-1 rounded-lg bg-mint-wash px-2.5 py-1 text-[11px] font-bold text-brand dark:bg-brand/15 dark:text-mint"><Volume2 size={13}/>{previewPlaying?'إيقاف':'اسمع'}</button>
          </div>
          <PfSegment value={nprefs.adhanStyle} onChange={v=>updPref({...nprefs,adhanStyle:v})} options={ADHAN_STYLES.map(s=>[s.id,s.label])}/>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">هزاز الإشعارات</p>
          <PfSegment value={nprefs.vibration!==false?'on':'off'} onChange={v=>updPref({...nprefs,vibration:v==='on'})} options={[['on','مفعّل'],['off','بدون هزاز']]}/>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">نغمة الأدوية والأسرة والرسائل</p>
            {(nprefs.appTone||'rafeeq')!=='default'&&<button type="button" onClick={async()=>{const ok=await previewRafeeqChime(nprefs.appTone||'tone1');setTestMsg(ok?'تم تشغيل نغمة الإشعار 🔊':'تأكد من رفع صوت الموبايل.')}} className="shrink-0 whitespace-nowrap flex items-center gap-1 rounded-lg bg-mint-wash px-2.5 py-1 text-[11px] font-bold text-brand dark:bg-brand/15 dark:text-mint"><Volume2 size={13}/>اسمع</button>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {APP_TONES.filter(t=>!(remoteCfg?.disabledTones||[]).includes(t.id)||t.id==='default').map(t=>(
              <button type="button" key={t.id} onClick={()=>{updPref({...nprefs,appTone:t.id});if(t.id!=='default')previewRafeeqChime(t.id)}} className={'rounded-xl px-3 py-1.5 text-[11px] font-bold '+((nprefs.appTone||'rafeeq')===t.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{t.label}</button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">🧠 الإشعارات الذكية والتذكيرات اليومية (بصوت / صامت / إيقاف)</p>
          <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {SMART_NOTIF_CATEGORIES.map(cat=>{
              const cur=nprefs[cat.key]||'sound'
              return (
                <div key={cat.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 last:border-0 dark:border-night-line">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[12px] font-bold text-nile dark:text-white">{cat.label}</span>
                    {cat.sub&&<span className="block text-[10px] text-slate-400">{cat.sub}</span>}
                  </div>
                  <div className="flex shrink-0 gap-1 rounded-xl bg-paper p-0.5 dark:bg-night">
                    {[['sound','🔊 بصوت'],['silent','🔕 صامت'],['off','⛔ إيقاف']].map(([m,ml])=>(
                      <button key={m} type="button" onClick={()=>{
                        const patch={[cat.key]:m}
                        if(cat.key==='smartFasting')patch.fasting=(m!=='off')
                        if(cat.key==='smartFamily')patch.family=(m!=='off')
                        if(cat.key==='smartGeneral')patch.general=(m!=='off')
                        updPref({...nprefs,...patch})
                      }} className={'whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-bold transition-colors '+(cur===m?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-500 dark:text-slate-400')}>{ml}</button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <button type="button" disabled={testBusy} onClick={async()=>{setTestBusy(true);setTestMsg('جاري تجهيز إشعار تجريبي...');try{const r=await scheduleTestNotification();setTestMsg(r.msg||'تعذر جدولة الإشعار.')}catch(e){setTestMsg('فشل الاختبار: '+(e?.message||'حاول مرة أخرى.'))}finally{setTestBusy(false)}}} className="w-full rounded-xl bg-brand py-3 text-[13px] font-bold text-white disabled:opacity-60">{testBusy?'جاري الاختبار...':'جرّب تنبيه الصلاة بعد 5 ثواني'}</button>
        {testMsg&&<p role="status" className="rounded-xl bg-mint-wash/70 px-3 py-2 text-[12px] font-bold text-nile dark:bg-brand/15 dark:text-mint">{testMsg}</p>}
      </div>
    </PfSheet>

    <PfSheet open={sheet==='themes'} onClose={closeSheet} title={en?'Color themes':'ثيمات الألوان'}>
      <p className="mb-3 text-[12px] text-slate-500">{profIsPro?'كل الثيمات مفتوحة لك.':'بعض الثيمات حصرية لمشتركي رفيق برو.'}</p>
      <div className="grid grid-cols-2 gap-2">
        {APP_THEMES.map(th=>{const isThPro=Array.isArray(remoteCfg?.proThemes)?remoteCfg.proThemes.includes(th.id):th.proOnly;const lk=isThPro&&!profIsPro;return <button type="button" key={th.id} aria-disabled={lk} onClick={()=>{haptic(6);if(lk){setThemeMsg('هذه السمة متاحة لمشتركي رفيق برو فقط.');return}setThemeMsg('');setAppTheme(th.id)}} className={'flex items-center gap-2.5 rounded-2xl border p-3 text-start text-[12px] font-bold transition '+(appTheme===th.id?'border-brand ring-2 ring-brand/40':'border-line dark:border-night-line')+(lk?' opacity-60':'')}>
          <span className="h-7 w-7 shrink-0 rounded-full" style={{background:th.preview}}/>
          <span className="flex-1 truncate">{th.label}</span>
          {lk&&<span className="rounded bg-nile px-1.5 text-[9px] text-brass">PRO</span>}
          {appTheme===th.id&&<CheckCircle2 size={16} className="text-brand"/>}
        </button>})}
      </div>
      {themeMsg&&<p className="mt-3 text-xs font-semibold text-brass-deep dark:text-brass">{themeMsg}</p>}
    </PfSheet>

    <PfSheet open={sheet==='privacy'} onClose={closeSheet} title={en?'Privacy Policy & Data Rights':'سياسة الخصوصية وحذف البيانات'}>
      <div className="space-y-3.5 text-xs leading-6 text-slate-600 dark:text-slate-300">
        <div className="rounded-2xl bg-mint-wash/60 p-3 text-nile dark:bg-brand/15 dark:text-mint">
          <p className="font-extrabold">رفيق — معاك في كل خطوة</p>
          <p className="mt-0.5 text-[11px] opacity-90">تطبيق رفيق مبادرة مستقلة لتبسيط الوصول للمعلومات والخدمات اليومية في مصر، ولا يمثل أي جهة حكومية.</p>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-nile dark:text-white">1. بيانات محفوظة على جهازك فقط</h3>
          <p>• مستندات وصور <strong>الخزنة المحلية</strong> تُحفظ داخل جهازك فقط ولا تُرفع لخوادمنا، وتُشفَّر محلياً بمعيار AES-256 عند تفعيل الرقم السري.</p>
          <p>• سجلات صحة الأسرة والأطفال (الأدوية، التطعيمات، الحرارة، النمو) تُحفظ محلياً على جهازك ما لم تقم بتفعيل المشاركة العائلية السحابية.</p>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-nile dark:text-white">2. البيانات السحابية الاختيارية</h3>
          <p>• عند تسجيل الدخول بحساب Google أو تفعيل الإشعارات أو إرسال تذكرة دعم، يتم حفظ البريد الإلكتروني ومعرف الحساب ورمز الإشعارات (FCM) في Firebase Firestore بصلاحيات مؤمّنة.</p>
          <p>• في المجتمع: يظهر اسمك المختار واسم المستخدم (@username) والصورة الرمزية فقط، ولا يظهر بريدك الإلكتروني لأي عضو.</p>
          <p>• في المساعد الذكي: تُحفظ المحادثات لتتمكن من استكمالها لاحقاً ولتحسين جودة الردود، ويمكنك مسحها في أي وقت من شاشة المحادثات. لا تكتب رقمك القومي أو بيانات سرية في المساعد.</p>
          <p>• لا نبيع أو نشارك بياناتك الشخصية أو الطبية مع أي جهات إعلانية.</p>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-nile dark:text-white">3. حذف الحساب والبيانات</h3>
          <p>يمكنك حذف حسابك وكل بياناتك السحابية والمحلية فوراً في أي وقت من زر <strong>«حذف حسابي وبياناتي»</strong> الموجود أسفل صفحة «حسابي»، أو بمراسلتنا عبر تبويب «تواصل معانا» أو البريد <span dir="ltr" className="font-mono text-brand">rafeeqapp.eg@gmail.com</span>.</p>
        </div>
        <button type="button" onClick={closeSheet} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-center text-xs font-extrabold text-white">رجوع لحسابي</button>
      </div>
    </PfSheet>
  </div>
}

function Report({s}){
  const [open,setO]=useState(false),[t,setT]=useState(''),[st,setSt]=useState('')
  const send=async()=>{if(!t.trim())return;try{const u=await ensureAuth();let ip='',country='',countryName='',city='';try{const geo=await (await fetch(apiUrl('/api/ip'))).json();ip=geo.ip||'';country=geo.country||'';countryName=geo.countryName||'';city=geo.city||''}catch{}const ua=navigator.userAgent||'';const appType=isNative()?'تطبيق أندرويد (APK)':'نسخة الويب (Web / PWA)';const androidMatch=ua.match(/Android\s+([0-9.]+)(?:;\s*([^;)]+))?/i);const deviceModel=androidMatch?`Android ${androidMatch[1]}${androidMatch[2]?' · '+androidMatch[2].replace(/Build\/.*/i,'').trim():''}`:/iPhone|iPad/i.test(ua)?'آيفون iOS':/Windows/i.test(ua)?'كمبيوتر Windows':'متصفح ويب';await addDoc(collection(db,'tickets'),{text:t.trim(),serviceId:s.id,serviceName:s.name,uid:u.uid,email:u.email||'',name:u.displayName||'',ip,country,countryName,city,appType,appVersion:`v${APP_VERSION} (Build ${APP_BUILD})`,deviceModel,device:ua.slice(0,160),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()});setSt('تم الإرسال، شكراً ليك. هتلاقي الرد في قسم تواصل معانا.');setT('');setO(false)}catch{setSt('مقدرتش أبعت، اتأكد من النت')}}
  return <div>{!open&&<button className="text-xs underline" onClick={()=>{setO(true);setSt('')}}>بلّغ عن غلطة في المعلومة</button>}
    {open&&<div className="space-y-2"><textarea className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-700" rows={3} maxLength={900} placeholder="إيه الغلطة اللي لاحظتها؟" value={t} onChange={e=>setT(e.target.value)}/><button className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white" onClick={send}>إرسال</button></div>}
    {st&&<p className="text-xs">{st}</p>}</div>
}

const secs=t=>t?.seconds||0
const tAgo=t=>{const d=Date.now()/1000-secs(t);return !secs(t)?'':d<60?'دلوقتي':d<3600?Math.floor(d/60)+' د':d<86400?Math.floor(d/3600)+' س':new Date(secs(t)*1000).toLocaleDateString('ar-EG-u-nu-latn')}

function useMyTickets(){
  const [u,setU]=useState(auth.currentUser),[tk,setTk]=useState([])
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{if(!u?.uid){setTk([]);return}
    return onSnapshot(query(collection(db,'tickets'),where('uid','==',u.uid)),s=>setTk(s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>secs(b.updatedAt||b.ts)-secs(a.updatedAt||a.ts))),()=>{})},[u?.uid])
  return tk
}
function useInbox(){
  const [u,setU]=useState(auth.currentUser),[m,setM]=useState([])
  const [firstSeenMs]=useState(()=>getOrInitFirstSeenMs())
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{
    const parts={a:[],b:[],c:[]};const sync=()=>{
      const merged=[...parts.a,...parts.b,...parts.c].sort((x,y)=>secs(y.ts)-secs(x.ts))
      setM(filterMessagesForUser(merged.filter(msg=>!msg.scheduledForMs||Number(msg.scheduledForMs)<=Date.now()),firstSeenMs))
    }
    const sub=(k,q)=>onSnapshot(q,s=>{parts[k]=s.docs.map(d=>({...d.data(),id:d.id}));sync()},()=>{})
    const subs=[sub('a',query(collection(db,'messages'),where('to','==','all'),limit(60)))]
    if(u?.email)subs.push(sub('b',query(collection(db,'messages'),where('to','==',u.email.toLowerCase()))))
    if(u?.uid)subs.push(sub('c',query(collection(db,'messages'),where('toUids','array-contains',u.uid))))
    return()=>subs.forEach(f=>f())
  },[u?.uid,u?.email])
  return m
}

function Support({tickets}){
  const [sel,setSel]=useState(null),[nw,setNw]=useState(false),[thread,setThread]=useState([]),[draft,setDraft]=useState('')
  const u=auth.currentUser
  const [f,setF]=useState({kind:'اقتراح خدمة',name:u?.displayName||'',email:u?.email||'',text:''}),[st,setSt]=useState('')
  const cur=tickets.find(x=>x.id===sel)
  useEffect(()=>{if(!sel){setThread([]);return}
    return onSnapshot(query(collection(db,'tickets',sel,'thread'),orderBy('ts','asc')),s=>setThread(s.docs.map(d=>({...d.data(),id:d.id}))),()=>{})},[sel])
  useEffect(()=>{if(cur?.unreadUser)updateDoc(doc(db,'tickets',cur.id),{unreadUser:false}).catch(()=>{})},[cur?.unreadUser,sel])
  const create=async()=>{
    if(!f.name.trim()||!f.email.includes('@')||!f.text.trim()){setSt('اكتب الاسم والإيميل والرسالة عشان نقدر نرد عليك');return}
    try{const c=await ensureAuth();let ip='',country='',countryName='',city='';try{const geo=await (await fetch(apiUrl('/api/ip'))).json();ip=geo.ip||'';country=geo.country||'';countryName=geo.countryName||'';city=geo.city||''}catch{}
      const ua=navigator.userAgent||''
      const isApk=isNative()
      const appType=isApk?'تطبيق أندرويد (APK)':'نسخة الويب (Web / PWA)'
      const androidMatch=ua.match(/Android\s+([0-9.]+)(?:;\s*([^;)]+))?/i)
      const iosMatch=ua.match(/(iPhone|iPad|iPod).*OS\s+([0-9_]+)/i)
      const deviceModel=androidMatch?`Android ${androidMatch[1]}${androidMatch[2]?' · '+androidMatch[2].replace(/Build\/.*/i,'').trim():''}`:iosMatch?`${iosMatch[1]} (iOS ${iosMatch[2].replace(/_/g,'.')})`:/Windows/i.test(ua)?'كمبيوتر Windows':/Mac/i.test(ua)?'جهاز Mac':'متصفح ويب'
      const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''
      if(!countryName&&/Cairo|Egypt/i.test(tz)){country='EG';countryName='🇪🇬 مصر'}
      const screenRes=typeof window!=='undefined'&&window.screen?`${window.screen.width}x${window.screen.height}`:''
      const r=await addDoc(collection(db,'tickets'),{text:f.text.trim(),kind:f.kind,serviceId:'suggestion',serviceName:f.kind,uid:c.uid,name:f.name.trim(),email:f.email.trim().toLowerCase(),ip,country,countryName,city,timezone:tz,appType,appVersion:`v${APP_VERSION} (Build ${APP_BUILD})`,deviceModel,screenRes,device:ua.slice(0,160),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()})
      setF({...f,text:''});setNw(false);setSt('');setSel(r.id)
    }catch{setSt('مقدرتش أبعت الرسالة، اتأكد من النت')}}
  const reply=async()=>{const t=draft.trim();if(!t||!canReplyToTicket(cur))return;setDraft('')
    try{await addDoc(collection(db,'tickets',cur.id,'thread'),{by:'user',text:t,ts:serverTimestamp()})
      await updateDoc(doc(db,'tickets',cur.id),{status:'open',lastBy:'user',updatedAt:serverTimestamp()})}catch{setDraft(t)}}
  const box='rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700 w-full'
  if(cur)return <div className="space-y-3">
    <div className={cardCls+' flex items-center gap-2'}><button onClick={()=>setSel(null)} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">رجوع</button><h2 className="flex-1 truncate text-sm font-bold">{cur.serviceId!=='suggestion'&&cur.serviceName?'بلاغ: '+cur.serviceName:(cur.kind||'رسالة')}</h2><StatusBadge {...getTicketStatusMeta(cur.status)}/></div>
    <div className={cardCls+' flex flex-col gap-2'}>
      {[{by:'user',text:cur.text,ts:cur.ts},...(cur.reply?[{by:'staff',text:cur.reply}]:[]),...thread].map((x,i)=><div key={x.id||i} className={'flex max-w-[85%] flex-col gap-0.5 '+(x.by==='staff'?'self-start':'self-end')}>
        <div className={'rounded-2xl px-3 py-2 text-sm leading-6 '+(x.by==='staff'?'bg-slate-100 dark:bg-slate-700':'bg-brand text-white')}>{x.text}</div>
        <span className="px-1 text-[10px] text-slate-500">{x.by==='staff'?'فريق رفيق':'أنت'} {tAgo(x.ts)}</span></div>)}
      {!canReplyToTicket(cur)&&<div className="mt-2 rounded-2xl border border-softgray bg-cream p-3 text-center text-xs dark:border-night-line dark:bg-night">
        <p className="font-semibold text-ink dark:text-softgray">تم إغلاق هذه التذكرة مع حفظ سجل المحادثة بالكامل.</p>
        <button onClick={()=>{setSel(null);setNw(true)}} className="mt-2 rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-white">فتح تذكرة جديدة</button>
      </div>}
    </div>
    {canReplyToTicket(cur)&&<div className="flex gap-2"><input className={box} placeholder="اكتب رسالتك..." value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&reply()}/><button onClick={reply} className="shrink-0 rounded-xl bg-brand px-5 text-sm font-bold text-white">إرسال</button></div>}
  </div>
  return <div className="space-y-3">
    <div className={cardCls+' flex items-center justify-between gap-2'}>
      <div><h2 className="flex items-center gap-2 font-bold"><MessageSquare size={18} className="text-emerald"/>تواصل معانا</h2><p className="text-xs text-slate-500 dark:text-slate-400">اقتراح، مشكلة، أو سؤال؟ ابعت وهنرد عليك هنا في المحادثة.</p></div>
      <button onClick={()=>setNw(v=>!v)} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">{nw?'إلغاء':'رسالة جديدة'}</button>
    </div>
    {nw&&<div className={cardCls+' space-y-2.5'}>
      <select className={box} value={f.kind} onChange={e=>setF({...f,kind:e.target.value})}>{['اقتراح خدمة','مشكلة في التطبيق','معلومة غلط','استفسار','أخرى'].map(k=><option key={k}>{k}</option>)}</select>
      <input className={box} placeholder="اسمك" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/>
      <input className={box} dir="ltr" placeholder="البريد الإلكتروني" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/>
      <textarea className={box} rows={4} maxLength={900} placeholder="اكتب رسالتك..." value={f.text} onChange={e=>setF({...f,text:e.target.value})}/>
      <button onClick={create} className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">إرسال</button>
      {st&&<p className="text-xs font-semibold text-red-600">{st}</p>}
    </div>}
    {tickets.map(x=><button key={x.id} onClick={()=>setSel(x.id)} className={cardCls+' flex w-full items-start justify-between gap-2 text-right'}>
      <div className="min-w-0"><p className="text-sm font-bold">{x.serviceId!=='suggestion'&&x.serviceName?'بلاغ: '+x.serviceName:(x.kind||'رسالة')}</p><p className="truncate text-xs text-slate-500">{x.lastBy==='staff'&&x.lastReply?x.lastReply:x.text}</p></div>
      <div className="shrink-0 text-left text-[10px] text-slate-500">{tAgo(x.updatedAt||x.ts)}{x.unreadUser&&<span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500"/>}<br/>{x.status==='answered'?'تم الرد':x.status==='closed'?'مقفولة':'قيد المراجعة'}</div>
    </button>)}
    {!tickets.length&&!nw&&<p className={cardCls+' text-sm text-slate-500'}>لسه مفيش محادثات. اضغط "رسالة جديدة" وابعتلنا أي حاجة على بالك.</p>}
  </div>
}

function Inbox({msgs}){
  const [u,setU]=useState(auth.currentUser),[err,setErr]=useState('')
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  return <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm dark:bg-night-2">
    <h2 className="mb-3 font-bold">رسائل وإشعارات من رفيق</h2>
    {msgs.length?msgs.map((x,i)=><div key={x.id||i} className="border-b border-slate-200 py-2 dark:border-night-line"><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p><p className="text-[10px] text-slate-500">{tAgo(x.ts)}</p></div>):<p className="text-sm text-slate-500">مفيش رسائل دلوقتي.</p>}
    {err&&<p className="mt-2 text-xs text-red-600">{err}</p>}
  </div>
}

const TOUR_STEPS=[
  {t:'خلص ورقك ومشاويرك',d:'أوراق 27+ مصلحة حكومية، أقرب مكتب على الخريطة، وطرق المترو والترددي والقطارات.'},
  {t:'صلاتك ومصحفك أوفلاين',d:'مصحف كامل أوفلاين، مواقيت الصلاة، صوت مؤذن وإشعار أذان مخصص، وإذاعة القرآن بعدة سيرفرات.'},
  {t:'اسأل مجرّب بحسابك',d:'اختار اسم مستخدم فريد (@username)، شارك تجاربك، ورد على التعليقات بالمنشن مع نقاط وبادجات.'},
  {t:'بيتك وولادك وحساباتك',d:'متابعة التطعيمات ونمو الطفل، حاسبة فواتير الكهرباء والمياه، وخزنة مستنداتك المحلية.'},
  {t:'خصّص شكل تطبيقك',d:'6 ثيمات ألوان متناسقة، وضع نهاري وليلي، وقابلية تعديل ملفك وإشعاراتك في أي وقت من حسابك.'}
]

function Tour({onClose}){
  const [step,setStep]=useState(0),cur=TOUR_STEPS[step]
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-5">
    <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-right shadow-xl dark:bg-night-2">
      <p className="mb-1 text-xs font-bold text-emerald">جولة سريعة ({step+1} / {TOUR_STEPS.length})</p>
      <h3 className="mb-2 text-lg font-bold">{cur.t}</h3>
      <p className="mb-5 text-sm leading-7 text-slate-600 dark:text-slate-300">{cur.d}</p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={onClose} className="text-xs font-semibold text-slate-500">تخطي</button>
        <div className="flex gap-2">
          {step>0&&<button onClick={()=>setStep(s=>s-1)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold dark:bg-slate-700">اللي فات</button>}
          {step<TOUR_STEPS.length-1
            ?<button onClick={()=>setStep(s=>s+1)} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">التالي</button>
            :<button onClick={onClose} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">يلا نبدأ</button>}
        </div>
      </div>
    </div>
  </div>
}

const HOME_CARDS=[
  {id:'services',t:'خلّص ورقك',d:'الأوراق والرسوم وأقرب مكتب',I:Landmark,core:true},
  {id:'transit',t:'أروح إزاي؟',d:'مترو، ترددي، وقطارات',I:Train,core:true},
  {id:'family',t:'بيتك وولادك',d:'تطعيمات، أدوية، ونمو',I:Baby,core:true},
  {id:'worship',t:'صلاتك ومصحفك',d:'مصحف أوفلاين، مواقيت، وأذكار',I:BookOpen,core:true},
  {id:'community',t:'اسأل مجرّب',d:'غرف نقاش ونقاط وبادجات',I:Users,core:false},
  {id:'bills',t:'فاتورتك بكام؟',d:'حاسبة شرائح الكهرباء والمياه',I:Zap,core:false},
  {id:'vault',t:'خزنة أوراقك',d:'مستنداتك بقفل',I:Lock,core:false},
  {id:'schools',t:'مدارس ولادك',d:'بوابات ومواقع',I:GraduationCap,core:false},
  {id:'abroad',t:'مصريين بالخارج والعملات',d:'سفارات وأسعار الصرف',I:Globe,core:false},
  {id:'emergency',t:'نجدة وطوارئ',d:'أرقام ساخنة',I:Siren,core:false}
]
const DEFAULT_ORDER=HOME_CARDS.map(c=>c.id)

const norm=t=>(t||'').toString().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase().trim()

function GlobalSearch({openPortal,openService,t=(k=>k),lang='ar',remoteCfg={}}){
  const [q,setQ]=useState('')
  const index=useMemo(()=>[
    ...BUILTIN.map(x=>({t:pickLang(x,'name',lang),k:lang==='en'?'Gov Service':'خدمة حكومية',go:()=>openService(x.id),s:norm(x.name+' '+pickLang(x,'name',lang)+' '+(x.docs||[]).join(' ')+' '+(VARIANTS[x.id]||[]).map(v=>v.name).join(' ')+(x.id==='id'?' تجديد بطاقة بدل فاقد':'')+(x.id==='criminal'?' فيش جنائي':'')+(x.id==='birth'?' شهادة ميلاد':''))})),
    ...SCHOOL_PORTALS.map(x=>({t:x.name,k:'مدارس',go:()=>openPortal('schools'),s:norm(x.name)})),
    ...SCHOOLS.map(x=>({t:x.name,k:'مدارس',go:()=>openPortal('schools'),s:norm(x.name+' '+(x.area||'')+' '+(x.type||''))})),
    ...EMBASSIES.map(x=>({t:x.country,k:'سفارة',go:()=>openPortal('abroad'),s:norm(x.country)})),
    ...SURAHS.map(x=>({t:'سورة '+x[1],k:'مصحف',go:()=>openPortal('worship'),s:norm(x[1])})),
    ...METRO_STATIONS.map(x=>({t:'محطة '+x.name,k:'مترو',go:()=>openPortal('transit'),s:norm(x.name)})),
    ...MICROBUS_HUBS.map(x=>({t:x.hub,k:'موقف ميكروباص',go:()=>openPortal('transit'),s:norm(x.hub+' '+(x.gov||'')+' '+(x.routes||[]).join(' '))})),
    ...EMERGENCY.map(([nm,num])=>({t:`${nm} (${num})`,k:'طوارئ',go:()=>openPortal('emergency'),s:norm(nm+' '+num)})),
    ...Object.entries(PLACES_BY_SERVICE).flatMap(([sid,arr])=>(arr||[]).map(p=>({t:p.name,k:'مكتب / مكان',go:()=>openService(sid),s:norm(p.name)}))),
    ...HOME_CARDS.map(x=>({t:x.t,k:'قسم',go:()=>openPortal(x.id),s:norm(x.t+' '+x.d)}))
  ],[])
  const n=norm(q)
  const res=n.length<2?[]:index.filter(r=>r.s.includes(n)).slice(0,8)
  return <div className="relative">
    <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm dark:bg-night-2">
      <Search size={17} className="text-slate-400"/>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder={t("searchPh")} className="w-full bg-transparent text-sm outline-none"/>
      {q&&<button onClick={()=>setQ('')} aria-label={t("clearSearch")}><X size={15}/></button>}
    </div>
    {!q&&<div className="mt-2 flex flex-wrap gap-1.5">{(lang==='en'?['National ID','Passport','Criminal Record','Notary']:['تجديد بطاقة','جواز سفر','فيش جنائي','الشهر العقاري']).map(chip=><button key={chip} onClick={()=>setQ(chip)} className="rounded-xl border border-softgray bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300">{chip}</button>)}</div>}
    {n.length>=2&&<div className="mt-2 space-y-1 rounded-2xl bg-white p-2 shadow-sm dark:bg-night-2">
      {res.map((r,i)=><button key={i} onClick={()=>{r.go();setQ('')}} className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-sm hover:bg-slate-50 dark:hover:bg-slate-700"><span className="font-semibold">{r.t}</span><span className="shrink-0 rounded-lg bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-brand dark:text-emerald">{r.k}</span></button>)}
      {!res.length&&<p className="px-3 py-2 text-xs text-slate-500">{t("noResults")}</p>}
    </div>}
  </div>
}

function HomeHub({openPortal,openService,visited,openTour,disabledTabs=[],setWorshipSub=()=>{},t=(k=>k),lang='ar',remoteCfg={}}){
  const [weather,setWeather]=useState(null)
  const [,setTick]=useState(0)
  useEffect(()=>{const iv=setInterval(()=>setTick(x=>x+1),60000);return()=>clearInterval(iv)},[])
  useEffect(()=>{fetchCairoWeather().then(w=>w&&setWeather(w))},[])
  const cardTitle=c=>(lang==='ar'&&remoteCfg?.labels?.[c.id]?.trim())||t('card_'+c.id+'_t')||c.t
  const cardDesc=c=>t('card_'+c.id+'_d')||c.d
  const orderedCards=HOME_CARDS

  const famMeds=ls.getJson('rfq_fam_meds',[])
  const famMembers=ls.getJson('rfq_fam_members',[])
  const nextMed=Array.isArray(famMeds)?famMeds.find(m=>(m.taken||0)<(m.total||1)):null
  const savedTrips=ls.getJson('rfq_trips',[])
  const nextTrip=Array.isArray(savedTrips)&&savedTrips.length?savedTrips[0]:null
  const nextVac=(()=>{
    if(!Array.isArray(famMembers))return null
    for(const mm of famMembers){
      if(!mm?.birthDate)continue
      const b=new Date(mm.birthDate);if(isNaN(b.getTime()))continue
      const months=Math.max(0,(new Date().getFullYear()-b.getFullYear())*12+(new Date().getMonth()-b.getMonth()))
      const due=FAMILY_VACCINES.find(st=>st.months>=months&&st.mandatory.some(v=>!(mm.vaccines||[]).includes(v.id)))
      if(due)return {member:mm.name,stage:due.label,monthsLeft:Math.max(0,due.months-months)}
    }
    return null
  })()

  const pt=ls.getJson('rafeeq_prayer_times',null)
  const np=pt?.timings?getNextPrayer(pt.timings):null
  const pProg=pt?.timings?getPrayerIntervalProgress(pt.timings):null
  const fr=pt?.hijri?getFastingReminder(pt.hijri):null
  const hrs=np?Math.floor(np.minsLeft/60):0
  const mins=np?np.minsLeft%60:0
  const pct=np?Math.max(8,Math.min(100,Math.round(100-(np.minsLeft/360)*100))):0
  const welcomeTitle=(lang==='ar'&&remoteCfg?.welcomeTitle?.trim())||(lang==='en'?'What do you need to get done today?':'إيه اللي محتاج تخلصه النهارده؟')
  const Chev=lang==='en'?ChevronRight:ChevronLeft

  const todayStr=new Date().toLocaleDateString(lang==='en'?'en-GB':'ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'})
  const quick=[
    {id:'transit',lbl:lang==='en'?'Transit':'المواصلات',I:MapPin},
    {id:'vault',lbl:lang==='en'?'My vault':'خزنة أوراقي',I:ShieldCheck},
    {id:'bills',lbl:lang==='en'?'Bills':'فواتيرك',I:Zap},
    {id:'schools',lbl:lang==='en'?'Schools':'المدارس',I:GraduationCap}
  ].filter(x=>!(disabledTabs||[]).includes(x.id))
  const align=lang==='en'?'text-left':'text-right'

  return <div className="space-y-6">
    <section className="space-y-3">
      <div className="px-1">
        <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">{todayStr}</p>
        <h2 className="mt-1 text-[22px] font-bold leading-[1.45] text-nile dark:text-white">{welcomeTitle}</h2>
      </div>
      <GlobalSearch openPortal={openPortal} openService={openService} t={t} lang={lang} remoteCfg={remoteCfg}/>
    </section>

    {/* Today: the one bold surface on the home screen */}
    <section aria-label={lang==='en'?'Today':'النهارده'} className="rf-today overflow-hidden rounded-[22px] bg-nile text-white">
      <button onClick={()=>{setWorshipSub('prayers');openPortal('worship')}} className={'rf-tap block w-full px-5 pb-5 pt-4 '+align}>
        <div className="flex items-center justify-between gap-3 text-[13px] text-white/75">
          <span className="font-medium">{np?(lang==='en'?'Next prayer':'الصلاة الجاية'):(lang==='en'?'Prayer times':'مواقيت الصلاة')}</span>
          <span className="flex items-center gap-1.5">
            {weather&&<span className="rounded-full bg-white/12 px-2.5 py-0.5 font-semibold rf-num" dir="ltr">{weather.temp}°C</span>}
            <Chev size={16} className="text-white/60"/>
          </span>
        </div>
        {np
          ?<>
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <p className="text-[26px] font-bold leading-none">{np.label}</p>
              <p className="text-[26px] font-bold leading-none rf-num" dir="ltr">{np.time}</p>
            </div>
            <p className="mt-2 text-[13px] text-white/80 rf-num">{`${t('remainingPrefix')} ${hrs?hrs+' '+t('hourUnit')+' ':''}${mins} ${t('minUnit')}`}</p>
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-brass" style={{width:pct+'%'}}/></div>
          </>
          :<p className="mt-2 text-[17px] font-bold">{t('tapForPrayer')}</p>}
        {fr&&<p className="mt-3 inline-block rounded-full bg-brass/20 px-3 py-1 text-xs font-semibold text-brass">{fr.title}</p>}
      </button>
      {(nextVac||nextMed||nextTrip)&&<div className="divide-y divide-white/10 border-t border-white/10 bg-black/10">
        {nextVac&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <Syringe size={17} className="shrink-0 text-brass"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{nextVac.monthsLeft<=1?(lang==='en'?'Vaccination due soon':'تطعيم قرّب ميعاده'):(lang==='en'?`Next vaccination (in ${nextVac.monthsLeft} mo)`:`التطعيم القادم (بعد ${nextVac.monthsLeft} شهور)`)}</span><span className="block truncate text-xs text-white/70">{nextVac.member} · {nextVac.stage}</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
        {nextMed&&<button onClick={()=>openPortal('family')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <Pill size={17} className="shrink-0 text-mint"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{lang==='en'?'Medication':'ميعاد دوا'}</span><span className="block truncate text-xs text-white/70">{nextMed.name} ({nextMed.dose})</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
        {nextTrip&&<button onClick={()=>openPortal('services')} className={'rf-tap flex w-full items-center gap-3 px-5 py-3 '+align}>
          <FileText size={17} className="shrink-0 text-brass"/>
          <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{lang==='en'?'Upcoming errand':'مشوار قادم'}</span><span className="block truncate text-xs text-white/70">{nextTrip.name}</span></span>
          <Chev size={15} className="shrink-0 text-white/50"/>
        </button>}
      </div>}
    </section>



    <LifeTimeline onNavigate={openPortal}/>

    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-[15px] font-bold text-nile dark:text-white">{t('mainSections')}</h2>
        <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
          <button type="button" onClick={()=>openPortal('family')} className="rounded-full bg-mint-wash px-2.5 py-1 text-brand dark:bg-brand/20 dark:text-mint">+ تسجيل حرارة/دواء</button>
          <button type="button" onClick={()=>openPortal('vault')} className="rounded-full bg-paper border border-line px-2.5 py-1 text-nile dark:border-night-line dark:bg-night-2 dark:text-white">+ حفظ مستند بالخزنة</button>
        </div>
      </div>
      {[
        { title: lang==='en'?'Daily Services & Errands':'خدماتك ومشاويرك اليومية', ids: ['services','transit','bills','vault'] },
        { title: lang==='en'?'Family, Schools & Travel':'الأسرة والمدارس والسفر', ids: ['family','schools','abroad','emergency'] },
        { title: lang==='en'?'Worship, Community & Goals':'العبادات والمجتمع والأهداف', ids: ['worship','community','goals'] }
      ].map(grp=>{
        const items=grp.ids.map(id=>orderedCards.find(c=>c.id===id)).filter(c=>c&&!(disabledTabs||[]).includes(c.id))
        if(!items.length)return null
        return <div key={grp.title} className="space-y-2 pt-1">
          <p className="px-1 text-xs font-extrabold text-slate-500 dark:text-slate-400">{grp.title}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {items.map(c=>{
              const Icon=c.I,isNew=!visited.includes(c.id)
              return <button key={c.id} onClick={()=>openPortal(c.id)} className={'rf-tap flex min-h-[108px] flex-col gap-2.5 rounded-[18px] border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2 '+align}>
                <span className="flex w-full items-start justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/15"><Icon size={18}/></span>
                  {isNew&&<span className="mt-1 h-2 w-2 rounded-full bg-brand" title={lang==='en'?'Not opened yet':'لسه ما فتحتهوش'}/>}
                </span>
                <span className="block">
                  <span className="block text-[13px] font-bold leading-snug text-nile dark:text-white">{cardTitle(c)}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-slate-500 dark:text-slate-400">{cardDesc(c)}</span>
                </span>
              </button>
            })}
          </div>
        </div>
      })}
    </section>

    <button onClick={openTour} className="mx-auto flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-brand"><HelpCircle size={15}/>{t('tourBtn')}</button>
  </div>
}

function SuperApp({theme,setTheme}){
  const {isPro:appIsPro}=useSubscription()
  const [appTheme,setAppTheme]=useState(()=>{try{return localStorage.getItem('rfq_app_theme')||'classic'}catch{return 'classic'}})
  useEffect(()=>{document.documentElement.setAttribute('data-theme',appTheme||'classic');try{localStorage.setItem('rfq_app_theme',appTheme||'classic')}catch{}},[appTheme])
  const {lang,setLang,t}=useAppLang()
  const VALID_TABS=['home','services','transit','family','worship','vault','schools','abroad','goals','emergency','suggest','profile','community','bills','inbox']
  const [worshipSub,setWorshipSub]=useState('prayers')
  const [tab,setTab]=useState('home')
  const [targetSvc,setTargetSvc]=useState(null)
  const [ok,setOk]=useState(ls.get('disclaimer')==='1')
  const [onbStep,setOnbStep]=useState(0)
  const [tour,setTour]=useState(false)
  const [notice,setNotice]=useState('')
  const [remoteCfg,setRemoteCfg]=useState({disabledTabs:[],socialLinks:{}})
  const [appUpdate,setAppUpdate]=useState(null)
  const [updPct,setUpdPct]=useState(null)
  const [remoteVersion,setRemoteVersion]=useState(null)
  const [whatsNew,setWhatsNew]=useState(false)
  // Update prompt: optional (dismissible), mandatory (blocking) or silent — set from the dashboard
  useEffect(()=>{
    if(!remoteVersion)return
    const mode=decideUpdateUi({currentBuild:APP_BUILD,remote:remoteVersion,cfg:remoteCfg,dismissedBuild:Number(ls.get('rfq_upd_dismissed')||0)})
    setAppUpdate(mode==='none'?null:{...remoteVersion,apkUrl:remoteVersion.apkUrl||remoteCfg.apkUrl,mode})
  },[remoteVersion,remoteCfg])
  // "What's new" once after an update
  useEffect(()=>{
    const last=Number(ls.get('rfq_last_build')||0)
    if(shouldShowWhatsNew({currentBuild:APP_BUILD,lastSeenBuild:last,cfg:remoteCfg}))setWhatsNew(true)
    ls.set('rfq_last_build',String(APP_BUILD))
  },[remoteCfg.showWhatsNew])
  const [rateOpen,setRateOpen]=useState(false)
  const [pushBanner,setPushBanner]=useState(null)
  const [isOffline,setIsOffline]=useState(()=>typeof navigator!=='undefined'?navigator.onLine===false:false)
  const [pushPrompt,setPushPrompt]=useState(false)
  const [pushBusy,setPushBusy]=useState(false)
  const [pushStatus,setPushStatus]=useState('')
  const [pushDeniedHelp,setPushDeniedHelp]=useState(false)
  const [visited,setVisited]=useState(()=>{const v=ls.getJson('rafeeq_visited_tabs',[]);return Array.isArray(v)?v:[]})
  const myTickets=useMyTickets(),inbox=useInbox(),[seenPop,setSeenPop]=useState(()=>{const v=ls.getJson('rfq_seen_pop',[]);return Array.isArray(v)?v:[]})
  const [communityRoom,setCommunityRoom]=useState('services')
  const [seenInbox,setSeenInbox]=useState(()=>{const v=ls.getJson('rfq_seen_inbox',[]);return Array.isArray(v)?v:[]})
  const unreadInbox=inbox.filter(x=>!seenInbox.includes(x.id)).length
  const unread=myTickets.filter(x=>x.unreadUser).length
  const popup=ok?inbox.find(x=>x.kind==='popup'&&!seenPop.includes(x.id)):null
  const [needUname,setNeedUname]=useState(null)
  const [unameAvatar,setUnameAvatar]=useState('av_1')
  const [unameVal,setUnameVal]=useState('')
  const [unameRef,setUnameRef]=useState('')
  const [unameErr,setUnameErr]=useState('')
  const [unameBusy,setUnameBusy]=useState(false)
  useEffect(()=>onAuthStateChanged(auth,u=>{
    syncUser()
    if(u?.email){
      getDoc(doc(db,'communityProfiles',u.uid)).then(sn=>{
        const d=sn.exists()?sn.data():null
        if(!d?.username||d.username.length<3){
          setUnameVal(suggestUsername(u.displayName,u.email,u.uid,Number(remoteCfg?.minUsernameLen)||5))
          setNeedUname(u)
        }else setNeedUname(null)
      }).catch(()=>{})
    }else setNeedUname(null)
  }),[])

  useEffect(()=>{log(tab)},[tab])
  useEffect(()=>{
    const routeFromNotif=(extra,title='',body='')=>{
      const txt=`${title} ${body}`
      if(extra?.worshipIntent){
        try{
          localStorage.setItem('rfq_worship_intent',JSON.stringify(extra.worshipIntent))
          window.dispatchEvent(new Event('rfq-worship-intent'))
        }catch{}
        if(extra.worshipIntent.sub)setWorshipSub(extra.worshipIntent.sub)
      }
      if(extra?.serviceId){
        const found=BUILTIN.find(x=>x.id===extra.serviceId)
        if(found){setTargetSvc(found);setTab('services');ls.set('rfq_last_tab','services');return}
      }
      const target=extra?.targetTab||(/صلاة|أذان|الفجر|الظهر|العصر|المغرب|العشاء|الأذكار|القرآن|مصحف|الكهف|استخارة/.test(txt)?'worship':/دواء|جرعة|تطعيم|حرارة|أسرتك|بيتك|طفل/.test(txt)?'family':/رد جديد من فريق رفيق|تذكرة|الدعم/.test(txt)?'support':/ذكرك|منشن|علق على منشورك|المجتمع/.test(txt)?'community':extra?.tab||'')
      if(target&&['worship','family','services','transit','community','bills','vault','schools','abroad','emergency','inbox','support'].includes(target)){
        setTab(target);ls.set('rfq_last_tab',target)
      }
    }
    try{
      const urlTab=new URLSearchParams(window.location.search).get('tab')
      if(urlTab)routeFromNotif({targetTab:urlTab})
    }catch{}
    if(isNative()){
      autoScheduleStartupReminders().catch(()=>{})
      syncAllWidgets().catch(()=>{})
      checkForAppUpdate().then(u=>u&&setRemoteVersion(u))
      import('@capacitor/local-notifications').then(m=>{
        const ln=m?.LocalNotifications
        if(ln?.addListener){
          ln.addListener('localNotificationActionPerformed',ev=>{
            const n=ev?.notification||{}
            routeFromNotif(n.extra||{},n.title,n.body)
          }).catch(()=>{})
        }
      }).catch(()=>{})
      import('@capacitor/push-notifications').then(m=>{
        const pn=m?.PushNotifications
        if(pn?.addListener){
          pn.addListener('pushNotificationActionPerformed',ev=>{
            const n=ev?.notification||{}
            routeFromNotif(n.data||{},n.title,n.body)
          }).catch(()=>{})
        }
      }).catch(()=>{})
    }
  },[])
  useEffect(()=>{if(!ok||isNative()||!('Notification' in window)||Notification.permission!=='granted')return;enablePush(VAPID_KEY).catch(()=>{})},[ok])
  useEffect(()=>{
    const ping=async()=>{try{const u=await ensureAuth();await setDoc(doc(db,'presence',u.uid),{tab,ts:serverTimestamp()},{merge:true})}catch{}}
    ping();const iv=setInterval(ping,60000)
    const onInst=()=>log('install')
    addEventListener('appinstalled',onInst)
    return()=>{clearInterval(iv);removeEventListener('appinstalled',onInst)}
  },[tab])
  useEffect(()=>{
    try{
      const v=Number(ls.get('rfq_visits_count')||0)+1;ls.set('rfq_visits_count',String(v))
      if(ls.get('rfq_fb_never')==='1')return
      if(remoteCfg?.feedbackEnabled===false)return
      const days=Math.max(1,Number(remoteCfg?.feedbackIntervalDays||3))
      const last=Number(ls.get('rfq_fb_last')||0)
      if(!last){ls.set('rfq_fb_last',String(Date.now()));return}
      if(v>=2&&(Date.now()-last)>=days*86400000){
        const tm=setTimeout(()=>setRateOpen(true),2200)
        return()=>clearTimeout(tm)
      }
    }catch{}
  },[remoteCfg?.feedbackEnabled,remoteCfg?.feedbackIntervalDays])
  useEffect(()=>{const on=()=>setIsOffline(false),off=()=>setIsOffline(true);window.addEventListener('online',on);window.addEventListener('offline',off);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}},[])
  useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>{if(d.exists()){const x=d.data();if(x.notice)setNotice(x.notice);setRemoteCfg(x);syncRemoteAudioConfig(x);if(Array.isArray(x.smartNotificationTemplates)&&x.smartNotificationTemplates.length){try{localStorage.setItem('rfq_smart_templates',JSON.stringify(x.smartNotificationTemplates))}catch{}if(isNative())scheduleSmartNotifications(x.smartNotificationTemplates).catch(()=>{})}try{document.documentElement.style.fontSize=x.uiScale==='compact'?'14.5px':x.uiScale==='large'?'17.5px':'16px'}catch{}if(isNative()&&Number(x.latestBuild)>APP_BUILD){const m=decideUpdateUi({currentBuild:APP_BUILD,remote:{build:x.latestBuild,version:x.latestVersion},cfg:x,dismissedBuild:Number(ls.get('rfq_upd_dismissed')||0)});if(m!=='none')setAppUpdate({version:x.latestVersion||'جديد',build:x.latestBuild,bundleUrl:x.bundleUrl||'',apkUrl:x.playStoreUrl||x.apkUrl||'',mode:m})}}}).catch(()=>{})},[])
  useEffect(()=>{
    let unsub=()=>{}
    onForegroundPush(p=>{
      const title=p?.notification?.title||'إشعار جديد من رفيق'
      const body=p?.notification?.body||''
      if(body||title)setPushBanner({title,body})
    }).then(fn=>{unsub=fn})
    return()=>unsub()
  },[])

  const modalRef=useRef({})
  modalRef.current={needUname,tour,rateOpen,popup,seenPop}
  const dismissNeedUname=()=>{setNeedUname(null);setUnameErr('');signOutEverywhere().catch(()=>{})}
  useEffect(()=>{if(needUname){try{history.pushState({rfqModal:'uname'},'')}catch{}}},[!!needUname])
  useEffect(()=>{
    const handleBack=(isCap=false)=>{
      const m=modalRef.current
      if(m.needUname){dismissNeedUname();return true}
      if(m.rateOpen){setRateOpen(false);return true}
      if(m.tour){ls.set('tour_done','1');setTour(false);return true}
      if(m.popup){const n=[...m.seenPop,m.popup.id];setSeenPop(n);ls.set('rfq_seen_pop',JSON.stringify(n));return true}
      if(isCap){
        setTab(cur=>{if(cur!=='home')return 'home';import('@capacitor/app').then(({App})=>App.exitApp()).catch(()=>{});return cur})
      }else{
        setTab(cur=>cur!=='home'?'home':cur)
      }
      return false
    }
    const onPop=()=>{handleBack(false)}
    addEventListener('popstate',onPop)
    let capHandle=null
    if(isNative()){
      import('@capacitor/app').then(({App})=>App.addListener('backButton',()=>{handleBack(true)})).then(h=>{capHandle=h}).catch(()=>{})
    }
    return()=>{removeEventListener('popstate',onPop);capHandle?.remove?.()}
  },[])
  const openPortal=id=>{haptic(6);if(id!=='home'){try{history.pushState({rfqTab:id},'')}catch{}}
    if(!visited.includes(id)){const next=[...visited,id];setVisited(next);ls.set('rafeeq_visited_tabs',JSON.stringify(next))}
    if(id==='inbox'&&inbox.length){const ids=[...new Set([...seenInbox,...inbox.map(x=>x.id)])];setSeenInbox(ids);ls.set('rfq_seen_inbox',JSON.stringify(ids))}
    setTab(id);ls.set('rfq_last_tab',id)
  }
  const openCommunityRoom=r=>{setCommunityRoom(r);openPortal('community')}

  const handleDisclaimerAgree=()=>{
    ls.set('disclaimer','1');setOk(true)
    if(ls.get('tour_done')!=='1')setTour(true)
    getNotificationPermissionState().then(state=>{
      if(state==='granted')return
      if(state==='denied'){
        if(ls.get('push_denied_seen')!=='1')setPushDeniedHelp(true)
        return
      }
      if(state==='default'||state==='prompt'||String(state).startsWith('prompt-')||state==='unknown')setPushPrompt(true)
    }).catch(()=>setPushPrompt(true))
  }

  const askSystemPush=async()=>{
    if(pushBusy)return
    setPushBusy(true);setPushStatus('جاري طلب صلاحية الإشعارات...')
    try{
      let r
      if(isNative()){
        r=await requestAllNotificationPermissions()
        if(r.ok){const detail=await ensurePermission();if(!detail.ok)r={...detail,ok:false};else r={...r,msg:'تم تفعيل إشعارات رفيق بنجاح. '+detail.msg}}
      }else r=await enablePush(VAPID_KEY)
      setPushStatus(r.msg||'')
      const state=await getNotificationPermissionState()
      if(r.ok&&state==='granted'){setPushPrompt(false);if(isNative())autoScheduleStartupReminders().catch(()=>{})}
      else if(state==='denied')setPushDeniedHelp(true)
    }catch(e){setPushStatus('تعذر تفعيل الإشعارات: '+(e?.message||'حاول مرة أخرى.'))}
    finally{setPushBusy(false)}
  }

  const lbl=(k,fb)=>(lang==='ar'&&remoteCfg?.labels?.[k]?.trim())||fb
  const tabs=[['home',lbl('home',t('home')),Home],['services',lbl('services',t('services')),Landmark],['transit',lbl('transit',t('transit')),Train],['worship',lbl('worship',t('worship')),BookOpen],['family',lbl('family',t('family')),Baby],['profile',lbl('profile',t('profile')),User]]
  const isHome=tab==='home'
  const [topToast,setTopToast]=useState(null)
  const seenToastIdsRef=useRef(null)
  useEffect(()=>{
    if(!inbox.length)return
    if(seenToastIdsRef.current===null){
      seenToastIdsRef.current=new Set(inbox.map(x=>x.id))
      return
    }
    const fresh=inbox.find(x=>!seenToastIdsRef.current.has(x.id)&&!seenInbox.includes(x.id))
    inbox.forEach(x=>seenToastIdsRef.current.add(x.id))
    if(fresh){
      setTopToast(fresh)
      haptic(12)
      try{playNotificationChime()}catch{}
      const tm=setTimeout(()=>setTopToast(null),5000)
      return()=>clearTimeout(tm)
    }
  },[inbox])
  const [helpSignal,setHelpSignal]=useState(0)
  const sectionTitle=k=>{
    const c=HOME_CARDS.find(x=>x.id===k)
    if(c)return (lang==='ar'&&remoteCfg?.labels?.[k]?.trim())||t('card_'+k+'_t')||c.t
    return {profile:t('profile'),inbox:lang==='en'?'Notifications':'الإشعارات',suggest:lang==='en'?'Contact us':'تواصل معانا',goals:lang==='en'?'Goals':'أهدافك'}[k]||''
  }
  const goHome=()=>{haptic(6);setTab('home');ls.set('rfq_last_tab','home')}

  if(!ok){
    const slides=[
      {t:'خلص ورقك ومشاويرك',d:'أوراق ورسوم عشرات المصالح الحكومية، أقرب مكتب، وخطوط المترو والترددي.'},
      {t:'بيتك وأسرتك بأمان',d:'تطعيمات وأدوية الأولاد، وخزنة مستندات محفوظة محلياً على جهازك لخصوصيتك.'},
      {t:'صلاتك ومصحفك أوفلاين',d:'مصحف كامل أوفلاين، مواقيت الصلاة والأذان، وإذاعة القرآن. رفيق مبادرة مستقلة ولا يمثل جهة رسمية.'}
    ]
    const curSlide=slides[onbStep]||slides[0]
    return <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6 text-right" dir="rtl">
      <div className="rounded-[28px] border border-softgray bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-2">
        <div className="mb-4 flex justify-center"><Logo s={72}/></div>
        <h1 className="text-center text-2xl font-bold text-ink dark:text-softgray">{curSlide.t}</h1>
        <p className="mt-2 text-center text-xs leading-6 text-slate-600 dark:text-slate-300">{curSlide.d}</p>
        <div className="mt-4 flex justify-center gap-1.5">{slides.map((_,i)=><span key={i} className={'h-2 rounded-full transition-all '+(onbStep===i?'w-6 bg-brand':'w-2 bg-slate-200 dark:bg-slate-700')}/>)}</div>
        <div className="mt-5 flex gap-2">
          {onbStep<2
            ?<button type="button" className="w-full rounded-2xl bg-brand py-3.5 text-sm font-bold text-white" onClick={()=>setOnbStep(s=>s+1)}>التالي ({onbStep+1}/3)</button>
            :<button type="button" className="w-full rounded-2xl bg-nile py-3.5 text-sm font-bold text-white dark:bg-brand" onClick={handleDisclaimerAgree}>موافق، يلا نبدأ</button>}
        </div>
      </div>
    </div>
  }


  return <div className="mx-auto max-w-xl px-4 pb-28" dir={lang==='en'?'ltr':'rtl'}>
    {topToast&&<div className="rf-toast-down fixed inset-x-4 top-3 z-50 mx-auto max-w-md">
      <button type="button" onClick={()=>{const pid=topToast.postId||'';const isComm=topToast.from==='community_mention'||topToast.from==='community_reply'||topToast.from==='community_like'||!!pid;setTopToast(null);if(pid){try{sessionStorage.setItem('rfq_focus_post',pid)}catch{}window.dispatchEvent(new CustomEvent('rfq_open_post',{detail:{postId:pid}}))}openPortal(isComm?'community':'inbox')}} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-brand/30 bg-nile px-4 py-3 text-right text-white shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-white"><Bell size={15}/></span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-brass">{topToast.title||'إشعار جديد'}</p>
            <p className="truncate text-[11px] text-white/90">{topToast.body}</p>
          </div>
        </div>
        <span onClick={e=>{e.stopPropagation();setTopToast(null)}} className="rounded-lg p-1 text-white/70 hover:text-white"><X size={14}/></span>
      </button>
    </div>}

    <header className="rf-appbar sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-2 px-4 pb-3 pt-[calc(env(safe-area-inset-top,0px)+12px)]">
      {isHome
        ?<div className="flex min-w-0 items-center gap-2.5">
          <Logo s={34}/>
          <div className="min-w-0 leading-tight">
            <p className="text-base font-bold text-nile dark:text-white">{t('appName')}</p>
            {appIsPro&&<p className="text-[11px] font-semibold text-brass-deep dark:text-brass">{t('proBadge')}</p>}
          </div>
        </div>
        :<div className="flex min-w-0 items-center gap-1.5">
          <button onClick={goHome} className="rf-icon-btn" aria-label={t('backHome')}>{lang==='en'?<ArrowLeft size={19}/>:<ArrowRight size={19}/>}</button>
          <h1 className="truncate text-[17px] font-bold text-nile dark:text-white">{sectionTitle(tab)}</h1>
        </div>}
      <div className="flex shrink-0 items-center gap-1">
        {!isHome&&hasTutorial(tab)&&<button onClick={()=>setHelpSignal(x=>x+1)} className="rf-icon-btn" aria-label={lang==='en'?'How this section works':'شرح القسم'}><HelpCircle size={19}/></button>}
        {unread>0&&<button onClick={()=>openPortal('suggest')} className="rf-icon-btn relative" aria-label={t('supportAria')}><MessageSquare size={18}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-paper dark:ring-night"/></button>}
        <button onClick={()=>openPortal('inbox')} className="rf-icon-btn relative" aria-label={t('notificationsAria')}><Bell size={19}/>{unreadInbox>0&&<span className="absolute right-1 top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-600 px-1 text-[9px] font-extrabold text-white ring-2 ring-paper dark:ring-night">{unreadInbox>9?'9+':unreadInbox}</span>}</button>
      </div>
    </header>

    {isOffline&&<div className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-amber-700/40 dark:bg-amber-950/40 dark:text-amber-200"><span>📡</span><span>{lang==='en'?'You are offline — Offline Mushaf, Adhkar, Transit & Gov Services are still available.':'أنت في وضع عدم الاتصال — المصحف والأذكار والمواصلات والخدمات الحكومية شغالة معاك أوفلاين.'}</span></div>}
    {pushBanner&&<div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-brand p-3.5 text-xs text-white shadow-sm">
      <div><p className="font-bold">{pushBanner.title}</p><p className="mt-0.5">{pushBanner.body}</p></div>
      <button onClick={()=>setPushBanner(null)} aria-label="إغلاق"><X size={16}/></button>
    </div>}

    {appUpdate&&appUpdate.mode==='optional'&&<div className="mb-4 rounded-2xl border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[13px] font-bold text-nile dark:text-white">{lang==='en'?'Update available':'فيه تحديث جديد'} <span className="font-medium text-slate-500 rf-num" dir="ltr">v{appUpdate.version}</span></p><p className="text-xs text-slate-500 dark:text-slate-400">{lang==='en'?'Optional — install whenever you like.':'اختياري، نزّله وقت ما تحب.'}</p></div>
        <div className="flex shrink-0 gap-1.5">
          <button onClick={()=>{ls.set('rfq_upd_dismissed',String(appUpdate.build||0));setAppUpdate(null)}} className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500">{lang==='en'?'Later':'بعدين'}</button>
          <button disabled={updPct!==null} onClick={async()=>{setUpdPct(0);const ok=await downloadAndInstallApk(appUpdate.apkUrl,p=>setUpdPct(p));if(ok==='needs_permission'){setUpdPct(null);setNotice('اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط «حدّث» مرة أخرى.');return}if(typeof ok==='string'&&ok.startsWith('error:')){setUpdPct(null);openUpdateInBrowser(appUpdate.apkUrl||remoteCfg.playStoreUrl||remoteCfg.apkUrl);return}if(!ok){setUpdPct(null);applyOtaOrStoreUpdate(appUpdate,remoteCfg.playStoreUrl||remoteCfg.apkUrl)}}} className="rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60">{updPct!==null?`${updPct}%`:(lang==='en'?'Update':'حدّث')}</button>
          {(appUpdate.apkUrl||remoteCfg.apkUrl)&&<button onClick={()=>openUpdateInBrowser(appUpdate.apkUrl||remoteCfg.playStoreUrl||remoteCfg.apkUrl)} className="rounded-xl border border-brand/30 px-2.5 py-2 text-[11px] font-bold text-brand dark:text-mint">{lang==='en'?'Browser':'المتصفح'}</button>}
        </div>
      </div>
      {updPct!==null&&<div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-paper dark:bg-night"><div className="h-full bg-brand transition-all" style={{width:updPct+'%'}}/></div>}
    </div>}
    {appUpdate&&appUpdate.mode==='mandatory'&&<div className="fixed inset-0 z-[70] flex items-end justify-center bg-night/60 sm:items-center" role="dialog" aria-modal="true">
      <div className="rf-sheet-up w-full max-w-md rounded-t-[26px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+22px)] pt-6 text-center sm:rounded-[26px] dark:bg-night-2">
        <img src="/icon.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl"/>
        <h2 className="mt-3 text-lg font-bold text-nile dark:text-white">{lang==='en'?'Please update Rafeeq':'محتاج تحدّث رفيق'}</h2>
        <p className="mt-1.5 text-[13px] leading-6 text-slate-500 dark:text-slate-400">{lang==='en'?'This version is no longer supported. The update keeps your data.':'النسخة دي مبقتش مدعومة. التحديث بيحافظ على بياناتك كلها.'}</p>
        <ul className="mt-3 space-y-1 text-start text-[13px] text-ink dark:text-slate-200">{releaseNotes(remoteCfg,appUpdate,lang).slice(0,4).map((n,i)=><li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"/>{n}</li>)}</ul>
        <button disabled={updPct!==null} onClick={async()=>{setUpdPct(0);const ok=await downloadAndInstallApk(appUpdate.apkUrl,p=>setUpdPct(p));if(ok==='needs_permission'){setUpdPct(null);setNotice('اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط «حدّث» مرة أخرى.');return}if(typeof ok==='string'&&ok.startsWith('error:')){setUpdPct(null);openUpdateInBrowser(appUpdate.apkUrl||remoteCfg.playStoreUrl||remoteCfg.apkUrl);return}if(!ok){setUpdPct(null);applyOtaOrStoreUpdate(appUpdate,remoteCfg.playStoreUrl||remoteCfg.apkUrl)}}} className="mt-5 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white disabled:opacity-60">{updPct!==null?`${lang==='en'?'Downloading':'جاري التحميل'} ${updPct}%`:(lang==='en'?'Update now':'حدّث دلوقتي')}</button>
        {(appUpdate.apkUrl||remoteCfg.apkUrl)&&<button onClick={()=>openUpdateInBrowser(appUpdate.apkUrl||remoteCfg.playStoreUrl||remoteCfg.apkUrl)} className="mt-2 w-full rounded-2xl border border-brand/30 py-2.5 text-xs font-bold text-brand dark:text-mint">{lang==='en'?'Download in Browser':'فتح رابط التحديث في المتصفح'}</button>}
      </div>
    </div>}
    {whatsNew&&<div className="fixed inset-0 z-[65] flex items-end justify-center bg-night/50 sm:items-center" role="dialog" aria-modal="true" onClick={()=>setWhatsNew(false)}>
      <div className="rf-sheet-up w-full max-w-md rounded-t-[26px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-3 sm:rounded-[26px] dark:bg-night-2" onClick={e=>e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line dark:bg-night-line"/>
        <p className="text-xs font-semibold text-brand rf-num" dir="ltr" style={{textAlign:'start'}}>v{APP_VERSION}</p>
        <h2 className="mt-1 text-lg font-bold text-nile dark:text-white">{lang==='en'?"What's new":'الجديد في رفيق'}</h2>
        <ul className="mt-3 space-y-2.5 text-[13px] leading-6 text-ink dark:text-slate-200">{(releaseNotes(remoteCfg,remoteVersion||{},lang).length?releaseNotes(remoteCfg,remoteVersion||{},lang):[lang==='en'?'Performance and stability improvements.':'تحسينات في السرعة والثبات.']).map((n,i)=><li key={i} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"/>{n}</li>)}</ul>
        <button onClick={()=>setWhatsNew(false)} className="mt-5 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white">{lang==='en'?'Got it':'تمام'}</button>
      </div>
    </div>}
    {notice&&<div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">{notice}</div>}

    {pushPrompt&&<div className="mb-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
      <h3 className="mb-1 flex items-center gap-2 font-bold"><Bell size={17} className="text-emerald"/>تفعيل إشعارات رفيق</h3>
      <p className="mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">عشان تستفيد بكل الخدمات وتوصلك تذكيرات الأدوية والتطعيمات وتجديد مستنداتك في ميعادها، اسمح للتطبيق بالإشعارات.</p>
      <div className="flex gap-2">
        <button disabled={pushBusy} onClick={askSystemPush} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{pushBusy?'جاري التفعيل...':'سماح بالإشعارات'}</button>
        <button disabled={pushBusy} onClick={()=>{setPushPrompt(false);ls.set('push_prompt_dismissed','1')}} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-700 disabled:opacity-60">مش دلوقتي</button>
      </div>
      {pushStatus&&<p role="status" className="mt-2 text-xs font-semibold leading-5 text-brand dark:text-mint">{pushStatus}</p>}
    </div>}

    {pushDeniedHelp&&<div className="mb-4 rounded-3xl border border-amber-300 bg-amber-50 p-4 text-xs leading-6 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">الإشعارات مش مفعّلة على موبايلك</p>
        <button onClick={()=>{setPushDeniedHelp(false);ls.set('push_denied_seen','1')}}><X size={15}/></button>
      </div>
      <p className="mt-1">عشان توصلك تذكيرات الأدوية ومواعيد المستندات: افتح إعدادات الجهاز &gt; التطبيقات &gt; رفيق (أو إعدادات الموقع في المتصفح) &gt; الإشعارات، واسمح بها يدوياً. وتقدر ترجع تفعّلها في أي وقت من تبويب "حسابي".</p>
      {isNative()&&<button type="button" onClick={()=>{openNotificationSettings();setPushDeniedHelp(false);ls.set('push_denied_seen','1')}} className="mt-2 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-amber-200 dark:text-amber-950">افتح إعدادات الإشعارات</button>}
    </div>}

    {popup&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"><div className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 text-right shadow-xl dark:bg-night-2"><h3 className="font-bold">{popup.title}</h3><p className="text-sm leading-7">{popup.body}</p><button onClick={()=>{const n=[...seenPop,popup.id];setSeenPop(n);ls.set('rfq_seen_pop',JSON.stringify(n))}} className="w-full rounded-2xl bg-brand py-2.5 text-sm font-bold text-white">تمام</button></div></div>}

    {needUname&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
      <form onSubmit={async e=>{e.preventDefault();if(unameBusy)return;setUnameErr('');const clean=normalizeUsername(unameVal);const minL=Number(remoteCfg?.minUsernameLen)||5;if(clean.length<minL){setUnameErr(lang==='en'?`At least ${minL} English letters, numbers, or _ without spaces.`:`لازم ${minL} حروف إنجليزي أو أرقام على الأقل بدون مسافات.`);return}setUnameBusy(true);try{const tok=await needUname.getIdToken();const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'update_profile',displayName:needUname.displayName||clean,username:clean,avatarId:unameAvatar||'av_1'})});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok){if(unameRef.trim()){await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'claim_referral',code:unameRef.trim()})}).catch(()=>{})}setNeedUname(null)}else{const alt=suggestUsername(needUname.displayName,needUname.email,needUname.uid,Number(remoteCfg?.minUsernameLen)||5,true);setUnameErr((j.error||(lang==='en'?'Username taken':'الاسم مستخدم بالفعل'))+` — جرب: @${alt}`)}}catch(er){setUnameErr(er.message)}finally{setUnameBusy(false)}}} className={"w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 shadow-2xl dark:bg-night-2 "+(lang==='en'?'text-left':'text-right')}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-nile dark:text-mint">{lang==='en'?'Pick Your Avatar & Username':'اختار شخصيتك واسم المستخدم'}</h3>
          <button type="button" onClick={dismissNeedUname} aria-label="إلغاء" className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-night"><X size={16}/></button>
        </div>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-300">{lang==='en'?'Choose an avatar and confirm your unique @username (min. 3 characters) to finish signing in:':'اختار شكل شخصيتك وأكّد اسم المستخدم الفريد (@username — 3 حروف على الأقل) لإتمام تسجيل الدخول:'}</p>
        <div className="grid grid-cols-4 gap-2 max-h-36 overflow-y-auto rounded-2xl bg-paper p-2 dark:bg-night">
          {AVATARS.filter(a=>!a.proOnly&&!a.vipOnly).map(av=>(
            <button type="button" key={av.id} onClick={()=>setUnameAvatar(av.id)} className={'flex flex-col items-center gap-1 rounded-xl p-1.5 border transition '+(unameAvatar===av.id?'border-brand bg-brand/10 ring-2 ring-brand/40':'border-transparent hover:bg-white dark:hover:bg-night-2')}>
              <AvatarSvg avatarId={av.id} size="sm"/>
            </button>
          ))}
        </div>
        <input value={unameVal} onChange={e=>setUnameVal(normalizeUsername(e.target.value))} dir="ltr" placeholder="username" className="w-full rounded-2xl border border-softgray bg-paper px-3.5 py-2.5 text-sm font-bold dark:border-night-line dark:bg-night"/>
        <input value={unameRef} onChange={e=>setUnameRef(e.target.value.toUpperCase())} placeholder={lang==='en'?'Referral code (optional, e.g. RFQ1A2B3C)':'كود دعوة صديق (اختياري — مثال: RFQ1A2B3C)'} className="w-full rounded-2xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night" dir="ltr"/>
        {unameErr&&<p className="text-xs font-bold text-rose-600">{unameErr}</p>}
        <button type="submit" disabled={unameBusy} className="rf-grad-btn w-full rounded-2xl py-2.5 text-sm font-bold">{unameBusy?(lang==='en'?'Saving...':'جاري الحفظ...'):(lang==='en'?'Confirm & Continue':'تأكيد وحفظ الحساب')}</button>
        <button type="button" onClick={dismissNeedUname} className="w-full rounded-2xl py-1.5 text-[11px] font-bold text-slate-500 hover:text-rose-600">{lang==='en'?'Cancel sign-in and continue as guest':'إلغاء تسجيل الدخول والمتابعة كزائر'}</button>
      </form>
    </div>}
    {tour&&<Tour onClose={()=>{ls.set('tour_done','1');setTour(false)}}/>}
    {ok&&rateOpen&&!tour&&!needUname&&!popup&&<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
      <div className={"rf-sheet-up w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 shadow-2xl dark:bg-night-2 "+(lang==='en'?'text-left':'text-right')}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2"><Star size={20} className="text-brass"/><h3 className="text-base font-extrabold text-nile dark:text-white">{t('fbTitle')}</h3></div>
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false)}} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={16}/></button>
        </div>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{t('fbBody')}</p>
        <div className="grid grid-cols-1 gap-2">
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);if(remoteCfg?.playStoreUrl)window.open(remoteCfg.playStoreUrl,'_blank','noreferrer');else openPortal('suggest')}} className="rf-press w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">{t('fbRate')}</button>
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);openPortal('suggest')}} className="rf-press w-full rounded-2xl border border-softgray bg-cream py-2.5 text-xs font-bold text-nile dark:border-night-line dark:bg-night dark:text-mint">{t('fbContact')}</button>
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);openPortal('profile')}} className="rf-press w-full rounded-2xl border border-brass/40 bg-brass/10 py-2.5 text-xs font-bold text-amber-900 dark:text-brass">{t('fbSupport')}</button>
        </div>
        <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-slate-500">
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false)}} className="hover:underline">{t('fbLater')}</button>
          <button onClick={()=>{ls.set('rfq_fb_never','1');setRateOpen(false)}} className="text-rose-500 hover:underline">{t('fbNever')}</button>
        </div>
      </div>
    </div>}

    <ErrorBoundary resetKey={tab} lang={lang} onHome={()=>{setTab('home');ls.set('rfq_last_tab','home')}}><div key={tab} className="rf-page-enter">{tab!=='home'&&tab!=='inbox'&&tab!=='suggest'&&tab!=='profile'&&<SectionTutorial tab={tab} openSignal={helpSignal}/>}<Suspense fallback={<LoadingState text={lang==='en'?'Loading...':'جاري تحميل القسم...'}/>}>
      {tab==='home'&&<HomeHub setWorshipSub={setWorshipSub} openPortal={openPortal} openService={id=>{setTargetSvc(id);setTab('services')}} visited={visited} openTour={()=>setTour(true)} disabledTabs={remoteCfg?.disabledTabs||[]} t={t} lang={lang} remoteCfg={remoteCfg}/>}
      {tab==='services'&&<Services initialId={targetSvc} onClearInitial={()=>setTargetSvc(null)} remoteCfg={remoteCfg} onOpenCommunity={()=>openCommunityRoom('services')} lang={lang}/>}
      {tab==='transit'&&<Transit onOpenCommunity={()=>openCommunityRoom('transit')} remoteCfg={remoteCfg} lang={lang}/>}
      {tab==='family'&&<Family onOpenCommunity={()=>openCommunityRoom('family')} lang={lang}/>}
      {tab==='worship'&&<Worship remoteCfg={remoteCfg} initialSub={worshipSub} lang={lang}/>}
      {tab==='bills'&&<BillCalculator remoteCfg={remoteCfg}/>}
      {tab==='community'&&<Community initialRoom={communityRoom} onOpenProfile={()=>openPortal('profile')} remoteCfg={remoteCfg} lang={lang}/>}
      {tab==='vault'&&<Vault remoteCfg={remoteCfg}/>}
      {tab==='schools'&&<Schools onOpenService={id=>{setTargetSvc(id);setTab('services')}} lang={lang}/>}
      
      {tab==='abroad'&&<Abroad lang={lang}/>}
      {tab==='goals'&&<Goals/>}
      {tab==='emergency'&&<Emergency lang={lang} extra={remoteCfg?.extraEmergency||[]}/>}
      {tab==='inbox'&&<div className="space-y-3"><div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2"><h2 className="font-bold text-sm">الإشعارات وآخر الأخبار</h2></div><Inbox msgs={inbox}/></div>}
      {tab==='suggest'&&<Support tickets={myTickets}/>}
      {tab==='profile'&&<div className="space-y-4"><SubscriptionCard lang={lang}/><Profile theme={theme} setTheme={setTheme} appTheme={appTheme} setAppTheme={setAppTheme} showPush={true} onOpenSupport={()=>openPortal('suggest')} unreadSupport={unread} remoteCfg={remoteCfg} lang={lang} setLang={setLang}/></div>}
    </Suspense></div></ErrorBoundary>

    <AiAssistant remoteCfg={remoteCfg} lang={lang} tab={tab}/>
    <nav className="rf-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur dark:border-night-line dark:bg-night-2/95" aria-label={lang==='en'?'Main':'التنقل الرئيسي'}>
      <div className="mx-auto flex max-w-xl">
        {tabs.map(([k,l,I])=>{
          const active=tab===k
          return <button key={k} onClick={()=>openPortal(k)} aria-current={active?'page':undefined} className={'rf-press relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[10px] whitespace-nowrap '+(active?'font-bold text-brand':'font-medium text-slate-500 dark:text-slate-400')}>
            <span className={'absolute top-0 h-[3px] w-7 rounded-b-full transition-colors '+(active?'bg-brand':'bg-transparent')}/>
            <I size={19} strokeWidth={active?2.3:1.8}/>{l}
          </button>
        })}
      </div>
    </nav>
  </div>
}

function Preview({theme,setTheme}){
  const {role,loading}=useAuthRole()
  if(loading)return <p className="p-8 text-center">...</p>
  return role?<ErrorBoundary><SuperApp theme={theme} setTheme={setTheme}/></ErrorBoundary>:<Landing theme={theme} setTheme={setTheme}/>
}

export default function App(){
  const [hash,setHash]=useState(location.hash),{theme,setTheme}=useTheme()
  useEffect(()=>{const f=()=>setHash(location.hash);addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  const nativeApk=isNative()
  const preview=new URLSearchParams(location.search).get('admin_preview')==='1'
  if(hash==='#admin')return <ErrorBoundary><Suspense fallback={<div className="p-8 text-center text-sm">جاري تحميل لوحة الإدارة…</div>}><Admin/></Suspense></ErrorBoundary>
  if(nativeApk)return <ErrorBoundary><SuperApp theme={theme} setTheme={setTheme}/></ErrorBoundary>
  if(preview)return <Preview theme={theme} setTheme={setTheme}/>
  return <Landing theme={theme} setTheme={setTheme}/>
}
