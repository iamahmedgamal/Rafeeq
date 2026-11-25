import {adminSourcesForTab,selectAdminReaders} from './admin/readBudget'
import {captureSubscriptionAction,subscriptionActionReview} from './admin/userSubscriptionReview'
import {captureDirectMessage,directMessageReview,writeDirectMessage,deliverDirectMessage} from './admin/userDirectMessage'
import {profilePatch} from './admin/userProfilePatch'
import {USER_POST_PAGE,userPostPage,mergeUserPosts} from './admin/userPostPages'
const AdminStaff=lazy(()=>import('./admin/AdminStaff'))
import {changedSettings,settingsFieldSnapshot,commitSettingsPatch} from './admin/settingsPatch'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import RoleSourceError from './components/ui/RoleSourceError'
import { allowAdminNavigation, adminHistoryIndex, adminHistoryRollback } from './admin/draftNavigation'
import { summarizeAiUsage } from './admin/metricDefinitions'
import { recentPresenceCount } from './admin/analytics'
import { customTagText, customTagPatch } from './admin/userProfileEditor'
import { validAvatarImage } from './utils/cosmetics'
import { Button, Card, DataTable, PageHeader, Segmented } from './admin/ui'
import { LANDING_COPY_KEYS } from './site/settings'
import { dashboardReport, publicPaymentRow, publicTicketRow, publicUserRow } from './admin/reportExport'
import { isValidHttpsUrl } from './utils/dataValidation'
import { isReceiptImage } from './utils/receiptImage'
import { csvCell } from './utils/csvCell'
import { catalogSearchKey } from './utils/catalogBrowse'
import { canUseCommunityAdmin } from './utils/communityAdminAccess'
import { normalizeCommunityTags } from './utils/communityTags'
import AdminNavigation from './admin/AdminNavigation'
import { summarizePayments } from './admin/paymentMetrics'
import { pendingAdminSources, readAdminSource, sourceHasData } from './admin/sourceStatus'
import { useModal } from './utils/useModal'
import { generateSocialPostCardPng, shareOrDownloadPngBlob } from './utils/familyCard'
import { apiUrl } from './utils/apiBase'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteDoc,doc,documentId,getCountFromServer,getDoc,getDocFromServer,getDocs,getDocsFromServer,limit,onSnapshot,orderBy,query,runTransaction,serverTimestamp,setDoc,startAfter,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'
import {invalidateRefCache} from './utils/refCache'
import {APP_VERSION,APP_BUILD} from './utils/updater'
const AdminProfileAssets=lazy(()=>import('./admin/AdminProfileAssets'))
const AdminCardsStudio=lazy(()=>import('./admin/AdminCardsStudio'))
const AdminProducts=lazy(()=>import('./admin/AdminProducts'))
const AdminRewards=lazy(()=>import('./admin/AdminRewards'))
const AdminCatalogImport=lazy(()=>import('./admin/AdminCatalogImport'))
const AdminCoverage=lazy(()=>import('./admin/AdminCoverage'))
const AdminLiveSettings=lazy(()=>import('./admin/AdminLiveSettings'))
const AdminSiteContent=lazy(()=>import('./admin/AdminSiteContent'))
const AdminAppContent=lazy(()=>import('./admin/AdminAppContent'))
const AdminDesk=lazy(()=>import('./AdminDesk'))
const AdminAudience=lazy(()=>import('./AdminAudience'))
const AdminCustomerExport=lazy(()=>import('./admin/AdminCustomerExport'))
const AdminServices=lazy(()=>import('./admin/AdminServices'))
const VaultAlertSettings=lazy(()=>import('./admin/VaultAlertSettings.jsx'))
const AdminFamilyGuides=lazy(()=>import('./admin/AdminFamilyGuides'))
const AdminSchools=lazy(()=>import('./admin/AdminSchools'))
const AdminPrices=lazy(()=>import('./AdminPrices'))
const AdminHealth=lazy(()=>import('./AdminHealth'))
const AdminPromos=lazy(()=>import('./AdminPromos'))
const AdminRadar=lazy(()=>import('./AdminRadar'))
const AdminTransit=lazy(()=>import('./AdminTransit'))
const AdminCharts=lazy(()=>import('./AdminCharts'))
const AdminCommunity=lazy(()=>import('./AdminCommunity'))
const AdminAutomation=lazy(()=>import('./AdminAutomation'))
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import {audit} from './audit'
import {sanitizeAdvicePolicy,pickAdviceTemplates,APP_TONES,ADHAN_STYLES,DEFAULT_SMART_TEMPLATES,PRAYER_VOICES,SMART_NOTIF_CATEGORIES,previewAdhanSound,previewRafeeqChime} from './utils/notificationPrefs'
import {ADHKAR_CATS} from './data/worship'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS,POST_TAGS} from './utils/communityProfile'
import AvatarSvg from './components/AvatarSvg'
const AdminOverview=lazy(()=>import('./admin/AdminOverview'))
const AdminUsers=lazy(()=>import('./admin/AdminUsers'))
const AdminAI=lazy(()=>import('./admin/AdminAI'))
const AdminReferrals=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReferrals})))
const AdminReleases=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReleases})))
const NotifyTools=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.NotifyTools})))
import {adminApi} from './admin/api'
import {Bot,Download,ChevronsUpDown,LogOut,Menu,Moon,Rocket,Search,Share2,Sun,UserRound,X as XIcon} from 'lucide-react'
import {LayoutDashboard,Landmark,BadgeDollarSign,Radio,LifeBuoy,Users,Bell,Activity,Shield,Train,Ticket,Settings,PanelRightClose,PanelRightOpen,GraduationCap,Baby,Globe,Volume2} from 'lucide-react'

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

