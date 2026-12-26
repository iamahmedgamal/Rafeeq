import {parseAdminPoints} from './utils/adminPoints'
import ConnectionNotice from './admin/ConnectionNotice'
import { serverErrorText } from './admin/serverErrorText'
import AdminSuggestions from './admin/AdminSuggestions'
import AdminAudio from './admin/AdminAudio'
import {ticketStatusLabel} from './utils/ticketLabels.js'
import {LAUNCH_CUTOFF_DATE,LAUNCH_CUTOFF_ISO} from './admin/launchCutoff.js'
import { inviteCodeText, matchedInvitesText } from './admin/user360Copy.js'
import {requireMetricCount} from './admin/metricCounts'
import { readAdminApp } from './admin/adminApps'
import { readQueueIntent, clearQueueIntent, consumeReadIntent } from './admin/queueIntent'
import { arDateTime } from './utils/dateFormat.js'
import WebsiteFaqEditor from './admin/WebsiteFaqEditor'
import {validateWebsiteFaqs} from './admin/websiteFaqs.js'
import {adminSourcesForTab,selectAdminReaders} from './admin/readBudget'
import {overviewSourceOutcome,overviewQuotaStatus,recordOverviewQuota,purgeLegacyOverviewEvents} from './admin/overviewQuota.js'
import {captureSubscriptionAction,subscriptionActionReview} from './admin/userSubscriptionReview'
import {computeSubscriptionStatus} from './utils/proLogic.js'
import {captureDirectMessage,directMessageReview,writeDirectMessage,deliverDirectMessage} from './admin/userDirectMessage'
import {profilePatch} from './admin/userProfilePatch'
import {USER_POST_PAGE,userPostPage,mergeUserPosts} from './admin/userPostPages'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
const AdminStaff=lazy(()=>import('./admin/AdminStaff'))
import {changedSettings,settingsFieldSnapshot,commitSettingsPatch} from './admin/settingsPatch'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import RoleSourceError from './components/ui/RoleSourceError'
import { allowAdminNavigation, adminHistoryIndex, adminHistoryRollback } from './admin/draftNavigation'
import { summarizeAiUsage } from './admin/metricDefinitions'
import { validAiUsageSummary } from './admin/aiUsageMetrics'

// What a screen may say about Pro, taken from the subscription record the way the app decides it. The profile's
// stored isPro flag is written on grant and never cleared on expiry, so it is reported but never trusted.
function proStatusOf(sub,lang='ar'){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  if(sub===undefined)return {label:at('لسه'),detail:at('سجل الاشتراك لم يُقرأ بعد'),isPro:false}
  if(sub===null)return {label:at('مفيش سجل اشتراك'),detail:at('مفيش اشتراك مسجّل للحساب ده'),isPro:false}
  const status=computeSubscriptionStatus(sub)
  const until=status.expiresAt?arDateTime(status.expiresAt,{time:false,timeZone:'Africa/Cairo',lang}):''
  if(status.isPro)return {label:'PRO',detail:until?at('ساري لحد {date}',{date:until}):at('تاريخ الانتهاء مش مسجّل'),isPro:true}
  if(status.tier==='expired')return {label:at('منتهي'),detail:until?at('انتهى {date}',{date:until}):at('الاشتراك منتهي'),isPro:false}
  return {label:at('مجاني'),detail:at('سجل الاشتراك مش Pro'),isPro:false}
}
import { recentPresenceCount } from './admin/analytics'
import { customTagText, customTagPatch } from './admin/userProfileEditor'
import { validAvatarImage } from './utils/cosmetics'
import { PLAY_LISTING_URL } from './utils/playListing'
import { Button, Card, DataTable, Field, PageHeader, Segmented } from './admin/ui'
import { PREVIEW_READONLY } from './previewReadonly'
import { LANDING_COPY_KEYS } from './site/settings'
import { landingCopyDefault } from './site/landingCopy'
import { dashboardReport, publicPaymentRow, publicTicketRow, publicUserRow } from './admin/reportExport'
import { isValidHttpsUrl } from './utils/dataValidation'
import { SHARE_SITE } from './utils/shareCard'
import { isReceiptImage } from './utils/receiptImage'
import { csvCell } from './utils/csvCell'
import SectionFinder from './admin/SectionFinder'
import { canUseCommunityAdmin } from './utils/communityAdminAccess'
import { normalizeCommunityTags } from './utils/communityTags'
import AdminNavigation from './admin/AdminNavigation'
import ProjectWorkspace, {ProjectSelector} from './admin/ProjectWorkspace'
import {DEFAULT_PROJECT} from './admin/projectRegistry'
import './admin/dashboard.css'
import {getAdminLang,saveAdminLang,adminText,adminDir} from './admin/adminI18n'
import { summarizePayments } from './admin/paymentMetrics'
import { pendingAdminSources, readAdminSource, sourceFailure, sourceHasData } from './admin/sourceStatus'
import { useModal } from './utils/useModal'
import { generateSocialPostCardPng, shareOrDownloadPngBlob } from './utils/familyCard'
import { apiUrl } from './utils/apiBase'
import { ConfirmActionHost } from './admin/confirmAction'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteField,doc,documentId,getCountFromServer,getDoc,getDocFromServer,getDocs,getDocsFromServer,limit,onSnapshot,orderBy,query,runTransaction,serverTimestamp,setDoc,startAfter,Timestamp,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {invalidateRefCache} from './utils/refCache'
import { failureText } from './utils/failureText'
import {APP_VERSION,APP_BUILD} from './utils/updater'
import {readPublishedRelease} from './utils/releases'
const AdminProfileAssets=lazy(()=>import('./admin/AdminProfileAssets'))
// The member's own audit history: read-only, paged on targetUid + ts (23 Dec 2026).
const MemberAuditHistory=lazy(()=>import('./admin/MemberAuditHistory'))
const AdminCardsStudio=lazy(()=>import('./admin/AdminCardsStudio'))
const AdminPrayerCard=lazy(()=>import('./admin/AdminPrayerCard'))
const AdminProducts=lazy(()=>import('./admin/AdminProducts'))
const AdminRewards=lazy(()=>import('./admin/AdminRewards'))
const AdminCatalogImport=lazy(()=>import('./admin/AdminCatalogImport'))
const AdminCoverage=lazy(()=>import('./admin/AdminCoverage'))
const AdminLiveSettings=lazy(()=>import('./admin/AdminLiveSettings'))
const AdminBrandReference=lazy(()=>import('./admin/AdminBrandReference'))
const AdminCairoBusFares=lazy(()=>import('./admin/AdminCairoBusFares'))
const AdminSiteContent=lazy(()=>import('./admin/AdminSiteContent'))
const AdminAppContent=lazy(()=>import('./admin/AdminAppContent'))
const AdminDesk=lazy(()=>import('./AdminDesk'))
const AdminAudience=lazy(()=>import('./AdminAudience'))
const AdminCustomerExport=lazy(()=>import('./admin/AdminCustomerExport'))
const AdminPacks=lazy(()=>import('./admin/AdminPacks'))
const AdminServices=lazy(()=>import('./admin/AdminServices'))
const VaultAlertSettings=lazy(()=>import('./admin/VaultAlertSettings.jsx'))
const AdminSchools=lazy(()=>import('./admin/AdminSchools'))
const AdminPrices=lazy(()=>import('./AdminPrices'))
const AdminHealth=lazy(()=>import('./AdminHealth'))
const AdminPromos=lazy(()=>import('./AdminPromos'))
const AdminRadar=lazy(()=>import('./AdminRadar'))
const AdminTransit=lazy(()=>import('./AdminTransit'))
const AdminCharts=lazy(()=>import('./AdminCharts'))
const AdminCommunity=lazy(()=>import('./AdminCommunity'))
const AdminAutomation=lazy(()=>import('./AdminAutomation'))
const AdminHijri=lazy(()=>import('./admin/AdminHijri'))
const AdminGuide=lazy(()=>import('./admin/AdminGuide'))
const AdminNotifications=lazy(()=>import('./admin/AdminNotifications'))
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import {audit} from './audit'
import {sanitizeAdvicePolicy,pickAdviceTemplates,APP_TONES,ADHAN_STYLES,DEFAULT_SMART_TEMPLATES,PRAYER_VOICES,SMART_NOTIF_CATEGORIES,previewAdhanSound,previewRafeeqChime} from './utils/notificationPrefs'
import {ADHKAR_CATS} from './data/worship'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS,POST_TAGS} from './utils/communityProfile'
import AvatarSvg from './components/AvatarSvg'
const AdminOverview=lazy(()=>import('./admin/AdminOverview'))
const AdminPlayAnalytics=lazy(()=>import('./admin/AdminPlayAnalytics'))

// Dashboard avatar uploads are refused before any full read/decode: file size and MIME type first, then the
// dimensions parsed from a bounded header slice (PNG IHDR / JPEG SOF / WebP VP8*). A header we cannot parse
// is refused rather than handed to createImageBitmap/FileReader on trust.
const AVATAR_UPLOAD_MAX_BYTES=10*1048576
const AVATAR_UPLOAD_TYPES=['image/jpeg','image/png','image/webp']
const AVATAR_UPLOAD_MAX_EDGE=8192
const AVATAR_UPLOAD_MAX_PIXELS=16777216
const AVATAR_HEADER_BYTES=262144
function avatarImageDimensions(bytes,type){
  const u16be=o=>(bytes[o]<<8)|bytes[o+1]
  const u32be=o=>((bytes[o]<<24)|(bytes[o+1]<<16)|(bytes[o+2]<<8)|bytes[o+3])>>>0
  const u24le=o=>bytes[o]|(bytes[o+1]<<8)|(bytes[o+2]<<16)
  const ascii=(o,n)=>String.fromCharCode(...bytes.slice(o,o+n))
  if(type==='image/png'){
    if(bytes.length<24||ascii(1,3)!=='PNG'||ascii(12,4)!=='IHDR')return null
    return {width:u32be(16),height:u32be(20)}
  }
  if(type==='image/webp'){
    if(bytes.length<30||ascii(0,4)!=='RIFF'||ascii(8,4)!=='WEBP')return null
    const chunk=ascii(12,4)
    if(chunk==='VP8X')return {width:1+u24le(24),height:1+u24le(27)}
    if(chunk==='VP8L'){
      if(bytes[20]!==0x2f)return null
      const bits=bytes[21]|(bytes[22]<<8)|(bytes[23]<<16)|(bytes[24]<<24)
      return {width:1+(bits&0x3fff),height:1+((bits>>14)&0x3fff)}
    }
    if(chunk==='VP8 '){
      if(bytes[23]!==0x9d||bytes[24]!==0x01||bytes[25]!==0x2a)return null
      return {width:(bytes[26]|(bytes[27]<<8))&0x3fff,height:(bytes[28]|(bytes[29]<<8))&0x3fff}
    }
    return null
  }
  if(type==='image/jpeg'){
    if(bytes.length<4||bytes[0]!==0xff||bytes[1]!==0xd8)return null
    let o=2
    while(o+9<bytes.length){
      if(bytes[o]!==0xff)return null
      let marker=bytes[o+1]
      while(marker===0xff){o++;marker=bytes[o+1]}
      if(marker===0xd9||marker===0xda)return null
      const len=u16be(o+2)
      if(len<2||o+2+len>bytes.length)return null
      if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
        return {width:u16be(o+7),height:u16be(o+5)}
      }
      o+=2+len
    }
  }
  return null
}
async function avatarUploadRefusal(file){
  if(!file||file.size>AVATAR_UPLOAD_MAX_BYTES||!AVATAR_UPLOAD_TYPES.includes(file.type)){
    return adminText(getAdminLang(),'اختار JPEG أو PNG أو WebP أقل من 10 ميجابايت.')
  }
  let dims=null
  try{dims=avatarImageDimensions(new Uint8Array(await file.slice(0,AVATAR_HEADER_BYTES).arrayBuffer()),file.type)}catch{}
  if(!dims||!(dims.width>0)||!(dims.height>0)||dims.width>AVATAR_UPLOAD_MAX_EDGE||dims.height>AVATAR_UPLOAD_MAX_EDGE||dims.width*dims.height>AVATAR_UPLOAD_MAX_PIXELS){
    return adminText(getAdminLang(),'أبعاد الصورة كبيرة أو مش مقروءة. اختار صورة لحد 8192×8192 وبحد أقصى 16.7 مليون بكسل.')
  }
  return ''
}

// Opening a tab mounts its screen, and a screen's own mount effects are the reads. The free daily quota is what
// ran out once: clicking through ten tabs used to read every one of them whether or not anyone looked. So the
// four sections whose cold open costs a page of documents - users (50 people and two counts), ai and referrals
// (50 users and 50 profiles), releases (50 users and a count), which is TAB_SOURCES in admin/readBudget.js -
// still ask before they mount, and everything else opens and loads in one step with no button in the way.
// Home reads a count and the settings doc, so it loads on open like the rest.
function ReadGate({ label, onOpen, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center dark:border-night-line dark:bg-night-2">
      <p className="text-sm font-bold">{label ? at('قسم «{label}» لم يُقرأ بعد', { label }) : at('هذا القسم لم يُقرأ بعد')}</p>
      <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
        {at('القسم مش بيتقرأ غير لما تفتحه، عشان كل قراءة بتاخد من حصة Firestore المجانية اليومية. الفتحة دي مرة واحدة في الجلسة.')}
      </p>
      <Button className="mt-4" onClick={onOpen}>{at('قراءة بيانات القسم')}</Button>
    </div>
  )
}
const AdminUsers=lazy(()=>import('./admin/AdminUsers'))
const AdminDeletionQueue=lazy(()=>import('./admin/AdminDeletionQueue'))
const AdminAI=lazy(()=>import('./admin/AdminAI'))
const AdminReferrals=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReferrals})))
const AdminReleases=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReleases})))
const NotifyTools=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.NotifyTools})))
import {adminApi} from './admin/api'
import {Bot,Download,ChevronsUpDown,LogOut,Menu,Moon,Rocket,Search,Share2,Sun,UserRound,X as XIcon} from 'lucide-react'
import {CalendarDays,LayoutDashboard,Landmark,BadgeDollarSign,Radio,LifeBuoy,Users,Bell,Activity,Shield,Train,Ticket,Settings,PanelRightClose,PanelRightOpen,GraduationCap,LockKeyhole,UserX,Globe,Volume2,MessageSquareText,Package,Bus,Ban,ShoppingBag,Gift,FileText,Image,SlidersHorizontal,BookOpen,CreditCard,Images,Lightbulb} from 'lucide-react'

export const PERMS={
  services:'تعديل الخدمات والأسعار',
  catalog:'المدارس والمواصلات',
  payments:'مراجعة طلبات الدفع',
  tickets:'التذاكر وخدمة العملاء',
  outbound:'الرسائل والإشعارات',
  analytics:'الاطلاع على الإحصائيات',
  settings:'إعدادات التطبيق'
}
export {can,useAuthRole} from './adminAuth'
import {can,useAuthRole} from './adminAuth'
import DateInput from './components/ui/DateInput.jsx'

import { PAGE_SIZE, isFresh, lastReadText, mergeSourcePage } from './admin/pagedSources'
import { compareVersionLabels } from './admin/versionOrder.js'

const col=n=>collection(db,n)
const cnt=async q=>requireMetricCount((await getCountFromServer(q)).data().count)
const rows=async (ref, map)=>(await getDocsFromServer(ref)).docs.map(map)
const inp='min-h-11 w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const btn='min-h-11 rounded-xl px-4 py-2 text-sm font-semibold'
const card='rf-admin-card rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const today=()=>new Date().toISOString().slice(0,10)
const exportCsv=(filename,headers,rows)=>{
  const csv='\uFEFF'+[headers.map(csvCell).join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

export default function Admin(){
  useEffect(()=>{invalidateRefCache();try{purgeLegacyOverviewEvents(window.sessionStorage)}catch{};return()=>invalidateRefCache()},[])
  const session=useAuthRole()
  const key=JSON.stringify([session.user?.uid,session.role,session.perms])
  if(import.meta.env.VITE_UNIFIED_ADMIN_REVIEW==='1')return <ReviewProjectRouter key={key} session={session}/>
  return <AdminSession key={key} s={session}/>
}

// Preview-only project navigation. A completed local or hosted sign-in identifies Rafeeq roles
// only. Other apps have no connector, token forwarding or data access in this review.
function ReviewProjectRouter({session}){
  const [lang,setLangState]=useState(getAdminLang)
  const setLang=value=>{saveAdminLang(value);setLangState(value)}
  const navigate=path=>{if(allowAdminNavigation())window.location.assign(path)}
  const signIn=()=>signInWithPopup(auth,new GoogleAuthProvider())
  return <ProjectWorkspace session={session} pathname={location.pathname} lang={lang} setLang={setLang} signIn={signIn} signOut={()=>signOut(auth)} retry={session.retry} navigate={navigate}
    renderRafeeq={close=><AdminSession s={session} projectNavigation={{navigate,close:()=>{if(allowAdminNavigation())close()}}}/>}/>
}

function AdminSession({s,projectNavigation}){
  const {user,role,loading}=s
  const [selectedTab,setTab]=useState(()=>window.history.state?.rafeeqAdminTab||'home'),[setSub,setSetSub]=useState('app'),[msg,setMsg]=useState('')
  // A queue row counts records on the server; the section it opens loads its own page. Without this strip the reader
  // saw 21 on the overview and 0 here, with nothing tying the two numbers together.
  const [,setIntentTick]=useState(0)
  const queueIntent=readQueueIntent(selectedTab)
  const acceptedNavigation=useRef({ ...window.history.state, rafeeqAdminTab:selectedTab, rfqAdminIndex:adminHistoryIndex(window.history.state) })
  const rollingBackNavigation=useRef(false)
  const [d,setD]=useState({services:[],tickets:[],msgs:[],users:[],events:[],redemptions:[],st:{},apk:'',notice:'',onlineCount:null,tokensCount:null,usersLoaded:false,paymentsLoaded:false,profilesLoaded:false,ticketsLoaded:false})
  const [staticLoading,setStaticLoading]=useState(true)
  const loadRevision=useRef(0),dataSnapshot=useRef(d),activeLoad=useRef(false),queuedLoad=useRef([]),overviewQuota=useRef({})
  // Paging per source: where the last page ended, whether the source is exhausted, and when it was last read.
  // The panel used to read 1,000 users, 300 profiles and 300 subscriptions to draw one table.
  const pageRef=useRef({})
  const [paging,setPaging]=useState('')
  const [pageTick,setPageTick]=useState(0)
  const pageInfo=key=>pageRef.current[key]||{}
  // One page, plus the cursor that continues it. What the screen shows is what gets read. A page read in the last
  // five minutes is served from memory: switching tabs used to re-read every source every time. «تحديث» passes force.
  const readPage=async(key,ref,map,force)=>{
    const cached=pageRef.current[key]
    if(!force&&cached&&cached.rows&&isFresh(cached.at))return cached.rows
    const snap=await getDocsFromServer(ref)
    const docs=snap.docs
    const page=docs.map(map)
    pageRef.current={...pageRef.current,[key]:{cursor:docs.length?docs[docs.length-1]:null,done:docs.length<PAGE_SIZE,at:Date.now(),rows:page}}
    setPageTick(t=>t+1)
    return page
  }
  // «حمّل 50 كمان» starts where the last page stopped, so nothing already on screen is read a second time.
  const appendPage=async key=>{
    const state=pageInfo(key)
    if(paging||!state.cursor||state.done)return
    const field={users:'users',profiles:'cProfs',subs:'subs',ai:'ai',payments:'payReqs'}[key]
    const map={users:x=>({...x.data(),uid:x.id}),profiles:x=>({uid:x.id,...x.data()}),subs:x=>({uid:x.id,...x.data()}),ai:x=>({...x.data(),id:x.id}),payments:x=>({...x.data(),id:x.id})}[key]
    const build={
      users:()=>query(col('users'),orderBy(documentId()),startAfter(state.cursor),limit(PAGE_SIZE)),
      profiles:()=>query(col('communityProfiles'),startAfter(state.cursor),limit(PAGE_SIZE)),
      subs:can(s,'payments')?()=>query(col('subscriptions'),startAfter(state.cursor),limit(PAGE_SIZE)):null,
      ai:()=>query(col('aiUsageLogs'),orderBy('ts','desc'),startAfter(state.cursor),limit(PAGE_SIZE)),
      payments:can(s,'payments')?()=>query(col('paymentRequests'),orderBy('createdAt','desc'),startAfter(state.cursor),limit(PAGE_SIZE)):null
    }[key]
    if(!build)return
    setPaging(key)
    try{
      const snap=await getDocsFromServer(build())
      const docs=snap.docs
      // A fresh first page may have superseded this request while it was in flight.
      if(pageRef.current[key]!==state)return
      const merged=mergeSourcePage(key,dataSnapshot.current[field]||[],docs.map(map))
      pageRef.current={...pageRef.current,[key]:{cursor:docs.length?docs[docs.length-1]:null,done:docs.length<PAGE_SIZE,at:state.at,rows:merged}}
      dataSnapshot.current={...dataSnapshot.current,[field]:merged}
      setD(dataSnapshot.current)
    }catch(e){ setMsg(adminText(getAdminLang(),'تعذّر تحميل الدفعة التالية: ')+(e?.message||e)) }
    finally{ setPaging(''); setPageTick(t=>t+1) }
  }
  // The users table shows 50 people, so the profile and subscription records it needs are the records of those 50
  // people, looked up by id. They used to be the first 50 documents of each collection, which are not the people on
  // the screen: a user whose subscription sat outside that page was printed as «مفيش سجل اشتراك». A uid is only marked
  // as read after its records came back, so «no record» means the server answered and there is none.
  const recordBusy=useRef(false)
  const readUserRecords=async()=>{
    if(recordBusy.current)return
    const known=new Set(dataSnapshot.current.recordUids||[])
    const need=[...new Set((dataSnapshot.current.users||[]).map(u=>u.uid).filter(uid=>uid&&!known.has(uid)))]
    if(!need.length)return
    recordBusy.current=true
    let answered=0,failed=0,lastError=null
    try{
      for(let i=0;i<need.length;i+=30){
        const chunk=need.slice(i,i+30)
        try{
          // A member without the payments permission cannot read a subscription, so the Pro column stays empty for them
          // instead of asking a question the rules refuse.
          const [p,subSnap]=await Promise.all([getDocsFromServer(query(col('communityProfiles'),where(documentId(),'in',chunk))),can(s,'payments')?getDocsFromServer(query(col('subscriptions'),where(documentId(),'in',chunk))):Promise.resolve({docs:[]})])
          const byUid=(rows,fresh)=>[...new Map([...(rows||[]),...fresh].map(row=>[row.uid,row])).values()]
          const prev=dataSnapshot.current
          dataSnapshot.current={...prev,cProfs:byUid(prev.cProfs,p.docs.map(x=>({uid:x.id,...x.data()}))),subs:byUid(prev.subs,subSnap.docs.map(x=>({uid:x.id,...x.data()}))),recordUids:[...new Set([...(prev.recordUids||[]),...chunk])],recordsError:''}
          answered+=1
          setD(dataSnapshot.current)
        }catch(e){
          // One chunk that fails leaves those ids unread - they never enter recordUids, so their own row keeps saying
          // «لسه ما اتقراش» and the rest of the list stays usable. Stopping the whole loop turned a single bad chunk
          // into a screen where every person looked unread, and paging 709 people in made 24 chunks out of the 2 the
          // first page needed.
          failed+=1
          lastError=e
        }
      }
    }finally{
      // A read that returned nothing is a failure the screen must name: with no record read at all there is nothing
      // for the Pro filter to count, so it closes. A partial read keeps the filter and the unread rows say so.
      if(failed&&!answered){
        dataSnapshot.current={...dataSnapshot.current,recordsError:sourceFailure(lastError)}
        setD(dataSnapshot.current)
      }
      recordBusy.current=false
    }
  }
  dataSnapshot.current=d
  useEffect(()=>{if(selectedTab==='users'&&d.usersLoaded)void readUserRecords()},[selectedTab,d.users,d.usersLoaded]) // eslint-disable-line react-hooks/exhaustive-deps
  // «تحديث» re-reads the people and then their records, so the records are marked unread first.
  const reloadUsers=()=>{dataSnapshot.current={...dataSnapshot.current,recordUids:[],recordsError:''};return loadStatic(false,['users','usersTotal','subsCount'])}
  const [settingsReady,setSettingsReady]=useState(false)
  const settingsRaw=useRef(null),settingsForm=useRef(null),settingsCapture=useRef(false)
  const [settingsReview,setSettingsReview]=useState(null),[settingsError,setSettingsError]=useState('')
  const [apk,setApk]=useState(''),[notice,setNotice]=useState(''),[playUrl,setPlayUrl]=useState(''),[fbUrl,setFbUrl]=useState(''),[igUrl,setIgUrl]=useState(''),[ttUrl,setTtUrl]=useState(''),[ytUrl,setYtUrl]=useState(''),[threadsUrl,setThreadsUrl]=useState(''),[xUrl,setXUrl]=useState(''),[adminDark,setAdminDark]=useState(()=>{try{const saved=localStorage.getItem('rfq_admin_dark');return saved===null?true:saved==='1'}catch{return true}}),[latestBuild,setLatestBuild]=useState(''),[latestVersion,setLatestVersion]=useState(''),[apkSha256,setApkSha256]=useState(''),[updateMode,setUpdateMode]=useState('optional'),[minSupportedBuild,setMinSupportedBuild]=useState('0'),[releaseCheck,setReleaseCheck]=useState(''),[schoolPreview,setSchoolPreview]=useState(null)
  const [labelsCfg,setLabelsCfg]=useState({}),[communityTags,setCommunityTags]=useState(POST_TAGS),[newTagLabel,setNewTagLabel]=useState(''),[fbOn,setFbOn]=useState(true),[fbDays,setFbDays]=useState('3')
  const [tariffsSources,setTariffsSources]=useState({})
  const [presenceRows,setPresenceRows]=useState(null)
  useEffect(()=>{
    if(presenceRows===null){setD(previous=>({...previous,onlineCount:null}));return}
    const recompute=()=>{
      const active=recentPresenceCount(presenceRows)
      setD(previous=>({...previous,onlineCount:active}))
    }
    recompute()
    const timer=setInterval(recompute,30000)
    return()=>clearInterval(timer)
  },[presenceRows])
  // A peak kept in this browser is a record of what one admin's tab happened to see, not a platform measurement, and
  // writing it into settings/app turned an estimate into a stored number every other reader would trust. The dashboard
  // no longer records one; the reset below only clears what older versions wrote.
  const [lang,setLangState]=useState(getAdminLang)
  const setLang=v=>{setLangState(v);saveAdminLang(v)}
  // Ahmed 17 Dec: switching the panel to English changed the words but left <html lang="ar" dir="rtl">, so a screen
  // reader read English with an Arabic voice and the page stayed right-to-left. The document follows the panel, and
  // leaving the panel puts back what the app itself had.
  useEffect(()=>{
    const wasLang=document.documentElement.lang, wasDir=document.documentElement.dir
    document.documentElement.lang=lang==='en'?'en':'ar'
    document.documentElement.dir=lang==='en'?'ltr':'rtl'
    return()=>{document.documentElement.lang=wasLang;document.documentElement.dir=wasDir}
  },[lang])
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [radioOverride,setRadioOverride]=useState('')
  const [landingEnglish,setLandingEnglish]=useState({})
  const [websiteSection,setWebsiteSection]=useState('copy')
  const [landingTitle,setLandingTitle]=useState('')
  const [landingSubtitle,setLandingSubtitle]=useState('')
  const [welcomeTitle,setWelcomeTitle]=useState('')
  const [disabledTabs,setDisabledTabs]=useState([])
  const [metroLine4On,setMetroLine4On]=useState(false)
  const [minUnameLen,setMinUnameLen]=useState('5')
  const [vaultDays,setVaultDays]=useState('30,15,1,0')
  const [customAvatars,setCustomAvatars]=useState([])
  const [aiOn,setAiOn]=useState(true)
  const [aiFreeLim,setAiFreeLim]=useState('5')
  const [aiProLim,setAiProLim]=useState('30')
  const [ptsCfg,setPtsCfg]=useState({})
  const [playOn,setPlayOn]=useState(false)
  const [widgetsOn,setWidgetsOn]=useState(true)
  const [uiScale,setUiScale]=useState('normal')
  const [badgeSize,setBadgeSize]=useState('tiny')
  const [aiStats,setAiStats]=useState({total:null,ok:null,fallback:null,avgMs:null})
  // The overview's assistant card used to print a figure taken from the last fifty usage rows, whatever their date: the
  // fifty rows on 12 Dec reached back to 18 Nov and carried 105s and 259s answers from a model that has since changed.
  // The card now reads the same seven-day server summary the assistant tab reads, so the two screens cannot disagree.
  const [aiWindow,setAiWindow]=useState(null)
  const [landingCta,setLandingCta]=useState('')
  const [landingBadge,setLandingBadge]=useState('')
  const [landingNotice,setLandingNotice]=useState('')
  const [landingShowMockups,setLandingShowMockups]=useState(true)
  const [landingShowFaq,setLandingShowFaq]=useState(true)
  const [landingShowSupport,setLandingShowSupport]=useState(true)
  // The landing footer link renders only when the toggle is on AND at least one payment method is open in pricing,
  // so the toggle can look dead while pricing is what hid the link. This read lets that row say which of the two it is.
  // The state is tracked apart from the data: a failed read must not pass for «a payment method is open».
  const [landingPricing,setLandingPricing]=useState(null)
  const [landingPricingState,setLandingPricingState]=useState('idle'),[landingPricingTry,setLandingPricingTry]=useState(0)
  useEffect(()=>{if(selectedTab!=='website')return undefined;let live=true;setLandingPricingState('loading');getDoc(doc(db,'settings','pricing')).then(snap=>{if(!live)return;setLandingPricing(snap.exists()?snap.data():{});setLandingPricingState('ok')}).catch(()=>{if(live)setLandingPricingState('error')});return()=>{live=false}},[selectedTab,landingPricingTry])
  const [defaultPrayerStyle,setDefaultPrayerStyle]=useState('voice')
  const [defaultAppTone,setDefaultAppTone]=useState('default')
  const [advEnabled,setAdvEnabled]=useState(true)
  const [advMax,setAdvMax]=useState(3)
  const [updNoticeOn,setUpdNoticeOn]=useState(true)
  const [advQuietOn,setAdvQuietOn]=useState(true)
  const [advQuietFrom,setAdvQuietFrom]=useState('23:00')
  const [advQuietTo,setAdvQuietTo]=useState('06:30')
  const [advCats,setAdvCats]=useState({smartAdhkar:'silent',smartFasting:'silent',smartServices:'off',smartGeneral:'off'})
  const [updText,setUpdText]=useState('')
  const [prayerAudioOverrides,setPrayerAudioOverrides]=useState({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:''})
  const [disabledTones,setDisabledTones]=useState([])
  const [shareMsg,setShareMsg]=useState('')
  const [shareUrl,setShareUrl]=useState('')
  const [proThemes,setProThemes]=useState(APP_THEMES.filter(t=>t.proOnly).map(t=>t.id))
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false)
  const [mobileNavOpen,setMobileNavOpen]=useState(false)
  const [desktopNavigation,setDesktopNavigation]=useState(()=>window.matchMedia('(min-width: 1024px)').matches)
  const adminVisible=!loading&&!!user?.email&&!!role
  const mobileNavVisible=adminVisible&&mobileNavOpen&&!desktopNavigation
  useEffect(()=>{
    const media=window.matchMedia('(min-width: 1024px)')
    const sync=()=>{setDesktopNavigation(media.matches);if(media.matches)setMobileNavOpen(false)}
    sync();media.addEventListener('change',sync)
    return()=>media.removeEventListener('change',sync)
  },[])


  const [aiDiag,setAiDiag]=useState('')
  const [user360,setUser360]=useState(null)
  const [u360Edit,setU360Edit]=useState(null)
  const [u360SaveStatus,setU360SaveStatus]=useState('')
  // The 360 read and its failures are reported where the click happened, not in the page banner above the fold:
  // a row that opens nothing and says nothing reads as a dead screen.
  const [u360Notice,setU360Notice]=useState('')
  const [u360Busy,setU360Busy]=useState(false)
  const u360FormBaseline=useRef(null),u360Target=useRef(null),u360OpenEpoch=useRef(0)
  const [userPosts,setUserPosts]=useState(null)
  const selectedUserUid=user360?.u.uid
  const u360Posts=userPosts?.uid===selectedUserUid?userPosts?.items||[]:[]
  const postsStatus=userPosts?.uid===selectedUserUid?userPosts?.status:'loading'
  const userPostEpoch=useRef(0),userPostLock=useRef(false)
  const loadUserPosts=async(append=false)=>{
    if(!selectedUserUid||userPostLock.current)return
    userPostLock.current=true
    const uid=selectedUserUid,epoch=++userPostEpoch.current
    setUserPosts(previous=>({...(previous?.uid===uid?previous:{}),uid,status:'loading'}))
    try{
      const snapshot=await getDocsFromServer(query(col('communityPosts'),where('uid','==',uid),orderBy(documentId()),...(append&&userPosts?.cursor?[startAfter(userPosts.cursor)]:[]),limit(USER_POST_PAGE+1)))
      if(epoch!==userPostEpoch.current)return
      const page=userPostPage(snapshot.docs)
      setUserPosts(previous=>({uid,status:'ready',...page,items:append?mergeUserPosts(previous?.uid===uid?previous.items||[]:[],page.items):page.items}))
    }catch{if(epoch===userPostEpoch.current)setUserPosts(previous=>({...(previous?.uid===uid?previous:{}),uid,status:'error'}))}
    finally{if(epoch===userPostEpoch.current)userPostLock.current=false}
  }
  useEffect(()=>{
    userPostEpoch.current++;userPostLock.current=false
    if(selectedUserUid)loadUserPosts(false)
    return()=>{userPostEpoch.current++;userPostLock.current=false}
  },[selectedUserUid])
  const [u360Days,setU360Days]=useState(30)
  const [u360MsgTitle,setU360MsgTitle]=useState('')
  const [u360MsgBody,setU360MsgBody]=useState('')
  const [openSet,setOpenSet]=useState({dashTools:false,remote:true,schools:false,patcher:false})
  const [confirmDlg,setConfirmDlg]=useState(null)
  const pendingAction=useRef(false)
  const [saving,setSaving]=useState(false)
  const [cmdOpen,setCmdOpen]=useState(false)
  const [recentSections,setRecentSections]=useState([])
  const [livePreviewOpen,setLivePreviewOpen]=useState(false)
  const mobileNavRef=useModal(mobileNavVisible,()=>setMobileNavOpen(false))
  const closeUserPanel=()=>{
    if(saving||pendingAction.current)return
    if(u360Edit&&u360FormBaseline.current){
      const after={displayName:u360Edit.displayName,username:u360Edit.username,customTag:customTagPatch(u360Edit.customTag,user360?.cp?.customTag),avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:parseAdminPoints(u360Edit.points),manualBadges:u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean)}
      if(Object.keys(profilePatch(u360FormBaseline.current,after,user360?.cp||{}).after).length&&!window.confirm(at('فيه تعديلات في ملف المستخدم لسه متحفظتش. تتجاهل المسودة وتقفل؟')))return
    }
    setUser360(null);u360Target.current=null;u360OpenEpoch.current++
  }
  const userPanelRef=useModal(adminVisible&&!!user360,closeUserPanel)
  const commandRef=useModal(adminVisible&&cmdOpen,()=>setCmdOpen(false))
  const [previewKey,setPreviewKey]=useState(0)
  const previewApp=readAdminApp()
  const [customFaqs,setCustomFaqs]=useState([])
  const [customAdhkar,setCustomAdhkar]=useState([])
  const [newDhikrCat,setNewDhikrCat]=useState(ADHKAR_CATS[0]||'أذكار الصباح')
  const [newDhikrText,setNewDhikrText]=useState('')
  const [newDhikrCount,setNewDhikrCount]=useState('1')
  const [newDhikrRef,setNewDhikrRef]=useState('')
  const [smartTemplates,setSmartTemplates]=useState(DEFAULT_SMART_TEMPLATES)
  const [newTplCat,setNewTplCat]=useState('smartAdhkar')
  const [newTplTitle,setNewTplTitle]=useState('')
  const [newTplBody,setNewTplBody]=useState('')
  const [newTplHour,setNewTplHour]=useState('8')
  const [newTplMin,setNewTplMin]=useState('0')
  const [newTplWeekday,setNewTplWeekday]=useState('0')
  const [newTplTab,setNewTplTab]=useState('worship')
  const [socialPostTitle,setSocialPostTitle]=useState('تحديث جديد في تطبيق رفيق')
  const [socialPreview,setSocialPreview]=useState({url:'',error:''})

  const [socialPostBody,setSocialPostBody]=useState('اعرف الأوراق والرسوم الرسمية، وخطوط المترو والتردد، وخزّن مصحفك ومصروفاتك وفواتيرك أوفلاين بعد أول تحميل، في تطبيق واحد.')
  const [socialPostTag,setSocialPostTag]=useState('رفيق · دليلك اليومي في مصر')
  // The card is drawn before anyone downloads it: the same generator that builds the file builds the preview,
  // so what the panel shows is what the button produces. Debounced, so typing does not redraw on every key.
  useEffect(()=>{
    const title=socialPostTitle.trim(), body=socialPostBody.trim()
    if(!title&&!body){setSocialPreview({url:'',error:''});return}
    let alive=true
    const timer=setTimeout(async()=>{
      try{
        const blob=await generateSocialPostCardPng({tag:socialPostTag,title:socialPostTitle,body:socialPostBody})
        if(!alive)return
        const url=URL.createObjectURL(blob)
        setSocialPreview(prev=>{if(prev.url)URL.revokeObjectURL(prev.url);return {url,error:''}})
      }catch{if(alive)setSocialPreview({url:'',error:at('تعذر رسم المعاينة. زرار التحميل لسه بيولّد البطاقة.')})}
    },400)
    return()=>{alive=false;clearTimeout(timer)}
  },[socialPostTag,socialPostTitle,socialPostBody])

  // Fields this build no longer reads. adsEnabled gated an ads feature that was never built, and tariffsUpdatedAt
  // described a tariff date the app never showed. Neither has a reader anywhere in the dashboard, the app or the
  // server, so the form stops writing them and the next settings save deletes them off the document.
  const RETIRED_SETTINGS_FIELDS=['adsEnabled','tariffsUpdatedAt','landingShowPlans','proPriceMonthly','proPriceYearly']
  // The points rules are a map the app reads by key. A key the stored settings do not carry stays missing: the
  // screen names it instead of showing 0, and the save only writes the keys that were actually read.
  const POINTS_KEYS=[['post','بوست'],['comment','تعليق'],['like','لايك'],['usefulPost','منشور مفيد معتمد'],['qualifiedLike','تفاعل مؤهل'],['recipientDailyLikes','سقف التفاعلات المؤهلة يوميًا'],['radarApproved','اعتماد Radar'],['correctReport','بلاغ صحيح'],['bestAnswer','أفضل إجابة بالنظام القديم؛ الجديد من متجر المكافآت'],['dailyActionCap','سقف يومي'],['dailyLikeCap','سقف لايكات'],['referralInviter','نقاط الداعي'],['referralInvitee','نقاط المدعو'],['transitApprove','اعتماد خط مواصلات']]
  const readPointsRules=raw=>Object.fromEntries(POINTS_KEYS.filter(([key])=>Number.isFinite(raw?.[key])).map(([key])=>[key,String(raw[key])]))
  const buildSettingsPayload=()=>({
    apkUrl:apk.trim(),
    playStoreUrl:playUrl.trim(),
    notice:notice.trim(),
    fbUrl:fbUrl.trim(),
    igUrl:igUrl.trim(),
    ttUrl:ttUrl.trim(),
    ytUrl:ytUrl.trim(),
    threadsUrl:threadsUrl.trim(),
    xUrl:xUrl.trim(),
    latestBuild:Number(latestBuild)||0,
    // The six fields the app reads from settings/app to learn an update exists (23 Dec 2026). They used to be typed
    // nowhere in this dashboard, so they drifted to 2.10.56/398 while the published release was 458.
    latestVersion:latestVersion.trim(),
    apkSha256:apkSha256.trim().toLowerCase(),
    updateMode,
    minSupportedBuild:Number(minSupportedBuild)||0,
    tariffsSources,
    radioStreamOverride:radioOverride.trim(),
    landingTitle:landingTitle.trim(),
    landingSubtitle:landingSubtitle.trim(),
    welcomeTitle:welcomeTitle.trim(),
    disabledTabs,
    proThemes,
    metroLine4Enabled:metroLine4On,
    minUsernameLen:Math.max(3,Math.min(10,Number(minUnameLen)||5)),
    vaultAlertDays:vaultDays.split(',').map(x=>Number(x.trim())).filter(n=>Number.isFinite(n)&&n>=0),
    // customAvatars is deliberately not written. The settings read never seeds it, so this screen never sees the
    // stored list, and writing would replace stored avatars with this session's additions. The local list still
    // drives the preview on the settings screen. Seeding the read so the screen can show the published list is
    // a separate job.
    aiEnabled:aiOn,
    aiDailyFreeLimit:Math.max(1,Number(aiFreeLim)||5),
    aiDailyProLimit:Math.max(1,Number(aiProLim)||25),
    communityPointsRules:Object.fromEntries(Object.entries(ptsCfg).map(([key,value])=>[key,Number(value)])),
    playStoreEnabled:playOn,widgetsEnabled:widgetsOn,
    uiScale,
    badgeSize,
    landingCta:landingCta.trim(),
    landingBadge:landingBadge.trim(),
    landingNotice:landingNotice.trim(),
    ...Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key+'En',String(landingEnglish[key]||'').trim()])),
    landingShowMockups,
    landingShowFaq,
    landingShowSupport,
    defaultPrayerStyle,
    defaultAppTone,
    advicePolicy:sanitizeAdvicePolicy({enabled:advEnabled,maxPerDay:Math.max(0,Math.min(5,Math.round(Number(advMax))||0)),updateNotice:updNoticeOn,quiet:{enabled:advQuietOn,from:advQuietFrom,to:advQuietTo},categoryDefaults:advCats,updateText:updText}),
    prayerAudioOverrides,
    disabledTones,
    shareMessage:shareMsg.trim(),
    shareUrl:shareUrl.trim(),
    labels:labelsCfg,
    communityTags:normalizeCommunityTags(communityTags),
    feedbackEnabled:fbOn,
    feedbackIntervalDays:Math.max(1,Number(fbDays)||3),
    customFaqs,
    customAdhkar,
    smartNotificationTemplates:smartTemplates
  })

  const addCustomAvatar=async (event,publicAvatar=false)=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    const refusal=await avatarUploadRefusal(file)
    if(refusal){
      setMsg(refusal)
      return
    }
    let image
    try{
      image=await createImageBitmap(file)
      const edge=Math.min(image.width,image.height)
      const canvas=document.createElement('canvas')
      canvas.width=128;canvas.height=128
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#fff';ctx.fillRect(0,0,128,128)
      ctx.drawImage(image,(image.width-edge)/2,(image.height-edge)/2,edge,edge,0,0,128,128)
      const url=canvas.toDataURL('image/jpeg',0.75)
      if(!validAvatarImage(url))throw new Error('Invalid avatar')
      setCustomAvatars(existing=>existing.length>=20?existing:[...existing,{id:'ca_'+crypto.randomUUID(),url,public:publicAvatar}])
      setMsg(customAvatars.length>=20?at('وصلت لحد 20 أفاتار.'):publicAvatar?at('الصورة اتقصّت واتضافت ظاهرة في الاختيارات في الجلسة دي. القايمة دي مش بتتحفظ مع الإعدادات لسه، ونشرها شغل منفصل.'):at('الصورة اتقصّت واتضافت للمعاينة في الجلسة دي. القايمة دي مش بتتحفظ مع الإعدادات لسه، ونشرها شغل منفصل.'))
    }catch{setMsg(at('الصورة ما اتحمّلتش للمعاينة.'))}
    finally{image?.close()}
  }

  const currentSettingsForm=()=>({...buildSettingsPayload()})
  useEffect(()=>{if(settingsCapture.current){settingsForm.current=currentSettingsForm();settingsCapture.current=false}})
  const settingsDirty=settingsReady&&settingsForm.current&&Object.keys(changedSettings(settingsForm.current,currentSettingsForm())).length>0
  useAdminDraftProtection(!!settingsReview||!!settingsDirty,saving&&!!settingsReview)
  const proposeSettings=(section,keys)=>{
    if(!settingsReady||!settingsForm.current||pendingAction.current)return
    try{
      const all=currentSettingsForm(),after=changedSettings(settingsForm.current,all,keys)
      if(!Object.keys(after).length){setMsg(at('مفيش تغيير في الحقول المختارة.'));return}
      if(Object.hasOwn(after,'customFaqs'))validateWebsiteFaqs(after.customFaqs)
      if(LANDING_COPY_KEYS.some(key=>/[\u0600-\u06FF]/.test(String(after[key+'En']||''))))throw Error(at('فيه نص عربي مكتوب في خانة إنجليزية للموقع. الخانة الإنجليزية للإنجليزي بس.'))
      if(after.tariffsSources&&Object.values(after.tariffsSources).some(source=>(source?.url||source?.verifiedAt)&&(!isValidHttpsUrl(source?.url)||!/^\d{4}-\d{2}-\d{2}$/.test(source?.verifiedAt||'')||Date.parse(source.verifiedAt)>Date.now())))throw Error(at('كل تعريفة موثقة محتاجة رابط HTTPS وتاريخ مراجعة صالح.'))
      if(['fbUrl','igUrl','ttUrl','ytUrl','threadsUrl','xUrl','shareUrl'].some(key=>after[key]&&!isValidHttpsUrl(after[key])))throw Error(at('استخدم روابط HTTPS صالحة.'))
      if(after.communityPointsRules&&Object.values(after.communityPointsRules).some(value=>!Number.isInteger(value)||value<0))throw Error(at('قواعد النقط محتاجة عدد صحيح غير سالب لكل قيمة مقروءة.'))
      setSettingsError('');setSettingsReview({section,after,expected:settingsFieldSnapshot(settingsRaw.current,Object.keys(after))})
    }catch(e){console.warn('settings propose failed:',e?.code||e);setMsg(/[\u0600-\u06FF]/.test(failureText(e, 'ar', ''))?e.message:at('مش عرفنا نراجع الإعدادات، جرّب تاني'))}
  }
  const saveAllSettings=(section='الإعدادات')=>proposeSettings(section,Object.keys(buildSettingsPayload()))
  const saveWebsiteSettings=()=>proposeSettings('الموقع',[...LANDING_COPY_KEYS,...LANDING_COPY_KEYS.map(key=>key+'En'),'landingShowMockups','landingShowFaq','landingShowSupport','fbUrl','igUrl','ttUrl','ytUrl','threadsUrl','xUrl','customFaqs','shareMessage','shareUrl'])
  const confirmSettings=async()=>{
    if(pendingAction.current||!settingsReview||settingsError)return
    pendingAction.current=true;setSaving(true)
    try{const approved=settingsReview;await runTransaction(db,transaction=>commitSettingsPatch({transaction,ref:doc(db,'settings','app'),auditRef:doc(collection(db,'auditLog')),expected:approved.expected,after:approved.after,retire:Object.fromEntries(RETIRED_SETTINGS_FIELDS.map(key=>[key,deleteField()])),section:approved.section,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));settingsRaw.current={...settingsRaw.current,...approved.after};settingsForm.current={...settingsForm.current,...approved.after};setSettingsReview(null);setMsg(at('اتحفظت الحقول المعدّلة بس مع التدقيق. بقية إعدادات الخادم محفوظة.'));invalidateRefCache()}
    catch(e){console.warn('settings save failed:',e?.code||e);setSettingsError(at('تعذر الحفظ. المسودة موجودة.'))}
    finally{pendingAction.current=false;setSaving(false)}
  }

  const settingsLoadGuard=useRef({});settingsLoadGuard.current={review:settingsReview,dirty:settingsDirty}
  const loadStatic=async(reconnect=false,explicit,force=!!explicit)=>{
    const wanted=explicit||adminSourcesForTab(selectedTab)
    if(!overviewQuotaStatus(overviewQuota.current).ok){setMsg(at('المصدر وصل لحد الاستخدام، مش بيانات فاضية. بلاش تكرار التحديث؛ ميعاد الرجوع غير مؤكد.'));return {state:'quota',value:null}}
    if(activeLoad.current){queuedLoad.current.push({wanted,force});return}
    activeLoad.current=true
    try{
    const requested=new Set(wanted.filter(key=>force||!sourceHasData(dataSnapshot.current.sources?.[key])))
    if(!requested.size)return
    if(requested.has('settings')&&(settingsLoadGuard.current.review||settingsLoadGuard.current.dirty&&!window.confirm(at('فيه إعدادات غير محفوظة. تتجاهلها وتعيد القراءة؟'))))return
    const revision=++loadRevision.current
    setStaticLoading(true)
    if(requested.has('settings'))setSettingsReady(false)
    const canReadUsers=can(s,'outbound')||can(s,'tickets')
    // The rules give paymentRequests, paymentReceipts and subscriptions to the payments permission only, so the screen
    // asks the same question: a settings member used to see the payments tab and the Pro column and get refused
    // (money path review, item 4, 24 Dec 2026).
    const canReadPayments=can(s,'payments')
    const canReadAi=can(s,'ai')||can(s,'settings')
    const availableSources={
      settings:async()=>{const snapshot=await getDocFromServer(doc(db,'settings','app'));return snapshot.data()??null},
      eventsTotal:()=>cnt(query(col('events'),where('ts','>=',LAUNCH_CUTOFF_DATE))),
      // Every event row, no date filter: the since-launch count above is the one the chart's all-environment figure shows,
      // and it reads as a total unless the screen can say how big the whole collection is (9,403 on 2026-12-12).
      eventsAll:()=>cnt(query(col('events'))),
      installs:()=>cnt(query(col('events'),where('p','==','install'),where('ts','>=',LAUNCH_CUTOFF_DATE))),
      usersTotal:canReadUsers?()=>cnt(query(col('users'))):null,
      // staff used to be read here (the admins collection) and no screen ever consumed d.staff: the staff tab renders
      // AdminStaff from Auth, not from this. Third dead reader in this file; the reachability test now has no exceptions.
      // Every record registered since launch is read directly (no top-400 sample), so figures computed from
      // it (active in 30 days, platform, guests) are exact. One page of 50 is read; «حمّل 50 كمان» continues it with a
      // cursor, and the foot names how many of how many are loaded.
      users:canReadUsers?async()=>(await readPage('users',query(col('users'),orderBy(documentId()),limit(PAGE_SIZE)),x=>({...x.data(),uid:x.id}),force)):null,
      // Exact whole-collection numbers by server-side count aggregation (about 1 read per 1000 entries).
      // TYPES MATTER: users.firstSeen is an ISO STRING but users.lastSeen is a Firestore TIMESTAMP. A string filter on
      // lastSeen returns a silent 0, so lastSeen is only ever filtered with Timestamp (the seed read below orders by it).
      // 2026-12-11: the active-in-30-days count went, because a 30-day window over a collection whose oldest record is the
      // launch (nine days old) counted every record that has a lastSeen at all: 1,235 of 1,236, read as engagement. The
      // owner asked for a window shorter than the app has existed: active7 counts records whose lastSeen is in the last
      // seven days. lastSeen is written by syncUser() on every auth-state change (app open, sign-in), so this is "opened
      // the app this week", not usage minutes.
      // Per-version counts: Firestore has no group-by, so the 100 most recently active records only NAME the versions
      // to count (they never supply a number); each named version is then counted on the server. Versions seen in
      // none of those 100 land in "other" = records with a version minus the counted ones.
      userCounts:canReadUsers?async()=>{
        const since7=Timestamp.fromMillis(Date.now()-7*86400000)
        // The version names come from the release list, not from a sample of users. The 100 most recently active
        // records were read only to NAME the versions to count - they never supplied a number - and the release list
        // names them anyway, on the same open, for the release cards. That was 100 document reads per home open
        // producing no count at all.
        const namesFromReleases=async()=>{
          try{
            // Through our own function, not api.github.com: the browser's unauthenticated budget is 60 an hour per
            // IP and every home open spent one (25 Dec 2026).
            const response=await fetch(apiUrl('/api/account?action=github_releases'))
            if(!response.ok)throw {status:response.status}
            const body=await response.json()
            const list=body?.releases
            if(!Array.isArray(list))throw {code:'invalid-response'}
            const tags=list.map(r=>String(r?.tag_name||'').replace(/^v/,'')).filter(v=>/^\d+(\.\d+)*$/.test(v))
            // Newest first, compared as numbers: 2.10.56 is newer than 2.9.1, which string order gets wrong.
            return [...new Set(tags)].sort((a,b)=>compareVersionLabels(b,a)).slice(0,12)
          }catch{return null}
        }
        // `anonymous` is a separate count, not a footnote on `all`: a record with provider 'anonymous' is a browser
        // session that never signed in, so a total printed on its own told the owner he had 1,260 accounts. The screen
        // now prints the signed-in records as the number and names the anonymous sessions under it.
        const [all,anonymous,launch,active7,withVer,native,fromReleases]=await Promise.all([cnt(query(col('users'))),cnt(query(col('users'),where('provider','==','anonymous'))),cnt(query(col('users'),where('firstSeen','>=',LAUNCH_CUTOFF_ISO))),cnt(query(col('users'),where('lastSeen','>=',since7))),cnt(query(col('users'),where('appVersion','>=',''))),cnt(query(col('users'),where('native','==',true))),namesFromReleases()])
        // If the release list cannot be reached, the names still have to be right: fall back to naming versions from
        // the 100 most recent records. An empty list would count zero installs on the published build, and that zero
        // would be printed as measured.
        // Installs are users.native (!!window.Capacitor?.isNativePlatform?.()), never platform: platform is parsed from the
        // user agent, so it says "opened on an Android device", not "installed the app". Equality filters only here:
        // equality plus a range on another field would need a composite index, deliberately not added.
        // Web sessions are records with native false. NOT platform: platform is parsed from the user agent, so a record
        // can be an install with a desktop user agent (62 of the 64 records on v2.10.48 are exactly that), and calling
        // those web sessions would put a false number on the screen.
        const countVersions=async names=>{
          const [versions,nativeVersions,webVersions]=await Promise.all([
            Promise.all(names.map(async v=>({v,n:await cnt(query(col('users'),where('appVersion','==',v)))}))),
            Promise.all(names.map(async v=>({v,n:await cnt(query(col('users'),where('native','==',true),where('appVersion','==',v)))}))),
            Promise.all(names.map(async v=>({v,n:await cnt(query(col('users'),where('native','==',false),where('appVersion','==',v)))})))
          ])
          return {versions:versions.filter(r=>r.n>0),nativeVersions:nativeVersions.filter(r=>r.n>0),webVersions:webVersions.filter(r=>r.n>0)}
        }
        let names=[...new Set((fromReleases||[]).filter(v=>typeof v==='string'&&v))].slice(0,12)
        let counted=names.length?await countVersions(names):{versions:[],nativeVersions:[],webVersions:[]}
        const covered=()=>counted.versions.reduce((a,r)=>a+r.n,0)
        // The release list names what was published; it cannot name a build that is older than the list reaches, nor a
        // version this project never published. When the named versions cover fewer records than carry a version at
        // all, the rest are named from the most recently active records and counted too. Without this the card printed
        // «غير ذلك 100%» over a table that lists those very versions, which reads as a broken count. Only the gap
        // costs a read, and it is the same read this code used to make on every open.
        if(withVer-covered()>0&&names.length<24){
          const sample=await rows(query(col('users'),orderBy('lastSeen','desc'),limit(100)),x=>x.data().appVersion)
          const extra=[...new Set(sample.filter(v=>typeof v==='string'&&v&&!names.includes(v)))].slice(0,24-names.length)
          if(extra.length){
            const more=await countVersions(extra)
            names=[...names,...extra]
            counted={versions:[...counted.versions,...more.versions],nativeVersions:[...counted.nativeVersions,...more.nativeVersions],webVersions:[...counted.webVersions,...more.webVersions]}
          }
        }
        return {all,anonymous,launch,active7,withVer,native,versions:counted.versions.sort((a,b)=>b.n-a.n),nativeVersions:counted.nativeVersions.sort((a,b)=>b.n-a.n),webVersions:counted.webVersions.sort((a,b)=>b.n-a.n)}
      }:null,
      // events used to be read here (200 rows) and nothing ever requested it: the overview reads events with its own
      // reader and cache, and the events family lists no sources. A reader nothing asks for is a trap for the next tab.
      // redemptions used to be read here (100 rows) and nothing ever rendered it: AdminRewards fetches redemptions
      // through its own API. Deleted with events; a test asserts every reader is reachable from a tab or a family.
      payments:canReadPayments?()=>readPage('payments',query(col('paymentRequests'),orderBy('createdAt','desc'),limit(PAGE_SIZE)),x=>({...x.data(),id:x.id}),force):null,
      profiles:()=>readPage('profiles',query(col('communityProfiles'),limit(PAGE_SIZE)),x=>({uid:x.id,...x.data()}),force),
      // Pro lives on the subscription record, not on the profile. Read as a sample, and every screen says so.
      subs:canReadPayments?()=>readPage('subs',query(col('subscriptions'),limit(PAGE_SIZE)),x=>({uid:x.id,...x.data()}),force):null,
      // The overview needs the number, not fifty records. It used to filter a 50-record sample on screen and print the
      // result as «اشتراكات Pro سارية في العينة» - 50 reads for a number that was never the total. One aggregation is
      // one read. Expiry is not in the filter (equality filters only: a range would need a composite index), so the
      // label says exactly what is counted instead of implying more.
      subsCount:canReadPayments?()=>cnt(query(col('subscriptions'),where('tier','==','pro'),where('status','==','active'))):null,
      ai:canReadAi?()=>readPage('ai',query(col('aiUsageLogs'),orderBy('ts','desc'),limit(PAGE_SIZE)),x=>({...x.data(),id:x.id}),force):null,
      tokens:can(s,'outbound')?()=>cnt(col('fcmTokens')):null
    }
    const sources=selectAdminReaders(availableSources,selectedTab,[...requested])
    if(!Object.keys(sources).length){activeLoad.current=false;setStaticLoading(false);return}
    if(Object.hasOwn(sources,'ai'))setAiStats(summarizeAiUsage(null))
    dataSnapshot.current=pendingAdminSources(dataSnapshot.current,sources)
    setD(dataSnapshot.current)
    // Do not reconnect Firestore: reconnecting replays unrelated listeners and costs reads.
    void reconnect
    const result=Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([key,read])=>[key,await readAdminSource(read)])))
    const outcome=overviewSourceOutcome(result)
    if(outcome.state==='quota')recordOverviewQuota(overviewQuota.current)
    if(revision!==loadRevision.current){activeLoad.current=false;return}
    const previous=dataSnapshot.current,retained=(key,value)=>result[key]||{state:previous.sources?.[key]||'not_requested',value}
    const settings=retained('settings',settingsRaw.current),eventsTotal=retained('eventsTotal',previous.st?.events),eventsAll=retained('eventsAll',previous.st?.eventsAll),installs=retained('installs',previous.st?.installs),usersTotal=retained('usersTotal',previous.st?.usersTotal),users=retained('users',previous.users),events=retained('events',previous.events),redemptions=retained('redemptions',previous.redemptions),payments=retained('payments',previous.payReqs),profiles=retained('profiles',previous.cProfs),subs=retained('subs',previous.subs),ai=retained('ai',null),tokens=retained('tokens',previous.tokensCount),userCounts=retained('userCounts',previous.st?.userCounts),subsCount=retained('subsCount',previous.st?.subsCount)
    const apd=settings.value||{}
    const apkUrl=apd.apkUrl||'',appNotice=apd.notice||''
    if(Object.hasOwn(result,'settings')&&sourceHasData(settings.state)){
      settingsRaw.current=apd;settingsCapture.current=true
      setSettingsReady(true)
      setAdvEnabled(apd.advicePolicy?.enabled!==false);setAdvMax(Number.isInteger(apd.advicePolicy?.maxPerDay)?apd.advicePolicy.maxPerDay:3);setUpdNoticeOn(apd.advicePolicy?.updateNotice!==false);{const sp=sanitizeAdvicePolicy(apd.advicePolicy);setAdvQuietOn(sp.quiet.enabled);setAdvQuietFrom(sp.quiet.from);setAdvQuietTo(sp.quiet.to);setAdvCats(sp.categoryDefaults);setUpdText(sp.updateText)};setApk(apkUrl);setNotice(appNotice);setPlayUrl(apd.playStoreUrl||'');setFbUrl(apd.fbUrl||'');setIgUrl(apd.igUrl||'');setTtUrl(apd.ttUrl||'');setYtUrl(apd.ytUrl||'');setThreadsUrl(apd.threadsUrl||'');setXUrl(apd.xUrl||'');setLatestBuild(String(apd.latestBuild||''));setLatestVersion(String(apd.latestVersion||''));setApkSha256(String(apd.apkSha256||''));setUpdateMode(['optional','mandatory','silent'].includes(apd.updateMode)?apd.updateMode:'optional');setMinSupportedBuild(String(Number.isInteger(apd.minSupportedBuild)?apd.minSupportedBuild:0));setTariffsSources(apd.tariffsSources||{});setRadioOverride(apd.radioStreamOverride||'');setLandingTitle(apd.landingTitle||'');setLandingSubtitle(apd.landingSubtitle||'');setWelcomeTitle(apd.welcomeTitle||'');setDisabledTabs(Array.isArray(apd.disabledTabs)?apd.disabledTabs:[]);setProThemes(Array.isArray(apd.proThemes)?apd.proThemes:APP_THEMES.filter(t=>t.proOnly).map(t=>t.id));setMetroLine4On(!!apd.metroLine4Enabled);setMinUnameLen(String(apd.minUsernameLen||5));setVaultDays(Array.isArray(apd.vaultAlertDays)?apd.vaultAlertDays.join(','):'30,15,1,0');setCustomAvatars(Array.isArray(apd.customAvatars)?apd.customAvatars:[]);setCustomFaqs(Array.isArray(apd.customFaqs)?apd.customFaqs:[]);setCustomAdhkar(Array.isArray(apd.customAdhkar)?apd.customAdhkar:[]);setSmartTemplates(Array.isArray(apd.smartNotificationTemplates)&&apd.smartNotificationTemplates.length?apd.smartNotificationTemplates:DEFAULT_SMART_TEMPLATES);setAiOn(apd.aiEnabled!==false);setAiFreeLim(String(apd.aiDailyFreeLimit||5));setAiProLim(String(apd.aiDailyProLimit||25));setPtsCfg(readPointsRules(apd.communityPointsRules));setPlayOn(!!apd.playStoreEnabled);setWidgetsOn(apd.widgetsEnabled!==false);setUiScale(apd.uiScale||'normal');setBadgeSize(apd.badgeSize||'tiny');setLandingCta(apd.landingCta||'');setLandingBadge(apd.landingBadge||'');setLandingNotice(apd.landingNotice||'');setLandingShowMockups(apd.landingShowMockups!==false);setLandingShowFaq(apd.landingShowFaq!==false);setLandingShowSupport(apd.landingShowSupport!==false);setDefaultPrayerStyle(apd.defaultPrayerStyle||'voice');setDefaultAppTone(apd.defaultAppTone||'tone1');setPrayerAudioOverrides({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:'',...(apd.prayerAudioOverrides||{})});setDisabledTones(Array.isArray(apd.disabledTones)?apd.disabledTones:[]);setShareMsg(apd.shareMessage||'');setShareUrl(apd.shareUrl||SHARE_SITE)
      setLandingEnglish(Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key,typeof apd[key+'En']==='string'?apd[key+'En']:''])))
      setLabelsCfg(apd.labels||{});setCommunityTags(Array.isArray(apd.communityTags)&&apd.communityTags.length?apd.communityTags:POST_TAGS);setFbOn(apd.feedbackEnabled!==false);setFbDays(String(apd.feedbackIntervalDays||3))
    }
    if(Object.hasOwn(result,'ai'))setAiStats(summarizeAiUsage(ai.value))
    const prev=dataSnapshot.current
    const nextData={...prev,
      st:{events:eventsTotal.value,eventsAll:eventsAll.value,installs:installs.value,usersTotal:usersTotal.value,userCounts:userCounts.value,subsCount:subsCount.value},
      users:users.value||[],events:events.value||[],redemptions:redemptions.value||[],
      payReqs:payments.value||[],cProfs:profiles.value||[],subs:subs.value||[],subsLoaded:sourceHasData(subs.state),apk:sourceHasData(settings.state)?apkUrl:prev.apk,
      notice:sourceHasData(settings.state)?appNotice:prev.notice,tokensCount:tokens.value,
      usersLoaded:sourceHasData(users.state),paymentsLoaded:sourceHasData(payments.state),profilesLoaded:sourceHasData(profiles.state),
      sources:{...prev.sources,...Object.fromEntries(Object.entries(result).map(([key,entry])=>[key,entry.state]))}
    }
    dataSnapshot.current=nextData;setD(nextData)
    activeLoad.current=false
    setStaticLoading(false)
    return outcome
    }finally{
      activeLoad.current=false;setStaticLoading(false)
      const next=queuedLoad.current.shift();if(next)await loadStatic(false,next.wanted,next.force)
    }
  }

  useEffect(()=>()=>{loadRevision.current++;queuedLoad.current=[]},[])
  useEffect(()=>{
    if(!role)return
    loadStatic()
  },[role,selectedTab])
  const [pageVisible,setPageVisible]=useState(()=>document.visibilityState!=='hidden')
  useEffect(()=>{const changed=()=>setPageVisible(document.visibilityState!=='hidden');document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed)},[])
  useEffect(()=>{
    if(!role||!pageVisible)return
    const unsubs=[]
    if(selectedTab==='tickets'&&can(s,'tickets'))unsubs.push(onSnapshot(query(col('tickets'),orderBy('ts','desc'),limit(150)),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache)setD(p=>({...p,tickets:snap.docs.map(x=>({...x.data(),id:x.id})),ticketsLoaded:true,ticketsReadAt:Date.now()}))},()=>setD(p=>({...p,ticketsLoaded:false}))))
    // The messages tab renders the notify tools and the audience list; nothing reads a message list, so no listener is
    // opened here. A listener that fed no screen only cost a read per visit, and its empty error handler hid that.
    // Presence is not polled globally. Its figure remains unavailable until a bounded source is requested.
    setPresenceRows(null)
    return()=>unsubs.forEach(stop=>stop())
  },[role,selectedTab,pageVisible])

  useEffect(()=>{
    window.history.replaceState(acceptedNavigation.current,'')
    const restoreTab=()=>{
      const incoming=window.history.state||{}
      const nextTab=incoming.rafeeqAdminTab||'home'
      if(rollingBackNavigation.current){
        rollingBackNavigation.current=false
        if(nextTab===acceptedNavigation.current.rafeeqAdminTab&&adminHistoryIndex(incoming)===adminHistoryIndex(acceptedNavigation.current))return
      }
      if(nextTab!==acceptedNavigation.current.rafeeqAdminTab&&!allowAdminNavigation()){
        rollingBackNavigation.current=true
        window.history.go(adminHistoryRollback(acceptedNavigation.current,incoming))
        return
      }
      acceptedNavigation.current={...incoming,rafeeqAdminTab:nextTab}
      scrollMemory.current[tabRef.current]=window.scrollY
      setTab(nextTab)
    }
    window.addEventListener('popstate',restoreTab)
    return()=>window.removeEventListener('popstate',restoreTab)
  },[])

  const run=async fn=>{
    if(pendingAction.current)return
    pendingAction.current=true
    setSaving(true)
    setMsg('')
    try{const out=await fn();invalidateRefCache();setMsg(out||at('تم الحفظ بنجاح'))}
    catch(e){console.warn('admin op failed:',e?.code||e);setMsg(at('مش عرفنا نكمّل العملية، جرّب تاني'))}
    finally{pendingAction.current=false;setSaving(false)}
  }
  const moderateUser=(action,patch,success)=>run(async()=>{
    const targetUid=user360.u.uid,accountUid=auth.currentUser?.uid
    const snapshot=await getDocFromServer(doc(db,'communityProfiles',targetUid))
    if(!snapshot.exists())throw Error(at('ملف العضو مش موجود في القراءة الحالية.'))
    const profile=snapshot.data(),mode=patch.mode,verify=action==='admin_verify',label=at(verify?(patch.verified?'توثيق الحساب':'إلغاء توثيق الحساب'):({ban:'حظر العضو',unban:'فك الحظر والكتم',mute_24h:'كتم 24 ساعة'})[mode])
    if(!window.confirm(label+'\n'+(profile.displayName||profile.username||at('بدون اسم'))+'\n'+targetUid+'\n'+at('الحالة الحالية: {state}',{state:at(profile.banned?'محظور':'غير محظور')})+at(' · الكتم: {until}',{until:profile.mutedUntil||at('غير مسجل')})+at(' · التوثيق: {v}',{v:at(profile.isVerified?'نعم':'لا')})+'\n'+at(verify?'تغيير علامة التوثيق فقط.':mode==='unban'?'بيتشال الحظر والكتم الحاليين.':mode==='ban'?'الحظر يستبدل الكتم الحالي.':'الكتم يستبدل الحظر الحالي ويبدأ من وقت الحفظ.')+'\n'+at('مفيش تغيير للنقاط أو حذف محتوى. القرار وسجل المراجعة يتحفظوا مع بعض. إلغاء من غير تغيير.')))return at('اتلغى إجراء العضو، مفيش تغيير.')
    if(auth.currentUser?.uid!==accountUid)throw Error(at('جلسة الإدارة اتغيّرت.'))
    const expected=verify?{expectedVerified:{exists:Object.hasOwn(profile,'isVerified'),value:profile.isVerified??null}}:{expectedModeration:{banned:profile.banned??null,mutedUntil:profile.mutedUntil??null}}
    const result=await adminApi('/api/community',{action,targetUid,...patch,...expected})
    if(!result.ok)throw new Error((result.code?serverErrorText(lang,result.code):(result.error||at('تعذر تعديل المستخدم.'))))
    setUser360(row=>row?.u.uid===targetUid?{...row,cp:result.profile||{...row.cp,...(action==='admin_ban'?{banned:patch.mode==='ban',mutedUntil:result.mutedUntil}:{isVerified:result.isVerified})}}:row)
    return success
  })
  useEffect(()=>{document.documentElement.classList.toggle('dark',adminDark);try{localStorage.setItem('rfq_admin_dark',adminDark?'1':'0')}catch{}},[adminDark])
  // WebView 91 (Chrome 91) has no :has(), so the fallback rules in index.css name the shell by a class on <html>.
  useEffect(()=>{const root=document.documentElement;root.classList.add('rf-admin-root');return()=>root.classList.remove('rf-admin-root')},[])
  // The stored latestBuild only moves when someone saves this form, so it can sit behind the published release
  // for months. The build the app compares against is the release API's, so that one is read when the screen opens.
  const [publishedRelease,setPublishedRelease]=useState(null)
  // A failed read and a read still in flight both left the line saying "not read yet", so an admin could not tell a slow
  // panel from a broken one. The state is kept, and the line says which it is (Ahmed's plan, section 6: a silent catch
  // hides the reason).
  const [publishedReleaseState,setPublishedReleaseState]=useState('loading')
  // The six release fields the app reads from settings/app, checked here before they can be saved (23 Dec 2026): a
  // floor above the build the channel serves locks out every device below it with nothing to move to, and a digest that
  // does not match the published file is a verification section that lies. Nothing about a release is typed anywhere
  // else in this dashboard, and nothing here is written by a script.
  const releaseFieldsProblem=()=>{
    const version=latestVersion.trim()
    if(!/^\d+\.\d+\.\d+$/.test(version))return at('الإصدار لازم يكون ثلاثة أرقام، مثل 2.12.0.')
    const build=Number(latestBuild)
    if(!Number.isSafeInteger(build)||build<=0)return at('البناء لازم يكون رقماً صحيحاً أكبر من صفر.')
    const url=apk.trim()
    if(!/^https:\/\//.test(url))return at('رابط الـAPK لازم يبدأ بـhttps.')
    if(!url.endsWith(`/v${version}/rafeeq.apk`))return at('رابط الـAPK لازم يكون ملف الإصدار {version} نفسه، مش إصدار تاني.',{version})
    if(!/^[a-f0-9]{64}$/.test(apkSha256.trim().toLowerCase()))return at('بصمة الملف (SHA-256) لازم تكون 64 حرفاً سداسياً.')
    if(!['optional','mandatory','silent'].includes(updateMode))return at('وضع التحديث لازم يكون optional أو mandatory أو silent.')
    const floor=Number(minSupportedBuild||0)
    if(!Number.isSafeInteger(floor)||floor<0)return at('الأرضية لازم تكون صفر أو رقماً صحيحاً.')
    if(floor>build)return at('الأرضية {floor} فوق البناء {build} نفسه.',{floor,build})
    if(publishedRelease&&Number(publishedRelease.build)>0&&floor>Number(publishedRelease.build))return at('الأرضية {floor} فوق البناء اللي القناة بتخدّمه ({served})، فأي جهاز تحته هيتقاله حدّث ومفيش نسخة ينقلها.',{floor,served:publishedRelease.build})
    return ''
  }
  // Reads the release the channel actually serves and puts it in the form, or says how the form differs from it. The
  // digest comes from the published manifest, so this is the same number the app and the install page read.
  const compareWithChannel=async fill=>{
    setReleaseCheck(at('جاري قراءة القناة المنشورة…'))
    try{
      const r=await fetch(apiUrl('/api/account?action=android_release&cb='+Date.now()),{headers:{accept:'application/json'}})
      if(!r.ok){setReleaseCheck(at('القناة ردّت {status}، مفيش مطابقة.',{status:r.status}));return}
      const d=await r.json()
      if(!d||d.packageName!=='eg.rafeeq.app'||!Number.isSafeInteger(d.build)){setReleaseCheck(at('رد القناة مش مانيفست إصدار مفهوم، مفيش مطابقة.'));return}
      if(fill){
        setLatestVersion(String(d.version||''))
        setLatestBuild(String(d.build))
        setApk(String(d.apkUrl||''))
        setApkSha256(String(d.apkSha256||''))
        setReleaseCheck(at('اتملى من القناة: {version} · بناء {build}. راجع وضع التحديث والأرضية قبل الحفظ.',{version:d.version,build:d.build}))
        return
      }
      const diffs=[]
      if(String(d.version||'')!==latestVersion.trim())diffs.push(at('النسخة: القناة {served} والنموذج {form}',{served:d.version,form:latestVersion.trim()||at('فاضي')}))
      if(Number(d.build)!==Number(latestBuild))diffs.push(at('البناء: القناة {served} والنموذج {form}',{served:d.build,form:latestBuild||at('فاضي')}))
      if(String(d.apkSha256||'').toLowerCase()!==apkSha256.trim().toLowerCase())diffs.push(at('البصمة مختلفة عن الملف المنشور'))
      if(String(d.apkUrl||'')!==apk.trim())diffs.push(at('الرابط مختلف عن رابط الملف المنشور'))
      setReleaseCheck(diffs.length?at('مش مطابق: {list}',{list:diffs.join(' · ')}):at('مطابق للقناة المنشورة: {version} · بناء {build}، والبصمة هي بصمة الملف المنشور.',{version:d.version,build:d.build}))
    }catch(e){setReleaseCheck(at('تعذّرت قراءة القناة دلوقتي، مفيش مطابقة.'))}
  }
  useEffect(()=>{
    let live=true
    readPublishedRelease()
      .then(r=>{if(!live)return;setPublishedRelease(r);setPublishedReleaseState(r?'ready':'error')})
      .catch(()=>{if(live)setPublishedReleaseState('error')})
    return()=>{live=false}
  },[])
  // The tab is the dashboard, not the marketing site: a panel left open among ten tabs has to be findable by its own name.
  useEffect(()=>{const before=document.title;document.title=at('لوحة رفيق — الإدارة');return()=>{document.title=before}},[lang])
  useEffect(()=>{
    const onKey=e=>{if(!adminVisible)return;if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='k'||e.code==='KeyK')&&!e.repeat&&!mobileNavOpen&&!user360&&(cmdOpen||!document.querySelector('[aria-modal=true]'))){e.preventDefault();setCmdOpen(v=>!v)}}
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[adminVisible,mobileNavOpen,user360,cmdOpen])
  const shell=c=><div className="rf-admin-shell rf-admin-gate min-h-screen p-4 text-slate-100" dir={adminDir(lang)}><div className="mx-auto w-full max-w-sm">{c}</div></div>
  const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>{console.warn('admin sign-in failed:',e?.code||e);setMsg(at('مش عرفنا نكمّل الدخول، جرّب تاني'))})
  if(loading)return shell(<p className="py-24 text-center text-sm text-slate-400">{at('جاري التحميل…')}</p>)
  if(s.error)return shell(<RoleSourceError retry={s.retry} lang={lang}/>)
  if(!user||!user.email)return shell(<div className="rf-admin-gate-card rounded-[26px] p-9 text-center"><div className="rf-admin-gate-logo mx-auto"><img src="/icon.svg" alt="" className="h-20 w-20 rounded-[22px]"/></div><h1 className="mt-6 text-[22px] font-extrabold tracking-tight text-white">{at('لوحة تحكم رفيق')}</h1><p className="mt-2 text-[13px] leading-6 text-slate-300">{at('للفريق المصرّح له فقط')}</p>
    <button className="rf-admin-gate-btn mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-white" onClick={login}>{at('الدخول بحساب Google')}</button><p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3 w-3" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>{at('جوجل بتراجع هويتك، ومفيش كلمة سر بتوصلنا أو بتتخزن عندنا.')}</p>{msg&&<p className="mt-3 text-sm text-rose-400">{msg}</p>}</div>)
  if(!role)return shell(<div className="rf-admin-gate-card rounded-[26px] p-9 text-center"><p className="text-sm leading-7 text-slate-300">{at('هذا الحساب')} <span dir="ltr" className="font-semibold text-brand-light">{user.email}</span> {at('غير مصرّح له بالدخول.')}</p><button className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-2xl border border-night-line text-sm font-semibold text-slate-300 transition-colors hover:bg-night-line/40" onClick={()=>signOut(auth)}>{at('تسجيل الخروج')}</button></div>)

  const top=role==='owner'||role==='superadmin'
  const openCount=d.tickets.filter(x=>x.status==='open').length // last confirmed ticket sample, not the full collection
  // Navigation: [key, label, group]. Every page from earlier versions is still here.
  // Six sections, one purpose each: what happened (overview), who is here (users), what the app shows
  // (content), what people are telling us (messages & tickets), what they pay for (Pro & subscriptions),
  // and how the console itself is set up. Every earlier screen still exists inside its section.
  const NAV=[
    // Four groups, in the order the work happens: today's queues, the people, the content, the controls.
    // Every entry here is drawn in the sidebar (NAV_HIDDEN is empty); health, entitlements and the guide sit in
    // «التحكم» beside the screens they describe.
    ['home','نظرة عامة','today',true],
    ['tickets',`الدعم الفني`,'today',can(s,'tickets'),openCount],
    ['suggestions','اقتراحات المستخدمين','today',can(s,'catalog')||can(s,'services')],
    ['community','المجتمع','today',canUseCommunityAdmin(s)],
    ['promos','الاشتراكات والمدفوعات','today',can(s,'settings')||can(s,'payments')],
    ['deletions','طلبات حذف الحساب','today',top],
    ['users','المستخدمون','users',can(s,'outbound')||can(s,'tickets')],
    ['referrals','الدعوات','users',can(s,'analytics')||can(s,'settings')],
    ['playAnalytics','أداء Google Play','users',role==='owner'],
    ['msgs','الإشعارات والحملات','users',can(s,'outbound')],
    ['notifs','قوالب الرسائل','users',can(s,'settings')],
    ['staff','المشرفون والصلاحيات','users',top],
    ['services','الخدمات الحكومية','content',true],
    ['prices','أسعار الخدمات','content',can(s,'services')],
    ['cairoBusFares','أسعار أتوبيس النقل العام','content',can(s,'settings')],
    ['brands','قائمة المقاطعة','content',can(s,'settings')],
    ['products','المنتجات','content',can(s,'catalog')||can(s,'services')],
    ['rewards','متجر المكافآت','content',role==='owner'],
    ['radar','مراجعة البيانات','content',can(s,'services')],
    ['data','إدارة الدليل','content',can(s,'catalog')],
    ['transit','المواصلات','content',can(s,'catalog')],
    ['schools','المدارس','content',can(s,'catalog')||can(s,'services')],
    ['family','تنبيهات الخزنة','content',can(s,'settings')],
    ['appContent','محتوى التطبيق','content',can(s,'settings')],
    ['siteContent','محتوى الموقع','content',can(s,'settings')],
    // Two separate screens with two clear names, no merge and no tab strip: Muse's decision (16 December 2026) is
    // that the fix for «الموقع» drawn twice is two clear names, not one row with tabs inside it.
    ['website','إعدادات الموقع','content',can(s,'settings')],
    ['cards','بطاقات رفيق','content',can(s,'settings')],
    ['prayerCard','خلفية كارت الصلاة','content',can(s,'settings')],
    ['profileAssets','ملفات البروفايل','content',can(s,'settings')],
    ['social','صور المشاركة','content',can(s,'settings')],
    ['audio','الأذان والنغمات','content',can(s,'settings')],
    ['live','تحكم عن بُعد','control',can(s,'settings')],
    ['set','الإعدادات العامة','control',can(s,'settings')],
    ['ai','المساعد الذكي','control',can(s,'ai')||can(s,'settings')],
    ['releases','الإصدارات','control',can(s,'settings')],
    ['packs','تجهيز الباكدجات','control',can(s,'settings')||can(s,'catalog')],
    ['automation','المهام المجدولة','control',can(s,'services')||can(s,'settings')],
    ['hijri','التقويم الهجري','control',can(s,'settings')],
    ['export','تصدير بيانات العملاء','control',role==='owner'],
    ['entitlements','الباقات والحدود','control',can(s,'settings')],
    ['health','التكاملات والسجل','control',top],
    ['guide','دليل الاستخدام','control',true]
  ].filter(x=>x[3]).map(([k,l,g,...rest])=>[k,at(l),g,...rest])
  // The list above is the only place a screen's permission is decided: an entry that fails its gate is dropped here,
  // and `curNav` below clamps the selected section to the first survivor. A section can still arrive selected from
  // history state alone - the back button, or a reload after a role change - so the state is clamped too, otherwise
  // effects keyed on the raw selection keep reading a screen the role no longer holds (22 Dec 2026).
  const navKeyList=NAV.map(([key])=>key).join('|')
  useEffect(()=>{if(!NAV.some(([key])=>key===selectedTab))setTab('home')},[selectedTab,navKeyList]) // eslint-disable-line react-hooks/exhaustive-deps
  // Group ids stay what the rest of the repo knows them by; the sidebar shows six sections and
  // merges the two operations ids ('product', 'system') under one heading.
  const NAV_GROUPS=[['today',at('شغل اليوم')],['users',at('المستخدمون')],['content',at('المحتوى')],['control',at('التحكم')]]
  // Every section has a permanent entry in its group. Three of them (health, entitlements, guide) used to be drawn
  // nowhere and reachable only by search or a link inside another screen, which reads as a missing feature: a control
  // the owner cannot see is a control he does not have. Nothing is hidden here; a screen that should not exist is
  // deleted from the code instead of being half-present.
  const NAV_HIDDEN=[]
  // The four sections that read a page of documents on a cold open. Keep this in step with TAB_SOURCES in
  // admin/readBudget.js: a section added there with more than the settings doc belongs here too, and a section
  // that reads only settings must not be gated. tests/adminReadGateScope.test.mjs fails if they drift.
  const GATED_TABS=new Set(['users','ai','referrals','releases'])
  const tabs=NAV.map(([k,l,g])=>[k,l,(NAV_GROUPS.find(x=>x[0]===g)||[])[1]||''])
  // What the sidebar draws, in order: a heading and the group ids under it. 'hidden' is drawn nowhere.
  // The people group and the users screen inside it carried the same word, so the sidebar read «المستخدمون» twice with
  // no way to tell the heading from the entry (21 Dec 2026, the dashboard review's item 2). The group is named for what
  // it holds - accounts - and the screen keeps its own name.
  const NAV_SECTIONS=[[at('شغل اليوم'),['today']],[at('الحسابات'),['users']],[at('المحتوى'),['content']],[at('التحكم'),['control']]]
  const TAB_ICONS={home:LayoutDashboard,tickets:LifeBuoy,suggestions:Lightbulb,community:Users,promos:CreditCard,users:UserRound,referrals:Share2,playAnalytics:Activity,msgs:Bell,notifs:MessageSquareText,staff:Shield,services:Landmark,prices:BadgeDollarSign,cairoBusFares:Bus,brands:Ban,products:ShoppingBag,rewards:Gift,radar:Radio,data:BookOpen,transit:Train,schools:GraduationCap,family:LockKeyhole,deletions:UserX,appContent:FileText,siteContent:FileText,website:Globe,cards:Images,prayerCard:Images,profileAssets:Image,social:Share2,audio:Volume2,live:SlidersHorizontal,set:Settings,ai:Bot,releases:Rocket,packs:Package,automation:Activity,hijri:CalendarDays,export:Download,entitlements:Ticket,health:Activity,guide:BookOpen}



  const resetTestAnalytics=async()=>{
    setConfirmDlg({title:at('مسح رقم الذروة القديم'),message:at('الرقم ده كان بيتسجّل من متصفح الأدمن اللي فاتح الصفحة، مش من الخادم، وبيتحفظ في إعدادات التطبيق كأنه قياس. هنمسحه من الإعدادات ومن المتصفح. لوحة التحكم مابقتش بتسجّل رقم ذروة من المتصفح.'),onConfirm:()=>run(async()=>{
      await runTransaction(db,async transaction=>{transaction.set(doc(db,'settings','app'),{peakLive:0},{merge:true});transaction.set(doc(collection(db,'auditLog')),{action:'reset_peak_live',by:user.email,ts:serverTimestamp()})})
      try{localStorage.removeItem('rfq_peak_live')}catch{}
      await loadStatic(false,['settings'])
    })})
  }
  const exportFullDashboardJson=()=>{
    const payload=dashboardReport(d)
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rafeeq-dashboard-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  // The server counts it: subscriptions with tier pro and status active, one read. The old number filtered the 50-record
  // sample on screen, which is a page, not the collection, and the label now says which filter produced the number.
  const proUsersCount=Number.isFinite(d.st?.subsCount)?d.st.subsCount:null
  const user360Pro=user360?proStatusOf(user360.sub,lang):null
  const user360FlagStale=Boolean(user360&&user360.cp&&user360.sub!==undefined&&(user360.cp.isPro===true)!==Boolean(user360Pro&&user360Pro.isPro))
  const paymentSummary=summarizePayments(d.payReqs||[])
  const {EGP:totalEgp,USD:totalUsd}=paymentSummary
  const pendingPays=d.paymentsLoaded?paymentSummary.pendingCount:null
  const openUser360=async(uid,fresh)=>{
    if(!uid)return
    if(user360){setU360Notice(at('اقفل ملف المستخدم الحالي بعد مراجعة مسودته قبل فتح حساب آخر.'));return}
    const epoch=++u360OpenEpoch.current,accountUid=auth.currentUser?.uid
    let u=fresh?.u,cp=fresh?.cp,sub=fresh?.sub
    if(!fresh){
      setU360Notice('');setU360Busy(true)
      try{
        const uKinds=can(s,'payments')?['users','communityProfiles','subscriptions']:['users','communityProfiles']
        const [userSnapshot,profileSnapshot,subSnapshot]=await Promise.all(uKinds.map(kind=>getDocFromServer(doc(db,kind,uid))))
        if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
        if(!userSnapshot.exists()&&!profileSnapshot.exists()){setU360Notice(at('الحساب مش موجود في القراءة الحالية، فمفيش ملف يتفتح. لم يتم فتح بيانات قديمة.'));return}
        u={...(userSnapshot.exists()?userSnapshot.data():{}),uid};cp=profileSnapshot.exists()?profileSnapshot.data():undefined;sub=subSnapshot?.exists?.()?subSnapshot.data():null
      }catch{if(epoch===u360OpenEpoch.current)setU360Notice(at('ملف المستخدم ما اتأكدش من الخادم. حاول فتحه تاني؛ لم يتم فتح نسخة قديمة.'));return}
      finally{if(epoch===u360OpenEpoch.current)setU360Busy(false)}
    }
    if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
    setU360Notice('')
    if(user360?.u.uid!==uid)setUserPosts(null)
    setU360SaveStatus('')
    u360Target.current=uid
    setUser360({u,cp,sub,readAt:new Date().toISOString()})
    setU360Edit({displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagText(cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,badges:(cp?.manualBadges||[]).join(', ')})
    u360FormBaseline.current={displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagPatch(customTagText(cp?.customTag),cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,manualBadges:cp?.manualBadges||[]}
    setU360MsgTitle('')
    setU360MsgBody('')
  }
  const changeUserSubscription=action=>run(async()=>{
    // Taking Pro away is written down: the reason is part of the record the owner signs off on, and the server
    // refuses a revocation without one.
    const reason=action==='admin_revoke_sub'?String(window.prompt(at('سبب سحب Pro (مطلوب، وبينتسجل في سجل Pro):'))||'').trim():''
    if(action==='admin_revoke_sub'&&reason.length<5)return at('اتلغى سحب الاشتراك: السبب مطلوب (5 حروف على الأقل) وبينتسجل في سجل Pro.')
    const review=captureSubscriptionAction({uid:user360.u.uid,name:user360.cp?.displayName||user360.u.name||'',email:user360.u.email||'',action,days:u360Days,reason,lang})
    if(!window.confirm(subscriptionActionReview(review,lang)))return at('اتلغى تغيير الاشتراك، مفيش تغيير.')
    const result=await adminApi('/api/promo',{action:review.action,uid:review.uid,...(review.action==='admin_extend'?{addDays:review.addDays}:{reason:review.reason})})
    if(!result.ok)throw Error((result.code?serverErrorText(lang,result.code):(result.error||at('تعذر تغيير الاشتراك'))))
    const isPro=review.action==='admin_extend'
    // The panel reads Pro from the subscription record, so the record is what moves here; the profile flag is left to
    // the server action that writes it.
    setUser360(previous=>previous?.u.uid===review.uid?{...previous,sub:isPro?{...(previous.sub||{}),uid:review.uid,tier:'pro',status:'active',expiresAt:result.expiresAt}:{...(previous.sub||{}),uid:review.uid,tier:'free',status:'inactive',expiresAt:''}}:previous)
    await loadStatic(false,['profiles','payments','subs'])
    return isPro?at('تم منح/تمديد Pro ({n} يوم) للمستخدم المحدد.',{n:review.addDays}):at('تم سحب اشتراك Pro من المستخدم المحدد.')
  })
  // Removed 9 Dec: dbQ/dbNeedle/mergedUsersMap/dbMatches were a user search with no input anywhere,
  // so it could never run. The console's real user search is src/admin/AdminUsers.jsx:104.
  const curNav=NAV.find(n=>n[0]===selectedTab)||NAV[0]
  const tab=curNav[0]
  // One server call for the home card, and only when the home card is on screen and this admin may read the assistant.
  // It is the same summary the assistant tab reads, so the number on the overview is the number on that tab.
  const aiWindowReadable=can(s,'ai')||can(s,'settings')
  useEffect(()=>{
    if(tab!=='home'||!aiWindowReadable)return
    let live=true
    adminApi('/api/ai',{action:'admin_ai_stats'},20000)
      .then(result=>{if(live&&result&&result.ok)setAiWindow(validAiUsageSummary(result)?result:null)})
      .catch(()=>{})
    return()=>{live=false}
  },[tab,aiWindowReadable])
  const curGroup=(NAV_GROUPS.find(g=>g[0]===curNav[2])||[])[1]
  // The line above the screen's own title is the sidebar section, not the group id: the group and the screen carried the
  // same word, so «المستخدمون» printed twice, one above the other (22 Dec 2026).
  const curSection=(NAV_SECTIONS.find(([,keys])=>keys.includes(curNav[2]))||[])[0]||curGroup
  // Which screens the reader has asked for. A tab that is not in here is not mounted, so it reads nothing.
  // The choice is remembered for the session: leaving a section and coming back must not ask again, or the
  // same button gets pressed ten times in a minute and the console feels like a wall of prompts.
  // Muse's dashboard review, item 4: a section must come back where it was left, not at the top. The sections
  // unmount when they leave the screen, so the browser forgets the position; this remembers it per section for the
  // session, the same lifetime as the opened-tabs memory below. The scroll is read before the section changes, so
  // the value is the reader's own position and not the clamped one the shorter screen would report.
  const scrollMemory=useRef({})
  const tabRef=useRef(tab)
  tabRef.current=tab
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>window.scrollTo({top:scrollMemory.current[tab]||0}))
    return()=>cancelAnimationFrame(frame)
  },[tab])
  const OPENED_KEY='admin_opened_tabs'
  const [openedTabs,setOpenedTabs]=useState(()=>{try{return new Set(JSON.parse(sessionStorage.getItem(OPENED_KEY)||'[]'))}catch{return new Set()}})
  const openTab=k=>setOpenedTabs(prev=>{if(prev.has(k))return prev;const next=new Set(prev);next.add(k);try{sessionStorage.setItem(OPENED_KEY,JSON.stringify([...next]))}catch{};return next})
  // A card that carries a read intent opens its section in one click: the click was the person opening it, and the gate
  // exists so that ten tabs nobody looked at do not read ten pages. Consumed once, so a later visit asks as usual.
  useEffect(()=>{ if(consumeReadIntent(tab)) openTab(tab) },[tab])
  const go=k=>{
    if(!NAV.some(([key])=>key===k))return
    if(k!==tab){
      if(!allowAdminNavigation())return
      const next={...window.history.state,rafeeqAdminTab:k,rfqAdminIndex:adminHistoryIndex(window.history.state)+1}
      if((mobileNavOpen||cmdOpen)&&next.rfqDialog){
        // Reuse the drawer's history entry so closing it keeps the selected section open.
        delete next.rfqDialog
        window.history.replaceState(next,'')
      }else window.history.pushState(next,'')
      acceptedNavigation.current=next
    }
    setRecentSections(prev=>[k,...prev.filter(id=>id!==k)].slice(0,4))
    scrollMemory.current[tabRef.current]=window.scrollY
    setTab(k)
    setMobileNavOpen(false)
  }
  const sidebar=<AdminNavigation sidebarCollapsed={desktopNavigation&&sidebarCollapsed} hiddenKeys={NAV_HIDDEN} NAV={NAV} NAV_GROUPS={NAV_GROUPS} SECTIONS={NAV_SECTIONS} TAB_ICONS={TAB_ICONS} tab={tab} go={go} user={user} role={role} lang={lang} onSignOut={()=>{if(allowAdminNavigation())signOut(auth)}}/>
  return <div data-admin-tab={tab} data-admin-group={curNav[2]} className={(adminDark?'dark ':'')+'rf-admin-shell min-h-screen bg-paper text-nile dark:bg-night dark:text-slate-100'} dir={adminDir(lang)}>
    <ConfirmActionHost lang={lang}/>
    <a href="#admin-main" onClick={e=>{e.preventDefault();document.getElementById('admin-main')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:font-bold focus:text-nile dark:focus:bg-night-2 dark:focus:text-white">{at('انتقل إلى المحتوى')}</a>
    <aside className={'rf-admin-sidebar fixed inset-y-0 z-40 hidden bg-nile lg:block '+(sidebarCollapsed?'w-[72px]':'w-[248px]')} style={{insetInlineStart:0}}>{sidebar}</aside>
    {mobileNavVisible&&<div className="fixed inset-0 z-50 lg:hidden" ref={mobileNavRef} role="dialog" aria-modal="true" aria-label={at('أقسام لوحة التحكم')}><div className="absolute inset-0 bg-night/60" onClick={()=>setMobileNavOpen(false)}/><aside className="rf-admin-sidebar absolute inset-y-0 w-[min(320px,88vw)] bg-nile shadow-2xl" style={{insetInlineStart:0}}><button type="button" onClick={()=>setMobileNavOpen(false)} className="absolute end-3 top-3 z-10 rounded-full bg-white/10 p-2 text-white min-h-11 min-w-11" aria-label={at('إغلاق القائمة')}><XIcon size={18}/></button>{sidebar}</aside></div>}
    <div className={sidebarCollapsed?'lg:ps-[72px]':'lg:ps-[248px]'}>
      {/* A preview build runs against the real database. The bar sits above the sticky header, in the page flow, so it
          is the first thing on the screen and it never covers a control: the buttons stay, the confirm dialogs open,
          and nothing is written. */}
      {PREVIEW_READONLY&&<div data-testid="preview-readonly-banner" role="status" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 bg-amber-300 px-4 py-2 text-center text-[13px] font-bold leading-6 text-amber-950"><span>{at('نسخة معاينة — القراءة فقط، مفيش حفظ.')}</span><span className="font-normal">{at('كل الأزرار زي العادي، وأي تأكيد مش بيكتب على البيانات الحقيقية.')}</span></div>}
      <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-white px-4 py-1.5 dark:border-night-line dark:bg-night lg:flex-nowrap lg:px-6">
        {projectNavigation&&<div className="flex min-w-0 flex-wrap items-center gap-2">
          <ProjectSelector project={DEFAULT_PROJECT} session={s} lang={lang} navigate={projectNavigation.navigate}/>
          <button type="button" className="min-h-11 rounded-md border border-line px-2 text-xs font-semibold dark:border-night-line" onClick={projectNavigation.close}>{lang==='en'?'Project overview':'المشروع'}</button>
        </div>}
        <button type="button" onClick={()=>setMobileNavOpen(true)} className="rounded-lg p-2 hover:bg-paper lg:hidden dark:hover:bg-night min-h-11 min-w-11" aria-label={at('القائمة')}><Menu size={19}/></button>
        <button type="button" onClick={()=>setSidebarCollapsed(c=>!c)} className="hidden rounded-lg p-2 text-slate-500 hover:bg-paper lg:inline-flex dark:hover:bg-night" aria-expanded={!sidebarCollapsed} aria-label={at(sidebarCollapsed?'توسيع القائمة':'طي القائمة')}>{sidebarCollapsed?<PanelRightOpen size={18}/>:<PanelRightClose size={18}/>}</button>
        <div className="order-last w-full min-w-0 basis-full lg:order-none lg:w-auto lg:basis-auto lg:flex-1" aria-label={curNav[1]}><p className="hidden text-[12px] font-semibold text-brand dark:text-brand-light lg:block">{curSection}</p><h1 className="block break-words text-balance text-[15px] font-bold leading-snug text-nile sm:text-base dark:text-white">{curNav[1]}</h1></div>
        <button type="button" onClick={()=>setCmdOpen(true)} className="hidden h-9 w-64 items-center gap-2 rounded-xl border border-line bg-paper px-3 text-[13px] text-slate-500 hover:border-brand/40 md:flex dark:border-night-line dark:bg-night"><Search size={15}/><span className="flex-1 text-start">{at('بحث وأوامر')}</span><kbd className="rounded border border-line bg-white px-1.5 text-xs font-semibold dark:border-night-line dark:bg-night-2" dir="ltr">Ctrl K</kbd></button>
        <button type="button" onClick={()=>setCmdOpen(true)} className="rounded-lg p-2 hover:bg-paper md:hidden dark:hover:bg-night min-h-11 min-w-11" aria-label={at('بحث')}><Search size={18}/></button>
        <button type="button" onClick={()=>setLivePreviewOpen(v=>!v)} aria-pressed={livePreviewOpen} className={'min-h-11 sm:min-h-9 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold '+(livePreviewOpen?'bg-mint-wash text-brand dark:bg-brand/20':'hover:bg-paper dark:hover:bg-night')} title={at('معاينة التطبيق')} aria-label={at('معاينة التطبيق')}><ChevronsUpDown size={16} className="rotate-90"/><span className="hidden sm:inline">{at('معاينة التطبيق')}</span></button>
        <button type="button" onClick={()=>setLang(lang==='en'?'ar':'en')} aria-pressed={lang==='en'} aria-label={lang==='en'?'التبديل للعربية':'Switch to English'} className="min-h-11 sm:min-h-9 rounded-lg px-2.5 py-2 text-xs font-bold hover:bg-paper dark:hover:bg-night">{lang==='en'?'العربية':'English'}</button>
        <button type="button" onClick={()=>setAdminDark(v=>!v)} className="rounded-lg p-2 hover:bg-paper dark:hover:bg-night min-h-11" aria-pressed={adminDark} aria-label={at('الوضع الليلي')}>{adminDark?<Sun size={18}/>:<Moon size={18}/>}</button>
      </header>
      <main id="admin-main" tabIndex={-1} className="rf-admin-main mx-auto min-w-0 max-w-[1320px] space-y-3 px-3 py-4 lg:px-6">
        <ConnectionNotice lang={lang}/>
        {!['home','tickets','promos'].includes(tab)&&(openCount>0||pendingPays>0)&&<div data-testid="admin-attention-bar" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-200">
          <span className="flex min-w-0 items-center gap-2 break-words"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />{openCount>0?<span title={d.ticketsReadAt?at('آخر قراءة لعينة التذاكر: {date}',{date:arDateTime(new Date(d.ticketsReadAt),{lang})}):undefined}>{at('{n} تذكرة مفتوحة في آخر عينة محملة',{n:openCount})}</span>:''}{openCount>0&&pendingPays>0?' · ':''}{pendingPays>0?at('{n} دفع معلّق من آخر {size} طلب',{n:pendingPays,size:PAGE_SIZE}):''}</span>
          <div className="flex shrink-0 gap-1.5">
            {openCount>0&&<button type="button" onClick={()=>go('tickets')} className="min-h-11 sm:min-h-9 rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-mint-wash dark:text-brand-light dark:hover:bg-white/5">{at('التذاكر')}</button>}
            {pendingPays>0&&<button type="button" onClick={()=>go('promos')} className="min-h-11 sm:min-h-9 rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-mint-wash dark:text-brand-light dark:hover:bg-white/5">{at('الدفع')}</button>}
          </div>
        </div>}
        {u360Notice&&<div role="alert" className="fixed inset-x-3 top-3 z-[60] flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-800 shadow-lg dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"><span>{u360Notice}</span><button type="button" onClick={()=>setU360Notice('')} className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-bold">{at('إغلاق')}</button></div>}
        {u360Busy&&<div role="status" className="fixed inset-x-3 top-3 z-[60] rounded-xl border border-line bg-white px-4 py-3 text-[13px] font-semibold shadow-lg dark:border-night-line dark:bg-night-2">{at('جاري قراءة ملف المستخدم من الخادم…')}</div>}
        {msg&&<div role="status" className="flex items-start justify-between gap-3 rounded-xl border border-brand/25 bg-mint-wash px-4 py-2.5 text-[13px] font-medium text-nile dark:border-brand/30 dark:bg-brand/15 dark:text-white"><span>{msg}</span><button type="button" onClick={()=>setMsg('')} className="shrink-0 text-slate-500 hover:text-nile dark:hover:text-white min-h-11 min-w-11" aria-label={at('إغلاق')}><XIcon size={15}/></button></div>}

        {user360&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4" onClick={closeUserPanel}>
      <div ref={userPanelRef} role="dialog" aria-modal="true" aria-label={at('ملف المستخدم')} className="w-full max-w-4xl max-h-[92vh] overflow-y-auto space-y-4 rounded-3xl bg-white p-3 sm:p-5 text-start shadow-2xl dark:bg-night-2" onClick={e=>e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-softgray pb-2 dark:border-night-line">
          <div className="min-w-0"><h3 className="font-extrabold text-base">{at('ملف المستخدم: {name}',{name:user360.cp?.displayName||user360.u.name||at('بدون اسم')})}</h3><p className="break-all text-xs text-slate-600 dark:text-slate-400" dir="ltr">{user360.u.email||at('مفيش إيميل')} · @{user360.cp?.username||at('بدون يوزرنيم')} · {at('كود الدعوة: {code}',{code:at(inviteCodeText(user360.cp))})} · {at('مدعو من: {by}',{by:user360.cp?(user360.cp.referredBy||at('مباشر')):at('مش معروف')})} · {at('دعوات مطابقة في العينة: {n}',{n:at(matchedInvitesText(d.profilesLoaded,(d.cProfs||[]).filter(x=>x.referredBy&&x.referredBy===user360.cp?.referralCode).length))})}</p>
          </div>
          <button onClick={closeUserPanel} className="min-h-11 shrink-0 whitespace-nowrap rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold sm:min-h-9 dark:bg-night">{at('إغلاق')}</button>
        </div>
        <div className="rounded-2xl border border-brand/25 bg-brand/5 p-3 text-xs leading-6" data-testid="user360-source-status"><p>{at('هوية الحساب:')} <bdi className="break-all" dir="ltr">{user360.u.uid}</bdi></p><p>{at('قراءة الملف من الخادم:')} <bdi dir="ltr" className="inline-block">{arDateTime(new Date(user360.readAt),{lang})} {at('القاهرة')}</bdi>{at('. الأرقام المرتبطة أدناه من العينات الموضحة، مش إجماليات الحساب.')}</p>{!user360.cp&&<p className="text-amber-800 dark:text-amber-200">{at('مفيش ملف مجتمع في القراءة دي. الباقة والنقاط والتوثيق غير معروفين، مش صفر أو مجاني مؤكد.')}</p>}</div>
        <nav aria-label={at('أقسام ملف المستخدم')} className="sticky top-0 z-10 grid grid-cols-2 gap-2 rounded-xl bg-white py-2 dark:bg-night-2 sm:flex sm:flex-wrap">{[['profile',at('التخصيص والإجراءات')],['posts',at('منشورات المجتمع')],['payments',at('طلبات الدفع')],...(can(s,'tickets')?[['tickets',at('التذاكر')]]:[])].map(([id,label])=><Button key={id} onClick={()=>userPanelRef.current?.querySelector('[data-user-section="'+id+'"]')?.scrollIntoView({block:'start'})}>{label}</Button>)}</nav>
        <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold text-brand">{user360Pro.label}</p><p className="text-xs text-slate-500">{at('الاشتراك')}</p>{user360Pro.detail&&<p className="text-xs text-slate-500">{user360Pro.detail}</p>}</div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold">{user360.cp?.points??at('مش معروفة')}</p><p className="text-xs text-slate-500">{at('نقاط المجتمع')}</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.appVersion?`v${user360.u.appVersion}`:at('مش مسجّل')}</p><p className="text-xs text-slate-500">{at('إصدار التطبيق')}</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.lastIp||at('مش مسجّل')}</p><p className="text-xs text-slate-500">{user360.u.platform||at('نظام مش مسجّل')} · IP</p></div>
        </div>
        <Suspense fallback={null}><MemberAuditHistory uid={user360.u.uid} at={at} lang={lang} canRead={role==='owner'||role==='superadmin'}/></Suspense>
        {user360FlagStale&&<p role="status" className="rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{at('علم الملف المخزّن (isPro) مش متطابق مع سجل الاشتراك. المعروض فوق من السجل، والعلم محتاج يتصلّح من إجراء دفع أو سحب.')}</p>}
        {user360.u.device&&<p className="rounded-xl bg-cream px-2.5 py-1.5 text-xs text-slate-500 dark:bg-night" dir="ltr">{user360.u.device}</p>}
        <Button disabled={saving} onClick={()=>run(async()=>{
          if(!window.confirm(at('إعادة قراءة الملف من الخادم هتستبدل مسودة الملف الحالية. تكمل؟')))return at('المسودة محفوظة.')
          const uid=user360.u.uid,uKinds=can(s,'payments')?['users','communityProfiles','subscriptions']:['users','communityProfiles'],[userSnapshot,snapshot,subSnap]=await Promise.all(uKinds.map(kind=>getDocFromServer(doc(db,kind,uid))))
          if(!userSnapshot.exists()&&!snapshot.exists())throw Error(at('الحساب لم يعد موجودًا في القراءة الحالية.'))
          const cp=snapshot.exists()?snapshot.data():{},u={...(userSnapshot.exists()?userSnapshot.data():{}),uid}
          if(u360Target.current!==uid)return at('اتغير الملف المفتوح، مفيش مسودة اتبدلت.')
          setUser360(x=>x?.u.uid===uid?{...x,u,cp:snapshot.exists()?cp:undefined,sub:subSnap?.exists?.()?subSnap.data():null,readAt:new Date().toISOString()}:x);setU360Edit({displayName:cp.displayName||u.name||'',username:cp.username||'',customTag:customTagText(cp.customTag),avatarId:cp.avatarId||'av_1',frameId:cp.frameId||'default',points:cp.points??0,badges:(cp.manualBadges||[]).join(', ')})
          u360FormBaseline.current={displayName:cp.displayName||u.name||'',username:cp.username||'',customTag:customTagPatch(customTagText(cp.customTag),cp.customTag),avatarId:cp.avatarId||'av_1',frameId:cp.frameId||'default',points:cp.points??0,manualBadges:cp.manualBadges||[]};setU360SaveStatus(at('اتقرت بيانات الملف من الخادم، وبدأت مسودة جديدة.'));return at('اتحدث ملف المستخدم من الخادم.')
        })}>{at('إعادة قراءة ملف المستخدم')}</Button>
        {u360SaveStatus&&<p role="status" className="rounded-xl border border-brand/30 p-3 text-xs leading-6">{u360SaveStatus}</p>}
        {u360Edit&&can(s,'users')&&<div data-user-section="profile" className="scroll-mt-36 space-y-2.5 rounded-2xl border border-softgray p-3 dark:border-night-line">
          <p className="text-xs font-extrabold text-brand-deep dark:text-brand-mint">{at('تخصيص الحساب (اختيار مرئي مباشر)')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-bold text-slate-500">{at('الاسم الظاهر')}</label><input aria-label={at('الاسم الظاهر')} className={inp} value={u360Edit.displayName} onChange={e=>setU360Edit({...u360Edit,displayName:e.target.value})} placeholder={at('الاسم الظاهر')}/></div>
            <div><label className="mb-1 block text-xs font-bold text-slate-500">{at('اسم المستخدم (@username)')}</label><input aria-label={at('اسم المستخدم (@username)')} className={inp} dir="ltr" value={u360Edit.username} maxLength={64} onChange={e=>setU360Edit({...u360Edit,username:e.target.value})} placeholder={at('مثال: ahmed_gamal')}/><p className="mt-1 text-xs text-slate-500">{at('للإدارة: من 1 إلى 64 حرف إنجليزي أو رقم أو شرطة سفلية. الحجز فريد ومش بيتقص تلقائياً.')}</p></div>
            <div><label className="mb-1 block text-xs font-bold text-slate-500">{at('لقب مخصص (Tag)')}</label><input aria-label={at('لقب مخصص (Tag)')} className={inp} value={u360Edit.customTag} onChange={e=>setU360Edit({...u360Edit,customTag:e.target.value})} placeholder={at('مثال: مؤسس، خبير معتمد')} maxLength={30}/></div>
            <div><label className="mb-1 block text-xs font-bold text-slate-500">{at('نقاط المجتمع')}</label><input aria-label={at('نقاط المجتمع')} type="number" min="0" className={inp} value={user360.cp?(u360Edit.points??0):''} placeholder={user360.cp?'':at('مش معروفة — مفيش ملف مجتمع')} onChange={e=>setU360Edit({...u360Edit,points:e.target.value})}/></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-xs font-bold text-slate-500">{at('إطار الصورة')}</label><select className={inp} value={u360Edit.frameId||'default'} onChange={e=>setU360Edit({...u360Edit,frameId:e.target.value})}>{AVATAR_FRAMES.map(fr=><option key={fr.id} value={fr.id}>{at(fr.label)}</option>)}</select></div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">{at('اختر الأفاتار (يشمل PRO و VIP):')}</label>
            <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl bg-paper p-2 dark:bg-night">
              <div className="col-span-full flex flex-wrap items-center gap-2 pb-1">
                <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand hover:bg-brand/25">{at('رفع صورة أفاتار مخصصة')}<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={addCustomAvatar}/>
                </label>
                {customAvatars.map(ca=><button type="button" key={ca.id} title={at('صورة أفاتار مخصصة')} aria-label={at('صورة أفاتار مخصصة')} onClick={()=>setU360Edit({...u360Edit,avatarId:ca.url})} className={'rounded-full p-0.5 min-h-11 min-w-11 '+(u360Edit.avatarId===ca.url?'ring-2 ring-brand':'')}><AvatarSvg avatarId={ca.url} size="sm"/></button>)}
              </div>
              {AVATARS.map(av=><button type="button" key={av.id} title={at(av.label)} onClick={()=>setU360Edit({...u360Edit,avatarId:av.id})} className={'min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex flex-col items-center rounded-xl p-1 transition '+(u360Edit.avatarId===av.id?'ring-2 ring-brand bg-white dark:bg-night-2':'opacity-80 hover:opacity-100')}>
                <AvatarSvg still avatarId={av.id} frameId={u360Edit.frameId||'default'} isPro={av.proOnly} size="sm"/>
                {av.vipOnly?<span className="mt-0.5 whitespace-nowrap rounded bg-fuchsia-600 px-1 text-xs font-bold text-white">VIP</span>:av.proOnly?<span className="mt-0.5 whitespace-nowrap rounded bg-brand-deep px-1 text-xs font-bold text-brand-gold">PRO</span>:null}
              </button>)}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">{at('البادجات الممنوحة:')}</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(BADGE_DEFS).map(b=>{
                const curList=u360Edit.badges.split(',').map(x=>x.trim()).filter(Boolean)
                const has=curList.includes(b.id)
                return <button type="button" key={b.id} onClick={()=>{const next=has?curList.filter(x=>x!==b.id):[...curList,b.id];setU360Edit({...u360Edit,badges:next.join(', ')})}} className={'min-h-11 sm:min-h-9 rounded-full px-2.5 py-1 text-xs font-bold transition '+(has?'ring-2 ring-brand '+b.color:'bg-paper text-slate-500 dark:bg-night')}>{has?'✓ ':''}{at(b.label)}</button>
              })}
            </div>
          </div>
          {role==='owner'&&<div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-xs font-bold text-slate-500">{at('إدارة اشتراك Pro (حدد عدد الأيام):')}</label>
            <div className="flex flex-wrap items-center gap-1.5">
              {[7,30,90,365].map(dn=><button type="button" key={dn} onClick={()=>setU360Days(dn)} className={'min-h-11 sm:min-h-9 rounded-lg px-2 py-1 text-xs font-bold '+(Number(u360Days)===dn?'bg-brand/15 text-brand ring-1 ring-brand/40 dark:text-mint':'bg-white dark:bg-night-2')}>{at('{n} يوم',{n:dn})}</button>)}
              <input aria-label={at('حدد عدد الأيام')} type="number" min="1" max="365" value={u360Days} onChange={e=>setU360Days(Math.max(1,Math.min(365,Number(e.target.value)||1)))} className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold dark:border-night-line dark:bg-night-2"/>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <button type="button" disabled={saving} onClick={()=>changeUserSubscription('admin_extend')} className={btn+' bg-brand-deep text-brand-gold'}>{at('منح Pro ({n} يوم) ★',{n:u360Days})}</button>
              <button type="button" disabled={saving} onClick={()=>changeUserSubscription('admin_revoke_sub')} className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'}>{at('سحب Pro')}</button>
            </div>
          </div>}
          {(can(s,'community')||can(s,'settings'))&&<div className="grid grid-cols-2 gap-2">
            <Button disabled={saving||user360.cp?.banned} onClick={()=>moderateUser('admin_ban',{mode:'mute_24h'},at('تم كتم المستخدم 24 ساعة في المجتمع.'))}>{at('كتم 24 ساعة')}</Button>
            <Button variant="danger" disabled={saving} onClick={()=>{
              const banned=!user360.cp?.banned
              moderateUser('admin_ban',{mode:banned?'ban':'unban'},banned?at('تم حظر المستخدم.'):at('تم فك الحظر.'))
            }}>{user360.cp?.banned?at('فك الحظر'):at('حظر من المجتمع')}</Button>
            {can(s,'users')&&<Button className="col-span-2" disabled={saving} onClick={()=>{
              const verified=!user360.cp?.isVerified
              moderateUser('admin_verify',{verified},verified?at('تم توثيق الحساب.'):at('تم إلغاء توثيق الحساب.'))
            }}>{user360.cp?.isVerified?at('إلغاء التوثيق'):at('توثيق الحساب')}</Button>}
          </div>}
          {can(s,'outbound')&&<div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-xs font-bold text-slate-500">{at('إرسال رسالة / إشعار مباشر لهذا المستخدم:')}</label>
            <input aria-label={at('عنوان الرسالة')} className={inp} value={u360MsgTitle} onChange={e=>setU360MsgTitle(e.target.value)} placeholder={at('عنوان الرسالة (مثال: تفعيل حسابك)')}/>
            <div className="flex flex-col gap-1.5 sm:flex-row">
              <input aria-label={at('نص الرسالة...')} className={inp} value={u360MsgBody} onChange={e=>setU360MsgBody(e.target.value)} placeholder={at('نص الرسالة...')}/>
              <Button className="shrink-0 whitespace-nowrap" variant="primary" disabled={saving||!u360MsgBody.trim()} onClick={()=>run(async()=>{
                const message=captureDirectMessage({uid:user360.u.uid,name:user360.cp?.displayName||user360.u.name||'',email:user360.u.email||'',title:u360MsgTitle,body:u360MsgBody,lang})
                if(!window.confirm(directMessageReview(message,lang)))return at('اتلغى إرسال الرسالة، المسودة لسه موجودة.')
                const messageRef=doc(col('messages')),auditRef=doc(col('auditLog'))
                return deliverDirectMessage({lang,commit:async()=>{
                  await runTransaction(db,async transaction=>writeDirectMessage({transaction,messageRef,auditRef,message,actor:user.email,timestamp:serverTimestamp()}))
                  if(u360Target.current===message.uid){setU360MsgTitle('');setU360MsgBody('')}
                },notify:()=>adminApi('/api/notify',{uids:[message.uid],title:'رسالة من رفيق',body:'افتح رفيق لقراءة الرسالة.',idempotencyKey:`dm-${message.uid}-${message.id||message.createdAtMs||Date.now()}`})})
              })}>{at('إرسال')}</Button>
            </div>
          </div>}
          <button type="button" disabled={saving} onClick={()=>run(async()=>{
            setU360SaveStatus('')
            if(parseAdminPoints(u360Edit.points)===null)throw Error(at('النقاط لازم تكون رقم من 0 إلى 10000000 ، من غير تحويل قيمة غير صحيحة لصفر.'))
            const targetUid=user360.u.uid,afterForm={displayName:u360Edit.displayName,username:u360Edit.username,customTag:customTagPatch(u360Edit.customTag,user360.cp?.customTag),avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:parseAdminPoints(u360Edit.points),manualBadges:u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean)},patch=profilePatch(u360FormBaseline.current||{},afterForm,user360.cp||{})
            if(!Object.keys(patch.after).length)return at('مفيش تعديل في الملف للحفظ.')
            if(!window.confirm(at('مراجعة تعديل ملف المستخدم: {uid}',{uid:targetUid})+'\n'+at('الحقول المتغيرة فقط. أي تغيير متزامن يوقف الحفظ.')+'\n'+JSON.stringify({before:patch.expected,after:patch.after},null,2)))return at('اتلغى حفظ الملف، المسودة محفوظة.')
            const result=await adminApi('/api/community',{action:'admin_update_user',targetUid,...patch.after,expectedProfile:patch.expected,pointsReason:'تعديل إداري من لوحة التحكم ملف المستخدم'})
            if(!result.ok){setU360SaveStatus((result.code?serverErrorText(lang,result.code):(result.error||at('فشل التحديث'))));throw Error((result.code?serverErrorText(lang,result.code):(result.error||at('فشل التحديث'))))}
            setUser360(x=>x?.u.uid===targetUid?{...x,cp:result.profile}:x);if(u360Target.current===targetUid)u360FormBaseline.current=afterForm
            setU360SaveStatus(at('اتحفظت الحقول المعدّلة والتدقيق مع بعض.'));await loadStatic(false,['profiles']);return at('اتحفظت الحقول المعدّلة والتدقيق مع بعض.')
          })} className={btn+' w-full bg-brand text-white'}>{at('حفظ تعديلات المستخدم')}</button>
        </div>}
        <div data-user-section="posts" className="scroll-mt-36"><h4 className="mb-2 text-sm font-extrabold">{at('نشاط المجتمع')}</h4></div>
        {postsStatus==='loading'&&<p role="status" className="text-xs text-slate-500">{at('جاري تحميل منشورات المستخدم…')}</p>}
        {postsStatus==='error'&&<p role="status" className="text-xs text-rose-700 dark:text-rose-300">{at('دفعة منشورات المستخدم ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين.')}</p>}
        <div className="flex flex-wrap gap-2"><Button disabled={postsStatus==='loading'} onClick={()=>loadUserPosts(false)}>{at('تحديث منشورات المستخدم')}</Button>{userPosts?.uid===selectedUserUid&&userPosts.more&&<Button disabled={postsStatus==='loading'} onClick={()=>loadUserPosts(true)}>{at('تحميل 20 منشور تالي بالهوية')}</Button>}</div>
        {postsStatus==='ready'&&!u360Posts.length&&<p className="text-xs">{at('مفيش منشورات في القراءة المؤكدة.')}</p>}
        {!!u360Posts.length&&<div><p className="text-xs font-bold mb-1">{at('منشورات المستخدم المحمّلة ({n}،20 في الدفعة بترتيب الهوية، مش الأحدث):',{n:u360Posts.length})}</p>
          {u360Posts.map(p=><div key={p.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-xs dark:bg-night">
            <span className="truncate flex-1">[{p.status||'active'}] {p.title||p.body?.slice(0,55)}</span>
            <button type="button" onClick={()=>run(async()=>{
              const accountUid=auth.currentUser?.uid,snapshot=await getDocFromServer(doc(db,'communityPosts',p.id))
              if(!snapshot.exists())throw Error(at('المنشور مش موجود في القراءة الحالية.'))
              const post=snapshot.data()
              if(post.uid!==selectedUserUid)throw Error(at('كاتب المنشور مش الحساب المفتوح. مفيش قرار اتبعت.'))
              if(!window.confirm(at('تأكيد حذف منشور المستخدم: {title}',{title:post.title||at('بدون عنوان')})+'\n'+at('الهوية: {id}',{id:p.id})+'\n'+at('الكاتب: {uid}',{uid:post.uid})+'\n'+at('الحالة: {status}',{status:post.status||at('غير مسجلة')})+'\n'+(post.body||'')+'\n'+at('هيختفي من المجتمع، وسجل الإدارة يظل محفوظًا. إلغاء بدون أي تغيير.')))return at('اتلغى حذف المنشور، مفيش تغيير.')
              if(auth.currentUser?.uid!==accountUid)throw Error(at('جلسة الإدارة اتغيّرت.'))
              const result=await adminApi('/api/community',{action:'admin_moderate',targetType:'post',postId:p.id,status:'deleted',expectedContent:Object.fromEntries(['status','title','body','uid'].map(key=>[key,post[key]??null]))})
              if(!result.ok)throw new Error((result.code?serverErrorText(lang,result.code):(result.error||at('تعذر حذف المنشور'))))
              setUserPosts(previous=>previous?.uid===selectedUserUid?{...previous,items:previous.items.filter(post=>post.id!==p.id)}:previous)
            })} className="min-h-11 rounded-lg px-3 text-rose-600 font-bold shrink-0">{at(at('حذف'))}</button>
          </div>)}
        </div>}
        <div data-user-section="payments" className="scroll-mt-36"><h4 className="mb-2 text-sm font-extrabold">{at('طلبات الدفع')}</h4>{!d.paymentsLoaded&&<p className="text-xs">{at('عينة طلبات الدفع غير متاحة، مش معناها مفيش طلبات.')}</p>}</div>
        {d.paymentsLoaded&&<div><p className="text-xs font-bold mb-1">{at('طلبات الدفع في العينة ({n}):',{n:(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).length})}</p>
          {(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).map(r=><div key={r.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-xs dark:bg-night"><div className="min-w-0"><p className="font-bold">{r.planLabel||r.plan} · {r.amount} {r.currency} · <span className={r.status==='approved'?'text-emerald-600':r.status==='rejected'?'text-rose-600':'text-amber-600'}>{r.status||'pending'}</span></p>{(r.payerAccount||r.txRef)&&<p className="text-xs text-slate-500 truncate">{r.payerAccount||''} {r.txRef?`· ${r.txRef}`:''}</p>}</div>{isReceiptImage(r.receiptData)&&<img src={r.receiptData} alt={at('إيصال')} className="h-10 w-10 shrink-0 rounded-lg border object-cover"/>}</div>)}
          {!(d.payReqs||[]).some(r=>r.uid===user360.u.uid)&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('مفيش طلبات دفع للحساب ده في العينة المحمّلة (آخر 50 طلب). العينة مش كل المدفوعات.')}</p>}
        </div>}
        {can(s,'tickets')&&<div data-user-section="tickets" className="scroll-mt-36"><p className="text-xs font-bold mb-1">{at('التذاكر في العينة ({n}، المعروض لحد 5):',{n:d.ticketsLoaded?(d.tickets||[]).filter(x=>x.uid===user360.u.uid).length:at('غير متاحة')})}</p>
          {(d.tickets||[]).filter(x=>x.uid===user360.u.uid).slice(0,5).map(x=><p key={x.id} className="text-xs rounded bg-cream p-1.5 mb-1 dark:bg-night">[{at(ticketStatusLabel(x.status))}] {(x.text||'').slice(0,90)}</p>)}
          {d.ticketsLoaded&&!(d.tickets||[]).some(x=>x.uid===user360.u.uid)&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('مفيش تذاكر للحساب ده في العينة المحمّلة.')}</p>}
        </div>}
        <div className="pt-2 border-t border-softgray dark:border-night-line">
          <p className="text-xs text-slate-600 dark:text-slate-300">{at('حذف بيانات المستخدم متاح لصاحب الحساب من إعدادات التطبيق.')}</p>
        </div>
      </div>
    </div>}

        {cmdOpen&&<div className="fixed inset-0 z-50 flex items-start justify-center bg-night/70 overflow-y-auto p-3 pt-12 backdrop-blur-sm" onClick={()=>setCmdOpen(false)}>
          <div ref={commandRef} role="dialog" aria-modal="true" aria-label={at('بحث وأوامر')} className="w-full max-w-lg rounded-3xl border border-line bg-white p-4 shadow-2xl dark:border-night-line dark:bg-night-2 space-y-3" onClick={e=>e.stopPropagation()}>
            <SectionFinder tabs={tabs} recent={recentSections} current={tab}
              onChoose={k=>{go(k);setCmdOpen(false)}} onClose={()=>setCmdOpen(false)} lang={lang}/>
          </div>
        </div>}

        {livePreviewOpen&&<div className="rounded-3xl border border-brand/40 bg-white p-4 shadow-lg dark:border-night-line dark:bg-night-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 dark:border-night-line">
            <div>
              <h3 className="text-sm font-extrabold text-nile dark:text-white">{at('📱 معاينة التطبيق الحقيقي (المنشور حالياً)')}</h3>
            </div>
            <div className="flex gap-2"><a href={previewApp.previewUrl} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-3 py-1 text-xs font-bold text-white">{at('فتح في صفحة كاملة')}</a><button type="button" onClick={()=>setLivePreviewOpen(false)} className="min-h-11 sm:min-h-9 rounded-xl bg-paper px-3 py-1 text-xs font-bold dark:bg-night">{at('إغلاق المعاينة')}</button></div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <iframe key={previewApp.id+previewKey} title={at('معاينة التطبيق')} src={previewApp.previewUrl} className="h-[640px] w-[390px] max-w-full rounded-[28px] border-4 border-nile bg-white shadow-lg"/>
            <button type="button" onClick={()=>setPreviewKey(k=>k+1)} className="min-h-11 sm:min-h-9 rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-white">{at('تحديث المعاينة')}</button>
          </div>
        </div>}

        <ConfirmModal lang={lang} open={!!settingsReview} title={at('مراجعة {section}',{section:at(settingsReview?.section||'الإعدادات')})} confirmText={at('تأكيد حفظ الحقول')} confirmDisabled={saving||!!settingsError} cancelDisabled={saving} error={settingsError} onCancel={()=>{if(!saving){setSettingsReview(null);setSettingsError('')}}} onConfirm={confirmSettings} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-all"><span className="block">{at('الحقول المعدّلة فقط. أي تغيير متزامن في واحد منها يوقف الحفظ. الإلغاء يحتفظ بالمسودة. الإعدادات والتدقيق يتحفظوا مع بعض.')}</span><span dir="ltr" className="block whitespace-pre-wrap text-end">{JSON.stringify({before:settingsReview?.expected,after:settingsReview?.after},null,2)}</span></span>}/>
        <ConfirmModal lang={lang} open={!!confirmDlg} danger={confirmDlg?.danger} title={confirmDlg?.title} message={confirmDlg?.message} onCancel={()=>setConfirmDlg(null)} onConfirm={()=>{const fn=confirmDlg?.onConfirm;setConfirmDlg(null);fn?.()}}/>
        <ErrorBoundary resetKey={tab} lang={lang} onHome={()=>go('home')}>
          <Suspense fallback={<div role="status" className="rounded-2xl border border-line bg-white p-8 text-center text-sm dark:border-night-line dark:bg-night-2">{at('جاري تحميل القسم…')}</div>}>
          {queueIntent&&<div role="status" data-testid="queue-intent" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><span>{at('جاي من طابور الرئيسية: «{label}». السيرفر عدّ {count}، والقسم ده بيقرا صفحته لوحده، فالمعروض هنا ممكن يكون أقل لحد ما تحمّل.',{label:at(queueIntent.label),count:queueIntent.count==null?at('العناصر المستنية'):queueIntent.count})}</span><button type="button" onClick={()=>{clearQueueIntent();setIntentTick(x=>x+1)}} className="min-h-11 shrink-0 rounded-lg border border-amber-400 px-3 py-1 dark:border-amber-700 sm:min-h-9">{at('إخفاء')}</button></div>}
          {tab==='home'||!GATED_TABS.has(tab)||openedTabs.has(tab)?(<>
          {tab==='home'&&<div className="space-y-3">
            <AdminOverview quotaGate={overviewQuota} canCleanNotifications={role==='owner'} allowedTabs={NAV.map(([key])=>key)} d={d} canReadAuthStats={can(s,'analytics')||can(s,'settings')} proUsersCount={proUsersCount} proUsersLoaded={Number.isFinite(d.st?.subsCount)} totalEgp={totalEgp} totalUsd={totalUsd} aiStats={aiStats} aiWindow={aiWindow} setTab={go} sourceBusy={staticLoading} onRefresh={sources=>loadStatic(false,sources)} lang={lang}/>
            <div className={card}>
              <button type="button" onClick={()=>setOpenSet(o=>({...o,dashTools:!o.dashTools}))} className="flex min-h-11 w-full items-center justify-between text-sm font-extrabold text-nile dark:text-mint">
                <span>{at('تصدير البيانات وإدارة الإحصائيات')}</span>
                <span className="text-xs text-brand">{openSet.dashTools?at('إخفاء ▲'):at('فتح ▼')}</span>
              </button>
              {openSet.dashTools&&<div className="mt-3 flex flex-wrap gap-2">
              {top&&<button className={btn+' bg-brand text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400'} onClick={exportFullDashboardJson}>{at('تصدير ملخص الداشبورد (JSON)')}</button>}
              {d.usersLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-users-${today()}.csv`,[at('طريقة التسجيل'),at('نظام جهاز آخر دخول'),at('الإصدار')],d.users.map(publicUserRow))}>{at('تصدير ملخص بلا بيانات شخصية (CSV)')}</button>}
              {d.paymentsLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-payments-${today()}.csv`,[at('الباقة'),at('الطريقة'),at('المبلغ'),at('العملة'),at('الحالة')],d.payReqs.map(publicPaymentRow))}>{at('تصدير ملخص المدفوعات (CSV)')}</button>}
              {can(s,'tickets')&&d.ticketsLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-tickets-${today()}.csv`,[at('الحالة')],d.tickets.map(publicTicketRow))}>{at('تصدير ملخص التذاكر (CSV)')}</button>}
              {can(s,'settings')&&<button className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'} onClick={resetTestAnalytics}>{at('مسح رقم الذروة القديم')}</button>}
            </div>}</div>
          </div>}

          {tab==='services'&&<AdminServices canEdit={can(s,'services')} lang={lang}/>}

          {tab==='radar'&&can(s,'services')&&<AdminRadar canPublishTips={can(s,'outbound')} lang={lang}/>}
          {tab==='automation'&&(can(s,'services')||can(s,'settings'))&&<AdminAutomation canToggle={can(s,'settings')} canReviewSchools={can(s,'catalog')||can(s,'services')} canReviewCommunity={can(s,'community')} setMsg={setMsg} lang={lang}/>}
          {tab==='transit'&&can(s,'catalog')&&<AdminTransit go={go} publishedBuild={latestBuild} lang={lang}/>}
          {tab==='promos'&&<AdminPromos lang={lang} canApprove={role==='owner'} canManagePricing={role==='owner'} managePricing={can(s,'settings')} canReadCodes={can(s,'payments')}/>}
          {tab==='tickets'&&can(s,'tickets')&&<AdminDesk lang={lang} onOpenUser={uid=>{const u=d.users.find(x=>x.uid===uid)||{uid,email:'',name:''};openUser360(u.uid||uid)}}/>}
          {tab==='suggestions'&&(can(s,'catalog')||can(s,'services'))&&<AdminSuggestions lang={lang} canClearWatchers={can(s,'outbound')||can(s,'catalog')}/>}
          {tab==='community'&&canUseCommunityAdmin(s)&&<AdminCommunity onInspectUser={can(s,'users')&&(can(s,'tickets')||can(s,'outbound'))?openUser360:undefined} canReadAccounts={can(s,'tickets')||can(s,'outbound')} canEditMembers={can(s,'users')} canDmMembers={can(s,'outbound')} canManageSettings={can(s,'settings')} canGrantPro={role==='owner'} lang={lang}/>}
          {tab==='msgs'&&can(s,'outbound')&&<div className="space-y-3"><AdminAudience lang={lang} canReadTickets={can(s,'tickets')}/><NotifyTools setMsg={setMsg} lang={lang}/></div>}
          {tab==='deletions'&&top&&<AdminDeletionQueue setMsg={setMsg} lang={lang}/>}
          {tab==='users'&&<AdminUsers lang={lang} d={d} loading={staticLoading} reload={reloadUsers} openUser360={openUser360} exportCsv={exportCsv} isOwner={role==='owner'} pageInfo={pageInfo} onLoadMore={appendPage} paging={paging} pageTick={pageTick}/>}
          {tab==='ai'&&(can(s,'ai')||can(s,'settings'))&&<AdminAI lang={lang} users={d.users||[]} profiles={d.cProfs||[]} openUser360={openUser360} exportCsv={exportCsv} settingsReady={settingsReady} reloadSettings={()=>loadStatic(false,['settings'],true)} aiOn={aiOn} setAiOn={setAiOn} aiFreeLim={aiFreeLim} setAiFreeLim={setAiFreeLim} aiProLim={aiProLim} setAiProLim={setAiProLim} onSave={()=>saveAllSettings('المساعد الذكي')} aiDiag={aiDiag} aiLogs={d.ai} aiLogsState={d.sources?.ai ?? 'not_requested'} aiPage={pageInfo('ai')} onLoadMore={appendPage} paging={paging} runDiagnostic={async()=>{setAiDiag(at('جاري الفحص…'));const r=await adminApi('/api/ai',{action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'},30000);setAiDiag(r.ok&&r.answer?at('يعمل — {model}',{model:r.model||'Gemini'}):at('لا يعمل — {reason}{hint}',{reason:r.reason||r.error||at('سبب غير معروف'),hint:r.reason==='no_key'?at(' (أضف GEMINI_API_KEY في Vercel)'):''}))}}/>}
          {tab==='playAnalytics'&&role==='owner'&&<AdminPlayAnalytics lang={lang}/>}
          {tab==='referrals'&&<AdminReferrals lang={lang} d={d} openUser360={openUser360} pageInfo={pageInfo} onLoadMore={appendPage} paging={paging}/>}
          {tab==='releases'&&<AdminReleases d={d} setMsg={setMsg} lang={lang}/>}
          {tab==='prices'&&can(s,'services')&&<AdminPrices lang={lang}/>}
          {tab==='export'&&role==='owner'&&<AdminCustomerExport lang={lang}/>}
          {tab==='health'&&top&&<AdminHealth lang={lang}/>}

          {tab==='staff'&&top&&<AdminStaff actorRole={role} lang={lang}/>}

          {tab==='schools'&&<div className="space-y-3">
            <PageHeader title={at('دليل المدارس')}
              actions={<>{can(s,'services')&&<Button variant="primary" disabled={saving} onClick={()=>run(async()=>{
                // The sync writes production, so the screen shows what it would change before it changes it (Ahmed's
                // plan, section 6 item 4): the preview runs the same read and the same plan and stops before writing.
                const result=await adminApi('/api/sync-schools',{action:'preview'},60000)
                if(!result.ok||result.preview!==true)throw new Error((result.code?serverErrorText(lang,result.code):(result.error||at('تعذرت قراءة الفرق قبل المزامنة.'))))
                setSchoolPreview(result)
                return at('معاينة المزامنة: قبل {before} · بعد {after} · جديد {added} · اتغير {changed} · زي ما هو {unchanged}. مفيش حاجة اتكتبت لحد دلوقتي.',{before:result.before,after:result.after,added:result.added,changed:result.changed,unchanged:result.unchanged})
              })}>{at('معاينة الفرق قبل المزامنة')}</Button>}
              {can(s,'settings')&&<Button onClick={()=>{setSetSub('app');setOpenSet(old=>({...old,patcher:true}));go('set')}}>{at(at('فتح مستورد JSON'))}</Button>}</>}/>
            {schoolPreview&&<div data-testid="schools-sync-preview" className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-bold">{at('الفرق اللي المزامنة هتعمله — لسه مفيش أي كتابة:')}</p>
              <p>{at('قبل {before} · بعد {after} · جديد {added} · اتغير {changed} · زي ما هو {unchanged} · في القايمة ومش في المصدر {stale} (مش بيتشالوا).',{before:schoolPreview.before,after:schoolPreview.after,added:schoolPreview.added,changed:schoolPreview.changed,unchanged:schoolPreview.unchanged,stale:schoolPreview.staleNotDeleted})}</p>
              {schoolPreview.sampleAdded?.length>0&&<p>{at('أول الجديد:')} <bdi dir="auto">{schoolPreview.sampleAdded.join(' · ')}</bdi></p>}
              {schoolPreview.sampleChanged?.length>0&&<p>{at('أول المتغير:')} <bdi dir="auto">{schoolPreview.sampleChanged.join(' · ')}</bdi></p>}
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" disabled={saving} onClick={()=>run(async()=>{
                  const result=await adminApi('/api/sync-schools',{},60000)
                  if(!result.ok||!Number.isInteger(result.count))throw new Error((result.code?serverErrorText(lang,result.code):(result.error||at('فشلت مزامنة دليل المدارس.'))))
                  setSchoolPreview(null)
                  return at('تمت مزامنة {count} مدرسة من المصدر الخارجي. جديد {added} · اتشال {removed} · اتغير {changed}. {note}',{count:result.count,added:result.added||0,removed:result.removed||0,changed:result.changed||0,note:at(result.revertible?'نسخة القائمة اللي قبل المزامنة محفوظة في «تاريخ مزامنة دليل المدارس».':'القائمة كبيرة عن إن نسخة منها تتحفظ، فالمزامنة دي مش قابلة للاستعادة.')})
                })}>{at('اعتماد المزامنة')}</Button>
                <Button disabled={saving} onClick={()=>setSchoolPreview(null)}>{at('إلغاء المعاينة')}</Button>
              </div>
            </div>}
            <AdminSchools canEdit={can(s,'catalog')||can(s,'services')} lang={lang}/>
          </div>}
          {tab==='website'&&can(s,'settings')&&<div className="space-y-3">
            <PageHeader title={at('إعدادات الموقع')}
              actions={<><Button disabled={saving||staticLoading||!!settingsReview} onClick={()=>loadStatic(false,['settings'],true)}>{staticLoading?at('جاري القراءة…'):at('تحديث من السيرفر')}</Button><Button variant="primary" onClick={saveWebsiteSettings} disabled={saving||staticLoading||!settingsReady}>{saving?at('جاري الحفظ…'):at('حفظ إعدادات الموقع')}</Button></>}/>
            {!staticLoading&&!settingsReady&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{at('إعدادات الموقع ما اتحمّلتش.')} <Button size="sm" onClick={loadStatic}>{at(at('حاول تاني'))}</Button></p>}
            {settingsReady&&![landingTitle,landingSubtitle,landingNotice,landingBadge,landingCta,...Object.values(landingEnglish||{})].some(v=>String(v||'').trim())&&<p role="status" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{at(at('القراءة نجحت، بس مفيش نصوص للموقع متخزّنة. الموقع بيعرض نصه الافتراضي دلوقتي. تقدر تحفظ التوجلات والروابط عادي، والنصوص اختيارية.'))}</p>}
            <Segmented value={websiteSection} onChange={setWebsiteSection} options={ [['copy',at('النصوص')],['sections',at('الأقسام والأسئلة')],['links',at('الروابط')]] }/>
            {websiteSection==='copy'&&<Card title={at('النصوص بالعربي')}>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['landingTitle','العنوان الرئيسي',landingTitle,setLandingTitle],
                  ['landingSubtitle','الوصف الرئيسي',landingSubtitle,setLandingSubtitle],
                  ['landingNotice','شريط الإعلان',landingNotice,setLandingNotice],
                  ['landingBadge','شارة الإصدار',landingBadge,setLandingBadge],
                  ['landingCta','زر التحميل',landingCta,setLandingCta]
                ].map(([key,label,value,setValue])=>{
                  const arDefault = landingCopyDefault(key,'ar')
                  return <div key={key} className="grid gap-2 rounded-xl bg-paper p-3 dark:bg-night">
                  <label className="grid gap-1 text-xs font-bold">{at('{label} بالعربي',{label:at(label)})}<input className={inp} value={value} placeholder={settingsReady?arDefault:''} onChange={e=>setValue(e.target.value)} /></label>
                  <label className="grid gap-1 text-xs font-bold">{at('{label} بالإنجليزي',{label:at(label)})}<input dir="ltr" className={inp} value={landingEnglish[key]||''} placeholder={settingsReady?landingCopyDefault(key,'en'):''} onChange={e=>setLandingEnglish(old=>({...old,[key]:e.target.value}))} /></label>
                  {settingsReady&&!String(landingEnglish[key]||'').trim()&&<span className="text-xs font-normal text-slate-500 dark:text-slate-400">{at('الموروث بالإنجليزي:')} «<bdi dir="ltr">{landingCopyDefault(key,'en')||at('النص الافتراضي')}</bdi>»</span>}
                  {settingsReady&&!String(value||'').trim()&&<span className="text-xs font-normal text-slate-500 dark:text-slate-400" data-testid="inherited-copy">{arDefault?<>{at('الموروث:')} «<bdi>{arDefault}</bdi>» {at('— ده اللي الزائر بيشوفه دلوقتي.')}</>:at('مفيش نص مخزّن، والموقع مش بيعرض حاجة هنا.')}</span>}
                </div>})}
              </div>
            </Card>}
            {websiteSection==='sections'&&<Card title={at('الأقسام والأسئلة الشائعة')}>
              <fieldset className="mb-3" data-testid="landing-sections-toggle">
                <legend className="mb-1 text-xs font-bold">{at(at('اللي بيظهر للزوّار'))}</legend>
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{at('المعلّم بيظهر في صفحة الموقع، وغير المعلّم مخفي. دي مش تنقّل بين أقسام.')}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[[landingShowMockups,setLandingShowMockups,'معاينة الشاشات'],[landingShowFaq,setLandingShowFaq,'الأسئلة الشائعة'],[landingShowSupport,setLandingShowSupport,'قسم «ادعم رفيق» في الموقع']].map(([checked,setChecked,label])=>
                    <label key={label} className="flex min-h-11 items-center gap-2 text-sm accent-brand"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{at(label)}<span className="text-xs text-slate-500 dark:text-slate-400">{checked?at('ظاهر'):at('مخفي')}</span></label>)}
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" data-testid="support-toggle-page-stays">{at('المفتاح ده بيخفي لينك «ادعمنا» من تذييل الموقع بس. صفحة الدعم نفسها بتفضل شغالة على')} <bdi dir="ltr">/support/</bdi>{at('، واللينك المباشر عليها بيفضل يفتح.')}</p>
                {landingPricingState==='error'&&<div className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 dark:bg-night dark:text-slate-200" data-testid="support-toggle-unconfirmed"><p>{at('مش قادرين نتأكد إن طريقة دفع مفتوحة، فمش بنقدر نقول إن لينك الدعم بيظهر ولا لأ. المفتاح زي ما هو، والحفظ مش متأثر.')}</p><Button size="sm" className="mt-1.5" onClick={()=>setLandingPricingTry(n=>n+1)}>{at(at('اقرأ الاشتراكات تاني'))}</Button></div>}
                {landingPricingState==='ok'&&landingPricing&&landingPricing.instapayEnabled===false&&landingPricing.paypalEnabled===false&&<div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" data-testid="support-toggle-no-method"><p>{at('المفتاح ده بيخص لينك «ادعمنا» في تذييل الموقع. اللينك مش بيظهر دلوقتي لأن إنستاباي وباي بال مقفولين في «الاشتراكات والمدفوعات». افتح طريقة دفع واحدة على الأقل، واللينك هيظهر في التذييل حسب المفتاح.')}</p><Button size="sm" className="mt-1.5" onClick={()=>go('promos')}>{at(at('افتح الاشتراكات والمدفوعات'))}</Button></div>}
              </fieldset>
              <WebsiteFaqEditor lang={lang} value={customFaqs} onChange={setCustomFaqs} disabled={saving||staticLoading||!settingsReady||!!settingsReview}/>

            </Card>}
            {websiteSection==='links'&&<Card title={at('الروابط')}>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{at(at('كل الروابط لازم تبدأ بـ https:// · سيب أي خانة فاضية لو مش عايزها تظهر.'))}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[[fbUrl,setFbUrl,'فيسبوك','https://www.facebook.com/'],[igUrl,setIgUrl,'إنستجرام','https://www.instagram.com/'],[ttUrl,setTtUrl,'تيك توك','https://www.tiktok.com/@'],[ytUrl,setYtUrl,'يوتيوب','https://www.youtube.com/@'],[threadsUrl,setThreadsUrl,'ثريدز','https://www.threads.com/@'],[xUrl,setXUrl,'إكس','https://x.com/'],[shareUrl,setShareUrl,'رابط الدعوة',SHARE_SITE]].map(([value,setValue,label,placeholder])=>
                  <label key={label} className="grid gap-1 text-xs font-bold">{at(label)}<input className={inp} dir="ltr" inputMode="url" placeholder={placeholder} value={value} onChange={e=>setValue(e.target.value)} /></label>)}
                {(()=>{const raw=String(shareUrl||'').trim();if(!raw)return null;let host='';try{host=new URL(raw).hostname}catch{return null}const canonical=new URL(SHARE_SITE).hostname;if(!host||host===canonical)return null;return <p className="text-xs font-normal text-amber-800 dark:text-amber-200 sm:col-span-2" data-testid="share-host-warning">{at('رابط الدعوة على مضيف تاني ({host})، والمضيف الحالي للموقع {canonical}. مش هيمنع الحفظ، والروابط اللي اتشاركت قبل كده بتفضل شغالة، بس كل دعوة جديدة هتتولد على {host} طول ما القيمة دي متسجلة.',{host,canonical})}</p>})()}
                <label className="grid gap-1 text-xs font-bold">{at('رسالة الدعوة')} ({'{CODE}'})<textarea className={inp} rows={2} value={shareMsg} onChange={e=>setShareMsg(e.target.value)}/><span className="text-xs font-normal text-slate-500 dark:text-slate-400">{'{CODE}'} {at('هو كود دعوة المستخدم، وبيتستبدل بكوده لما يبعت الدعوة.')}</span></label>
              </div>
            </Card>}

          </div>}

          {tab==='social'&&can(s,'settings')&&<div className="space-y-4">
            <PageHeader title={at('بطاقات السوشيال ميديا')} subtitle={at('بتعمل صورة وتحمّلها، ومش إعداد من إعدادات الموقع.')} />
            <div className={card+' space-y-3'}>
              <div className="grid gap-2 sm:grid-cols-2">
                <input aria-label={at('عنوان البوست الرئيسي')} className={inp} value={socialPostTitle} onChange={e=>setSocialPostTitle(e.target.value)} placeholder={at('عنوان البوست الرئيسي')}/>
                <input aria-label={at('الشارة العلوية')} className={inp} value={socialPostTag} onChange={e=>setSocialPostTag(e.target.value)} placeholder={at('الشارة العلوية')}/>
                <textarea rows={2} className={inp+' sm:col-span-2'} value={socialPostBody} onChange={e=>setSocialPostBody(e.target.value)} placeholder={at('نص البوست التفصيلي...')}/>
              </div>
              {socialPreview.url&&<img data-testid="social-card-preview" src={socialPreview.url} alt={at('معاينة بطاقة البوست قبل التحميل')} className="mx-auto block w-full max-w-[240px] rounded-xl border border-line dark:border-night-line"/>}
              {socialPreview.error&&<p role="alert" className="text-xs text-rose-600">{socialPreview.error}</p>}
              <button type="button" onClick={async()=>{
                if(!socialPostTitle.trim()&&!socialPostBody.trim()){setMsg(at('اكتب عنوان أو نص للبوست الأول. البطاقة الفاضية مش هتتولّد.'));return}
                try{
                  const blob=await generateSocialPostCardPng({tag:socialPostTag,title:socialPostTitle,body:socialPostBody})
                  await shareOrDownloadPngBlob(blob,`rafeeq-social-${today()}.png`,socialPostTitle||'بوست رفيق')
                  setMsg(at('البطاقة اتولّدت وطلبنا تحميلها أو مشاركتها، مربعة بمقاس 1080 في 1080.'))
                }catch{setMsg(at('تعذر توليد البطاقة أو تحميلها. ما اتحمّلش أي ملف. جرّب تاني.'))}
              }} className={btn+' bg-nile text-white dark:bg-brand'}>{at(at('تحميل بطاقة البوست'))}</button>
            </div>
          </div>}

          {tab==='audio'&&can(s,'settings')&&<>
            {!staticLoading&&!settingsReady&&<p role="alert" className="mb-3 text-sm font-bold text-rose-700 dark:text-rose-300">{at('إعدادات الأذان والنغمات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية. الخانات مقفولة.')} <Button size="sm" onClick={()=>loadStatic(false,['settings'],true)}>{at('إعادة القراءة')}</Button></p>}
            {staticLoading&&!settingsReady&&<p role="status" className="mb-3 text-sm">{at(at('جاري قراءة الإعدادات من الخادم. الخانات مقفولة لحد ما توصل.'))}</p>}
            <fieldset disabled={!settingsReady} className="min-w-0"><AdminAudio lang={lang} smartTemplates={smartTemplates} setSmartTemplates={setSmartTemplates} advEnabled={advEnabled} setAdvEnabled={setAdvEnabled} advMax={advMax} setAdvMax={setAdvMax} advQuietOn={advQuietOn} setAdvQuietOn={setAdvQuietOn} advQuietFrom={advQuietFrom} setAdvQuietFrom={setAdvQuietFrom} advQuietTo={advQuietTo} setAdvQuietTo={setAdvQuietTo} advCats={advCats} setAdvCats={setAdvCats} defaultPrayerStyle={defaultPrayerStyle} setDefaultPrayerStyle={setDefaultPrayerStyle} defaultAppTone={defaultAppTone} setDefaultAppTone={setDefaultAppTone} prayerAudioOverrides={prayerAudioOverrides} setPrayerAudioOverrides={setPrayerAudioOverrides} disabledTones={disabledTones} setDisabledTones={setDisabledTones} radioOverride={radioOverride} setRadioOverride={setRadioOverride} customAdhkar={customAdhkar} setCustomAdhkar={setCustomAdhkar} newDhikrCat={newDhikrCat} setNewDhikrCat={setNewDhikrCat} newDhikrText={newDhikrText} setNewDhikrText={setNewDhikrText} newDhikrRef={newDhikrRef} setNewDhikrRef={setNewDhikrRef} newDhikrCount={newDhikrCount} setNewDhikrCount={setNewDhikrCount} newTplTitle={newTplTitle} setNewTplTitle={setNewTplTitle} newTplCat={newTplCat} setNewTplCat={setNewTplCat} newTplHour={newTplHour} setNewTplHour={setNewTplHour} newTplMin={newTplMin} setNewTplMin={setNewTplMin} newTplWeekday={newTplWeekday} setNewTplWeekday={setNewTplWeekday} newTplTab={newTplTab} setNewTplTab={setNewTplTab} newTplBody={newTplBody} setNewTplBody={setNewTplBody} updNoticeOn={updNoticeOn} setUpdNoticeOn={setUpdNoticeOn} updText={updText} setUpdText={setUpdText} saveAllSettings={saveAllSettings} inp={inp} btn={btn} card={card} settingsState={d.sources?.settings}/></fieldset>
          </>}

          {tab==='family'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              {can(s,'settings')&&<VaultAlertSettings lang={lang}/>}
              
            </div>
          </div>}

          {tab==='rewards'&&role==='owner'&&<AdminRewards lang={lang}/>}
          {tab==='data'&&<><Suspense fallback={null}><AdminCoverage lang={lang}/></Suspense><AdminCatalogImport services={can(s,'services')} settings={can(s,'settings')} lang={lang}/></> }
          {tab==='products'&&<AdminProducts lang={lang} canSetCriteria={can(s,'settings')} canClearWatchers={can(s,'outbound')||can(s,'catalog')}/>}
          {tab==='cards'&&<AdminCardsStudio lang={lang}/>}
          {tab==='prayerCard'&&can(s,'settings')&&<AdminPrayerCard lang={lang}/>}
          {tab==='profileAssets'&&<AdminProfileAssets lang={lang}/>}
          {tab==='siteContent'&&<AdminSiteContent lang={lang}/>}
          {tab==='appContent'&&can(s,'settings')&&<AdminAppContent lang={lang}/>}
          {tab==='brands'&&can(s,'settings')&&<AdminBrandReference lang={lang}/>}
          {tab==='cairoBusFares'&&can(s,'settings')&&<AdminCairoBusFares lang={lang}/>}
          {tab==='live'&&<AdminLiveSettings key="liveControl" kind="liveControl" lang={lang} disabledTabs={disabledTabs}/>}
          {tab==='packs'&&(can(s,'settings')||can(s,'catalog'))&&<AdminPacks publishedBuild={latestBuild} lang={lang}/>}
          {tab==='entitlements'&&<AdminLiveSettings key="entitlements" kind="entitlements" lang={lang}/>}
          {tab==='hijri'&&can(s,'settings')&&<AdminHijri lang={lang}/>}
          {tab==='guide'&&<AdminGuide lang={lang}/>}
          {tab==='notifs'&&can(s,'settings')&&<AdminNotifications lang={lang}/>}
          {tab==='set'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button type="button" onClick={()=>setTab('guide')} className="min-h-11 sm:min-h-9 shrink-0 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-brand dark:border-night-line dark:text-mint">{at(at('دليل الاستخدام'))}</button>
                </div>
                <div className="rf-admin-subtabs flex flex-wrap gap-1.5">
                  {[['app','التطبيق والتحديثات'],['ui','المظهر والأقسام'],['content','الذكاء والأدوات'],['community','المجتمع والهاشتاجات']].map(([sk,sl])=>(
                    <button key={sk} type="button" onClick={()=>setSetSub(sk)} className={'min-h-11 sm:min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold '+(setSub===sk?'bg-brand/15 text-brand ring-1 ring-brand/40 dark:text-mint':'bg-slate-100 text-slate-700 dark:bg-night dark:text-slate-200')}>{at(sl)}</button>
                  ))}
                </div>
              </div>
              {!staticLoading&&!settingsReady&&<p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">{at(at('الإعدادات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية. الخانات مقفولة لحد ما القراءة تنجح. اضغط «إعادة قراءة الإعدادات من الخادم».'))}</p>}
              {staticLoading&&!settingsReady&&<p role="status" className="text-sm">{at(at('جاري قراءة الإعدادات من الخادم. الخانات مقفولة لحد ما توصل.'))}</p>}
              <fieldset disabled={!settingsReady} className="min-w-0 space-y-3">
              {setSub==='app'&&<div className="space-y-3">
              <div><label className="mb-1 block text-xs font-bold">{at(at('رابط تحميل الـ APK المباشر (GitHub Releases)'))}</label><input aria-label={at(at('رابط تحميل الـ APK المباشر (GitHub Releases)'))} className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://github.com/.../releases/download/..."/></div>
              <div><label className="mb-1 block text-xs font-bold">{at(at('رابط Google Play (عند النشر يتحول زر الموقع تلقائياً)'))}</label><input aria-label={at(at('رابط Google Play (عند النشر يتحول زر الموقع تلقائياً)'))} className={inp} dir="ltr" value={playUrl} onChange={e=>setPlayUrl(e.target.value)} placeholder={PLAY_LISTING_URL}/></div>
              <div><label className="mb-1 block text-xs font-bold">{at(at('رسالة تنبيه عامة أعلى التطبيق (اختياري)'))}</label><input aria-label={at(at('رسالة تنبيه عامة أعلى التطبيق (اختياري)'))} className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder={at('اتركه فارغاً لإخفاء التنبيه')}/></div>
              <p className="text-xs font-bold text-brand">{at('بناء اللوحة اللي بتقرا منها:')} v{APP_VERSION} (Build {APP_BUILD})</p>
              <p className="text-xs">{publishedRelease?<>{at('آخر بناء منشور (من release API):')} <bdi dir="ltr">{publishedRelease.version?`v${publishedRelease.version}`:at('رقم الإصدار لسه ما اتقرأش')} · Build {publishedRelease.build}</bdi>{latestBuild!==''&&Number(latestBuild)!==publishedRelease.build&&<>{at('· المخزّن')} <bdi dir="ltr">{latestBuild}</bdi> {at('متأخر عنه')}</>}</>:at(publishedReleaseState==='error'?'آخر بناء منشور: تعذّرت قراءته دلوقتي، فالرقم المخزّن هو اللي بيتحسب':'آخر بناء منشور: لسه ما اتقرأش')}</p>{/* src/utils/releases.js decides the update UI: remote.build comes from the release manifest the app reads, and
                cfg.latestBuild is only the fallback for when that read fails. So the number below is not the gate, but it
                must not fall behind the published build either: with the manifest unread, every install between the two
                would be told it is current. The button targets the published build, never the newest test build - nobody
                can install a test build from the published APK link. */}
              {publishedRelease&&latestBuild!==''&&Number(latestBuild)<Number(publishedRelease.build)&&<div data-testid="ota-fallback-behind" className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"><p className="font-bold">{at('المخزّن {stored} أقدم من آخر بناء منشور {published}.',{stored:latestBuild,published:publishedRelease.build})}</p><p className="mt-1">{at('البوّابة اللي التطبيق بيقارن بيها هي بناء المنشور من release API. الرقم المخزّن بديل بيتستخدم لو قراءة المنشور فشلت — ولو فضل أقدم، المستخدمين بين الاتنين مش هيتعرض عليهم التحديث في الحالة دي.')}</p><Button size="sm" className="mt-2" onClick={()=>setLatestBuild(String(publishedRelease.build))}>{at('حدّث المخزّن لبناة المنشور')} ({publishedRelease.build})</Button></div>}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><Field label={at('أحدث رقم بناء OTA المنشور')} hint={at('بديل بيتقارن بيه التطبيق لو قراءة المنشور فشلت. بيتغير لما تحفظ الإعدادات.')}><input className={inp} dir="ltr" type="number" value={latestBuild} onChange={e=>setLatestBuild(e.target.value)} placeholder={at('مثال: 175')}/></Field></div>
              {/* The six fields /api/account?action=app_update serves, editable here instead of by a script with a
                  service-account key (23 Dec 2026). Save is blocked while any of them is wrong: a floor above the
                  served build, a digest that is not a digest, or a link to another version's file. */}
              <div data-testid="release-fields" className="space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
                <h4 className="text-sm font-bold">{at('حقول الإصدار اللي التطبيق بيقراها')}</h4>
                <p className="text-xs">{at('دي الستة حقول اللي /api/account?action=app_update بيرجّعها. الحفظ بيتم مع «حفظ الإعدادات» ومسجّل في سجل الإدارة زي أي إعداد تاني.')}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Field label={at('أحدث نسخة منشورة')} hint={at('ثلاثة أرقام، زي 2.12.0.')}><input className={inp} dir="ltr" value={latestVersion} onChange={e=>setLatestVersion(e.target.value)} placeholder="2.12.0"/></Field>
                  <Field label={at('بصمة ملف الـAPK (SHA-256)')} hint={at('64 حرفاً سداسياً من مانيفست الإصدار المنشور.')}><input className={inp} dir="ltr" value={apkSha256} onChange={e=>setApkSha256(e.target.value)} placeholder={at('64 حرفاً')}/></Field>
                  <Field label={at('وضع التحديث')} hint={at('optional: يقدر يأجّل. mandatory: الشاشة مش بتتقفل. silent: من غير إزعاج.')}><select className={inp} value={updateMode} onChange={e=>setUpdateMode(e.target.value)}><option value="optional">{at('اختياري')}</option><option value="mandatory">{at('إجباري')}</option><option value="silent">{at('صامت')}</option></select></Field>
                  <Field label={at('أقل بناء مسموح (الأرضية)')} hint={at('أقل بناء يقدر يشتغل. سيبها 0 لحد ما نسخة بلاي توصل نفس الإصدار.')}><input className={inp} dir="ltr" type="number" value={minSupportedBuild} onChange={e=>setMinSupportedBuild(e.target.value)} placeholder="0"/></Field>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={()=>compareWithChannel(true)}>{at('املأ من القناة المنشورة')}</Button>
                  <Button size="sm" onClick={()=>compareWithChannel(false)}>{at('طابق مع القناة المنشورة')}</Button>
                </div>
                {releaseCheck&&<p role="status" className="text-xs leading-6">{releaseCheck}</p>}
                {releaseFieldsProblem()&&<p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-2 text-xs leading-6 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">{releaseFieldsProblem()}</p>}
              </div>
              <div className="space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
                <h4 className="text-sm font-bold">{at(at('مصادر تعريفات المرافق'))}</h4>
                <p className="text-xs">{at(at('سجّل رابط التعريفة المطابقة للأرقام في الحاسبة وتاريخ مراجعتها. لو المصدر مفقود، الحاسبة هتعرض إن الأرقام محتاجة مراجعة.'))}</p>
                {[['elec','الكهرباء'],['water','المياه'],['gas','الغاز']].map(([id,title])=><fieldset key={id} className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <legend className="text-xs font-semibold">{at(title)}</legend>
                  <label className="text-xs">{at(at('رابط المصدر'))}<input type="url" dir="ltr" className={inp} value={tariffsSources[id]?.url||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],url:event.target.value}}))}/></label>
                  <label className="text-xs">{at(at('تاريخ المراجعة'))}<DateInput lang={lang}  className={inp} value={tariffsSources[id]?.verifiedAt||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],verifiedAt:event.target.value}}))}/></label>
                </fieldset>)}
              </div>

              </div>}
              {setSub==='ui'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('تخصيص أسماء الأقسام والغرف (تعديل مباشر)'))}</p>
                  <button type="button" onClick={()=>{if(!Object.keys(labelsCfg).length){return}setConfirmDlg({title:at('استعادة أسماء الأقسام الافتراضية؟'),message:at('الأسماء المعدّلة في المسودة دي هتضيع وترجع الافتراضية. مفيش حاجة اتحفظت على الخادم لحد ما تدوس حفظ الإعدادات.'),onConfirm:()=>setLabelsCfg({})})}} className="text-xs font-bold text-rose-600 underline min-h-11">{at(at('استعادة الافتراضي'))}</button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[['services','قسم المصالح (افتراضي: خلّص ورقك)'],['transit','قسم المواصلات (افتراضي: أروح إزاي؟)'],['worship','قسم العبادات (افتراضي: صلاتك ومصحفك)'],['community','اسم المجتمع (افتراضي: المجتمع)'],['bills','قسم الفواتير (افتراضي: فواتيرك بكام؟)'],['vault','قسم الخزنة (افتراضي: خزنة أوراقك)'],['schools','قسم المدارس (افتراضي: مدارس ولادك)'],['abroad','قسم الخارج (افتراضي: السفر والعملات)'],['room_services','غرفة مجتمع المصالح'],['room_transit','غرفة مجتمع المواصلات']].map(([k,ph])=>(
                    <input key={k} aria-label={at(ph)} className={inp} value={labelsCfg[k]||''} onChange={e=>setLabelsCfg(p=>({...p,[k]:e.target.value}))} placeholder={at(ph)}/>
                  ))}
                </div>
              </div>


              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('إدارة هاشتاجات المجتمع (الفلاتر)'))}</p>
                  <button type="button" onClick={()=>setConfirmDlg({title:at('استعادة هاشتاجات المجتمع الافتراضية؟'),message:at('قائمة الهاشتاجات المعدّلة في المسودة دي هتضيع وترجع الافتراضية. مفيش حاجة اتحفظت على الخادم لحد ما تدوس حفظ الإعدادات.'),onConfirm:()=>setCommunityTags(POST_TAGS)})} className="text-xs font-bold text-rose-600 underline min-h-11">{at(at('استعادة الافتراضي'))}</button>
                </div>
                <div className="space-y-1.5">
                  {communityTags.map((tg,idx)=>(
                    <div key={tg.id+idx} className="flex items-center gap-2">
                      <input aria-label={at('اسم الهاشتاج')} className={inp} value={tg.label} onChange={e=>setCommunityTags(prev=>prev.map((x,i)=>i===idx?{...x,label:e.target.value}:x))} placeholder={at('اسم الهاشتاج')}/>
                      <button type="button" onClick={()=>setConfirmDlg({title:at('حذف الهاشتاج من المسودة؟'),message:at('«{label}» هيتشال من قائمة الهاشتاجات في المسودة دي. مفيش حاجة اتحفظت على الخادم لحد ما تدوس حفظ الإعدادات.',{label:tg.label||at('من غير اسم')}),onConfirm:()=>setCommunityTags(prev=>prev.filter((_,i)=>i!==idx))})} className="shrink-0 rounded-xl bg-rose-100 px-2.5 py-2 text-xs font-bold text-rose-700 min-h-11">{at(at('حذف'))}</button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input aria-label={at('هاشتاج جديد (مثال: نصيحة، تجربة، استفسار...)')} className={inp} value={newTagLabel} onChange={e=>setNewTagLabel(e.target.value)} placeholder={at('هاشتاج جديد (مثال: نصيحة، تجربة، استفسار...)')}/>
                  <button type="button" onClick={()=>{const lbl=newTagLabel.trim();if(!lbl){setMsg(at('اكتب اسم الهاشتاج الأول، مفيش هاشتاج اتضاف.'));return}const id='tag_'+Date.now().toString(36);setCommunityTags(prev=>[...prev,{id,label:lbl,color:'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'}]);setNewTagLabel('')}} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white min-h-11">{at(at('+ إضافة'))}</button>
                </div>
              </div>

              </div>}
              {setSub==='content'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('نافذة التقييم والدعم الدورية (Feedback Popup)'))}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold accent-brand"><input type="checkbox" checked={fbOn} onChange={e=>setFbOn(e.target.checked)}/> {at('تفعيل النافذة الدورية للمستخدمين')}</label>
                  <select aria-label={at('مدة ظهور نافذة التقييم والدعم')} className={inp+' w-auto'} value={fbDays} onChange={e=>setFbDays(e.target.value)}>
                    <option value="1">{at(at('كل يوم (1 يوم)'))}</option>
                    <option value="2">{at(at('كل يومين (2 يوم)'))}</option>
                    <option value="3">{at(at('كل 3 أيام (افتراضي)'))}</option>
                    <option value="7">{at(at('مرة أسبوعياً (7 أيام)'))}</option>
                  </select>
                </div>
                <p className="text-xs leading-6">{at(at('المدة بين مرات التذكير على نفس الجهاز. «فكرني بعدين» والإغلاق بيأجلوا النافذة للمدة المختارة، من غير إيقاف دائم. الضغط على التقييم مش دليل إن المستخدم كمّله.'))}</p>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('إدارة السمات والألوان (مجاني vs Pro)'))}</p>
                <div className="flex flex-wrap gap-1.5">
                  {APP_THEMES.map(th=>{
                    const isP=proThemes.includes(th.id)
                    return <button type="button" key={th.id} onClick={()=>setProThemes(prev=>isP?prev.filter(x=>x!==th.id):[...prev,th.id])} className={'min-h-11 sm:min-h-9 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold border '+(isP?'border-nile bg-nile text-white':'border-softgray bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-200')}>
                      <span className="h-3 w-3 rounded-full" style={{background:th.preview}}/>{at(th.label)}: {isP?'PRO ★':at('مجاني')}
                    </button>
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('نصوص الترحيب وإخفاء/إظهار الأقسام'))}</p>
                <input aria-label={at('سؤال الترحيب في الرئيسية (افتراضي: إيه اللي محتاج تخلصه النهارده؟)')} className={inp} value={welcomeTitle} onChange={e=>setWelcomeTitle(e.target.value)} placeholder={at('سؤال الترحيب في الرئيسية (افتراضي: إيه اللي محتاج تخلصه النهارده؟)')}/>
                <div className="flex flex-wrap gap-1.5">
                  {[['services','المصالح'],['transit','المواصلات'],['worship','صلاتك'],['bills','الفواتير'],['vault','الخزنة'],['schools','المدارس'],['abroad','السفر'],['community','المجتمع'],['goals','الأهداف'],['emergency','الطوارئ']].map(([tid,tlbl])=>{
                    const hidden=disabledTabs.includes(tid)
                    return <button type="button" key={tid} onClick={()=>setDisabledTabs(prev=>hidden?prev.filter(x=>x!==tid):[...prev,tid])} className={'min-h-11 sm:min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold '+(hidden?'bg-rose-100 text-rose-700 line-through dark:bg-rose-950/40 dark:text-rose-300':'bg-white text-nile dark:bg-night-2 dark:text-slate-200')}>{hidden?at('مخفي: '):at('ظاهر: ')}{at(tlbl)}</button>
                  })}
                </div>
                <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-softgray/60 dark:border-night-line/60">
                  <div><label className="block text-xs font-bold text-slate-500 mb-1">{at(at('أقل عدد حروف لليوزرنيم (3–10):'))}</label><input aria-label={at(at('أقل عدد حروف لليوزرنيم (3–10):'))} type="number" min="3" max="10" className={inp} value={minUnameLen} onChange={e=>setMinUnameLen(e.target.value)}/></div>
                  {can(s,'settings')&&<label className="grid gap-1 text-xs font-bold">{at(at('تنبيهات انتهاء مستندات الخزنة بالأيام'))}<input className={inp} dir="ltr" value={vaultDays} onChange={e=>setVaultDays(e.target.value)} placeholder="30,15,1,0"/>{(()=>{const days=String(vaultDays||'').split(',').map(x=>Number(x.trim())).filter(n=>Number.isFinite(n)&&n>=0);const eff=[...new Set(days.length?days:[30,15,1,0])].sort((a,b)=>b-a);const when=eff.map(d=>d===0?at('يوم الانتهاء'):at('قبل {d} يوم',{d}));return <span className="text-xs font-normal leading-6 text-slate-500 dark:text-slate-400">{days.length?'':at('الحقل فاضي، والقيمة الفعالة ')}<bdi dir="ltr">{eff.join(', ')}</bdi> {at('يوم:')} {when.join(lang==='en'?', ':'، ')}.</span>})()}</label>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('المساعد الذكي (Gemini Free Tier + أوفلاين)'))}</p>
                    </div>
                    <button type="button" onClick={()=>setAiOn(v=>!v)} className={'min-h-11 sm:min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold '+(aiOn?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{aiOn?at('مفعل ✓'):at('معطل')}</button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><label className="block text-xs font-bold text-slate-500 mb-1">{at(at('حد المجاني يومياً:'))}</label><input aria-label={at(at('حد المجاني يومياً:'))} type="number" min="1" max="50" className={inp} value={aiFreeLim} onChange={e=>setAiFreeLim(e.target.value)}/></div>
                    <div><label className="block text-xs font-bold text-slate-500 mb-1">{at(at('حد Pro يومياً:'))}</label><input aria-label={at(at('حد Pro يومياً:'))} type="number" min="1" max="200" className={inp} value={aiProLim} onChange={e=>setAiProLim(e.target.value)}/></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_generate_tips'})});const j=await r.json();if(!r.ok)throw new Error(j.error||at('تعذر التوليد'));return at('تم توليد {count} نصائح ذكية وحفظها للمراجعة.',{count:j.count})})} className={btn+' bg-nile text-white'}>{at(at('توليد 5 نصائح ذكية لبنك الإشعارات'))}</button>
                    <button type="button" onClick={async()=>{setAiDiag(at('جاري فحص اتصال Gemini...'));try{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'})});const j=await r.json().catch(()=>({}));if(r.ok&&j?.answer)setAiDiag(at('✅ Gemini شغال ({model})',{model:j.model||''}));else setAiDiag(at('❌ تعذر الاتصال بـ Gemini: {reason}',{reason:(j?.reason||j?.error||r.status)+(j?.reason==='no_key'?at(' (أضف GEMINI_API_KEY في إعدادات Vercel ثم أعد النشر)'):'' )}))}catch(e){setAiDiag(at('❌ خطأ شبكة: {error}',{error:failureText(e, lang)}))}}} className={btn+' bg-brand/10 text-brand'}>{at(at('فحص اتصال Gemini AI 🔍'))}</button>
                  </div>
                  {aiDiag&&<p className="text-xs font-bold text-nile dark:text-mint">{aiDiag}</p>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-nile dark:text-mint">{at('أفاتارات مخصصة من الداشبورد ({n} في الجلسة دي)',{n:customAvatars.length})}</p>
                    <label className="cursor-pointer rounded-xl bg-brand px-2.5 py-1 text-xs font-bold text-white">{at('+ إضافة صورة أفاتار')}
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e=>addCustomAvatar(e,true)}/>
                    </label>
                  </div>
                  {!customAvatars.length&&<p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{at(at('مفيش أفاتار في الجلسة دي. القائمة المنشورة على الخادم مش بتتحمّل في الشاشة دي، فالفاضي هنا مش معناه إن مفيش أفاتار منشور.'))}</p>}
                  {!!customAvatars.length&&<div className="flex flex-wrap gap-2">{customAvatars.map(ca=><div key={ca.id} className="flex items-center gap-1 rounded-xl bg-white p-1.5 border border-softgray dark:bg-night-2 dark:border-night-line">
                    <AvatarSvg avatarId={ca.url} size="sm"/>
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.map(x=>x.id===ca.id?{...x,public:!x.public}:x))} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-1.5 py-0.5 text-xs font-bold dark:bg-night">{ca.public?at('ظاهر في الاختيارات'):at('مخفي من الاختيارات')}</button>
                    <button type="button" aria-label={at('حذف الأفاتار من القائمة')} title={at('حذف الأفاتار من القائمة')} onClick={()=>setConfirmDlg({title:at('حذف الأفاتار من القائمة؟'),message:at('الأفاتار هيتشال من قائمة المسودة دي. مفيش حاجة اتحفظت على الخادم لحد ما تدوس حفظ الإعدادات.'),onConfirm:()=>setCustomAvatars(prev=>prev.filter(x=>x.id!==ca.id))})} className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 text-rose-500 text-xs font-bold px-1">✕</button>
                  </div>)}</div>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('الخط الرابع لمترو الأنفاق (الهرم — الفسطاط)'))}</p>
                    <p className="text-xs text-slate-500">{at(at('افتراضياً معطل لأنه تحت الإنشاء؛ فعّله فور التشغيل الرسمي ليظهر للجميع تلقائياً.'))}</p>
                  </div>
                  <button type="button" onClick={()=>setMetroLine4On(v=>!v)} className={'min-h-11 sm:min-h-9 shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold '+(metroLine4On?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{metroLine4On?at('مفعل ✓'):at('معطل (تحت الإنشاء)')}</button>
                </div>
              </div>

              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at(at('🏆 قواعد النقط في المجتمع (بدون خصم ديسلايك)'))}</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {POINTS_KEYS.map(([k,lb])=>(
                    <label key={k} className="space-y-0.5"><span className="text-xs font-bold">{at(lb)}</span>{ptsCfg[k]===undefined
                      ? <span className="block rounded-xl border border-dashed border-slate-400 px-2 py-1.5 text-xs font-semibold text-slate-500 dark:border-night-line">{at(at('مش مسجّل في الإعدادات المحفوظة، ومش هيتكتب'))}</span>
                      : <input type="number" min="0" className={inp} value={ptsCfg[k]} onChange={e=>setPtsCfg(p=>({...p,[k]:e.target.value}))}/>}</label>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-nile dark:text-mint">{at(at('🤖 مراقبة اسأل رفيق (AI)'))}</span>
                  <span className="text-xs font-bold text-slate-500">{aiStats.total==null&&aiStats.ok==null&&aiStats.fallback==null?at('إحصاءات المساعد ما اتقرأتش لسه.'):at('طلبات: {total} · نجاح: {ok} · محلي: {fallback} · متوسط: {avg}',{total:aiStats.total??at('مش مقروء'),ok:aiStats.ok??at('مش مقروء'),fallback:aiStats.fallback??at('مش مقروء'),avg:aiStats.avgMs==null?at('مفيش قياس صالح'):aiStats.avgMs+'ms'})}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-bold accent-brand"><input type="checkbox" checked={playOn} onChange={e=>setPlayOn(e.target.checked)}/>{at('تفعيل زر تقييم Google Play')}</label>
                  <label className="flex items-center gap-1.5 font-bold accent-brand"><input type="checkbox" checked={widgetsOn} onChange={e=>setWidgetsOn(e.target.checked)}/>{at('تفعيل ويدجت الشاشة الرئيسية')}</label>
                  <select className="min-h-11 rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold sm:min-h-9 dark:border-night-line dark:bg-night-2" value={uiScale} onChange={e=>setUiScale(e.target.value)}>
                    <option value="compact">{at(at('حجم خط مدمج'))}</option>
                    <option value="normal">{at(at('حجم خط عادي'))}</option>
                    <option value="large">{at(at('حجم خط مريح'))}</option>
                  </select>
                  <select className="min-h-11 rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold sm:min-h-9 dark:border-night-line dark:bg-night-2" value={badgeSize} onChange={e=>setBadgeSize(e.target.value)}>
                    <option value="tiny">{at(at('بادجات صغيرة جداً (افتراضي)'))}</option>
                    <option value="small">{at(at('بادجات صغيرة'))}</option>
                    <option value="normal">{at(at('بادجات عادية'))}</option>
                  </select>
                </div>
              </div>

              </div>}
              </fieldset>
              <Button disabled={saving||staticLoading||!!settingsReview} onClick={()=>loadStatic(false,['settings'])}>{at(at('إعادة قراءة الإعدادات من الخادم'))}</Button>
              <button disabled={saving||staticLoading||!settingsReady||!!settingsReview||!!releaseFieldsProblem()} className={btn+' bg-brand text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400'} onClick={()=>saveAllSettings('الإعدادات العامة')}>{lang==='en'?'Save Settings':'حفظ الإعدادات'}</button>
            </div>

            <div className={card+' space-y-2.5'}>
              <p className="font-bold text-sm">{at(at('استيراد JSON وCSV وتحديث البيانات'))}</p>
              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{at(at('المستورد الموحد وتحديث JSON موجودين في مسار مراجعة الدليل: ملف أو لصق JSON، اختيار النوع، مراجعة الحقول والمصدر والفرق، ثم نشر الصفوف المختارة بس مع سجل وتعارض آمن. مفيش نشر فوري من غير مراجعة أو إضافة تواريخ تحقق تلقائية.'))}</p>
              <Button disabled={!can(s,'catalog')} onClick={()=>go('data')}>{at(at('فتح استيراد ومراجعة الدليل'))}</Button>
              {!can(s,'catalog')&&<p className="text-xs">{at(at('يحتاج صلاحية الدليل. تعديل الخدمات متاح حسب صلاحية الخدمات في قسمها.'))}</p>}
            </div>
          </div>}
          </>):(<ReadGate label={(NAV.find(([key])=>key===tab)||[])[1]} onOpen={()=>openTab(tab)} lang={lang}/>)}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  </div>
              }