const col=n=>collection(db,n)
const cnt=async q=>(await getCountFromServer(q)).data().count
const rows=async (ref, map)=>(await getDocsFromServer(ref)).docs.map(map)
const inp='w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const btn='rounded-xl px-4 py-2 text-sm font-semibold'
const card='rf-admin-card rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
const today=()=>new Date().toISOString().slice(0,10)
const exportCsv=(filename,headers,rows)=>{
  const csv='\uFEFF'+[headers.map(csvCell).join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

export default function Admin(){
  useEffect(()=>{invalidateRefCache();return()=>invalidateRefCache()},[])
  const session=useAuthRole()
  const key=JSON.stringify([session.user?.uid,session.role,session.perms])
  return <AdminSession key={key} s={session}/>
}

function AdminSession({s}){
  const {user,role,loading}=s
  const [selectedTab,setTab]=useState(()=>window.history.state?.rafeeqAdminTab||'home'),[setSub,setSetSub]=useState('app'),[msg,setMsg]=useState('')
  const acceptedNavigation=useRef({ ...window.history.state, rafeeqAdminTab:selectedTab, rfqAdminIndex:adminHistoryIndex(window.history.state) })
  const rollingBackNavigation=useRef(false)
  const [d,setD]=useState({services:[],tickets:[],msgs:[],staff:[],users:[],events:[],redemptions:[],st:{},apk:'',notice:'',onlineCount:null,tokensCount:null,usersLoaded:false,paymentsLoaded:false,profilesLoaded:false,ticketsLoaded:false})
  const [staticLoading,setStaticLoading]=useState(true)
  const loadRevision=useRef(0),dataSnapshot=useRef(d),activeLoad=useRef(false),queuedLoad=useRef([])
  dataSnapshot.current=d
  const [settingsReady,setSettingsReady]=useState(false)
  const settingsRaw=useRef(null),settingsForm=useRef(null),settingsCapture=useRef(false)
  const [settingsReview,setSettingsReview]=useState(null),[settingsError,setSettingsError]=useState('')
  const [apk,setApk]=useState(''),[notice,setNotice]=useState(''),[playUrl,setPlayUrl]=useState(''),[fbUrl,setFbUrl]=useState(''),[igUrl,setIgUrl]=useState(''),[ttUrl,setTtUrl]=useState(''),[ytUrl,setYtUrl]=useState(''),[adsOn,setAdsOn]=useState(false),[adminDark,setAdminDark]=useState(()=>{try{return localStorage.getItem('rfq_admin_dark')==='1'}catch{return false}}),[latestBuild,setLatestBuild]=useState(''),[bundleUrl,setBundleUrl]=useState('')
  const [labelsCfg,setLabelsCfg]=useState({}),[communityTags,setCommunityTags]=useState(POST_TAGS),[newTagLabel,setNewTagLabel]=useState(''),[fbOn,setFbOn]=useState(true),[fbDays,setFbDays]=useState('3')
  const [tariffsUpdatedAt,setTariffsUpdatedAt]=useState('')
  const [tariffsSources,setTariffsSources]=useState({})
  const [presenceRows,setPresenceRows]=useState(null)
  useEffect(()=>{
    if(presenceRows===null){setD(previous=>({...previous,onlineCount:null}));return}
    const recompute=()=>{
      const active=recentPresenceCount(presenceRows)
      setD(previous=>({...previous,onlineCount:active}))
      setPeakLive(previous=>{const next=Math.max(previous,active);if(next>previous){try{localStorage.setItem('rfq_peak_live',String(next))}catch{}}return next})
    }
    recompute()
    const timer=setInterval(recompute,30000)
    return()=>clearInterval(timer)
  },[presenceRows])
  const [peakLive,setPeakLive]=useState(()=>{try{return Number(localStorage.getItem('rfq_peak_live')||0)}catch{return 0}})
  const lang='ar'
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
  const [aiProLim,setAiProLim]=useState('25')
  const [ptsCfg,setPtsCfg]=useState({post:0,comment:0,like:1,bestAnswer:15,usefulPost:10,radarApproved:25,qualifiedLike:1,correctReport:10,recipientDailyLikes:5,dailyActionCap:10,dailyLikeCap:25,referralInviter:15,referralInvitee:5,transitApprove:10})
  const [playOn,setPlayOn]=useState(false)
  const [widgetsOn,setWidgetsOn]=useState(true)
  const [uiScale,setUiScale]=useState('normal')
  const [badgeSize,setBadgeSize]=useState('tiny')
  const [aiStats,setAiStats]=useState({total:null,ok:null,fallback:null,avgMs:null})
  const [landingCta,setLandingCta]=useState('')
  const [landingBadge,setLandingBadge]=useState('')
  const [landingNotice,setLandingNotice]=useState('')
  const [landingShowMockups,setLandingShowMockups]=useState(true)
  const [landingShowPlans,setLandingShowPlans]=useState(true)
  const [landingShowFaq,setLandingShowFaq]=useState(true)
  const [landingShowSupport,setLandingShowSupport]=useState(true)
  const [proPriceMonthly,setProPriceMonthly]=useState('39')
  const [proPriceYearly,setProPriceYearly]=useState('299')
  const [defaultPrayerStyle,setDefaultPrayerStyle]=useState('voice')
  const [defaultAppTone,setDefaultAppTone]=useState('tone1')
  const [advEnabled,setAdvEnabled]=useState(true)
  const [advMax,setAdvMax]=useState(3)
  const [updNoticeOn,setUpdNoticeOn]=useState(true)
  const [advQuietOn,setAdvQuietOn]=useState(true)
  const [advQuietFrom,setAdvQuietFrom]=useState('23:00')
  const [advQuietTo,setAdvQuietTo]=useState('06:30')
  const [advCats,setAdvCats]=useState({smartAdhkar:'silent',smartFasting:'silent',smartServices:'off',smartFamily:'off',smartGeneral:'off'})
  const [updText,setUpdText]=useState('')
  const [prayerAudioOverrides,setPrayerAudioOverrides]=useState({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:''})
  const [disabledTones,setDisabledTones]=useState([])
  const [shareMsg,setShareMsg]=useState('')
  const [shareUrl,setShareUrl]=useState('')
  const [famJson,setFamJson]=useState('')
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
  const [dbQ,setDbQ]=useState('')
  const [user360,setUser360]=useState(null)
  const [u360Edit,setU360Edit]=useState(null)
  const [u360SaveStatus,setU360SaveStatus]=useState('')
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
  const [cmdQuery,setCmdQuery]=useState('')
  const [livePreviewOpen,setLivePreviewOpen]=useState(false)
  const mobileNavRef=useModal(mobileNavVisible,()=>setMobileNavOpen(false))
  const closeUserPanel=()=>{
    if(saving||pendingAction.current)return
    if(u360Edit&&u360FormBaseline.current){
      const after={displayName:u360Edit.displayName,username:u360Edit.username,customTag:customTagPatch(u360Edit.customTag,user360?.cp?.customTag),avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:Number(u360Edit.points)||0,manualBadges:u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean)}
      if(Object.keys(profilePatch(u360FormBaseline.current,after,user360?.cp||{}).after).length&&!window.confirm('فيه تعديلات في ملف المستخدم لسه متحفظتش. تتجاهل المسودة وتقفل؟'))return
    }
    setUser360(null);u360Target.current=null;u360OpenEpoch.current++
  }
  const userPanelRef=useModal(adminVisible&&!!user360,closeUserPanel)
  const commandRef=useModal(adminVisible&&cmdOpen,()=>setCmdOpen(false))
  const [previewKey,setPreviewKey]=useState(0)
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
  const [newFaqQ,setNewFaqQ]=useState('')
  const [newFaqQEn,setNewFaqQEn]=useState('')
  const [newFaqAEn,setNewFaqAEn]=useState('')
  const [newFaqA,setNewFaqA]=useState('')
  const [socialPostTitle,setSocialPostTitle]=useState('تحديث جديد في تطبيق رفيق')
  const [socialPostBody,setSocialPostBody]=useState('اعرف الأوراق والرسوم الرسمية، خطوط المترو والترددي، وتابع صحة أسرتك ومصحفك أوفلاين في تطبيق واحد.')
  const [socialPostTag,setSocialPostTag]=useState('رفيق · دليلك اليومي في مصر')

  const buildSettingsPayload=()=>({
    apkUrl:apk.trim(),
    playStoreUrl:playUrl.trim(),
    notice:notice.trim(),
    fbUrl:fbUrl.trim(),
    igUrl:igUrl.trim(),
    ttUrl:ttUrl.trim(),
    ytUrl:ytUrl.trim(),
    adsEnabled:adsOn,
    latestBuild:Number(latestBuild)||0,
    bundleUrl:bundleUrl.trim(),
    tariffsUpdatedAt:tariffsUpdatedAt.trim(),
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
    customAvatars,
    aiEnabled:aiOn,
    aiDailyFreeLimit:Math.max(1,Number(aiFreeLim)||5),
    aiDailyProLimit:Math.max(1,Number(aiProLim)||25),
    communityPointsRules:ptsCfg,
    playStoreEnabled:playOn,widgetsEnabled:widgetsOn,
    uiScale,
    badgeSize,
    landingCta:landingCta.trim(),
    landingBadge:landingBadge.trim(),
    landingNotice:landingNotice.trim(),
    landingShowMockups,
    landingShowPlans,
    landingShowFaq,
    landingShowSupport,
    proPriceMonthly:Math.max(1,Number(proPriceMonthly)||39),
    proPriceYearly:Math.max(1,Number(proPriceYearly)||299),
    defaultPrayerStyle,
    defaultAppTone,
    advicePolicy:sanitizeAdvicePolicy({enabled:advEnabled,maxPerDay:Math.max(0,Math.min(5,Math.round(Number(advMax))||0)),updateNotice:updNoticeOn,quiet:{enabled:advQuietOn,from:advQuietFrom,to:advQuietTo},categoryDefaults:advCats,updateText:updText}),
    prayerAudioOverrides,
    disabledTones,
    shareMessage:shareMsg.trim(),
    shareUrl:shareUrl.trim(),
    peakLive,
    labels:labelsCfg,
    communityTags:normalizeCommunityTags(communityTags),
    feedbackEnabled:fbOn,
    feedbackIntervalDays:Math.max(1,Number(fbDays)||3),
    customFaqs,
    customAdhkar,
    smartNotificationTemplates:smartTemplates
  })

  const addCustomAvatar=async event=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    if(file.size>10*1048576||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setMsg('اختار JPEG أو PNG أو WebP أقل من 10 ميجابايت.')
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
      setCustomAvatars(existing=>existing.length>=20?existing:[...existing,{id:'ca_'+crypto.randomUUID(),url,public:false}])
      setMsg(customAvatars.length>=20?'وصلت لحد 20 أفاتار.':'الصورة اتقصّت واتضافت للمعاينة. اختار إظهارها في القائمة واحفظ الإعدادات.')
    }catch{setMsg('الصورة ما اتحمّلتش للمعاينة.')}
    finally{image?.close()}
  }

  const currentSettingsForm=()=>({...buildSettingsPayload(),...Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key+'En',(landingEnglish[key]||'').trim()]))})
  useEffect(()=>{if(settingsCapture.current){settingsForm.current=currentSettingsForm();settingsCapture.current=false}})
  const settingsDirty=settingsReady&&settingsForm.current&&Object.keys(changedSettings(settingsForm.current,currentSettingsForm())).length>0
  useAdminDraftProtection(!!settingsReview||!!settingsDirty,saving&&!!settingsReview)
  const proposeSettings=(section,keys)=>{
    if(!settingsReady||!settingsForm.current||pendingAction.current)return
    try{
      const all=currentSettingsForm(),after=changedSettings(settingsForm.current,all,keys)
      if(!Object.keys(after).length){setMsg('مفيش تغيير في الحقول المختارة.');return}
      if(after.tariffsSources&&Object.values(after.tariffsSources).some(source=>(source?.url||source?.verifiedAt)&&(!isValidHttpsUrl(source?.url)||!/^\d{4}-\d{2}-\d{2}$/.test(source?.verifiedAt||'')||Date.parse(source.verifiedAt)>Date.now())))throw Error('كل تعريفة موثقة محتاجة رابط HTTPS وتاريخ مراجعة صالح.')
      if(['fbUrl','igUrl','ttUrl','ytUrl','shareUrl'].some(key=>after[key]&&!isValidHttpsUrl(after[key])))throw Error('استخدم روابط HTTPS صالحة.')
      setSettingsError('');setSettingsReview({section,after,expected:settingsFieldSnapshot(settingsRaw.current,Object.keys(after))})
    }catch(e){setMsg(e.message)}
  }
  const saveAllSettings=(section='الإعدادات')=>proposeSettings(section,Object.keys(buildSettingsPayload()))
  const saveWebsiteSettings=()=>proposeSettings('الموقع',[...LANDING_COPY_KEYS,...LANDING_COPY_KEYS.map(key=>key+'En'),'landingShowMockups','landingShowPlans','landingShowFaq','landingShowSupport','fbUrl','igUrl','ttUrl','ytUrl','customFaqs','shareMessage','shareUrl','proPriceMonthly','proPriceYearly'])
  const confirmSettings=async()=>{
    if(pendingAction.current||!settingsReview||settingsError)return
    pendingAction.current=true;setSaving(true)
    try{const approved=settingsReview;await runTransaction(db,transaction=>commitSettingsPatch({transaction,ref:doc(db,'settings','app'),auditRef:doc(collection(db,'auditLog')),expected:approved.expected,after:approved.after,section:approved.section,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));settingsRaw.current={...settingsRaw.current,...approved.after};settingsForm.current={...settingsForm.current,...approved.after};setSettingsReview(null);setMsg('اتحفظت الحقول المعدّلة بس مع التدقيق. بقية إعدادات الخادم محفوظة.');invalidateRefCache()}
    catch(e){setSettingsError(e.message||'تعذر الحفظ. المسودة موجودة.')}
    finally{pendingAction.current=false;setSaving(false)}
  }

  const settingsLoadGuard=useRef({});settingsLoadGuard.current={review:settingsReview,dirty:settingsDirty}
  const loadStatic=async(reconnect=false,explicit,force=!!explicit)=>{
    const wanted=explicit||adminSourcesForTab(selectedTab)
    if(activeLoad.current){queuedLoad.current.push({wanted,force});return}
    activeLoad.current=true
    try{
    const requested=new Set(wanted.filter(key=>force||!sourceHasData(dataSnapshot.current.sources?.[key])))
    if(!requested.size)return
    if(requested.has('settings')&&(settingsLoadGuard.current.review||settingsLoadGuard.current.dirty&&!window.confirm('فيه إعدادات غير محفوظة. تتجاهلها وتعيد القراءة؟')))return
    const revision=++loadRevision.current
    setStaticLoading(true)
    if(requested.has('settings'))setSettingsReady(false)
    const canReadUsers=can(s,'outbound')||can(s,'tickets')
    const canReadPayments=can(s,'payments')||can(s,'settings')
    const canReadAi=can(s,'ai')||can(s,'settings')
    const availableSources={
      settings:async()=>{const snapshot=await getDocFromServer(doc(db,'settings','app'));return snapshot.data()??null},
      eventsTotal:()=>cnt(col('events')),
      installs:()=>cnt(query(col('events'),where('p','==','install'))),
      usersTotal:canReadUsers?()=>cnt(col('users')):null,
      staff:role==='owner'||role==='superadmin'?()=>rows(col('admins'),x=>({...x.data(),email:x.id})):null,
      users:canReadUsers?()=>rows(query(col('users'),orderBy('lastSeen','desc'),limit(1000)),x=>({...x.data(),uid:x.id})):null,
      events:()=>rows(query(col('events'),orderBy('ts','desc'),limit(200)),x=>x.data()),
      redemptions:can(s,'settings')?()=>rows(query(col('promoRedemptions'),limit(100)),x=>x.data()):null,
      payments:canReadPayments?()=>rows(query(col('paymentRequests'),orderBy('createdAt','desc'),limit(200)),x=>({id:x.id,...x.data()})):null,
      profiles:()=>rows(query(col('communityProfiles'),limit(1000)),x=>({uid:x.id,...x.data()})),
      ai:canReadAi?()=>rows(query(col('aiUsageLogs'),orderBy('ts','desc'),limit(100)),x=>x.data()):null,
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
    if(revision!==loadRevision.current){activeLoad.current=false;return}
    const previous=dataSnapshot.current,retained=(key,value)=>result[key]||{state:previous.sources?.[key]||'not_requested',value}
    const settings=retained('settings',settingsRaw.current),eventsTotal=retained('eventsTotal',previous.st?.events),installs=retained('installs',previous.st?.installs),usersTotal=retained('usersTotal',previous.st?.usersTotal),staff=retained('staff',previous.staff),users=retained('users',previous.users),events=retained('events',previous.events),redemptions=retained('redemptions',previous.redemptions),payments=retained('payments',previous.payReqs),profiles=retained('profiles',previous.cProfs),ai=retained('ai',null),tokens=retained('tokens',previous.tokensCount)
    const apd=settings.value||{}
    const apkUrl=apd.apkUrl||'',appNotice=apd.notice||''
    if(Object.hasOwn(result,'settings')&&sourceHasData(settings.state)){
      settingsRaw.current=apd;settingsCapture.current=true
      setSettingsReady(true)
      setAdvEnabled(apd.advicePolicy?.enabled!==false);setAdvMax(Number.isInteger(apd.advicePolicy?.maxPerDay)?apd.advicePolicy.maxPerDay:3);setUpdNoticeOn(apd.advicePolicy?.updateNotice!==false);{const sp=sanitizeAdvicePolicy(apd.advicePolicy);setAdvQuietOn(sp.quiet.enabled);setAdvQuietFrom(sp.quiet.from);setAdvQuietTo(sp.quiet.to);setAdvCats(sp.categoryDefaults);setUpdText(sp.updateText)};setApk(apkUrl);setNotice(appNotice);setPlayUrl(apd.playStoreUrl||'');setFbUrl(apd.fbUrl||'');setIgUrl(apd.igUrl||'');setTtUrl(apd.ttUrl||'');setYtUrl(apd.ytUrl||'');setAdsOn(!!apd.adsEnabled);setLatestBuild(String(apd.latestBuild||''));setBundleUrl(apd.bundleUrl||'');setTariffsUpdatedAt(apd.tariffsUpdatedAt||'');setTariffsSources(apd.tariffsSources||{});setRadioOverride(apd.radioStreamOverride||'');setLandingTitle(apd.landingTitle||'');setLandingSubtitle(apd.landingSubtitle||'');setWelcomeTitle(apd.welcomeTitle||'');setDisabledTabs(Array.isArray(apd.disabledTabs)?apd.disabledTabs:[]);setProThemes(Array.isArray(apd.proThemes)?apd.proThemes:APP_THEMES.filter(t=>t.proOnly).map(t=>t.id));setMetroLine4On(!!apd.metroLine4Enabled);setMinUnameLen(String(apd.minUsernameLen||5));setVaultDays(Array.isArray(apd.vaultAlertDays)?apd.vaultAlertDays.join(','):'30,15,1,0');setCustomAvatars(Array.isArray(apd.customAvatars)?apd.customAvatars:[]);setCustomFaqs(Array.isArray(apd.customFaqs)?apd.customFaqs:[]);setCustomAdhkar(Array.isArray(apd.customAdhkar)?apd.customAdhkar:[]);setSmartTemplates(Array.isArray(apd.smartNotificationTemplates)&&apd.smartNotificationTemplates.length?apd.smartNotificationTemplates:DEFAULT_SMART_TEMPLATES);setAiOn(apd.aiEnabled!==false);setAiFreeLim(String(apd.aiDailyFreeLimit||5));setAiProLim(String(apd.aiDailyProLimit||25));setPtsCfg({post:0,comment:0,like:1,bestAnswer:15,usefulPost:10,radarApproved:25,qualifiedLike:1,correctReport:10,recipientDailyLikes:5,dailyActionCap:10,dailyLikeCap:25,referralInviter:15,referralInvitee:5,...(apd.communityPointsRules||{})});setPlayOn(!!apd.playStoreEnabled);setWidgetsOn(apd.widgetsEnabled!==false);setUiScale(apd.uiScale||'normal');setBadgeSize(apd.badgeSize||'tiny');setLandingCta(apd.landingCta||'');setLandingBadge(apd.landingBadge||'');setLandingNotice(apd.landingNotice||'');setLandingShowMockups(apd.landingShowMockups!==false);setLandingShowPlans(apd.landingShowPlans!==false);setLandingShowFaq(apd.landingShowFaq!==false);setLandingShowSupport(apd.landingShowSupport!==false);setProPriceMonthly(String(apd.proPriceMonthly||39));setProPriceYearly(String(apd.proPriceYearly||299));setDefaultPrayerStyle(apd.defaultPrayerStyle||'voice');setDefaultAppTone(apd.defaultAppTone||'tone1');setPrayerAudioOverrides({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:'',...(apd.prayerAudioOverrides||{})});setDisabledTones(Array.isArray(apd.disabledTones)?apd.disabledTones:[]);setShareMsg(apd.shareMessage||'');setShareUrl(apd.shareUrl||'https://rafeeq-eg.vercel.app/')
      setLandingEnglish(Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key,typeof apd[key+'En']==='string'?apd[key+'En']:''])))
      if(Number(apd.peakLive||0)>peakLive)setPeakLive(Number(apd.peakLive));setLabelsCfg(apd.labels||{});setCommunityTags(Array.isArray(apd.communityTags)&&apd.communityTags.length?apd.communityTags:POST_TAGS);setFbOn(apd.feedbackEnabled!==false);setFbDays(String(apd.feedbackIntervalDays||3))
    }
    if(Object.hasOwn(result,'ai'))setAiStats(summarizeAiUsage(ai.value))
    const prev=dataSnapshot.current
    const nextData={...prev,
      st:{events:eventsTotal.value,installs:installs.value,usersTotal:usersTotal.value},
      staff:staff.value||[],users:users.value||[],events:events.value||[],redemptions:redemptions.value||[],
      payReqs:payments.value||[],cProfs:profiles.value||[],apk:sourceHasData(settings.state)?apkUrl:prev.apk,
      notice:sourceHasData(settings.state)?appNotice:prev.notice,tokensCount:tokens.value,
      usersLoaded:sourceHasData(users.state),paymentsLoaded:sourceHasData(payments.state),profilesLoaded:sourceHasData(profiles.state),
      sources:{...prev.sources,...Object.fromEntries(Object.entries(result).map(([key,entry])=>[key,entry.state]))}
    }
    dataSnapshot.current=nextData;setD(nextData)
    activeLoad.current=false
    setStaticLoading(false)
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
    if(selectedTab==='tickets'&&can(s,'tickets'))unsubs.push(onSnapshot(query(col('tickets'),orderBy('ts','desc'),limit(150)),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache)setD(p=>({...p,tickets:snap.docs.map(x=>({...x.data(),id:x.id})),ticketsLoaded:true}))},()=>setD(p=>({...p,ticketsLoaded:false}))))
    if(selectedTab==='msgs'&&can(s,'outbound'))unsubs.push(onSnapshot(query(col('messages'),orderBy('ts','desc'),limit(60)),snap=>setD(p=>({...p,msgs:snap.docs.map(x=>({...x.data(),id:x.id}))})),()=>{}))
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
    try{const out=await fn();invalidateRefCache();setMsg(out||'تم الحفظ بنجاح')}
    catch(e){setMsg('فشل: '+e.message)}
    finally{pendingAction.current=false;setSaving(false)}
  }
  const confirmDelete=(title,message,remove)=>setConfirmDlg({title,message,danger:true,onConfirm:()=>run(remove)})
  const moderateUser=(action,patch,success)=>run(async()=>{
    const targetUid=user360.u.uid,accountUid=auth.currentUser?.uid
    const snapshot=await getDocFromServer(doc(db,'communityProfiles',targetUid))
    if(!snapshot.exists())throw Error('ملف العضو مش موجود في القراءة الحالية.')
    const profile=snapshot.data(),mode=patch.mode,verify=action==='admin_verify',label=verify?(patch.verified?'توثيق الحساب':'إلغاء توثيق الحساب'):({ban:'حظر العضو',unban:'فك الحظر والكتم',mute_24h:'كتم24 ساعة'})[mode]
    if(!window.confirm(label+'\n'+(profile.displayName||profile.username||'بدون اسم')+'\n'+targetUid+'\nالحالة الحالية: '+(profile.banned?'محظور':'غير محظور')+' · الكتم: '+(profile.mutedUntil||'غير مسجل')+' · التوثيق: '+(profile.isVerified?'نعم':'لا')+'\n'+(verify?'تغيير علامة التوثيق فقط.':mode==='unban'?'بيتشال الحظر والكتم الحاليين.':mode==='ban'?'الحظر يستبدل الكتم الحالي.':'الكتم يستبدل الحظر الحالي ويبدأ من وقت الحفظ.')+'\nمفيش تغيير للنقاط أو حذف محتوى. القرار وسجل المراجعة يتحفظوا مع بعض. إلغاء من غير تغيير.'))return 'اتلغى إجراء العضو، مفيش تغيير.'
    if(auth.currentUser?.uid!==accountUid)throw Error('جلسة الإدارة اتغيّرت.')
    const expected=verify?{expectedVerified:{exists:Object.hasOwn(profile,'isVerified'),value:profile.isVerified??null}}:{expectedModeration:{banned:profile.banned??null,mutedUntil:profile.mutedUntil??null}}
    const result=await adminApi('/api/community',{action,targetUid,...patch,...expected})
    if(!result.ok)throw new Error(result.error||'تعذر تعديل المستخدم.')
    setUser360(row=>row?.u.uid===targetUid?{...row,cp:result.profile||{...row.cp,...(action==='admin_ban'?{banned:patch.mode==='ban',mutedUntil:result.mutedUntil}:{isVerified:result.isVerified})}}:row)
    return success
  })
  useEffect(()=>{document.documentElement.classList.toggle('dark',adminDark);try{localStorage.setItem('rfq_admin_dark',adminDark?'1':'0')}catch{}},[adminDark])
  useEffect(()=>{
    const onKey=e=>{if(!adminVisible)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!mobileNavOpen&&!user360){e.preventDefault();setCmdOpen(v=>!v)}}
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[adminVisible,mobileNavOpen,user360])
  const shell=c=><div className={(adminDark?'dark ':'')+'rf-admin-shell min-h-screen bg-paper p-4 text-nile dark:bg-night dark:text-slate-100'} dir={lang==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-md">{c}</div></div>
  const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setMsg(e.message))
  if(loading)return shell(<p>جاري التحميل...</p>)
  if(s.error)return shell(<RoleSourceError retry={s.retry}/>)
  if(!user||!user.email)return shell(<div className="mt-[18vh] rounded-3xl border border-line bg-white p-8 text-center dark:border-night-line dark:bg-night-2"><img src="/icon.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl"/><h1 className="mt-4 text-xl font-bold">لوحة تحكم رفيق</h1><p className="mt-1 text-sm text-slate-500">للفريق المصرّح له فقط</p>
    <button className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-nile text-sm font-semibold text-white dark:bg-brand" onClick={login}>الدخول بحساب Google</button>{import.meta.env.VITE_FIREBASE_EMULATORS==='1'&&<button className="mt-2 h-10 w-full rounded-xl border border-dashed border-line text-xs font-semibold text-slate-500" onClick={()=>window.__rfqDevSignIn?.('iamahmedgamal.ag@gmail.com','local-dev-only-123').catch(e=>setMsg(e.message))}>دخول تجريبي على المحاكي المحلي</button>}{msg&&<p className="mt-3 text-sm text-rose-600">{msg}</p>}</div>)
  if(!role)return shell(<div className="mt-24 text-center"><p className="mb-4">هذا الحساب ({user.email}) غير مصرّح له بالدخول.</p><button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>signOut(auth)}>تسجيل الخروج</button></div>)

  const top=role==='owner'||role==='superadmin'
  const openCount=d.tickets.filter(x=>x.status==='open').length
  const answeredCount=d.tickets.filter(x=>x.status==='answered').length
  // Navigation: [key, label, group]. Every page from earlier versions is still here.
  const NAV=[
    ['home','نظرة عامة','main',true],
    ['users','المستخدمون','main',can(s,'outbound')||can(s,'tickets')],
    ['tickets',`الدعم الفني`,'engage',can(s,'tickets'),openCount],
    ['community','المجتمع','engage',canUseCommunityAdmin(s)],
    ['msgs','الإشعارات والحملات','engage',can(s,'outbound')],
    ['ai','المساعد الذكي','engage',can(s,'ai')||can(s,'settings')],
    ['referrals','الدعوات','engage',can(s,'analytics')||can(s,'settings')],
    ['services','الخدمات الحكومية','content',true],
    ['prices','أسعار الخدمات','content',can(s,'services')],
    ['radar','الرادار واستخراج البيانات','content',can(s,'services')],
    ['automation','المهام التلقائية','content',can(s,'services')||can(s,'settings')],
    ['data','استيراد ومراجعة الدليل','content',can(s,'catalog')],
    ['transit','المواصلات المجتمعية','content',can(s,'catalog')],
    ['products','دليل المنتجات والبدائل','content',can(s,'catalog')||can(s,'services')],
    ['schools','المدارس','content',can(s,'catalog')||can(s,'services')],
    ['family','الأسرة والخزنة','content',can(s,'catalog')],
    ['promos','الاشتراكات والمدفوعات','revenue',can(s,'settings')||can(s,'payments')],
    ['releases','الإصدارات والتحديثات','product',can(s,'settings')],
    ['profileAssets','استوديو أصول البروفايل','product',can(s,'settings')],
    ['cards','استوديو بطاقات رفيق','product',can(s,'settings')],
    ['website','الموقع','product',can(s,'settings')],
    ['audio','الأذان والنغمات','product',can(s,'settings')],
    ['export','تصدير بيانات العملاء','system',role==='owner'],
    ['health','التكاملات وسجل التدقيق','system',top],
    ['staff','المشرفون والصلاحيات','system',top],
    ['live','التحكم المباشر','product',can(s,'settings')],
    ['siteContent','محتوى الموقع والقطارات','product',can(s,'settings')],
    ['appContent','محتوى الخدمات والأسرة والسفر','product',can(s,'settings')],
    ['rewards','متجر المكافآت','revenue',role==='owner'],
    ['entitlements','حدود Free وPro','revenue',can(s,'settings')],
    ['set','الإعدادات العامة','system',can(s,'settings')]
  ].filter(x=>x[3])
  const NAV_GROUPS=[['main','الرئيسية'],['engage','المستخدمون والتفاعل'],['content','المحتوى والبيانات'],['revenue','الإيرادات'],['product','المنتج'],['system','النظام']]
  const tabs=NAV.map(([k,l])=>[k,l])
  const TAB_ICONS={export:Download,users:UserRound,ai:Bot,referrals:Share2,releases:Rocket,home:LayoutDashboard,services:Landmark,prices:BadgeDollarSign,radar:Radio,automation:Activity,tickets:LifeBuoy,community:Users,msgs:Bell,health:Activity,staff:Shield,transit:Train,schools:GraduationCap,family:Baby,promos:Ticket,website:Globe,audio:Volume2,set:Settings}
  const groups=[
    [lang==='ar'?'نظرة عامة':'Overview',['home']],
    [lang==='ar'?'المستخدمون والمجتمع':'Users & Community',['tickets','community']],
    [lang==='ar'?'التشغيل والمحتوى والأتمتة':'Operations & Automation',['automation','radar','services','prices','transit','schools','family']],
    [lang==='ar'?'الاشتراكات والباقات':'Subscriptions & Promos',['promos']],
    [lang==='ar'?'النظام والتخصيص':'System & Customization',['website','audio','msgs','health','staff','set']]
  ]


  const resetTestAnalytics=async()=>{
    setConfirmDlg({title:'تصفير ذروة المتصلين',message:'هنبدأ حساب أعلى عدد للمتصلين من جديد.',onConfirm:()=>run(async()=>{
      await runTransaction(db,async transaction=>{transaction.set(doc(db,'settings','app'),{peakLive:0},{merge:true});transaction.set(doc(collection(db,'auditLog')),{action:'reset_peak_live',by:user.email,ts:serverTimestamp()})})
      setPeakLive(0)
      try{localStorage.removeItem('rfq_peak_live')}catch{}
      await loadStatic(false,['settings'])
    })})
  }
  const exportFullDashboardJson=()=>{
    const payload=dashboardReport(d)
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rafeeq-dashboard-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  const proUsersCount=(d.cProfs||[]).filter(x=>x.isPro).length
  const paymentSummary=summarizePayments(d.payReqs||[])
  const {EGP:totalEgp,USD:totalUsd}=paymentSummary
  const pendingPays=d.paymentsLoaded?paymentSummary.pendingCount:null
  const openUser360=async(uid,fresh)=>{
    if(!uid)return
    if(user360){setMsg('اقفل ملف المستخدم الحالي بعد مراجعة مسودته قبل فتح حساب آخر.');return}
    const epoch=++u360OpenEpoch.current,accountUid=auth.currentUser?.uid
    let u=fresh?.u,cp=fresh?.cp
    if(!fresh){
      setMsg('جاري قراءة حساب المستخدم من الخادم…')
      try{
        const [userSnapshot,profileSnapshot]=await Promise.all(['users','communityProfiles'].map(kind=>getDocFromServer(doc(db,kind,uid))))
        if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
        if(!userSnapshot.exists()&&!profileSnapshot.exists()){setMsg('الحساب مش موجود في القراءة الحالية. لم يتم فتح بيانات قديمة.');return}
        u={...(userSnapshot.exists()?userSnapshot.data():{}),uid};cp=profileSnapshot.exists()?profileSnapshot.data():undefined
      }catch{if(epoch===u360OpenEpoch.current)setMsg('ملف المستخدم ما اتأكدش من الخادم. حاول فتحه تاني؛ لم يتم فتح نسخة قديمة.');return}
    }
    if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
    setMsg('')
    if(user360?.u.uid!==uid)setUserPosts(null)
    setU360SaveStatus('')
    u360Target.current=uid
    setUser360({u,cp,readAt:new Date().toISOString()})
    setU360Edit({displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagText(cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,badges:(cp?.manualBadges||[]).join(', ')})
    u360FormBaseline.current={displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagPatch(customTagText(cp?.customTag),cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,manualBadges:cp?.manualBadges||[]}
    setU360MsgTitle('')
    setU360MsgBody('')
  }
  const changeUserSubscription=action=>run(async()=>{
    const review=captureSubscriptionAction({uid:user360.u.uid,name:user360.cp?.displayName||user360.u.name||'',email:user360.u.email||'',action,days:u360Days})
    if(!window.confirm(subscriptionActionReview(review)))return 'اتلغى تغيير الاشتراك، مفيش تغيير.'
    const result=await adminApi('/api/promo',{action:review.action,uid:review.uid,...(review.action==='admin_extend'?{addDays:review.addDays}:{})})
    if(!result.ok)throw Error(result.error||'تعذر تغيير الاشتراك')
    const isPro=review.action==='admin_extend'
    setUser360(previous=>previous?.u.uid===review.uid?{...previous,cp:{...(previous.cp||{}),isPro,...(isPro?{proAppearanceUntil:result.expiresAt}:{proAppearanceUntil:''})}}:previous)
    await loadStatic(false,['profiles','payments'])
    return isPro?`تم منح/تمديد Pro (${review.addDays} يوم) للمستخدم المحدد.`:'تم سحب اشتراك Pro من المستخدم المحدد.'
  })
  const dbNeedle=dbQ.trim().toLowerCase()
  const mergedUsersMap={}
  ;(d.users||[]).forEach(u=>{if(u?.uid)mergedUsersMap[u.uid]=u})
  ;(d.cProfs||[]).forEach(cp=>{if(cp?.uid&&!mergedUsersMap[cp.uid])mergedUsersMap[cp.uid]={uid:cp.uid,name:cp.displayName||'',email:cp.email||''}})
  const dbMatches=dbNeedle?Object.values(mergedUsersMap).filter(u=>{
    const cp=(d.cProfs||[]).find(c=>c.uid===u.uid)
    return [u.name,u.email,u.uid,u.device,cp?.username,cp?.displayName].some(v=>String(v||'').toLowerCase().includes(dbNeedle))
  }).slice(0,15):[]

import {captureSubscriptionAction,subscriptionActionReview} from './admin/userSubscriptionReview'
import {captureDirectMessage,directMessageReview,writeDirectMessage,deliverDirectMessage} from './admin/userDirectMessage'
import {profilePatch} from './admin/userProfilePatch'
import {USER_POST_PAGE,userPostPage,mergeUserPosts} from './admin/userPostPages'
const AdminStaff=lazy(()=>import('./admin/AdminStaff'))
import {changedSettings,settingsFieldSnapshot,commitSettingsPatch} from './admin/settingsPatch'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import RoleSourceError from './components/ui/RoleSourceError'
import { allowAdminNavigation, adminHistoryIndex, adminHistoryRollback } from './admin/draftNavigation'
import { summarizeAiUsage } from './admin/metricDefinitions'
import { recentPresenceCount } from './admin/analytics'
import { customTagText, customTagPatch } from './admin/userProfileEditor'
import { validAvatarImage } from './utils/cosmetics'
import { Button, Card, DataTable, PageHeader, Segmented } from './admin/ui'
import { LANDING_COPY_KEYS } from './site/settings'
import { dashboardReport, publicPaymentRow, publicTicketRow, publicUserRow } from './admin/reportExport'
import { isValidHttpsUrl } from './utils/dataValidation'
import { isReceiptImage } from './utils/receiptImage'
import { csvCell } from './utils/csvCell'
import { catalogSearchKey } from './utils/catalogBrowse'
import { canUseCommunityAdmin } from './utils/communityAdminAccess'
import { normalizeCommunityTags } from './utils/communityTags'
import AdminNavigation from './admin/AdminNavigation'
import { summarizePayments } from './admin/paymentMetrics'
import { pendingAdminSources, readAdminSource, sourceHasData } from './admin/sourceStatus'
import { useModal } from './utils/useModal'
import { generateSocialPostCardPng, shareOrDownloadPngBlob } from './utils/familyCard'
import { apiUrl } from './utils/apiBase'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteDoc,doc,documentId,getCountFromServer,getDoc,getDocFromServer,getDocs,getDocsFromServer,limit,onSnapshot,orderBy,query,runTransaction,serverTimestamp,setDoc,startAfter,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'
import {invalidateRefCache} from './utils/refCache'
import {APP_VERSION,APP_BUILD} from './utils/updater'
const AdminProfileAssets=lazy(()=>import('./admin/AdminProfileAssets'))
const AdminCardsStudio=lazy(()=>import('./admin/AdminCardsStudio'))
const AdminProducts=lazy(()=>import('./admin/AdminProducts'))
const AdminRewards=lazy(()=>import('./admin/AdminRewards'))
const AdminCatalogImport=lazy(()=>import('./admin/AdminCatalogImport'))
const AdminCoverage=lazy(()=>import('./admin/AdminCoverage'))
const AdminLiveSettings=lazy(()=>import('./admin/AdminLiveSettings'))
const AdminSiteContent=lazy(()=>import('./admin/AdminSiteContent'))
const AdminAppContent=lazy(()=>import('./admin/AdminAppContent'))
const AdminDesk=lazy(()=>import('./AdminDesk'))
const AdminAudience=lazy(()=>import('./AdminAudience'))
const AdminCustomerExport=lazy(()=>import('./admin/AdminCustomerExport'))
const AdminServices=lazy(()=>import('./admin/AdminServices'))
const VaultAlertSettings=lazy(()=>import('./admin/VaultAlertSettings.jsx'))
const AdminFamilyGuides=lazy(()=>import('./admin/AdminFamilyGuides'))
const AdminSchools=lazy(()=>import('./admin/AdminSchools'))
const AdminPrices=lazy(()=>import('./AdminPrices'))
const AdminHealth=lazy(()=>import('./AdminHealth'))
const AdminPromos=lazy(()=>import('./AdminPromos'))
const AdminRadar=lazy(()=>import('./AdminRadar'))
const AdminTransit=lazy(()=>import('./AdminTransit'))
const AdminCharts=lazy(()=>import('./AdminCharts'))
const AdminCommunity=lazy(()=>import('./AdminCommunity'))
const AdminAutomation=lazy(()=>import('./AdminAutomation'))
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import {audit} from './audit'
import {sanitizeAdvicePolicy,pickAdviceTemplates,APP_TONES,ADHAN_STYLES,DEFAULT_SMART_TEMPLATES,PRAYER_VOICES,SMART_NOTIF_CATEGORIES,previewAdhanSound,previewRafeeqChime} from './utils/notificationPrefs'
import {ADHKAR_CATS} from './data/worship'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS,POST_TAGS} from './utils/communityProfile'
import AvatarSvg from './components/AvatarSvg'
const AdminOverview=lazy(()=>import('./admin/AdminOverview'))
const AdminUsers=lazy(()=>import('./admin/AdminUsers'))
const AdminAI=lazy(()=>import('./admin/AdminAI'))
const AdminReferrals=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReferrals})))
const AdminReleases=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.AdminReleases})))
const NotifyTools=lazy(()=>import('./admin/AdminGrowth').then(m=>({default:m.NotifyTools})))
import {adminApi} from './admin/api'
import {Bot,Download,ChevronsUpDown,LogOut,Menu,Moon,Rocket,Search,Share2,Sun,UserRound,X as XIcon} from 'lucide-react'
import {LayoutDashboard,Landmark,BadgeDollarSign,Radio,LifeBuoy,Users,Bell,Activity,Shield,Train,Ticket,Settings,PanelRightClose,PanelRightOpen,GraduationCap,Baby,Globe,Volume2} from 'lucide-react'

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

const col=n=>collection(db,n)
const cnt=async q=>(await getCountFromServer(q)).data().count
const rows=async (ref, map)=>(await getDocsFromServer(ref)).docs.map(map)
const inp='w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const btn='rounded-xl px-4 py-2 text-sm font-semibold'
const card='rf-admin-card rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
const today=()=>new Date().toISOString().slice(0,10)
const exportCsv=(filename,headers,rows)=>{
  const csv='\uFEFF'+[headers.map(csvCell).join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

export default function Admin(){
  useEffect(()=>{invalidateRefCache();return()=>invalidateRefCache()},[])
  const session=useAuthRole()
  const key=JSON.stringify([session.user?.uid,session.role,session.perms])
  return <AdminSession key={key} s={session}/>
}

function AdminSession({s}){
  const {user,role,loading}=s
  const [selectedTab,setTab]=useState(()=>window.history.state?.rafeeqAdminTab||'home'),[setSub,setSetSub]=useState('app'),[msg,setMsg]=useState('')
  const acceptedNavigation=useRef({ ...window.history.state, rafeeqAdminTab:selectedTab, rfqAdminIndex:adminHistoryIndex(window.history.state) })
  const rollingBackNavigation=useRef(false)
  const [d,setD]=useState({services:[],tickets:[],msgs:[],staff:[],users:[],events:[],redemptions:[],st:{},apk:'',notice:'',onlineCount:null,tokensCount:null,usersLoaded:false,paymentsLoaded:false,profilesLoaded:false,ticketsLoaded:false})
  const [staticLoading,setStaticLoading]=useState(true)
  const loadRevision=useRef(0),dataSnapshot=useRef(d),activeLoad=useRef(false),queuedLoad=useRef([])
  dataSnapshot.current=d
  const [settingsReady,setSettingsReady]=useState(false)
  const settingsRaw=useRef(null),settingsForm=useRef(null),settingsCapture=useRef(false)
  const [settingsReview,setSettingsReview]=useState(null),[settingsError,setSettingsError]=useState('')
  const [apk,setApk]=useState(''),[notice,setNotice]=useState(''),[playUrl,setPlayUrl]=useState(''),[fbUrl,setFbUrl]=useState(''),[igUrl,setIgUrl]=useState(''),[ttUrl,setTtUrl]=useState(''),[ytUrl,setYtUrl]=useState(''),[adsOn,setAdsOn]=useState(false),[adminDark,setAdminDark]=useState(()=>{try{return localStorage.getItem('rfq_admin_dark')==='1'}catch{return false}}),[latestBuild,setLatestBuild]=useState(''),[bundleUrl,setBundleUrl]=useState('')
  const [labelsCfg,setLabelsCfg]=useState({}),[communityTags,setCommunityTags]=useState(POST_TAGS),[newTagLabel,setNewTagLabel]=useState(''),[fbOn,setFbOn]=useState(true),[fbDays,setFbDays]=useState('3')
  const [tariffsUpdatedAt,setTariffsUpdatedAt]=useState('')
  const [tariffsSources,setTariffsSources]=useState({})
  const [presenceRows,setPresenceRows]=useState(null)
  useEffect(()=>{
    if(presenceRows===null){setD(previous=>({...previous,onlineCount:null}));return}
    const recompute=()=>{
      const active=recentPresenceCount(presenceRows)
      setD(previous=>({...previous,onlineCount:active}))
      setPeakLive(previous=>{const next=Math.max(previous,active);if(next>previous){try{localStorage.setItem('rfq_peak_live',String(next))}catch{}}return next})
    }
    recompute()
    const timer=setInterval(recompute,30000)
    return()=>clearInterval(timer)
  },[presenceRows])
  const [peakLive,setPeakLive]=useState(()=>{try{return Number(localStorage.getItem('rfq_peak_live')||0)}catch{return 0}})
  const lang='ar'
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
  const [aiProLim,setAiProLim]=useState('25')
  const [ptsCfg,setPtsCfg]=useState({post:0,comment:0,like:1,bestAnswer:15,usefulPost:10,radarApproved:25,qualifiedLike:1,correctReport:10,recipientDailyLikes:5,dailyActionCap:10,dailyLikeCap:25,referralInviter:15,referralInvitee:5,transitApprove:10})
  const [playOn,setPlayOn]=useState(false)
  const [widgetsOn,setWidgetsOn]=useState(true)
  const [uiScale,setUiScale]=useState('normal')
  const [badgeSize,setBadgeSize]=useState('tiny')
  const [aiStats,setAiStats]=useState({total:null,ok:null,fallback:null,avgMs:null})
  const [landingCta,setLandingCta]=useState('')
  const [landingBadge,setLandingBadge]=useState('')
  const [landingNotice,setLandingNotice]=useState('')
  const [landingShowMockups,setLandingShowMockups]=useState(true)
  const [landingShowPlans,setLandingShowPlans]=useState(true)
  const [landingShowFaq,setLandingShowFaq]=useState(true)
  const [landingShowSupport,setLandingShowSupport]=useState(true)
  const [proPriceMonthly,setProPriceMonthly]=useState('39')
  const [proPriceYearly,setProPriceYearly]=useState('299')
  const [defaultPrayerStyle,setDefaultPrayerStyle]=useState('voice')
  const [defaultAppTone,setDefaultAppTone]=useState('tone1')
  const [advEnabled,setAdvEnabled]=useState(true)
  const [advMax,setAdvMax]=useState(3)
  const [updNoticeOn,setUpdNoticeOn]=useState(true)
  const [advQuietOn,setAdvQuietOn]=useState(true)
  const [advQuietFrom,setAdvQuietFrom]=useState('23:00')
  const [advQuietTo,setAdvQuietTo]=useState('06:30')
  const [advCats,setAdvCats]=useState({smartAdhkar:'silent',smartFasting:'silent',smartServices:'off',smartFamily:'off',smartGeneral:'off'})
  const [updText,setUpdText]=useState('')
  const [prayerAudioOverrides,setPrayerAudioOverrides]=useState({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:''})
  const [disabledTones,setDisabledTones]=useState([])
  const [shareMsg,setShareMsg]=useState('')
  const [shareUrl,setShareUrl]=useState('')
  const [famJson,setFamJson]=useState('')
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
  const [dbQ,setDbQ]=useState('')
  const [user360,setUser360]=useState(null)
  const [u360Edit,setU360Edit]=useState(null)
  const [u360SaveStatus,setU360SaveStatus]=useState('')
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
  const [cmdQuery,setCmdQuery]=useState('')
  const [livePreviewOpen,setLivePreviewOpen]=useState(false)
  const mobileNavRef=useModal(mobileNavVisible,()=>setMobileNavOpen(false))
  const closeUserPanel=()=>{
    if(saving||pendingAction.current)return
    if(u360Edit&&u360FormBaseline.current){
      const after={displayName:u360Edit.displayName,username:u360Edit.username,customTag:customTagPatch(u360Edit.customTag,user360?.cp?.customTag),avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:Number(u360Edit.points)||0,manualBadges:u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean)}
      if(Object.keys(profilePatch(u360FormBaseline.current,after,user360?.cp||{}).after).length&&!window.confirm('فيه تعديلات في ملف المستخدم لسه متحفظتش. تتجاهل المسودة وتقفل؟'))return
    }
    setUser360(null);u360Target.current=null;u360OpenEpoch.current++
  }
  const userPanelRef=useModal(adminVisible&&!!user360,closeUserPanel)
  const commandRef=useModal(adminVisible&&cmdOpen,()=>setCmdOpen(false))
  const [previewKey,setPreviewKey]=useState(0)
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
  const [newFaqQ,setNewFaqQ]=useState('')
  const [newFaqQEn,setNewFaqQEn]=useState('')
  const [newFaqAEn,setNewFaqAEn]=useState('')
  const [newFaqA,setNewFaqA]=useState('')
  const [socialPostTitle,setSocialPostTitle]=useState('تحديث جديد في تطبيق رفيق')
  const [socialPostBody,setSocialPostBody]=useState('اعرف الأوراق والرسوم الرسمية، خطوط المترو والترددي، وتابع صحة أسرتك ومصحفك أوفلاين في تطبيق واحد.')
  const [socialPostTag,setSocialPostTag]=useState('رفيق · دليلك اليومي في مصر')

  const buildSettingsPayload=()=>({
    apkUrl:apk.trim(),
    playStoreUrl:playUrl.trim(),
    notice:notice.trim(),
    fbUrl:fbUrl.trim(),
    igUrl:igUrl.trim(),
    ttUrl:ttUrl.trim(),
    ytUrl:ytUrl.trim(),
    adsEnabled:adsOn,
    latestBuild:Number(latestBuild)||0,
    bundleUrl:bundleUrl.trim(),
    tariffsUpdatedAt:tariffsUpdatedAt.trim(),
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
    customAvatars,
    aiEnabled:aiOn,
    aiDailyFreeLimit:Math.max(1,Number(aiFreeLim)||5),
    aiDailyProLimit:Math.max(1,Number(aiProLim)||25),
    communityPointsRules:ptsCfg,
    playStoreEnabled:playOn,widgetsEnabled:widgetsOn,
    uiScale,
    badgeSize,
    landingCta:landingCta.trim(),
    landingBadge:landingBadge.trim(),
    landingNotice:landingNotice.trim(),
    landingShowMockups,
    landingShowPlans,
    landingShowFaq,
    landingShowSupport,
    proPriceMonthly:Math.max(1,Number(proPriceMonthly)||39),
    proPriceYearly:Math.max(1,Number(proPriceYearly)||299),
    defaultPrayerStyle,
    defaultAppTone,
    advicePolicy:sanitizeAdvicePolicy({enabled:advEnabled,maxPerDay:Math.max(0,Math.min(5,Math.round(Number(advMax))||0)),updateNotice:updNoticeOn,quiet:{enabled:advQuietOn,from:advQuietFrom,to:advQuietTo},categoryDefaults:advCats,updateText:updText}),
    prayerAudioOverrides,
    disabledTones,
    shareMessage:shareMsg.trim(),
    shareUrl:shareUrl.trim(),
    peakLive,
    labels:labelsCfg,
    communityTags:normalizeCommunityTags(communityTags),
    feedbackEnabled:fbOn,
    feedbackIntervalDays:Math.max(1,Number(fbDays)||3),
    customFaqs,
    customAdhkar,
    smartNotificationTemplates:smartTemplates
  })

  const addCustomAvatar=async event=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    if(file.size>10*1048576||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      setMsg('اختار JPEG أو PNG أو WebP أقل من 10 ميجابايت.')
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
      setCustomAvatars(existing=>existing.length>=20?existing:[...existing,{id:'ca_'+crypto.randomUUID(),url,public:false}])
      setMsg(customAvatars.length>=20?'وصلت لحد 20 أفاتار.':'الصورة اتقصّت واتضافت للمعاينة. اختار إظهارها في القائمة واحفظ الإعدادات.')
    }catch{setMsg('الصورة ما اتحمّلتش للمعاينة.')}
    finally{image?.close()}
  }

  const currentSettingsForm=()=>({...buildSettingsPayload(),...Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key+'En',(landingEnglish[key]||'').trim()]))})
  useEffect(()=>{if(settingsCapture.current){settingsForm.current=currentSettingsForm();settingsCapture.current=false}})
  const settingsDirty=settingsReady&&settingsForm.current&&Object.keys(changedSettings(settingsForm.current,currentSettingsForm())).length>0
  useAdminDraftProtection(!!settingsReview||!!settingsDirty,saving&&!!settingsReview)
  const proposeSettings=(section,keys)=>{
    if(!settingsReady||!settingsForm.current||pendingAction.current)return
    try{
      const all=currentSettingsForm(),after=changedSettings(settingsForm.current,all,keys)
      if(!Object.keys(after).length){setMsg('مفيش تغيير في الحقول المختارة.');return}
      if(after.tariffsSources&&Object.values(after.tariffsSources).some(source=>(source?.url||source?.verifiedAt)&&(!isValidHttpsUrl(source?.url)||!/^\d{4}-\d{2}-\d{2}$/.test(source?.verifiedAt||'')||Date.parse(source.verifiedAt)>Date.now())))throw Error('كل تعريفة موثقة محتاجة رابط HTTPS وتاريخ مراجعة صالح.')
      if(['fbUrl','igUrl','ttUrl','ytUrl','shareUrl'].some(key=>after[key]&&!isValidHttpsUrl(after[key])))throw Error('استخدم روابط HTTPS صالحة.')
      setSettingsError('');setSettingsReview({section,after,expected:settingsFieldSnapshot(settingsRaw.current,Object.keys(after))})
    }catch(e){setMsg(e.message)}
  }
  const saveAllSettings=(section='الإعدادات')=>proposeSettings(section,Object.keys(buildSettingsPayload()))
  const saveWebsiteSettings=()=>proposeSettings('الموقع',[...LANDING_COPY_KEYS,...LANDING_COPY_KEYS.map(key=>key+'En'),'landingShowMockups','landingShowPlans','landingShowFaq','landingShowSupport','fbUrl','igUrl','ttUrl','ytUrl','customFaqs','shareMessage','shareUrl','proPriceMonthly','proPriceYearly'])
  const confirmSettings=async()=>{
    if(pendingAction.current||!settingsReview||settingsError)return
    pendingAction.current=true;setSaving(true)
    try{const approved=settingsReview;await runTransaction(db,transaction=>commitSettingsPatch({transaction,ref:doc(db,'settings','app'),auditRef:doc(collection(db,'auditLog')),expected:approved.expected,after:approved.after,section:approved.section,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));settingsRaw.current={...settingsRaw.current,...approved.after};settingsForm.current={...settingsForm.current,...approved.after};setSettingsReview(null);setMsg('اتحفظت الحقول المعدّلة بس مع التدقيق. بقية إعدادات الخادم محفوظة.');invalidateRefCache()}
    catch(e){setSettingsError(e.message||'تعذر الحفظ. المسودة موجودة.')}
    finally{pendingAction.current=false;setSaving(false)}
  }

  const settingsLoadGuard=useRef({});settingsLoadGuard.current={review:settingsReview,dirty:settingsDirty}
  const loadStatic=async(reconnect=false,explicit,force=!!explicit)=>{
    const wanted=explicit||adminSourcesForTab(selectedTab)
    if(activeLoad.current){queuedLoad.current.push({wanted,force});return}
    activeLoad.current=true
    try{
    const requested=new Set(wanted.filter(key=>force||!sourceHasData(dataSnapshot.current.sources?.[key])))
    if(!requested.size)return
    if(requested.has('settings')&&(settingsLoadGuard.current.review||settingsLoadGuard.current.dirty&&!window.confirm('فيه إعدادات غير محفوظة. تتجاهلها وتعيد القراءة؟')))return
    const revision=++loadRevision.current
    setStaticLoading(true)
    if(requested.has('settings'))setSettingsReady(false)
    const canReadUsers=can(s,'outbound')||can(s,'tickets')
    const canReadPayments=can(s,'payments')||can(s,'settings')
    const canReadAi=can(s,'ai')||can(s,'settings')
    const availableSources={
      settings:async()=>{const snapshot=await getDocFromServer(doc(db,'settings','app'));return snapshot.data()??null},
      eventsTotal:()=>cnt(col('events')),
      installs:()=>cnt(query(col('events'),where('p','==','install'))),
      usersTotal:canReadUsers?()=>cnt(col('users')):null,
      staff:role==='owner'||role==='superadmin'?()=>rows(col('admins'),x=>({...x.data(),email:x.id})):null,
      users:canReadUsers?()=>rows(query(col('users'),orderBy('lastSeen','desc'),limit(1000)),x=>({...x.data(),uid:x.id})):null,
      events:()=>rows(query(col('events'),orderBy('ts','desc'),limit(200)),x=>x.data()),
      redemptions:can(s,'settings')?()=>rows(query(col('promoRedemptions'),limit(100)),x=>x.data()):null,
      payments:canReadPayments?()=>rows(query(col('paymentRequests'),orderBy('createdAt','desc'),limit(200)),x=>({id:x.id,...x.data()})):null,
      profiles:()=>rows(query(col('communityProfiles'),limit(1000)),x=>({uid:x.id,...x.data()})),
      ai:canReadAi?()=>rows(query(col('aiUsageLogs'),orderBy('ts','desc'),limit(100)),x=>x.data()):null,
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
    if(revision!==loadRevision.current){activeLoad.current=false;return}
    const previous=dataSnapshot.current,retained=(key,value)=>result[key]||{state:previous.sources?.[key]||'not_requested',value}
    const settings=retained('settings',settingsRaw.current),eventsTotal=retained('eventsTotal',previous.st?.events),installs=retained('installs',previous.st?.installs),usersTotal=retained('usersTotal',previous.st?.usersTotal),staff=retained('staff',previous.staff),users=retained('users',previous.users),events=retained('events',previous.events),redemptions=retained('redemptions',previous.redemptions),payments=retained('payments',previous.payReqs),profiles=retained('profiles',previous.cProfs),ai=retained('ai',null),tokens=retained('tokens',previous.tokensCount)
    const apd=settings.value||{}
    const apkUrl=apd.apkUrl||'',appNotice=apd.notice||''
    if(Object.hasOwn(result,'settings')&&sourceHasData(settings.state)){
      settingsRaw.current=apd;settingsCapture.current=true
      setSettingsReady(true)
      setAdvEnabled(apd.advicePolicy?.enabled!==false);setAdvMax(Number.isInteger(apd.advicePolicy?.maxPerDay)?apd.advicePolicy.maxPerDay:3);setUpdNoticeOn(apd.advicePolicy?.updateNotice!==false);{const sp=sanitizeAdvicePolicy(apd.advicePolicy);setAdvQuietOn(sp.quiet.enabled);setAdvQuietFrom(sp.quiet.from);setAdvQuietTo(sp.quiet.to);setAdvCats(sp.categoryDefaults);setUpdText(sp.updateText)};setApk(apkUrl);setNotice(appNotice);setPlayUrl(apd.playStoreUrl||'');setFbUrl(apd.fbUrl||'');setIgUrl(apd.igUrl||'');setTtUrl(apd.ttUrl||'');setYtUrl(apd.ytUrl||'');setAdsOn(!!apd.adsEnabled);setLatestBuild(String(apd.latestBuild||''));setBundleUrl(apd.bundleUrl||'');setTariffsUpdatedAt(apd.tariffsUpdatedAt||'');setTariffsSources(apd.tariffsSources||{});setRadioOverride(apd.radioStreamOverride||'');setLandingTitle(apd.landingTitle||'');setLandingSubtitle(apd.landingSubtitle||'');setWelcomeTitle(apd.welcomeTitle||'');setDisabledTabs(Array.isArray(apd.disabledTabs)?apd.disabledTabs:[]);setProThemes(Array.isArray(apd.proThemes)?apd.proThemes:APP_THEMES.filter(t=>t.proOnly).map(t=>t.id));setMetroLine4On(!!apd.metroLine4Enabled);setMinUnameLen(String(apd.minUsernameLen||5));setVaultDays(Array.isArray(apd.vaultAlertDays)?apd.vaultAlertDays.join(','):'30,15,1,0');setCustomAvatars(Array.isArray(apd.customAvatars)?apd.customAvatars:[]);setCustomFaqs(Array.isArray(apd.customFaqs)?apd.customFaqs:[]);setCustomAdhkar(Array.isArray(apd.customAdhkar)?apd.customAdhkar:[]);setSmartTemplates(Array.isArray(apd.smartNotificationTemplates)&&apd.smartNotificationTemplates.length?apd.smartNotificationTemplates:DEFAULT_SMART_TEMPLATES);setAiOn(apd.aiEnabled!==false);setAiFreeLim(String(apd.aiDailyFreeLimit||5));setAiProLim(String(apd.aiDailyProLimit||25));setPtsCfg({post:0,comment:0,like:1,bestAnswer:15,usefulPost:10,radarApproved:25,qualifiedLike:1,correctReport:10,recipientDailyLikes:5,dailyActionCap:10,dailyLikeCap:25,referralInviter:15,referralInvitee:5,...(apd.communityPointsRules||{})});setPlayOn(!!apd.playStoreEnabled);setWidgetsOn(apd.widgetsEnabled!==false);setUiScale(apd.uiScale||'normal');setBadgeSize(apd.badgeSize||'tiny');setLandingCta(apd.landingCta||'');setLandingBadge(apd.landingBadge||'');setLandingNotice(apd.landingNotice||'');setLandingShowMockups(apd.landingShowMockups!==false);setLandingShowPlans(apd.landingShowPlans!==false);setLandingShowFaq(apd.landingShowFaq!==false);setLandingShowSupport(apd.landingShowSupport!==false);setProPriceMonthly(String(apd.proPriceMonthly||39));setProPriceYearly(String(apd.proPriceYearly||299));setDefaultPrayerStyle(apd.defaultPrayerStyle||'voice');setDefaultAppTone(apd.defaultAppTone||'tone1');setPrayerAudioOverrides({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:'',...(apd.prayerAudioOverrides||{})});setDisabledTones(Array.isArray(apd.disabledTones)?apd.disabledTones:[]);setShareMsg(apd.shareMessage||'');setShareUrl(apd.shareUrl||'https://rafeeq-eg.vercel.app/')
      setLandingEnglish(Object.fromEntries(LANDING_COPY_KEYS.map(key=>[key,typeof apd[key+'En']==='string'?apd[key+'En']:''])))
      if(Number(apd.peakLive||0)>peakLive)setPeakLive(Number(apd.peakLive));setLabelsCfg(apd.labels||{});setCommunityTags(Array.isArray(apd.communityTags)&&apd.communityTags.length?apd.communityTags:POST_TAGS);setFbOn(apd.feedbackEnabled!==false);setFbDays(String(apd.feedbackIntervalDays||3))
    }
    if(Object.hasOwn(result,'ai'))setAiStats(summarizeAiUsage(ai.value))
    const prev=dataSnapshot.current
    const nextData={...prev,
      st:{events:eventsTotal.value,installs:installs.value,usersTotal:usersTotal.value},
      staff:staff.value||[],users:users.value||[],events:events.value||[],redemptions:redemptions.value||[],
      payReqs:payments.value||[],cProfs:profiles.value||[],apk:sourceHasData(settings.state)?apkUrl:prev.apk,
      notice:sourceHasData(settings.state)?appNotice:prev.notice,tokensCount:tokens.value,
      usersLoaded:sourceHasData(users.state),paymentsLoaded:sourceHasData(payments.state),profilesLoaded:sourceHasData(profiles.state),
      sources:{...prev.sources,...Object.fromEntries(Object.entries(result).map(([key,entry])=>[key,entry.state]))}
    }
    dataSnapshot.current=nextData;setD(nextData)
    activeLoad.current=false
    setStaticLoading(false)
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
    if(selectedTab==='tickets'&&can(s,'tickets'))unsubs.push(onSnapshot(query(col('tickets'),orderBy('ts','desc'),limit(150)),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache)setD(p=>({...p,tickets:snap.docs.map(x=>({...x.data(),id:x.id})),ticketsLoaded:true}))},()=>setD(p=>({...p,ticketsLoaded:false}))))
    if(selectedTab==='msgs'&&can(s,'outbound'))unsubs.push(onSnapshot(query(col('messages'),orderBy('ts','desc'),limit(60)),snap=>setD(p=>({...p,msgs:snap.docs.map(x=>({...x.data(),id:x.id}))})),()=>{}))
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
    try{const out=await fn();invalidateRefCache();setMsg(out||'تم الحفظ بنجاح')}
    catch(e){setMsg('فشل: '+e.message)}
    finally{pendingAction.current=false;setSaving(false)}
  }
  const confirmDelete=(title,message,remove)=>setConfirmDlg({title,message,danger:true,onConfirm:()=>run(remove)})
  const moderateUser=(action,patch,success)=>run(async()=>{
    const targetUid=user360.u.uid,accountUid=auth.currentUser?.uid
    const snapshot=await getDocFromServer(doc(db,'communityProfiles',targetUid))
    if(!snapshot.exists())throw Error('ملف العضو مش موجود في القراءة الحالية.')
    const profile=snapshot.data(),mode=patch.mode,verify=action==='admin_verify',label=verify?(patch.verified?'توثيق الحساب':'إلغاء توثيق الحساب'):({ban:'حظر العضو',unban:'فك الحظر والكتم',mute_24h:'كتم24 ساعة'})[mode]
    if(!window.confirm(label+'\n'+(profile.displayName||profile.username||'بدون اسم')+'\n'+targetUid+'\nالحالة الحالية: '+(profile.banned?'محظور':'غير محظور')+' · الكتم: '+(profile.mutedUntil||'غير مسجل')+' · التوثيق: '+(profile.isVerified?'نعم':'لا')+'\n'+(verify?'تغيير علامة التوثيق فقط.':mode==='unban'?'بيتشال الحظر والكتم الحاليين.':mode==='ban'?'الحظر يستبدل الكتم الحالي.':'الكتم يستبدل الحظر الحالي ويبدأ من وقت الحفظ.')+'\nمفيش تغيير للنقاط أو حذف محتوى. القرار وسجل المراجعة يتحفظوا مع بعض. إلغاء من غير تغيير.'))return 'اتلغى إجراء العضو، مفيش تغيير.'
    if(auth.currentUser?.uid!==accountUid)throw Error('جلسة الإدارة اتغيّرت.')
    const expected=verify?{expectedVerified:{exists:Object.hasOwn(profile,'isVerified'),value:profile.isVerified??null}}:{expectedModeration:{banned:profile.banned??null,mutedUntil:profile.mutedUntil??null}}
    const result=await adminApi('/api/community',{action,targetUid,...patch,...expected})
    if(!result.ok)throw new Error(result.error||'تعذر تعديل المستخدم.')
    setUser360(row=>row?.u.uid===targetUid?{...row,cp:result.profile||{...row.cp,...(action==='admin_ban'?{banned:patch.mode==='ban',mutedUntil:result.mutedUntil}:{isVerified:result.isVerified})}}:row)
    return success
  })
  useEffect(()=>{document.documentElement.classList.toggle('dark',adminDark);try{localStorage.setItem('rfq_admin_dark',adminDark?'1':'0')}catch{}},[adminDark])
  useEffect(()=>{
    const onKey=e=>{if(!adminVisible)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!mobileNavOpen&&!user360){e.preventDefault();setCmdOpen(v=>!v)}}
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[adminVisible,mobileNavOpen,user360])
  const shell=c=><div className={(adminDark?'dark ':'')+'rf-admin-shell min-h-screen bg-paper p-4 text-nile dark:bg-night dark:text-slate-100'} dir={lang==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-md">{c}</div></div>
  const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setMsg(e.message))
  if(loading)return shell(<p>جاري التحميل...</p>)
  if(s.error)return shell(<RoleSourceError retry={s.retry}/>)
  if(!user||!user.email)return shell(<div className="mt-[18vh] rounded-3xl border border-line bg-white p-8 text-center dark:border-night-line dark:bg-night-2"><img src="/icon.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl"/><h1 className="mt-4 text-xl font-bold">لوحة تحكم رفيق</h1><p className="mt-1 text-sm text-slate-500">للفريق المصرّح له فقط</p>
    <button className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-nile text-sm font-semibold text-white dark:bg-brand" onClick={login}>الدخول بحساب Google</button>{import.meta.env.VITE_FIREBASE_EMULATORS==='1'&&<button className="mt-2 h-10 w-full rounded-xl border border-dashed border-line text-xs font-semibold text-slate-500" onClick={()=>window.__rfqDevSignIn?.('iamahmedgamal.ag@gmail.com','local-dev-only-123').catch(e=>setMsg(e.message))}>دخول تجريبي على المحاكي المحلي</button>}{msg&&<p className="mt-3 text-sm text-rose-600">{msg}</p>}</div>)
  if(!role)return shell(<div className="mt-24 text-center"><p className="mb-4">هذا الحساب ({user.email}) غير مصرّح له بالدخول.</p><button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>signOut(auth)}>تسجيل الخروج</button></div>)

  const top=role==='owner'||role==='superadmin'
  const openCount=d.tickets.filter(x=>x.status==='open').length
  const answeredCount=d.tickets.filter(x=>x.status==='answered').length
  // Navigation: [key, label, group]. Every page from earlier versions is still here.
  const NAV=[
    ['home','نظرة عامة','main',true],
    ['users','المستخدمون','main',can(s,'outbound')||can(s,'tickets')],
    ['tickets',`الدعم الفني`,'engage',can(s,'tickets'),openCount],
    ['community','المجتمع','engage',canUseCommunityAdmin(s)],
    ['msgs','الإشعارات والحملات','engage',can(s,'outbound')],
    ['ai','المساعد الذكي','engage',can(s,'ai')||can(s,'settings')],
    ['referrals','الدعوات','engage',can(s,'analytics')||can(s,'settings')],
    ['services','الخدمات الحكومية','content',true],
    ['prices','أسعار الخدمات','content',can(s,'services')],
    ['radar','الرادار واستخراج البيانات','content',can(s,'services')],
    ['automation','المهام التلقائية','content',can(s,'services')||can(s,'settings')],
    ['data','استيراد ومراجعة الدليل','content',can(s,'catalog')],
    ['transit','المواصلات المجتمعية','content',can(s,'catalog')],
    ['products','دليل المنتجات والبدائل','content',can(s,'catalog')||can(s,'services')],
    ['schools','المدارس','content',can(s,'catalog')||can(s,'services')],
    ['family','الأسرة والخزنة','content',can(s,'catalog')],
    ['promos','الاشتراكات والمدفوعات','revenue',can(s,'settings')||can(s,'payments')],
    ['releases','الإصدارات والتحديثات','product',can(s,'settings')],
    ['profileAssets','استوديو أصول البروفايل','product',can(s,'settings')],
    ['cards','استوديو بطاقات رفيق','product',can(s,'settings')],
    ['website','الموقع','product',can(s,'settings')],
    ['audio','الأذان والنغمات','product',can(s,'settings')],
    ['export','تصدير بيانات العملاء','system',role==='owner'],
    ['health','التكاملات وسجل التدقيق','system',top],
    ['staff','المشرفون والصلاحيات','system',top],
    ['live','التحكم المباشر','product',can(s,'settings')],
    ['siteContent','محتوى الموقع والقطارات','product',can(s,'settings')],
    ['appContent','محتوى الخدمات والأسرة والسفر','product',can(s,'settings')],
    ['rewards','متجر المكافآت','revenue',role==='owner'],
    ['entitlements','حدود Free وPro','revenue',can(s,'settings')],
    ['set','الإعدادات العامة','system',can(s,'settings')]
  ].filter(x=>x[3])
  const NAV_GROUPS=[['main','الرئيسية'],['engage','المستخدمون والتفاعل'],['content','المحتوى والبيانات'],['revenue','الإيرادات'],['product','المنتج'],['system','النظام']]
  const tabs=NAV.map(([k,l])=>[k,l])
  const TAB_ICONS={export:Download,users:UserRound,ai:Bot,referrals:Share2,releases:Rocket,home:LayoutDashboard,services:Landmark,prices:BadgeDollarSign,radar:Radio,automation:Activity,tickets:LifeBuoy,community:Users,msgs:Bell,health:Activity,staff:Shield,transit:Train,schools:GraduationCap,family:Baby,promos:Ticket,website:Globe,audio:Volume2,set:Settings}
  const groups=[
    [lang==='ar'?'نظرة عامة':'Overview',['home']],
    [lang==='ar'?'المستخدمون والمجتمع':'Users & Community',['tickets','community']],
    [lang==='ar'?'التشغيل والمحتوى والأتمتة':'Operations & Automation',['automation','radar','services','prices','transit','schools','family']],
    [lang==='ar'?'الاشتراكات والباقات':'Subscriptions & Promos',['promos']],
    [lang==='ar'?'النظام والتخصيص':'System & Customization',['website','audio','msgs','health','staff','set']]
  ]


  const resetTestAnalytics=async()=>{
    setConfirmDlg({title:'تصفير ذروة المتصلين',message:'هنبدأ حساب أعلى عدد للمتصلين من جديد.',onConfirm:()=>run(async()=>{
      await runTransaction(db,async transaction=>{transaction.set(doc(db,'settings','app'),{peakLive:0},{merge:true});transaction.set(doc(collection(db,'auditLog')),{action:'reset_peak_live',by:user.email,ts:serverTimestamp()})})
      setPeakLive(0)
      try{localStorage.removeItem('rfq_peak_live')}catch{}
      await loadStatic(false,['settings'])
    })})
  }
  const exportFullDashboardJson=()=>{
    const payload=dashboardReport(d)
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rafeeq-dashboard-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  const proUsersCount=(d.cProfs||[]).filter(x=>x.isPro).length
  const paymentSummary=summarizePayments(d.payReqs||[])
  const {EGP:totalEgp,USD:totalUsd}=paymentSummary
  const pendingPays=d.paymentsLoaded?paymentSummary.pendingCount:null
  const openUser360=async(uid,fresh)=>{
    if(!uid)return
    if(user360){setMsg('اقفل ملف المستخدم الحالي بعد مراجعة مسودته قبل فتح حساب آخر.');return}
    const epoch=++u360OpenEpoch.current,accountUid=auth.currentUser?.uid
    let u=fresh?.u,cp=fresh?.cp
    if(!fresh){
      setMsg('جاري قراءة حساب المستخدم من الخادم…')
      try{
        const [userSnapshot,profileSnapshot]=await Promise.all(['users','communityProfiles'].map(kind=>getDocFromServer(doc(db,kind,uid))))
        if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
        if(!userSnapshot.exists()&&!profileSnapshot.exists()){setMsg('الحساب مش موجود في القراءة الحالية. لم يتم فتح بيانات قديمة.');return}
        u={...(userSnapshot.exists()?userSnapshot.data():{}),uid};cp=profileSnapshot.exists()?profileSnapshot.data():undefined
      }catch{if(epoch===u360OpenEpoch.current)setMsg('ملف المستخدم ما اتأكدش من الخادم. حاول فتحه تاني؛ لم يتم فتح نسخة قديمة.');return}
    }
    if(epoch!==u360OpenEpoch.current||auth.currentUser?.uid!==accountUid)return
    setMsg('')
    if(user360?.u.uid!==uid)setUserPosts(null)
    setU360SaveStatus('')
    u360Target.current=uid
    setUser360({u,cp,readAt:new Date().toISOString()})
    setU360Edit({displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagText(cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,badges:(cp?.manualBadges||[]).join(', ')})
    u360FormBaseline.current={displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:customTagPatch(customTagText(cp?.customTag),cp?.customTag),avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,manualBadges:cp?.manualBadges||[]}
    setU360MsgTitle('')
    setU360MsgBody('')
  }
  const changeUserSubscription=action=>run(async()=>{
    const review=captureSubscriptionAction({uid:user360.u.uid,name:user360.cp?.displayName||user360.u.name||'',email:user360.u.email||'',action,days:u360Days})
    if(!window.confirm(subscriptionActionReview(review)))return 'اتلغى تغيير الاشتراك، مفيش تغيير.'
    const result=await adminApi('/api/promo',{action:review.action,uid:review.uid,...(review.action==='admin_extend'?{addDays:review.addDays}:{})})
    if(!result.ok)throw Error(result.error||'تعذر تغيير الاشتراك')
    const isPro=review.action==='admin_extend'
    setUser360(previous=>previous?.u.uid===review.uid?{...previous,cp:{...(previous.cp||{}),isPro,...(isPro?{proAppearanceUntil:result.expiresAt}:{proAppearanceUntil:''})}}:previous)
    await loadStatic(false,['profiles','payments'])
    return isPro?`تم منح/تمديد Pro (${review.addDays} يوم) للمستخدم المحدد.`:'تم سحب اشتراك Pro من المستخدم المحدد.'
  })
  const dbNeedle=dbQ.trim().toLowerCase()
  const mergedUsersMap={}
  ;(d.users||[]).forEach(u=>{if(u?.uid)mergedUsersMap[u.uid]=u})
  ;(d.cProfs||[]).forEach(cp=>{if(cp?.uid&&!mergedUsersMap[cp.uid])mergedUsersMap[cp.uid]={uid:cp.uid,name:cp.displayName||'',email:cp.email||''}})
  const dbMatches=dbNeedle?Object.values(mergedUsersMap).filter(u=>{
    const cp=(d.cProfs||[]).find(c=>c.uid===u.uid)
    return [u.name,u.email,u.uid,u.device,cp?.username,cp?.displayName].some(v=>String(v||'').toLowerCase().includes(dbNeedle))
  }).slice(0,15):[]

  const curNav=NAV.find(n=>n[0]===selectedTab)||NAV[0]
  const tab=curNav[0]
  const curGroup=(NAV_GROUPS.find(g=>g[0]===curNav[2])||[])[1]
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
    setTab(k)
    setMobileNavOpen(false)
    window.scrollTo({top:0})
  }
  const sidebar=<AdminNavigation sidebarCollapsed={sidebarCollapsed} NAV={NAV} NAV_GROUPS={NAV_GROUPS} TAB_ICONS={TAB_ICONS} tab={tab} go={go} user={user} role={role} onSignOut={()=>{if(allowAdminNavigation())signOut(auth)}}/>
  return <div className={(adminDark?'dark ':'')+'rf-admin-shell min-h-screen bg-paper text-nile dark:bg-night dark:text-slate-100'} dir={lang==='ar'?'rtl':'ltr'}>
    <a href="#admin-main" onClick={e=>{e.preventDefault();document.getElementById('admin-main')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">انتقل إلى المحتوى</a>
    <aside className={'rf-admin-sidebar fixed inset-y-0 z-40 hidden bg-nile lg:block '+(sidebarCollapsed?'w-[72px]':'w-[248px]')} style={{insetInlineStart:0}}>{sidebar}</aside>
    {mobileNavVisible&&<div className="fixed inset-0 z-50 lg:hidden" ref={mobileNavRef} role="dialog" aria-modal="true" aria-label="أقسام لوحة التحكم"><div className="absolute inset-0 bg-night/60" onClick={()=>setMobileNavOpen(false)}/><aside className="absolute inset-y-0 w-[min(320px,88vw)] bg-nile" style={{insetInlineStart:0}}><button type="button" onClick={()=>setMobileNavOpen(false)} className="absolute end-3 top-3 z-10 rounded-full bg-white/10 p-2 text-white" aria-label="إغلاق القائمة"><XIcon size={18}/></button>{sidebar}</aside></div>}
    <div className={sidebarCollapsed?'lg:ps-[72px]':'lg:ps-[248px]'}>
      <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 py-2 border-b border-line bg-white/90 px-4 backdrop-blur dark:border-night-line dark:bg-night-2/90 lg:px-6">
        <button type="button" onClick={()=>setMobileNavOpen(true)} className="rounded-lg p-2 hover:bg-paper lg:hidden dark:hover:bg-night" aria-label="القائمة"><Menu size={19}/></button>
        <button type="button" onClick={()=>setSidebarCollapsed(c=>!c)} className="hidden rounded-lg p-2 text-slate-500 hover:bg-paper lg:inline-flex dark:hover:bg-night" aria-label="طي القائمة">{sidebarCollapsed?<PanelRightOpen size={18}/>:<PanelRightClose size={18}/>}</button>
        <div className="min-w-0 flex-1"><p className="text-xs text-slate-500 dark:text-slate-400">{curGroup}</p><p className="break-words text-[15px] font-bold leading-snug">{curNav[1]}</p></div>
        <button type="button" onClick={()=>setCmdOpen(true)} className="hidden h-9 w-64 items-center gap-2 rounded-xl border border-line bg-paper px-3 text-[13px] text-slate-500 hover:border-brand/40 md:flex dark:border-night-line dark:bg-night"><Search size={15}/><span className="flex-1 text-start">بحث وأوامر</span><kbd className="rounded border border-line bg-white px-1.5 text-[10px] font-semibold dark:border-night-line dark:bg-night-2" dir="ltr">Ctrl K</kbd></button>
        <button type="button" onClick={()=>setCmdOpen(true)} className="rounded-lg p-2 hover:bg-paper md:hidden dark:hover:bg-night" aria-label="بحث"><Search size={18}/></button>
        <button type="button" onClick={()=>setLivePreviewOpen(v=>!v)} className={'hidden rounded-lg p-2 sm:inline-flex '+(livePreviewOpen?'bg-mint-wash text-brand dark:bg-brand/20':'hover:bg-paper dark:hover:bg-night')} title="معاينة التطبيق"><ChevronsUpDown size={18} className="rotate-90"/></button>
        <button type="button" onClick={()=>setAdminDark(v=>!v)} className="rounded-lg p-2 hover:bg-paper dark:hover:bg-night" aria-label="الوضع الليلي">{adminDark?<Sun size={18}/>:<Moon size={18}/>}</button>
      </header>
      <main id="admin-main" tabIndex={-1} className="rf-admin-main mx-auto min-w-0 max-w-[1400px] space-y-4 px-4 py-6 lg:px-8">
        {!['home','tickets','promos'].includes(tab)&&(openCount>0||pendingPays>0)&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brass/50 bg-brass/15 px-4 py-2.5 text-xs font-bold text-nile dark:text-brass">
          <span>تنبيهات تحتاج مراجعتك الآن: {openCount>0?`تذاكر مفتوحة (${openCount}) `:''}{pendingPays>0?`· طلبات دفع معلّقة (${pendingPays})`:''}</span>
          <div className="flex gap-1.5">
            {openCount>0&&<button type="button" onClick={()=>go('tickets')} className="rounded-xl bg-nile px-2.5 py-1 text-[11px] text-white">فتح التذاكر</button>}
            {pendingPays>0&&<button type="button" onClick={()=>go('promos')} className="rounded-xl bg-brand px-2.5 py-1 text-[11px] text-white">مراجعة الدفع</button>}
          </div>
        </div>}
        {msg&&<div role="status" className="flex items-start justify-between gap-3 rounded-xl border border-brand/25 bg-mint-wash px-4 py-2.5 text-[13px] font-medium text-nile dark:border-brand/30 dark:bg-brand/15 dark:text-white"><span>{msg}</span><button type="button" onClick={()=>setMsg('')} className="shrink-0 text-slate-500 hover:text-nile dark:hover:text-white" aria-label="إغلاق"><XIcon size={15}/></button></div>}

        {user360&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4" onClick={closeUserPanel}>
      <div ref={userPanelRef} role="dialog" aria-modal="true" aria-label="ملف المستخدم" className="w-full max-w-4xl max-h-[92vh] overflow-y-auto space-y-4 rounded-3xl bg-white p-3 sm:p-5 text-right shadow-2xl dark:bg-night-2" onClick={e=>e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-softgray pb-2 dark:border-night-line">
          <div className="min-w-0"><h3 className="font-extrabold text-base">ملف المستخدم: {user360.cp?.displayName||user360.u.name||'زائر'}</h3><p className="break-all text-xs text-slate-400" dir="ltr">{user360.u.email||'—'} · @{user360.cp?.username||'بدون يوزرنيم'} · كود الدعوة: {user360.cp?.referralCode||'—'} · مدعو من: {user360.cp?.referredBy||'مباشر'} · دعوات مطابقة في العينة: {d.profilesLoaded?(d.cProfs||[]).filter(x=>x.referredBy&&x.referredBy===user360.cp?.referralCode).length:'—'}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-brand">النقاط: {user360.cp?.points??'—'}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">المشاركات في العينة: {postsStatus==='ready'?u360Posts.length:'—'}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">المدفوعات في العينة: {d.paymentsLoaded?(d.payReqs||[]).filter(p=>p.uid===user360.u.uid).length:'—'}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">التذاكر في العينة: {d.ticketsLoaded?(d.tickets||[]).filter(t=>t.uid===user360.u.uid).length:'—'}</span>
          </div></div>
          <button onClick={closeUserPanel} className="shrink-0 whitespace-nowrap rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-night">إغلاق</button>
        </div>
        <div className="rounded-2xl border border-brand/25 bg-brand/5 p-3 text-xs leading-6" data-testid="user360-source-status"><p>هوية الحساب: <bdi className="break-all" dir="ltr">{user360.u.uid}</bdi></p><p>قراءة الملف من الخادم: <bdi dir="ltr" className="inline-block">{new Date(user360.readAt).toLocaleString('ar-EG',{timeZone:'Africa/Cairo',hour12:false})} القاهرة</bdi>. الأرقام المرتبطة أدناه من العينات الموضحة، مش إجماليات الحساب.</p>{!user360.cp&&<p className="text-amber-800 dark:text-amber-200">مفيش ملف مجتمع في القراءة دي. الباقة والنقاط والتوثيق غير معروفين، مش صفر أو مجاني مؤكد.</p>}</div>
        <nav aria-label="أقسام ملف المستخدم" className="sticky top-0 z-10 grid grid-cols-2 gap-2 rounded-xl bg-white py-2 dark:bg-night-2 sm:flex sm:flex-wrap">{[['profile','التخصيص والإجراءات'],['posts','منشورات المجتمع'],['payments','طلبات الدفع'],...(can(s,'tickets')?[['tickets','التذاكر']]:[])].map(([id,label])=><Button key={id} onClick={()=>userPanelRef.current?.querySelector('[data-user-section="'+id+'"]')?.scrollIntoView({block:'start'})}>{label}</Button>)}</nav>
        <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold text-brand">{!user360.cp?'غير معروف':user360.cp.isPro?'PRO':'مجاني'}</p><p className="text-[10px] text-slate-500">الاشتراك</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold">{user360.cp?.points??'—'}</p><p className="text-[10px] text-slate-500">نقاط المجتمع</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.appVersion?`v${user360.u.appVersion}`:'—'}</p><p className="text-[10px] text-slate-500">إصدار التطبيق</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.lastIp||'—'}</p><p className="text-[10px] text-slate-500">{user360.u.platform||'web'} · IP</p></div>
        </div>
        {user360.u.device&&<p className="rounded-xl bg-cream px-2.5 py-1.5 text-[10px] text-slate-500 dark:bg-night" dir="ltr">{user360.u.device}</p>}
        <Button disabled={saving} onClick={()=>run(async()=>{
          if(!window.confirm('إعادة قراءة الملف من الخادم هتستبدل مسودة الملف الحالية. تكمل؟'))return 'المسودة محفوظة.'
          const uid=user360.u.uid,[userSnapshot,snapshot]=await Promise.all(['users','communityProfiles'].map(kind=>getDocFromServer(doc(db,kind,uid))))
          if(!userSnapshot.exists()&&!snapshot.exists())throw Error('الحساب لم يعد موجودًا في القراءة الحالية.')
          const cp=snapshot.exists()?snapshot.data():{},u={...(userSnapshot.exists()?userSnapshot.data():{}),uid}
          if(u360Target.current!==uid)return 'اتغير الملف المفتوح، مفيش مسودة اتبدلت.'
          setUser360(x=>x?.u.uid===uid?{...x,u,cp:snapshot.exists()?cp:undefined,readAt:new Date().toISOString()}:x);setU360Edit({displayName:cp.displayName||u.name||'',username:cp.username||'',customTag:customTagText(cp.customTag),avatarId:cp.avatarId||'av_1',frameId:cp.frameId||'default',points:cp.points??0,badges:(cp.manualBadges||[]).join(', ')})
          u360FormBaseline.current={displayName:cp.displayName||u.name||'',username:cp.username||'',customTag:customTagPatch(customTagText(cp.customTag),cp.customTag),avatarId:cp.avatarId||'av_1',frameId:cp.frameId||'default',points:cp.points??0,manualBadges:cp.manualBadges||[]};setU360SaveStatus('اتقرت بيانات الملف من الخادم، وبدأت مسودة جديدة.');return 'اتحدث ملف المستخدم من الخادم.'
        })}>إعادة قراءة ملف المستخدم</Button>
        {u360SaveStatus&&<p role="status" className="rounded-xl border border-brand/30 p-3 text-xs leading-6">{u360SaveStatus}</p>}
        <p className="text-[11px] text-slate-500">الأعداد من البيانات المحمّلة، مش إجمالي نشاط الحساب. المنشورات20 في الدفعة مع تحميل التالي بترتيب الهوية، مش ترتيب زمني.</p>
        {u360Edit&&<div data-user-section="profile" className="scroll-mt-36 space-y-2.5 rounded-2xl border border-softgray p-3 dark:border-night-line">
          <p className="text-xs font-extrabold text-brand-deep dark:text-brand-mint">تخصيص الحساب (اختيار مرئي مباشر)</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">الاسم الظاهر</label><input className={inp} value={u360Edit.displayName} onChange={e=>setU360Edit({...u360Edit,displayName:e.target.value})} placeholder="الاسم الظاهر"/></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">اسم المستخدم (@username)</label><input className={inp} dir="ltr" value={u360Edit.username} maxLength={64} onChange={e=>setU360Edit({...u360Edit,username:e.target.value})} placeholder="username"/><p className="mt-1 text-[10px] text-slate-500">للإدارة: من1 إلى64 حرف إنجليزي أو رقم أو شرطة سفلية. الحجز فريد ومش بيتقص تلقائياً.</p></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">لقب مخصص (Tag)</label><input className={inp} value={u360Edit.customTag} onChange={e=>setU360Edit({...u360Edit,customTag:e.target.value})} placeholder="مثال: مؤسس، خبير معتمد" maxLength={30}/></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">نقاط المجتمع</label><input type="number" min="0" className={inp} value={u360Edit.points??0} onChange={e=>setU360Edit({...u360Edit,points:Number(e.target.value)||0})}/></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-[10px] font-bold text-slate-500">إطار الصورة</label><select className={inp} value={u360Edit.frameId||'default'} onChange={e=>setU360Edit({...u360Edit,frameId:e.target.value})}>{AVATAR_FRAMES.map(fr=><option key={fr.id} value={fr.id}>{fr.label}</option>)}</select></div>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-500">اختر الأفاتار (يشمل PRO و VIP):</label>
            <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl bg-paper p-2 dark:bg-night">
              <div className="col-span-full flex flex-wrap items-center gap-2 pb-1">
                <label className="cursor-pointer rounded-xl bg-brand/15 px-2.5 py-1 text-[10px] font-bold text-brand hover:bg-brand/25">
                  رفع صورة أفاتار مخصصة
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={addCustomAvatar}/>
                </label>
                {customAvatars.map(ca=><button type="button" key={ca.id} onClick={()=>setU360Edit({...u360Edit,avatarId:ca.url})} className={'rounded-full p-0.5 '+(u360Edit.avatarId===ca.url?'ring-2 ring-brand':'')}><AvatarSvg avatarId={ca.url} size="sm"/></button>)}
              </div>
              {AVATARS.map(av=><button type="button" key={av.id} title={av.label} onClick={()=>setU360Edit({...u360Edit,avatarId:av.id})} className={'flex flex-col items-center rounded-xl p-1 transition '+(u360Edit.avatarId===av.id?'ring-2 ring-brand bg-white dark:bg-night-2':'opacity-80 hover:opacity-100')}>
                <AvatarSvg avatarId={av.id} frameId={u360Edit.frameId||'default'} isPro={av.proOnly} size="sm"/>
                {av.vipOnly?<span className="mt-0.5 rounded bg-fuchsia-600 px-1 text-[8px] font-bold text-white">VIP</span>:av.proOnly?<span className="mt-0.5 rounded bg-brand-deep px-1 text-[8px] font-bold text-brand-gold">PRO</span>:null}
              </button>)}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-500">البادجات الممنوحة:</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(BADGE_DEFS).map(b=>{
                const curList=u360Edit.badges.split(',').map(x=>x.trim()).filter(Boolean)
                const has=curList.includes(b.id)
                return <button type="button" key={b.id} onClick={()=>{const next=has?curList.filter(x=>x!==b.id):[...curList,b.id];setU360Edit({...u360Edit,badges:next.join(', ')})}} className={'rounded-full px-2.5 py-1 text-[10px] font-bold transition '+(has?'ring-2 ring-brand '+b.color:'bg-paper text-slate-500 dark:bg-night')}>{has?'✓ ':''}{b.label}</button>
              })}
            </div>
          </div>
          {can(s,'settings')&&<div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-[10px] font-bold text-slate-500">إدارة اشتراك Pro (حدد عدد الأيام):</label>
            <div className="flex flex-wrap items-center gap-1.5">
              {[7,30,90,365].map(dn=><button type="button" key={dn} onClick={()=>setU360Days(dn)} className={'rounded-lg px-2 py-1 text-[10px] font-bold '+(Number(u360Days)===dn?'bg-brand text-white':'bg-white dark:bg-night-2')}>{dn} يوم</button>)}
              <input type="number" min="1" max="365" value={u360Days} onChange={e=>setU360Days(Math.max(1,Math.min(365,Number(e.target.value)||1)))} className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold dark:border-night-line dark:bg-night-2"/>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <button type="button" disabled={saving} onClick={()=>changeUserSubscription('admin_extend')} className={btn+' bg-brand-deep text-brand-gold'}>منح Pro ({u360Days} يوم) ★</button>
              <button type="button" disabled={saving} onClick={()=>changeUserSubscription('admin_revoke_sub')} className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'}>سحب Pro</button>
            </div>
          </div>}
          {(can(s,'tickets')||can(s,'settings'))&&<div className="grid grid-cols-2 gap-2">
            <Button disabled={saving||user360.cp?.banned} onClick={()=>moderateUser('admin_ban',{mode:'mute_24h'},'تم كتم المستخدم 24 ساعة في المجتمع.')}>كتم 24 ساعة</Button>
            <Button variant="danger" disabled={saving} onClick={()=>{
              const banned=!user360.cp?.banned
              moderateUser('admin_ban',{mode:banned?'ban':'unban'},banned?'تم حظر المستخدم.':'تم فك الحظر.')
            }}>{user360.cp?.banned?'فك الحظر':'حظر من المجتمع'}</Button>
            {can(s,'users')&&<Button className="col-span-2" disabled={saving} onClick={()=>{
              const verified=!user360.cp?.isVerified
              moderateUser('admin_verify',{verified},verified?'تم توثيق الحساب.':'تم إلغاء توثيق الحساب.')
            }}>{user360.cp?.isVerified?'إلغاء التوثيق':'توثيق الحساب'}</Button>}
          </div>}
          {can(s,'outbound')&&<div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-[10px] font-bold text-slate-500">إرسال رسالة / إشعار مباشر لهذا المستخدم:</label>
            <input className={inp} value={u360MsgTitle} onChange={e=>setU360MsgTitle(e.target.value)} placeholder="عنوان الرسالة (مثال: تفعيل حسابك)"/>
            <div className="flex flex-col gap-1.5 sm:flex-row">
              <input className={inp} value={u360MsgBody} onChange={e=>setU360MsgBody(e.target.value)} placeholder="نص الرسالة..."/>
              <Button className="shrink-0 whitespace-nowrap" variant="primary" disabled={saving||!u360MsgBody.trim()} onClick={()=>run(async()=>{
                const message=captureDirectMessage({uid:user360.u.uid,name:user360.cp?.displayName||user360.u.name||'',email:user360.u.email||'',title:u360MsgTitle,body:u360MsgBody})
                if(!window.confirm(directMessageReview(message)))return 'اتلغى إرسال الرسالة، المسودة لسه موجودة.'
                const messageRef=doc(col('messages')),auditRef=doc(col('auditLog'))
                return deliverDirectMessage({commit:async()=>{
                  await runTransaction(db,async transaction=>writeDirectMessage({transaction,messageRef,auditRef,message,actor:user.email,timestamp:serverTimestamp()}))
                  if(u360Target.current===message.uid){setU360MsgTitle('');setU360MsgBody('')}
                },notify:()=>adminApi('/api/notify',{uids:[message.uid],title:'رسالة من رفيق',body:'افتح رفيق لقراءة الرسالة.'})})
              })}>إرسال</Button>
            </div>
          </div>}
          <button type="button" disabled={saving} onClick={()=>run(async()=>{
            setU360SaveStatus('')
            const targetUid=user360.u.uid,afterForm={displayName:u360Edit.displayName,username:u360Edit.username,customTag:customTagPatch(u360Edit.customTag,user360.cp?.customTag),avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:Number(u360Edit.points)||0,manualBadges:u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean)},patch=profilePatch(u360FormBaseline.current||{},afterForm,user360.cp||{})
            if(!Object.keys(patch.after).length)return 'مفيش تعديل في الملف للحفظ.'
            if(!window.confirm('مراجعة تعديل ملف المستخدم: '+targetUid+'\nالحقول المتغيرة فقط. أي تغيير متزامن يوقف الحفظ.\n'+JSON.stringify({before:patch.expected,after:patch.after},null,2)))return 'اتلغى حفظ الملف، المسودة محفوظة.'
            const result=await adminApi('/api/community',{action:'admin_update_user',targetUid,...patch.after,expectedProfile:patch.expected,pointsReason:'تعديل إداري من لوحة التحكم ملف المستخدم'})
            if(!result.ok){setU360SaveStatus(result.error||'فشل التحديث');throw Error(result.error||'فشل التحديث')}
            setUser360(x=>x?.u.uid===targetUid?{...x,cp:result.profile}:x);if(u360Target.current===targetUid)u360FormBaseline.current=afterForm
            setU360SaveStatus('اتحفظت الحقول المعدّلة والتدقيق مع بعض.');await loadStatic(false,['profiles']);return 'اتحفظت الحقول المعدّلة والتدقيق مع بعض.'
          })} className={btn+' w-full bg-brand text-white'}>حفظ تعديلات المستخدم</button>
        </div>}
        <div data-user-section="posts" className="scroll-mt-36"><h4 className="mb-2 text-sm font-extrabold">نشاط المجتمع</h4></div>
        {postsStatus==='loading'&&<p role="status" className="text-xs text-slate-500">جاري تحميل منشورات المستخدم…</p>}
        {postsStatus==='error'&&<p role="status" className="text-xs text-rose-700 dark:text-rose-300">دفعة منشورات المستخدم ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين.</p>}
        <div className="flex flex-wrap gap-2"><Button disabled={postsStatus==='loading'} onClick={()=>loadUserPosts(false)}>تحديث منشورات المستخدم</Button>{userPosts?.uid===selectedUserUid&&userPosts.more&&<Button disabled={postsStatus==='loading'} onClick={()=>loadUserPosts(true)}>تحميل20 منشور تالي بالهوية</Button>}</div>
        {postsStatus==='ready'&&!u360Posts.length&&<p className="text-xs">مفيش منشورات في القراءة المؤكدة.</p>}
        {!!u360Posts.length&&<div><p className="text-xs font-bold mb-1">منشورات المستخدم المحمّلة ({u360Posts.length}،20 في الدفعة بترتيب الهوية، مش الأحدث):</p>
          {u360Posts.map(p=><div key={p.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-[11px] dark:bg-night">
            <span className="truncate flex-1">[{p.status||'active'}] {p.title||p.body?.slice(0,55)}</span>
            <button type="button" onClick={()=>run(async()=>{
              const accountUid=auth.currentUser?.uid,snapshot=await getDocFromServer(doc(db,'communityPosts',p.id))
              if(!snapshot.exists())throw Error('المنشور مش موجود في القراءة الحالية.')
              const post=snapshot.data()
              if(post.uid!==selectedUserUid)throw Error('كاتب المنشور مش الحساب المفتوح. مفيش قرار اتبعت.')
              if(!window.confirm('تأكيد حذف منشور المستخدم: '+(post.title||'بدون عنوان')+'\nالهوية: '+p.id+'\nالكاتب: '+post.uid+'\nالحالة: '+(post.status||'غير مسجلة')+'\n'+(post.body||'')+'\nهيختفي من المجتمع، وسجل الإدارة يظل محفوظًا. إلغاء بدون أي تغيير.'))return 'اتلغى حذف المنشور، مفيش تغيير.'
              if(auth.currentUser?.uid!==accountUid)throw Error('جلسة الإدارة اتغيّرت.')
              const result=await adminApi('/api/community',{action:'admin_moderate',targetType:'post',postId:p.id,status:'deleted',expectedContent:Object.fromEntries(['status','title','body','uid'].map(key=>[key,post[key]??null]))})
              if(!result.ok)throw new Error(result.error||'تعذر حذف المنشور')
              setUserPosts(previous=>previous?.uid===selectedUserUid?{...previous,items:previous.items.filter(post=>post.id!==p.id)}:previous)
            })} className="min-h-11 rounded-lg px-3 text-rose-600 font-bold shrink-0">حذف</button>
          </div>)}
        </div>}
        <div data-user-section="payments" className="scroll-mt-36"><h4 className="mb-2 text-sm font-extrabold">طلبات الدفع</h4>{!d.paymentsLoaded&&<p className="text-xs">عينة طلبات الدفع غير متاحة، مش معناها مفيش طلبات.</p>}</div>
        {d.paymentsLoaded&&<div><p className="text-xs font-bold mb-1">طلبات الدفع في العينة ({(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).length}):</p>
          {(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).map(r=><div key={r.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-[11px] dark:bg-night"><div className="min-w-0"><p className="font-bold">{r.planLabel||r.plan} · {r.amount} {r.currency} · <span className={r.status==='approved'?'text-emerald-600':r.status==='rejected'?'text-rose-600':'text-amber-600'}>{r.status||'pending'}</span></p>{(r.payerAccount||r.txRef)&&<p className="text-[10px] text-slate-500 truncate">{r.payerAccount||''} {r.txRef?`· ${r.txRef}`:''}</p>}</div>{isReceiptImage(r.receiptData)&&<img src={r.receiptData} alt="إيصال" className="h-10 w-10 shrink-0 rounded-lg border object-cover"/>}</div>)}
        </div>}
        {can(s,'tickets')&&<div data-user-section="tickets" className="scroll-mt-36"><p className="text-xs font-bold mb-1">التذاكر في العينة ({d.ticketsLoaded?(d.tickets||[]).filter(x=>x.uid===user360.u.uid).length:'غير متاحة'}، المعروض لحد5):</p>
          {(d.tickets||[]).filter(x=>x.uid===user360.u.uid).slice(0,5).map(x=><p key={x.id} className="text-[11px] rounded bg-cream p-1.5 mb-1 dark:bg-night">[{x.status}] {(x.text||'').slice(0,90)}</p>)}
        </div>}
        <div className="pt-2 border-t border-softgray dark:border-night-line">
          <p className="text-xs text-slate-600 dark:text-slate-300">حذف بيانات المستخدم متاح لصاحب الحساب من إعدادات التطبيق.</p>
        </div>
      </div>
    </div>}

        {cmdOpen&&<div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/70 p-4 pt-16 backdrop-blur-sm" onClick={()=>setCmdOpen(false)}>
          <div ref={commandRef} role="dialog" aria-modal="true" aria-label="بحث وأوامر" className="w-full max-w-lg rounded-3xl border border-line bg-white p-4 shadow-2xl dark:border-night-line dark:bg-night-2 space-y-3" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line pb-2 dark:border-night-line">
              <span className="text-xs font-extrabold text-nile dark:text-mint">⚡ لوحة الأوامر والانتقال الفوري (Command Palette)</span>
              <button type="button" onClick={()=>setCmdOpen(false)} className="rounded-lg bg-paper px-2 py-0.5 text-xs font-bold dark:bg-night">ESC ✕</button>
            </div>
            <input data-modal-initial-focus type="search" dir="auto" aria-label="ابحث عن قسم" className={inp} value={cmdQuery} onChange={e=>setCmdQuery(e.target.value)} placeholder="اكتب اسم القسم…"/>
            <div className="max-h-64 overflow-y-auto space-y-1 text-xs">
              {tabs.filter(([k,l])=>catalogSearchKey(l).includes(catalogSearchKey(cmdQuery))||k.includes(catalogSearchKey(cmdQuery))).map(([k,l])=>(
                <button key={k} type="button" onClick={()=>{go(k);setCmdOpen(false);setCmdQuery('')}} className="flex w-full items-center justify-between rounded-xl bg-paper px-3 py-2 text-right font-bold hover:bg-mint-wash dark:bg-night dark:hover:bg-night-line">
                  <span>انتقال إلى قسم: {l}</span>
                  <span className="text-[10px] text-brand">فتح ←</span>
                </button>
              ))}
            </div>
          </div>
        </div>}

        {livePreviewOpen&&<div className="rounded-3xl border border-brand/40 bg-white p-4 shadow-lg dark:border-night-line dark:bg-night-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 dark:border-night-line">
            <div>
              <h3 className="text-sm font-extrabold text-nile dark:text-white">📱 معاينة التطبيق الحقيقي (المنشور حالياً)</h3>
              <p className="text-xs text-slate-500">هذا هو التطبيق نفسه كما يراه المستخدمون الآن. بعد أي حفظ اضغط «تحديث».</p>
            </div>
            <button type="button" onClick={()=>setLivePreviewOpen(false)} className="rounded-xl bg-paper px-3 py-1 text-xs font-bold dark:bg-night">إغلاق المعاينة</button>
          </div>
          <div className="flex flex-col items-center gap-2">
            <iframe key={previewKey} title="معاينة التطبيق" src="/?admin_preview=1" className="h-[640px] w-[360px] max-w-full rounded-[28px] border-4 border-nile bg-white shadow-lg"/>
            <button type="button" onClick={()=>setPreviewKey(k=>k+1)} className="rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-white">تحديث المعاينة</button>
          </div>
        </div>}

        <ConfirmModal open={!!settingsReview} title={'مراجعة '+(settingsReview?.section||'الإعدادات')} confirmText="تأكيد حفظ الحقول" confirmDisabled={saving||!!settingsError} cancelDisabled={saving} error={settingsError} onCancel={()=>{if(!saving){setSettingsReview(null);setSettingsError('')}}} onConfirm={confirmSettings} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-all"><span className="block">الحقول المعدّلة فقط. أي تغيير متزامن في واحد منها يوقف الحفظ. الإلغاء يحتفظ بالمسودة. الإعدادات والتدقيق يتحفظوا مع بعض.</span><span dir="ltr" className="block whitespace-pre-wrap text-left">{JSON.stringify({before:settingsReview?.expected,after:settingsReview?.after},null,2)}</span></span>}/>
        <ConfirmModal open={!!confirmDlg} danger={confirmDlg?.danger} title={confirmDlg?.title} message={confirmDlg?.message} onCancel={()=>setConfirmDlg(null)} onConfirm={()=>{const fn=confirmDlg?.onConfirm;setConfirmDlg(null);fn?.()}}/>
        <ErrorBoundary resetKey={tab} lang={lang} onHome={()=>go('home')}>
          <Suspense fallback={<div role="status" className="rounded-2xl border border-line bg-white p-8 text-center text-sm dark:border-night-line dark:bg-night-2">جاري تحميل القسم…</div>}>
          {tab==='home'&&<div className="space-y-4">
            <AdminOverview allowedTabs={NAV.map(([key])=>key)} d={d} canReadAuthStats={can(s,'analytics')||can(s,'settings')} proUsersCount={proUsersCount} totalEgp={totalEgp} totalUsd={totalUsd} aiStats={aiStats} setTab={go} onRefresh={()=>loadStatic(false,['settings','eventsTotal','installs','usersTotal','users','profiles','payments','ai','tokens'])} lang={lang}/>
            <div className={card}>
              <button type="button" onClick={()=>setOpenSet(o=>({...o,dashTools:!o.dashTools}))} className="flex w-full items-center justify-between text-sm font-extrabold text-nile dark:text-mint">
                <span>تصدير البيانات وإدارة الإحصائيات</span>
                <span className="text-xs text-brand">{openSet.dashTools?'إخفاء ▲':'فتح ▼'}</span>
              </button>
              {openSet.dashTools&&<div className="mt-3 flex flex-wrap gap-2">
              {top&&<button className={btn+' bg-brand text-white'} onClick={exportFullDashboardJson}>تصدير ملخص الداشبورد (JSON)</button>}
              {d.usersLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-users-${today()}.csv`,['طريقة التسجيل','المنصة','الإصدار'],d.users.map(publicUserRow))}>تصدير ملخص المستخدمين (CSV)</button>}
              {d.paymentsLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-payments-${today()}.csv`,['الباقة','الطريقة','المبلغ','العملة','الحالة'],d.payReqs.map(publicPaymentRow))}>تصدير ملخص المدفوعات (CSV)</button>}
              {can(s,'tickets')&&d.ticketsLoaded&&<button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-tickets-${today()}.csv`,['الحالة'],d.tickets.map(publicTicketRow))}>تصدير ملخص التذاكر (CSV)</button>}
              {can(s,'settings')&&<button className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'} onClick={resetTestAnalytics}>تصفير ذروة المتصلين</button>}
            </div>}</div>
          </div>}

          {tab==='services'&&<AdminServices canEdit={can(s,'services')}/>}

          {tab==='radar'&&can(s,'services')&&<AdminRadar canPublishFamily={can(s,'catalog')||can(s,'settings')} canPublishTips={can(s,'outbound')}/>}
          {tab==='automation'&&(can(s,'services')||can(s,'settings'))&&<AdminAutomation canReviewSchools={can(s,'catalog')||can(s,'services')} canReviewCommunity={can(s,'community')} setMsg={setMsg}/>}
          {tab==='transit'&&can(s,'catalog')&&<AdminTransit/>}
          {tab==='promos'&&<AdminPromos canApprove={role==='owner'} managePricing={can(s,'settings')}/>}
          {tab==='tickets'&&can(s,'tickets')&&<AdminDesk onOpenUser={uid=>{const u=d.users.find(x=>x.uid===uid)||{uid,email:'',name:''};openUser360(u.uid||uid)}}/>}
          {tab==='community'&&canUseCommunityAdmin(s)&&<AdminCommunity onInspectUser={openUser360}/>}
          {tab==='msgs'&&can(s,'outbound')&&<div className="space-y-4"><NotifyTools setMsg={setMsg}/><AdminAudience canReadTickets={can(s,'tickets')}/></div>}
          {tab==='users'&&<AdminUsers d={d} loading={staticLoading} reload={()=>loadStatic(false,['users','profiles','usersTotal'])} openUser360={openUser360} exportCsv={exportCsv}/>}
          {tab==='ai'&&<AdminAI users={d.users||[]} profiles={d.cProfs||[]} openUser360={openUser360} exportCsv={exportCsv} aiOn={aiOn} setAiOn={setAiOn} aiFreeLim={aiFreeLim} setAiFreeLim={setAiFreeLim} aiProLim={aiProLim} setAiProLim={setAiProLim} onSave={()=>saveAllSettings('المساعد الذكي')} aiDiag={aiDiag} runDiagnostic={async()=>{setAiDiag('جاري الفحص…');const r=await adminApi('/api/ai',{action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'},30000);setAiDiag(r.ok&&r.answer?`يعمل — ${r.model||'Gemini'}`:`لا يعمل — ${r.reason||r.error||'سبب غير معروف'}${r.reason==='no_key'?' (أضف GEMINI_API_KEY في Vercel)':''}`)}}/>}
          {tab==='referrals'&&<AdminReferrals d={d} openUser360={openUser360}/>}
          {tab==='releases'&&<AdminReleases d={d} setMsg={setMsg}/>}
          {tab==='prices'&&can(s,'services')&&<AdminPrices/>}
          {tab==='export'&&role==='owner'&&<AdminCustomerExport/>}
          {tab==='health'&&top&&<AdminHealth/>}

          {tab==='staff'&&top&&<AdminStaff actorRole={role}/>}

          {tab==='schools'&&<div className="space-y-4">
            <PageHeader title="دليل المدارس" subtitle="راجع المدارس المضافة يدويًا أو حدّث دليل المصدر الخارجي."
              actions={<>{can(s,'services')&&<Button variant="primary" disabled={saving} onClick={()=>run(async()=>{
                const result=await adminApi('/api/sync-schools',{},60000)
                if(!result.ok||!Number.isInteger(result.count))throw new Error(result.error||'فشلت مزامنة دليل المدارس.')
                return `تمت مزامنة ${result.count} مدرسة من EgyptSchools.info.`
              })}>مزامنة دليل المدارس</Button>}
              {can(s,'settings')&&<Button onClick={()=>{setSetSub('app');setOpenSet(old=>({...old,patcher:true}));go('set')}}>فتح مستورد JSON</Button>}</>}/>
            <AdminSchools canEdit={can(s,'catalog')||can(s,'services')}/>
          </div>}
          {tab==='website'&&can(s,'settings')&&<div className="space-y-4">
            <PageHeader title="إعدادات الموقع" subtitle="عدّل النصوص والأقسام والروابط اللي بتظهر للزوّار."
              actions={<Button variant="primary" onClick={saveWebsiteSettings} disabled={saving||staticLoading||!settingsReady}>{saving?'جاري الحفظ…':'حفظ إعدادات الموقع'}</Button>}/>
            {!staticLoading&&!settingsReady&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">إعدادات الموقع ما اتحمّلتش. <Button size="sm" onClick={loadStatic}>حاول تاني</Button></p>}
            <Segmented value={websiteSection} onChange={setWebsiteSection} options={ [['copy','النصوص'],['sections','الأقسام والأسئلة'],['links','الروابط والأسعار']] }/>
            {websiteSection==='copy'&&<Card title="النصوص بالعربي والإنجليزي">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['landingTitle','العنوان الرئيسي',landingTitle,setLandingTitle],
                  ['landingSubtitle','الوصف الرئيسي',landingSubtitle,setLandingSubtitle],
                  ['landingNotice','شريط الإعلان',landingNotice,setLandingNotice],
                  ['landingBadge','شارة الإصدار',landingBadge,setLandingBadge],
                  ['landingCta','زر التحميل',landingCta,setLandingCta]
                ].map(([key,label,value,setValue])=><div key={key} className="grid gap-2 rounded-xl bg-paper p-3 dark:bg-night">
                  <label className="grid gap-1 text-xs font-bold">{label} بالعربي<input className={inp} value={value} onChange={e=>setValue(e.target.value)} /></label>
                  <label className="grid gap-1 text-xs font-bold">{label} بالإنجليزي<input className={inp} dir="ltr" lang="en" value={landingEnglish[key]||''} onChange={e=>setLandingEnglish(old=>({...old,[key]:e.target.value}))} /></label>
                </div>)}
              </div>
            </Card>}
            {websiteSection==='sections'&&<Card title="الأقسام والأسئلة الشائعة">
              <div className="grid gap-3 sm:grid-cols-2">
                {[[landingShowMockups,setLandingShowMockups,'معاينة الشاشات'],[landingShowPlans,setLandingShowPlans,'الباقات'],[landingShowFaq,setLandingShowFaq,'الأسئلة الشائعة'],[landingShowSupport,setLandingShowSupport,'أزرار الدعم']].map(([checked,setChecked,label])=>
                  <label key={label} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{label}</label>)}
              </div>
              <div className="mt-4 space-y-3 border-t border-line pt-4 dark:border-night-line">
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-bold">السؤال بالعربي<input className={inp} value={newFaqQ} onChange={e=>setNewFaqQ(e.target.value)} /></label>
                  <label className="grid gap-1 text-xs font-bold">الإجابة بالعربي<input className={inp} value={newFaqA} onChange={e=>setNewFaqA(e.target.value)} /></label>
                  <label className="grid gap-1 text-xs font-bold">السؤال بالإنجليزي<input className={inp} dir="ltr" lang="en" value={newFaqQEn} onChange={e=>setNewFaqQEn(e.target.value)} /></label>
                  <label className="grid gap-1 text-xs font-bold">الإجابة بالإنجليزي<input className={inp} dir="ltr" lang="en" value={newFaqAEn} onChange={e=>setNewFaqAEn(e.target.value)} /></label>
                </div>
                <Button disabled={!newFaqQ.trim()||!newFaqA.trim()||Boolean(newFaqQEn.trim())!==Boolean(newFaqAEn.trim())} onClick={()=>{
                  setCustomFaqs(old=>[...old,{id:'faq_'+Date.now(),q:newFaqQ.trim(),a:newFaqA.trim(),qEn:newFaqQEn.trim(),aEn:newFaqAEn.trim()}])
                  setNewFaqQ('');setNewFaqA('');setNewFaqQEn('');setNewFaqAEn('')
                }}>إضافة سؤال</Button>
                {!customFaqs.length&&<p className="text-xs text-slate-600 dark:text-slate-300">الموقع بيعرض الأسئلة الأساسية. تقدر تضيف سؤال خاص هنا.</p>}
                {customFaqs.map(fq=><div key={fq.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper p-3 dark:bg-night">
                  <span className="min-w-0 break-words text-sm">{fq.q}</span>
                  <Button variant="danger" size="sm" onClick={()=>setCustomFaqs(old=>old.filter(item=>item.id!==fq.id))}>إزالة من المسودة</Button>
                </div>)}
              </div>
            </Card>}
            {websiteSection==='links'&&<Card title="الروابط والأسعار الاحتياطية"
              subtitle="أسعار الباقات المعتمدة بتتعدل من الاشتراكات والمدفوعات. الموقع بيستخدم الأسعار هنا لو إعدادات التسعير المستقلة مش متاحة.">
              <div className="grid gap-3 sm:grid-cols-2">
                {[[fbUrl,setFbUrl,'فيسبوك'],[igUrl,setIgUrl,'إنستجرام'],[ttUrl,setTtUrl,'تيك توك'],[ytUrl,setYtUrl,'يوتيوب'],[shareUrl,setShareUrl,'رابط الدعوة']].map(([value,setValue,label])=>
                  <label key={label} className="grid gap-1 text-xs font-bold">{label}<input className={inp} dir="ltr" value={value} onChange={e=>setValue(e.target.value)} /></label>)}
                <label className="grid gap-1 text-xs font-bold">رسالة الدعوة ({'{CODE}'})<textarea className={inp} rows={2} value={shareMsg} onChange={e=>setShareMsg(e.target.value)}/></label>
                <label className="grid gap-1 text-xs font-bold">شهري احتياطي بالجنيه<input type="number" min="1" className={inp} value={proPriceMonthly} onChange={e=>setProPriceMonthly(e.target.value)} /></label>
                <label className="grid gap-1 text-xs font-bold">سنوي احتياطي بالجنيه<input type="number" min="1" className={inp} value={proPriceYearly} onChange={e=>setProPriceYearly(e.target.value)} /></label>
              </div>
            </Card>}

            <div className={card+' space-y-3'}>
              <h3 className="font-bold text-sm">🎨 مولّد بطاقات السوشيال ميديا التلقائي (Auto Social Media Card PNG 1080×1080)</h3>
              <p className="text-xs text-slate-500">صمّم وحمّل بوست سوشيال ميديا رسمي بهوية رفيق (أخضر نيلي + زمردي + ذهبي) جاهز للنشر على فيسبوك وإنستجرام بضغطة زر وبدون أي برامج تصميم.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={inp} value={socialPostTitle} onChange={e=>setSocialPostTitle(e.target.value)} placeholder="عنوان البوست الرئيسي"/>
                <input className={inp} value={socialPostTag} onChange={e=>setSocialPostTag(e.target.value)} placeholder="الشارة العلوية (Tag)"/>
                <textarea rows={2} className={inp+' sm:col-span-2'} value={socialPostBody} onChange={e=>setSocialPostBody(e.target.value)} placeholder="نص البوست التفصيلي..."/>
              </div>
              <button type="button" onClick={async()=>{
                const blob=await generateSocialPostCardPng({tag:socialPostTag,title:socialPostTitle,body:socialPostBody})
                await shareOrDownloadPngBlob(blob,`rafeeq-social-${today()}.png`,socialPostTitle||'بوست رفيق')
                setMsg('تم توليد وتحميل بطاقة السوشيال ميديا (1080×1080 PNG) بشعار وهوية رفيق بنجاح ✓')
              }} className={btn+' bg-nile text-white dark:bg-brand'}>تحميل بطاقة البوست (PNG 1080×1080) ⬇️</button>
            </div>
          </div>}

          {tab==='audio'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">🔊 إدارة أصوات الأذان ونغمات الإشعارات</h2>
              <p className="rounded-xl bg-paper p-2.5 text-xs leading-6 dark:bg-night" role="status">ملخص: {smartTemplates.filter(t=>t.enabled!==false).length} قالب مفعّل من {smartTemplates.length} · الحد {advEnabled?advMax:0} نصيحة يوميًا{advQuietOn?` · ساعات الهدوء ${advQuietFrom} إلى ${advQuietTo}`:''}. دي إعدادات القوالب، والجدولة الفعلية بتحصل على كل جهاز، ومش بتظهر هنا.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">نمط تنبيه الصلاة الافتراضي للمستخدمين الجدد:</label>
                  <select className={inp} value={defaultPrayerStyle} onChange={e=>setDefaultPrayerStyle(e.target.value)}>
                    {ADHAN_STYLES.map(st=><option key={st.id} value={st.id}>{st.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">نغمة إشعارات التطبيق الافتراضية:</label>
                  <select className={inp} value={defaultAppTone} onChange={e=>setDefaultAppTone(e.target.value)}>
                    {APP_TONES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">أصوات الصلوات الخمس (روابط بديلة اختيارية + معاينة):</p>
                {Object.entries(PRAYER_VOICES).map(([pk,pv])=><div key={pk} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="w-14 font-bold">{pv.label}</span>
                  <input className={inp+' flex-1'} dir="ltr" value={prayerAudioOverrides[pk]||''} onChange={e=>setPrayerAudioOverrides(p=>({...p,[pk]:e.target.value}))} placeholder={`افتراضي مدمج: ${pv.url}`}/>
                  <button type="button" onClick={()=>previewAdhanSound('cairo_abdulbasit','voice',undefined,pk)} className="rounded-xl bg-brand/10 px-2.5 py-1.5 font-bold text-brand">استماع 🔊</button>
                </div>)}
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نغمات إشعارات التطبيق المتاحة للمستخدم:</p>
                <div className="flex flex-wrap gap-2">
                  {APP_TONES.filter(t=>t.id!=='default').map(t=>{
                    const off=disabledTones.includes(t.id)
                    return <div key={t.id} className="flex items-center gap-1 rounded-xl border border-softgray bg-white px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night-2">
                      <button type="button" onClick={()=>previewRafeeqChime(t.id)} className="font-bold text-nile dark:text-mint">{t.label} 🔊</button>
                      <button type="button" onClick={()=>setDisabledTones(p=>off?p.filter(x=>x!==t.id):[...p,t.id])} className={'rounded-lg px-2 py-0.5 text-[10px] font-bold '+(off?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700')}>{off?'معطل':'مفعل'}</button>
                    </div>
                  })}
                </div>
              </div>
              <div><label className="mb-1 block text-xs font-bold">رابط إذاعة القرآن البديل (اختياري):</label><input className={inp} dir="ltr" value={radioOverride} onChange={e=>setRadioOverride(e.target.value)} placeholder="https://..."/></div>
              <button className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('إعدادات الأصوات والإشعارات')}>حفظ إعدادات الأصوات والإشعارات</button>
            </div>

            <div className={card+' space-y-3'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-sm">🧠 إدارة قوالب ومواعيد الإشعارات الذكية التلقائية (Smart Notifications Studio)</h2>
                  <p className="text-xs text-slate-500">تعمل تلقائياً على موبايلات المستخدمين حسب المواعيد المحددة، ويمكن لكل مستخدم ضبط كل فئة (بصوت / صامت / إيقاف).</p>
                </div>
                <button type="button" onClick={()=>setSmartTemplates(DEFAULT_SMART_TEMPLATES)} className="text-xs font-bold text-rose-600 underline">استعادة القوالب الافتراضية</button>
              </div>
              <div className="grid gap-2 rounded-2xl border border-softgray bg-paper p-3 text-xs dark:border-night-line dark:bg-night sm:grid-cols-3">
                <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={advEnabled} onChange={e=>setAdvEnabled(e.target.checked)}/>تفعيل النصائح والتنبيهات الذكية</label>
                <label className="flex items-center gap-2 font-bold">الحد الأقصى في اليوم<input className={inp+' !w-16'} type="number" min="0" max="5" value={advMax} onChange={e=>setAdvMax(e.target.value)}/></label>
                <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={updNoticeOn} onChange={e=>setUpdNoticeOn(e.target.checked)}/>إشعار هادي عند صدور تحديث</label>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-3 dark:border-night-line">
                  <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={advQuietOn} onChange={e=>setAdvQuietOn(e.target.checked)}/>ساعات هدوء افتراضية للنصائح</label>
                  <label className="flex items-center gap-2 font-bold">من<input className={inp+' !w-32'} type="time" value={advQuietFrom} onChange={e=>setAdvQuietFrom(e.target.value)}/></label>
                  <label className="flex items-center gap-2 font-bold">إلى<input className={inp+' !w-32'} type="time" value={advQuietTo} onChange={e=>setAdvQuietTo(e.target.value)}/></label>
                  <p className="text-[11px] text-slate-500 sm:col-span-3">دي القيم الافتراضية لمن لم يضبط ساعاته بنفسه. اختيار المستخدم المحفوظ على جهازه بيغلبها. الصلاة وتذكيراته بره الموضوع.</p>
                </div>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-5 dark:border-night-line">
                  {[['smartAdhkar','الأذكار'],['smartFasting','الصيام'],['smartServices','الخدمات'],['smartFamily','الأسرة'],['smartGeneral','عام']].map(([k,l])=><label key={k} className="flex flex-col gap-1 font-bold">{l}<select className={inp} value={advCats[k]} onChange={e=>setAdvCats(c=>({...c,[k]:e.target.value}))}><option value="sound">بصوت</option><option value="silent">صامت</option><option value="off">إيقاف</option></select></label>)}
                  <p className="text-[11px] text-slate-500 sm:col-span-5">الحالة الافتراضية لكل نوع نصائح لمن لم يختر بنفسه. اختيار المستخدم المحفوظ بيغلبها.</p>
                </div>
                <label className="flex flex-col gap-1 font-bold sm:col-span-3">نص إشعار التحديث (اختياري، 100 حرف، استخدم {'{version}'} للإصدار)<input className={inp} maxLength={100} value={updText} onChange={e=>setUpdText(e.target.value)} placeholder="الإصدار {version} جاهز. افتح رفيق وحدّث من حسابي."/></label>
                <p className="text-[11px] text-slate-500 sm:col-span-3">الصلاة وتذكيرات المستخدم نفسه (دوا وأسرة ووثائق) مش بتتأثر بالإعدادات دي. اضغط «حفظ إعدادات الأصوات والإشعارات» اللي فوق عشان تتطبق.</p>
              </div>
              {(()=>{
                const on=smartTemplates.filter(t=>t&&t.enabled!==false)
                const kept=pickAdviceTemplates(on,Math.max(0,Number(advMax)||0))
                const dropped=on.filter(t=>!kept.includes(t))
                return <p role="status" className={'rounded-xl px-3 py-2 text-[11px] font-bold '+(dropped.length?'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200':'bg-mint-wash text-nile dark:bg-brand/15 dark:text-mint')}>
                  التطبيق يرسل حد أقصى {advMax} نصائح في اليوم للمستخدم (مواقيت الصلاة وتذكيرات المستخدم نفسه مش محسوبة)، {advQuietOn?<>وبيوقفها بين {advQuietFrom} و{advQuietTo} ما لم يغيّر المستخدم ساعاته أو يقفل الهدوء،</>:<>وساعات الهدوء الافتراضية مقفولة (المستخدم يقدر يفعّلها)،</>} والحالة الافتراضية لكل فئة زي ما محدد فوق ومن غير ما المستخدم يختار.
                  {dropped.length?` القوالب دي لن تُرسل في الأيام المزدحمة: ${dropped.map(t=>t.title||t.id).join('، ')}.`:' كل القوالب المفعّلة داخل الحد.'}
                </p>
              })()}
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {smartTemplates.map((tpl,idx)=>(
                  <div key={tpl.id||idx} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-2 dark:border-night-line dark:bg-night">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-brand/15 px-2 py-0.5 text-[10px] font-extrabold text-brand dark:text-mint">{(SMART_NOTIF_CATEGORIES.find(c=>c.key===tpl.cat)||{}).label||tpl.cat}</span>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 font-bold text-[11px]">
                          <input type="checkbox" checked={tpl.enabled!==false} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,enabled:e.target.checked}:x))}/> مفعل
                        </label>
                        <button type="button" onClick={()=>setSmartTemplates(p=>p.filter((_,i)=>i!==idx))} className="text-rose-600 font-bold text-[11px]">حذف</button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input className={inp+' sm:col-span-2'} value={tpl.title||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,title:e.target.value}:x))} placeholder="عنوان الإشعار"/>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold">الساعة:</span>
                        <input type="number" min="0" max="23" className={inp} dir="ltr" value={tpl.hour??8} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,hour:Number(e.target.value)||0}:x))}/>
                        <span>:</span>
                        <input type="number" min="0" max="59" className={inp} dir="ltr" value={tpl.minute??0} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,minute:Number(e.target.value)||0}:x))}/>
                      </div>
                      <select className={inp} value={tpl.targetTab||'worship'} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,targetTab:e.target.value}:x))}>
                        {[['worship','يفتح: صلاتك والأذكار'],['family','يفتح: بيتك وولادك'],['services','يفتح: ورقك والمصالح'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات'],['community','يفتح: المجتمع']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                      </select>
                    </div>
                    <input className={inp} value={tpl.body||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,body:e.target.value}:x))} placeholder="نص الإشعار"/>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-dashed border-brand/40 bg-mint-wash/30 p-3 space-y-2 dark:bg-brand/10">
                <p className="text-xs font-extrabold text-nile dark:text-mint">+ إضافة قالب إشعار ذكي متكرر جديد</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <select className={inp} value={newTplCat} onChange={e=>setNewTplCat(e.target.value)}>
                    {SMART_NOTIF_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                  <select className={inp} value={newTplWeekday} onChange={e=>setNewTplWeekday(e.target.value)}>
                    {[['0','يومياً'],['1','كل أحد (تذكير صيام الاثنين)'],['4','كل أربعاء (تذكير صيام الخميس)'],['6','كل جمعة (الكهف والصلاة على النبي)']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <input type="number" min="0" max="23" className={inp} dir="ltr" value={newTplHour} onChange={e=>setNewTplHour(e.target.value)} placeholder="ساعة (0-23)"/>
                    <span>:</span>
                    <input type="number" min="0" max="59" className={inp} dir="ltr" value={newTplMin} onChange={e=>setNewTplMin(e.target.value)} placeholder="دقيقة"/>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className={inp+' sm:col-span-2'} value={newTplTitle} onChange={e=>setNewTplTitle(e.target.value)} placeholder="عنوان الإشعار الذكي"/>
                  <select className={inp} value={newTplTab} onChange={e=>setNewTplTab(e.target.value)}>
                    {[['worship','يفتح: صلاتك والأذكار'],['family','يفتح: بيتك وولادك'],['services','يفتح: ورقك والمصالح'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                  </select>
                </div>
                <input className={inp} value={newTplBody} onChange={e=>setNewTplBody(e.target.value)} placeholder="نص الإشعار الذكي..."/>
                <button type="button" onClick={()=>{
                  if(!newTplTitle.trim()||!newTplBody.trim())return
                  setSmartTemplates(p=>[...p,{id:'tpl_'+Date.now(),cat:newTplCat,enabled:true,hour:Number(newTplHour)||8,minute:Number(newTplMin)||0,weekday:Number(newTplWeekday)||0,title:newTplTitle.trim(),body:newTplBody.trim(),targetTab:newTplTab}])
                  setNewTplTitle('');setNewTplBody('')
                }} className={btn+' bg-nile text-white text-xs'}>+ إضافة للقوالب الذكية</button>
              </div>
              <button className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('قوالب الإشعارات الذكية')}>حفظ ومزامنة قوالب الإشعارات الذكية</button>
            </div>

            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">📿 إدارة الأذكار والأدعية السحابية (Adhkar & Istikhara Manager)</h2>
              <p className="text-xs text-slate-500">أضف أذكاراً أو أدعية جديدة لتظهر فوراً لجميع المستخدمين داخل قسم «صلاتك ← الأذكار» دون الحاجة لتحديث التطبيق.</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <select className={inp} value={newDhikrCat} onChange={e=>setNewDhikrCat(e.target.value)}>
                  {ADHKAR_CATS.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" min="1" max="100" className={inp} value={newDhikrCount} onChange={e=>setNewDhikrCount(e.target.value)} placeholder="عدد التكرار (مثلاً 1 أو 3)"/>
                <input className={inp} value={newDhikrRef} onChange={e=>setNewDhikrRef(e.target.value)} placeholder="المصدر / الفضل (مثلاً: صحيح مسلم)"/>
              </div>
              <textarea rows={2} className={inp} value={newDhikrText} onChange={e=>setNewDhikrText(e.target.value)} placeholder="نص الذكر أو الدعاء بالتشكيل..."/>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={()=>{
                  if(!newDhikrText.trim())return
                  setCustomAdhkar(p=>[...p,{id:'dhk_'+Date.now(),cat:newDhikrCat,text:newDhikrText.trim(),count:Math.max(1,Number(newDhikrCount)||1),ref:newDhikrRef.trim()||'أذكار رفيق'}])
                  setNewDhikrText('');setNewDhikrRef('');setNewDhikrCount('1')
                }} className={btn+' bg-nile text-white text-xs'}>+ إضافة الذكر للقائمة</button>
                <button type="button" onClick={()=>saveAllSettings('الأذكار السحابية')} className={btn+' bg-brand text-white text-xs'}>حفظ ونشر الأذكار السحابية ({customAdhkar.length})</button>
              </div>
              {customAdhkar.length>0&&<div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
                {customAdhkar.map(item=>(
                  <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-brand">[{item.cat}]</span> <span className="truncate">{item.text}</span> <span className="text-[10px] text-slate-400">({item.count}× · {item.ref})</span>
                    </div>
                    <button type="button" onClick={()=>setCustomAdhkar(p=>p.filter(x=>x.id!==item.id))} className="text-rose-600 font-bold">حذف</button>
                  </div>
                ))}
              </div>}
            </div>
          </div>}

          {tab==='family'&&can(s,'catalog')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">👶 إدارة إرشادات الأسرة والأطفال وتنبيهات الخزنة</h2>
              {can(s,'settings')&&<VaultAlertSettings/>}
              <AdminFamilyGuides canEdit={can(s,'catalog')}/>

            </div>
          </div>}

          {tab==='rewards'&&role==='owner'&&<AdminRewards/>}
          {tab==='data'&&<><Suspense fallback={null}><AdminCoverage/></Suspense><AdminCatalogImport services={can(s,'services')} settings={can(s,'settings')}/></> }
          {tab==='products'&&<AdminProducts canSetCriteria={can(s,'settings')}/>}
          {tab==='cards'&&<AdminCardsStudio/>}
          {tab==='profileAssets'&&<AdminProfileAssets/>}
          {tab==='siteContent'&&<AdminSiteContent/>}
          {tab==='appContent'&&can(s,'settings')&&<AdminAppContent/>}
          {tab==='live'&&<AdminLiveSettings key="liveControl" kind="liveControl"/>}
          {tab==='entitlements'&&<AdminLiveSettings key="entitlements" kind="entitlements"/>}
          {tab==='set'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">{lang==='en'?'App Settings & Remote Config':'إعدادات التطبيق والتحكم عن بُعد (Remote Config)'}</h2>
                <div className="flex flex-wrap gap-1.5">
                  {[['app','التطبيق والتحديثات'],['ui','المظهر والأقسام'],['content','الذكاء والأدوات'],['community','المجتمع والهاشتاجات']].map(([sk,sl])=>(
                    <button key={sk} type="button" onClick={()=>setSetSub(sk)} className={'shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold '+(setSub===sk?'bg-brand text-white':'bg-slate-100 text-slate-700 dark:bg-night dark:text-slate-200')}>{sl}</button>
                  ))}
                </div>
              </div>
              {setSub==='app'&&<div className="space-y-3">
              <div><label className="mb-1 block text-xs font-bold">رابط تحميل الـ APK المباشر (GitHub Releases)</label><input className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://github.com/.../releases/download/..."/></div>
              <div><label className="mb-1 block text-xs font-bold">رابط Google Play (عند النشر يتحول زر الموقع تلقائياً)</label><input className={inp} dir="ltr" value={playUrl} onChange={e=>setPlayUrl(e.target.value)} placeholder="https://play.google.com/store/apps/details?id=eg.rafeeq.app"/></div>
              <div><label className="mb-1 block text-xs font-bold">رسالة تنبيه عامة أعلى التطبيق (اختياري)</label><input className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder="اتركه فارغاً لإخفاء التنبيه"/></div>
              <p className="text-xs font-bold text-brand">الإصدار الحالي في التطبيق: v{APP_VERSION} (Build {APP_BUILD})</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><input className={inp} dir="ltr" type="number" value={latestBuild} onChange={e=>setLatestBuild(e.target.value)} placeholder="أحدث رقم بناء OTA (مثال: 175)"/><input className={inp} dir="ltr" value={bundleUrl} onChange={e=>setBundleUrl(e.target.value)} placeholder="رابط حزمة التحديث الداخلي dist.zip (اختياري)"/></div>
              <div><label className="mb-1 block text-xs font-bold">وصف تاريخ التعريفة للنسخ القديمة</label><input className={inp} value={tariffsUpdatedAt} onChange={e=>setTariffsUpdatedAt(e.target.value)} placeholder="مثال: نوفمبر 2026"/></div>
              <div className="space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
                <h4 className="text-sm font-bold">مصادر تعريفات المرافق</h4>
                <p className="text-xs">سجّل رابط التعريفة المطابقة للأرقام في الحاسبة وتاريخ مراجعتها. لو المصدر مفقود، الحاسبة هتعرض إن الأرقام محتاجة مراجعة.</p>
                {[['elec','الكهرباء'],['water','المياه'],['gas','الغاز']].map(([id,title])=><fieldset key={id} className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <legend className="text-xs font-semibold">{title}</legend>
                  <label className="text-xs">رابط المصدر<input type="url" dir="ltr" className={inp} value={tariffsSources[id]?.url||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],url:event.target.value}}))}/></label>
                  <label className="text-xs">تاريخ المراجعة<input type="date" className={inp} value={tariffsSources[id]?.verifiedAt||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],verifiedAt:event.target.value}}))}/></label>
                </fieldset>)}
              </div>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={adsOn} onChange={e=>setAdsOn(e.target.checked)}/> تفعيل الإعلانات (عند الجاهزية)</label>

              </div>}
              {setSub==='ui'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">تخصيص أسماء الأقسام والغرف (تعديل مباشر)</p>
                  <button type="button" onClick={()=>setLabelsCfg({})} className="text-[11px] font-bold text-rose-600 underline">استعادة الافتراضي</button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[['services','قسم المصالح (افتراضي: خلّص ورقك / ورقك)'],['transit','قسم المواصلات (افتراضي: أروح إزاي؟)'],['worship','قسم العبادات (افتراضي: صلاتك ومصحفك)'],['family','قسم الأسرة (افتراضي: بيتك وولادك)'],['community','اسم المجتمع (افتراضي: المجتمع)'],['bills','قسم الفواتير (افتراضي: فواتيرك بكام؟)'],['vault','قسم الخزنة (افتراضي: خزنة أوراقك)'],['schools','قسم المدارس (افتراضي: مدارس ولادك)'],['abroad','قسم الخارج (افتراضي: السفر والعملات)'],['room_services','غرفة مجتمع المصالح'],['room_transit','غرفة مجتمع المواصلات'],['room_family','غرفة مجتمع الأسرة']].map(([k,ph])=>(
                    <input key={k} className={inp} value={labelsCfg[k]||''} onChange={e=>setLabelsCfg(p=>({...p,[k]:e.target.value}))} placeholder={ph}/>
                  ))}
                </div>
              </div>


              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">إدارة هاشتاجات المجتمع (الفلاتر)</p>
                  <button type="button" onClick={()=>setCommunityTags(POST_TAGS)} className="text-[11px] font-bold text-rose-600 underline">استعادة الافتراضي</button>
                </div>
                <div className="space-y-1.5">
                  {communityTags.map((tg,idx)=>(
                    <div key={tg.id+idx} className="flex items-center gap-2">
                      <input className={inp} value={tg.label} onChange={e=>setCommunityTags(prev=>prev.map((x,i)=>i===idx?{...x,label:e.target.value}:x))} placeholder="اسم الهاشتاج"/>
                      <button type="button" onClick={()=>setCommunityTags(prev=>prev.filter((_,i)=>i!==idx))} className="shrink-0 rounded-xl bg-rose-100 px-2.5 py-2 text-[11px] font-bold text-rose-700">حذف</button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input className={inp} value={newTagLabel} onChange={e=>setNewTagLabel(e.target.value)} placeholder="هاشتاج جديد (مثال: نصيحة، تجربة، استفسار...)"/>
                  <button type="button" onClick={()=>{const lbl=newTagLabel.trim();if(!lbl)return;const id='tag_'+Date.now().toString(36);setCommunityTags(prev=>[...prev,{id,label:lbl,color:'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'}]);setNewTagLabel('')}} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">+ إضافة</button>
                </div>
              </div>

              </div>}
              {setSub==='content'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نافذة التقييم والدعم الدورية (Feedback Popup)</p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={fbOn} onChange={e=>setFbOn(e.target.checked)}/> تفعيل النافذة الدورية للمستخدمين</label>
                  <select className={inp+' w-auto'} value={fbDays} onChange={e=>setFbDays(e.target.value)}>
                    <option value="1">كل يوم (1 يوم)</option>
                    <option value="2">كل يومين (2 يوم)</option>
                    <option value="3">كل 3 أيام (افتراضي)</option>
                    <option value="7">مرة أسبوعياً (7 أيام)</option>
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">إدارة السمات والألوان (مجاني vs Pro)</p>
                <div className="flex flex-wrap gap-1.5">
                  {APP_THEMES.map(th=>{
                    const isP=proThemes.includes(th.id)
                    return <button type="button" key={th.id} onClick={()=>setProThemes(prev=>isP?prev.filter(x=>x!==th.id):[...prev,th.id])} className={'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold border '+(isP?'border-nile bg-nile text-white':'border-softgray bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-200')}>
                      <span className="h-3 w-3 rounded-full" style={{background:th.preview}}/>{th.label}: {isP?'PRO ★':'مجاني'}
                    </button>
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نصوص الترحيب وإخفاء/إظهار الأقسام</p>
                <input className={inp} value={welcomeTitle} onChange={e=>setWelcomeTitle(e.target.value)} placeholder="سؤال الترحيب في الرئيسية (افتراضي: إيه اللي محتاج تخلصه النهارده؟)"/>
                <div className="flex flex-wrap gap-1.5">
                  {[['services','المصالح'],['transit','المواصلات'],['worship','صلاتك'],['family','أسرتي'],['bills','الفواتير'],['vault','الخزنة'],['schools','المدارس'],['abroad','السفر'],['community','المجتمع'],['goals','الأهداف'],['emergency','الطوارئ']].map(([tid,tlbl])=>{
                    const hidden=disabledTabs.includes(tid)
                    return <button type="button" key={tid} onClick={()=>setDisabledTabs(prev=>hidden?prev.filter(x=>x!==tid):[...prev,tid])} className={'rounded-xl px-2.5 py-1 text-[11px] font-bold '+(hidden?'bg-rose-100 text-rose-700 line-through dark:bg-rose-950/40 dark:text-rose-300':'bg-white text-nile dark:bg-night-2 dark:text-slate-200')}>{hidden?'مخفي: ':'ظاهر: '}{tlbl}</button>
                  })}
                </div>
                <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-softgray/60 dark:border-night-line/60">
                  <div><label className="block text-[10px] font-bold text-slate-500 mb-1">أقل عدد حروف لليوزرنيم (3–10):</label><input type="number" min="3" max="10" className={inp} value={minUnameLen} onChange={e=>setMinUnameLen(e.target.value)}/></div>
                  {can(s,'settings')&&<label className="grid gap-1 text-xs font-bold">تنبيهات انتهاء مستندات الخزنة بالأيام<input className={inp} dir="ltr" value={vaultDays} onChange={e=>setVaultDays(e.target.value)} placeholder="30,15,1,0"/></label>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-extrabold text-nile dark:text-mint">المساعد الذكي (Gemini Free Tier + أوفلاين)</p>
                      <p className="text-[10px] text-slate-500">يعمل بحد يومي لكل مستخدم لحماية الباقة المجانية، ومعه بديل محلي أوفلاين.</p>
                    </div>
                    <button type="button" onClick={()=>setAiOn(v=>!v)} className={'shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-[11px] font-extrabold '+(aiOn?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{aiOn?'مفعل ✓':'معطل'}</button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><label className="block text-[10px] font-bold text-slate-500 mb-1">حد المجاني يومياً:</label><input type="number" min="1" max="50" className={inp} value={aiFreeLim} onChange={e=>setAiFreeLim(e.target.value)}/></div>
                    <div><label className="block text-[10px] font-bold text-slate-500 mb-1">حد البرو يومياً:</label><input type="number" min="1" max="200" className={inp} value={aiProLim} onChange={e=>setAiProLim(e.target.value)}/></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_generate_tips'})});const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر التوليد');return `تم توليد ${j.count} نصائح ذكية وحفظها للمراجعة.`})} className={btn+' bg-nile text-white'}>توليد 5 نصائح ذكية لبنك الإشعارات ✨</button>
                    <button type="button" onClick={async()=>{setAiDiag('جاري فحص اتصال Gemini...');try{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'})});const j=await r.json().catch(()=>({}));if(r.ok&&j?.answer)setAiDiag('✅ Gemini شغال ('+(j.model||'')+')');else setAiDiag('❌ تعذر الاتصال بـ Gemini: '+(j?.reason||j?.error||r.status)+(j?.reason==='no_key'?' (أضف GEMINI_API_KEY في إعدادات Vercel ثم أعد النشر)':''))}catch(e){setAiDiag('❌ خطأ شبكة: '+e.message)}}} className={btn+' bg-brand/10 text-brand'}>فحص اتصال Gemini AI 🔍</button>
                  </div>
                  {aiDiag&&<p className="text-[11px] font-bold text-nile dark:text-mint">{aiDiag}</p>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-nile dark:text-mint">أفاتارات مخصصة من الداشبورد ({customAvatars.length})</p>
                    <label className="cursor-pointer rounded-xl bg-brand px-2.5 py-1 text-[10px] font-bold text-white">+ إضافة صورة أفاتار
                      <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=128;c.height=128;c.getContext('2d').drawImage(img,0,0,128,128);const url=c.toDataURL('image/jpeg',0.75);setCustomAvatars(prev=>[...prev,{id:'ca_'+Date.now(),url,public:true}])};img.src=r.result};r.readAsDataURL(f)}}/>
                    </label>
                  </div>
                  {!!customAvatars.length&&<div className="flex flex-wrap gap-2">{customAvatars.map(ca=><div key={ca.id} className="flex items-center gap-1 rounded-xl bg-white p-1.5 border border-softgray dark:bg-night-2 dark:border-night-line">
                    <AvatarSvg avatarId={ca.url} size="sm"/>
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.map(x=>x.id===ca.id?{...x,public:!x.public}:x))} className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold dark:bg-night">{ca.public?'ظاهر في الاختيارات':'مخفي من الاختيارات'}</button>
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.filter(x=>x.id!==ca.id))} className="text-rose-500 text-[10px] font-bold px-1">✕</button>
                  </div>)}</div>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold text-nile dark:text-mint">الخط الرابع لمترو الأنفاق (الهرم — الفسطاط)</p>
                    <p className="text-[10px] text-slate-500">افتراضياً معطل لأنه تحت الإنشاء؛ فعّله فور التشغيل الرسمي ليظهر للجميع تلقائياً.</p>
                  </div>
                  <button type="button" onClick={()=>setMetroLine4On(v=>!v)} className={'shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold '+(metroLine4On?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{metroLine4On?'مفعل ✓':'معطل (تحت الإنشاء)'}</button>
                </div>
              </div>

              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">🏆 قواعد النقط في المجتمع (بدون خصم ديسلايك)</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[['post','بوست'],['comment','تعليق'],['like','لايك'],['usefulPost','منشور مفيد معتمد'],['qualifiedLike','تفاعل مؤهل'],['recipientDailyLikes','سقف التفاعلات المؤهلة يوميًا'],['radarApproved','اعتماد Radar'],['correctReport','بلاغ صحيح'],['bestAnswer','أفضل إجابة بالنظام القديم؛ الجديد من متجر المكافآت'],['dailyActionCap','سقف يومي'],['dailyLikeCap','سقف لايكات'],['referralInviter','نقاط الداعي'],['referralInvitee','نقاط المدعو'],['transitApprove','اعتماد خط مواصلات']].map(([k,lb])=>(
                    <label key={k} className="space-y-0.5"><span className="text-[10px] font-bold">{lb}</span><input type="number" className={inp} value={ptsCfg[k]??0} onChange={e=>setPtsCfg(p=>({...p,[k]:Number(e.target.value)||0}))}/></label>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-nile dark:text-mint">🤖 مراقبة اسأل رفيق (AI)</span>
                  <span className="text-[11px] font-bold text-slate-500">طلبات: {aiStats.total??'—'} · نجاح: {aiStats.ok??'—'} · محلي: {aiStats.fallback??'—'} · متوسط: {aiStats.avgMs==null?'—':aiStats.avgMs+'ms'}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={playOn} onChange={e=>setPlayOn(e.target.checked)}/>تفعيل زر تقييم Google Play</label>
                  <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={widgetsOn} onChange={e=>setWidgetsOn(e.target.checked)}/>تفعيل ويدجت الشاشة الرئيسية</label>
                  <select className="rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold dark:border-night-line dark:bg-night-2" value={uiScale} onChange={e=>setUiScale(e.target.value)}>
                    <option value="compact">حجم خط مدمج</option>
                    <option value="normal">حجم خط عادي</option>
                    <option value="large">حجم خط مريح</option>
                  </select>
                  <select className="rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold dark:border-night-line dark:bg-night-2" value={badgeSize} onChange={e=>setBadgeSize(e.target.value)}>
                    <option value="tiny">بادجات صغيرة جداً (افتراضي)</option>
                    <option value="small">بادجات صغيرة</option>
                    <option value="normal">بادجات عادية</option>
                  </select>
                </div>
              </div>

              </div>}
              <Button disabled={saving||staticLoading||!!settingsReview} onClick={()=>loadStatic(false,['settings'])}>إعادة قراءة الإعدادات من الخادم</Button>
              <button disabled={saving||staticLoading||!settingsReady||!!settingsReview} className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('الإعدادات العامة')}>{lang==='en'?'Save Settings':'حفظ الإعدادات'}</button>
            </div>

            <div className={card+' space-y-2.5'}>
              <p className="font-bold text-sm">استيراد JSON وCSV وتحديث البيانات</p>
              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">المستورد الموحد وتحديث JSON موجودين في مسار مراجعة الدليل: ملف أو لصق JSON، اختيار النوع، مراجعة الحقول والمصدر والفرق، ثم نشر الصفوف المختارة بس مع سجل وتعارض آمن. مفيش نشر فوري من غير مراجعة أو إضافة تواريخ تحقق تلقائية.</p>
              <Button disabled={!can(s,'catalog')} onClick={()=>go('data')}>فتح استيراد ومراجعة الدليل</Button>
              {!can(s,'catalog')&&<p className="text-xs">يحتاج صلاحية الدليل. تعديل الخدمات متاح حسب صلاحية الخدمات في قسمها.</p>}
            </div>
          </div>}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  </div>
    }
