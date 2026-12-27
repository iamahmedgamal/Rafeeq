import { englishUiText } from './utils/englishUiText.js'
import {privacyIdentity,privacySections} from './privacyCopy.js'
import {ticketKindLabel} from './utils/ticketLabels.js'
import {arDate} from './utils/dateFormat.js'
import { arCount } from './utils/arPlural'
import { REQUEST_TYPE_COUNT, UNPUBLISHED_TRIP_COUNT, REQUIRED_TRIP_COUNT } from './utils/arabicCount'
import HolidaysCard from './components/HolidaysCard'
import SupportChoiceDialog from './components/SupportChoiceDialog'
import SuggestionSheet from './components/SuggestionSheet'
import MySuggestions from './components/MySuggestions'
import {feedbackDue} from './utils/feedbackTiming.js'
import {tripToastText,TRIP_TOAST_MS} from './utils/tripNotice'
import SocialLinks from './components/SocialLinks'
import ConfirmHost from './components/ConfirmHost'
import { askConfirm } from './utils/askConfirm'
import { returnToGuest } from './utils/guestReturn'
import {mergeServiceRequestCases,mergeBundledRequestCases} from './utils/serviceRequestCases'
import {enforceNationalIdEligibility, ID_ELIGIBILITY_NOTICE} from './utils/nationalIdEligibility.js'
import {SERVICE_REQUEST_CASES} from './data/serviceRequestCases'
import Places from './components/Places'
import OfficesDirectory from './components/OfficesDirectory'
import OfficesDirectoryAll from './components/OfficesDirectoryAll'
import {mergeServiceCatalog,remoteServiceFields} from './utils/serviceCatalog'
import {latinDigitsDeep} from './utils/digits.js'
import {dynamicDuration} from './utils/feeDuration'
import {normalizeOptions,channelBadge,docText,docIf,docCondition,docCitation,docCitationUrl,sourceLabelWithDomain,channelLinkLabel,overlayVariants,overlayServices} from './utils/serviceTemplate'
import {submissionChannel,serviceChannel,UNSETTLED_LINE,feeCaveat,feeAskLine,papersFootnote} from './utils/submissionChannel'
import {catalogEvidence} from './utils/catalogEvidence'
import {feeStateOf,feeSourceHref,feeRowsForReader} from './utils/feeState'
import { profileAssets, visibleProfileAsset } from './utils/profileAssets'
import { cosmeticTargets, SEASONAL_BADGES } from './utils/cosmetics'
import { syncProExpiryNotices } from './utils/proNotices'
import { retireFamilyReminders } from './utils/retireFamilyReminders'
import { useRewardGrants } from './utils/rewardGrants'
import { usePublishedConfig } from './utils/publishedConfig'
import { uiTextMap } from './utils/uiText'
import { readCommunityProfile } from './utils/communityProfileRead'
import { publicCardsStudio } from './utils/cardsStudio'
import { useDailyCardNotifications } from './components/DailyCardHome'
import { entitlementPolicy } from './utils/entitlements'
import { liveConfiguration, liveSection, LIVE_SECTION_IDS } from './utils/liveControl'
import { parseAppDeepLink,deepLinkRouteFromParams } from './utils/appDeepLinks'
import { useModal } from './utils/useModal'
import { dismissActiveModal, hasActiveModal, hasPendingModalBack } from './utils/modalStack'
import { generateServiceSummaryCardPng, shareOrDownloadPngBlob } from './utils/familyCard'
import AiAssistant, { AskEntry } from './components/AiAssistant'
import { autoScheduleStartupReminders, notifyAppUpdate, requestAllNotificationPermissions } from './utils/notificationPrefs'
import { dueLiveNotice } from './utils/liveNotices'
import { readCachedPrayerSchedule } from './utils/prayerSchedule'
import { EN_EMERGENCY, pickLang, trEn } from './utils/i18nContent'
import { apiUrl } from './utils/apiBase'
import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react'
import { syncWithService } from './utils/quranPlayer'
import { motion } from './motion/motion.js'
// Explicit tab order for arrival direction: the screen compares the tab it is
// entering against the one it left, instead of sniffing the tab bar's classes.
const TAB_ORDER=['home','services','transit','worship','profile']
import {createPortal} from 'react-dom'
import {addDoc,collection,deleteDoc,doc,getDoc,getDocs,onSnapshot,orderBy,limit,query,serverTimestamp,setDoc,updateDoc,where,writeBatch,Timestamp} from 'firebase/firestore'
import {onAuthStateChanged} from 'firebase/auth'
import {googleErrorText,logGoogleSignInFailure,signInWithGoogle,signOutEverywhere} from './utils/googleAuth'
import {wipeVault} from './utils/vaultCrypto'
import {clearDeviceStorageKeepingOtherVaults,setVaultScope,vaultScopeFor} from './utils/vaultScope.js'
import {dropLegacyCopy,ensureVaultScope} from './utils/vaultMigrate.js'
import NotificationHealth from './components/NotificationHealth'
import { failureText } from './utils/failureText'
import {openNotificationSettings,getInstallReferrer} from './utils/nativeSystem'
import {feeEstimate,feeIsUnconfirmed,feeStateTag,formatFeeRange,tripFeeTotals,tripFeeRows,feeShareLine} from './utils/fees'
import {UPDATE_FALLBACK_URL,decideUpdateUi,releaseNotes,settleOfferedBuild,shouldShowWhatsNew} from './utils/releases'
import {publishedPlayListing} from './utils/playListing'
import SourcesPage from './components/SourcesPage'
import PfPage from './components/PfPage'
import IndependenceBanner from './components/IndependenceBanner'
import {serviceOfficialLinks} from './utils/officialLinks'
import {Wallet,BellOff,Ban,Gift,Copy,Palette,RefreshCw,LogOut,Trash2,Volume2,Smartphone,SunMoon,ArrowLeft,CheckSquare,Square,ShoppingBag,Landmark,Siren,User,Sun,Moon,ChevronDown,ChevronLeft,ChevronRight,ExternalLink,Phone,Download,MapPin,Lock,Baby,Train,BookOpen,GraduationCap,Globe,Search,MessageSquare,HelpCircle,Bell,Home,Star,ArrowUpDown,ArrowUp,ArrowDown,ShieldCheck,X,Target,Share2,Zap,Heart,Users,Syringe,Pill,Calendar,FileText,FolderOpen,TrendingUp,CheckCircle2,Clock,ArrowRight,LayoutGrid, Camera, Crown, Lightbulb} from 'lucide-react'
import {IcWallet,IcBag,IcCard,IcAsk,IcBolt,IcPapers,IcTransit,IcWorship,IcFamily,IcVault,IcSchool,IcEmergency,IcGoals,IcAbroad,IcHome,IcProfile} from './components/homeIcons'
import {loadRefCollection} from './utils/refCache'
import {runUserDataSync,startUserDataSync,RESTORED_EVENT} from './utils/userDataSyncRunner'
import {startSaveOnChange} from './utils/saveOnChange'
import {subscribeAppData} from './utils/appDataTick'
import {clearBasketNow} from './utils/basketClear'
import {writeTicket,writeTicketReply} from './utils/ticketWrite'
import {markBasketHeld} from './utils/basketAdoption'
import RankInsignia from './components/RankInsignia'
import RefStatus from './components/RefStatus'
import {auth,db,enablePush,ensureAuth,log,onForegroundPush,registerNativePushToken,syncUser} from './firebase'
import {BUILTIN,EMERGENCY} from './data/services'
import {tripsWithService,orphanTrips} from './utils/tripBasket'
import {docKey,missingTripDocs,tripDocs,tripRows} from './utils/tripPapers'
import {tripPapersCard} from './utils/dailyCardPersonal'
import {cairoDay} from './utils/dailyCards'
import {serviceSortKey} from './data/serviceOrder'
import {VARIANTS as BUILTIN_VARIANTS,VARIANTS_NOTE} from './data/variants'
import {visibleNote,stepsFor,stepsNotice,docsNotice,docsReadNote} from './utils/servicePapers'
import PaperGuide from './components/PaperGuide'
import {paperIssuer,paperIssuerId,paperOf,paperAuthority,classifyPaper,paperLooked} from './utils/paperGuide'
import {normalizeAppContent,mergeVariantOverrides,mergeEmergencyOverrides,prayerMethodOverrideMap} from './utils/appContent'
import {setPrayerMethodOverrides} from './data/prayerMethodParams'
import {maskedVariantFields,VARIANT_FIELD_LABELS} from './utils/variantMask'
import {DEV_NAME,INSTAPAY,PAYPAL,APK_URL,VAPID_KEY} from './config'
import HomeHub from './components/HomeHub'
import { SHARE_SITE, buildServiceShareCard, shareTextCard } from './utils/shareCard'
import GlobalSearch from './components/GlobalSearch'
import OfflineModeNotice from './components/OfflineModeNotice'
import SyncNotice from './components/SyncNotice'
import MushafOfflineBar from './components/MushafOfflineBar'
import {startMushafAutoWatch} from './utils/mushafOffline'
import NearestOffice from './components/NearestOffice'
import {searchWords, wordsHit} from './utils/searchWords'
import {getServiceGovernance} from './data/governance'
import {hasNearbyBlock} from './utils/serviceNearby'
import { isStoredUsername } from './utils/usernames'
import {canReplyToTicket,getTicketStatusMeta,getTicketReceiptKey} from './utils/tickets'
import {LoadingState,StatusBadge, EmptyState, ErrorState} from './components/ui/StateViews'
import LazySection from './components/ui/LazySection'
import ProGate from './components/ProGate'
import SubscriptionCard from './components/SubscriptionCard'
import {ProBanner,ProLockIcon,ProUpsellHost,openProUpsell,requestOpenSubscription,PRO_UPSELL_ENABLED} from './components/ProUpsell'
import {useSubscription} from './utils/pro'
import {filterMessagesForUser,getOrInitFirstSeenMs,toMillis} from './utils/inboxFilter'
import {nextScheduledAt,popupQuery,readAnnouncements,refreshAnnouncements} from './utils/inboxAnnouncements'
import {mergeTicketPages,olderPageExhausted} from './utils/ticketPages'
import {appSettingsState,publishAppSettings,publishAppSettingsFailure,subscribeAppSettings} from './utils/appSettingsSignal'
import {APP_BUILD,APP_VERSION,applyOtaOrStoreUpdate,checkForAppUpdate,downloadAndInstallApk,installedAppVersion,openUpdateInBrowser,ticketAppVersion} from './utils/updater'
import { STORE_BUILD } from './utils/buildFlavours'
import {WIDGET_DEFS,buildWidgetSnapshot,syncAllWidgets} from './utils/widgets'
const BillCalculator=lazy(()=>import('./components/BillCalculator'))
const Expenses=lazy(()=>import('./components/Expenses'))
import {getPlaceStatus,getGovernorate} from './utils/placeStatus'
import {haptic,HAPTIC_LEVELS,getHapticLevel,setHapticLevel} from './utils/haptics'
import {playNotificationChime,playReplySound} from './utils/soundFx'
import {ensurePermission,isNative,syncGroup} from './utils/reminders'
import {getCurrentCoords} from './utils/location'
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import FirstRunPermissions from './components/FirstRunPermissions'
import GoogleSignInButton from './components/GoogleSignInButton'
import { announceNotificationPermission, onNotificationPermission, readNotificationPermission, shouldAskForNotifications } from './utils/permissionTruth'
import {useAppLang,getSavedLang} from './utils/i18n'
import {ADHAN_STYLES,APP_TONES,MUEZZINS,SMART_NOTIF_CATEGORIES,DEFAULT_NOTIF_PREFS,DEFAULT_SMART_TEMPLATES,getAdvicePolicy,getNotifPrefs,previewAdhanSound,previewRafeeqChime,saveNotifPrefs,scheduleSmartNotifications,stopAdhanPreview,syncRemoteAudioConfig} from './utils/notificationPrefs'
import { copyFor, runtimeCopyFor, setRuntimeCopy } from './utils/notificationTemplates.js'
import { appTabIds, normalizeNavigationDocument } from './utils/navigationDocument.js'
import { loadNotificationCopyOverrides } from './utils/notificationCopy.js'
import AdhanPicker from './components/AdhanPicker'
import {withReferral,referralFromInstallReferrer,referralFromSearch,rememberOwnReferral,ownReferral} from './utils/referralLink'
import {pendingReferral,rememberReferral,claimPendingReferral} from './utils/pendingReferral'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS,EARNED_BADGE_IDS,EARNED_BADGE_PROGRESS,GENDERS,PRO_NAME_COLORS,getTierForPoints,normalizeUsername,pickDefaultAvatar,referralCodeForUid,suggestUsername,computeEarnedBadges} from './utils/communityProfile'
import AvatarSvg from './components/AvatarSvg'
import SectionTutorial,{hasTutorial} from './components/SectionTutorial'
import { liftForDark, nileHex } from './utils/nameColor'
import { useDailyCardToday } from './utils/dailyCardToday'
import {pushRecentSection} from './utils/recentSections'
import { normalizePlace, haversineKm } from './utils/placesSchema'
import { fillInviteCode } from './utils/inviteMessage'
import {InstaPayLogo,PayPalLogo} from './components/PayBrandLogos'
import {homeProfileText} from './utils/homeProfileI18n'

const ts = (ar, values) => trEn(ar, getSavedLang(), values)
const Vault=lazy(()=>import('./components/Vault'))
const RewardsCenter=lazy(()=>import('./components/RewardsCenter'))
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

function queueWorshipIntent(intent){
  ls.set('rfq_worship_intent',JSON.stringify(intent))
  window.dispatchEvent(new Event('rfq-worship-intent'))
}

// Pro name colours are picked for white cards. The profile header is dark, so use lighter tints of the same hue there.
const NAME_ON_DARK={'#D97706':'#FBBF24','#0D9488':'#5EEAD4','#0284C7':'#7DD3FC','#BE123C':'#FDA4AF','#7C3AED':'#C4B5FD'}
function Logo({s=56}){const tx=uiTextMap(usePublishedConfig('appContent',normalizeAppContent));return <img src="/icon.svg" width={s} height={s} alt={tx('logo-alt')} className="shrink-0 rounded-[28%] border border-transparent dark:border-night-line"/>}

// Legacy list kept for tests/serviceGroups.test.mjs; display order now comes from data/serviceOrder.js
export const SVC_PRIORITY=['id-card','birth-cert','passport','driving','car-license-renewal','criminal-record','marriage-doc','military-cert','ration-card','insurance','work-stub','tax-card','notary','case-data-inquiry','smart-electricity-meter','takaful','traffic-fines']
const SVC_CATS={
  'أحوال مدنية':['id-card','birth-cert','family-record','marriage-doc','death-cert','id-lost','address-change','criminal-record','marriage-cert','marriage-doc-copy','divorce-doc-mechanized','divorce-doc-copy','cairo-giza-civil-malls'],
  'مرور ومركبات':['driving','driving-renew','lost-driving-license','car-license-renewal','vehicle-inspection-renew','vehicle-license-lost','vehicle-first-license','vehicle-data-certificate','vehicle-ownership-transfer','traffic-fines','cairo-giza-traffic-units'],
  'جوازات وتجنيد':['passport','passport-renew','military-cert','travel-permit','travel-movements-cert','travel-declaration-family','cairo-giza-passport-offices'],
  'تأمينات وتموين':['insurance','work-stub','ration-card','integrated-card','post-services','ration-card-service','social-insurance-limits','social-insurance-print','work-stub-profession-change','work-stub-verify','takaful'],
  'توثيق وتوكيلات':['notary','legal-aid-notary','car-poa','marital-affairs-poa','notary-appointment-booking','property-dispositions-cert','mfa-attestation','civil-case-filing-lawyer','case-inquiries-lawyer','case-data-inquiry'],
  'ضرائب وأعمال':['tax-card','tax-card-extract','commercial-reg','gafi-company','e-invoice-receipt','work-permit','practice-license','skill-measure-cert','real-estate-tax','income-tax','iscore-bounced-cheques','iscore-credit-report','gafi-dsid3','gafi-dsid6'],
  'عدادات وفواتير':['smart-electricity-meter','power-bill-installment','water-meter-install','electricity-tariff','water-tariff','fuel-prices']
}
// Which paper is issued by which service: one table in utils/paperGuide.js, read by the estimate, the
// «محتاج ورق تاني الأول؟» fold and the paper page alike.
// «محتاج ورق تاني الأول؟» and the estimate read the same rule table the paper page reads, so a paper cannot
// be linked to one service on the page and a different one in the fold.

const lsJ=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
const lsS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const feeTag=feeStateTag
const feeNum=p=>{const n=parseInt(String(p).replace(/[^\d]/g,''),10);return isNaN(n)?null:n}
const cardCls='rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2'

const SVC_GROUPS={'id-card':['id-lost','address-change','cairo-giza-civil-malls'],'birth-cert':['family-record','death-cert','post-services'],passport:['passport-renew','cairo-giza-passport-offices','travel-movements-cert'],driving:['driving-renew','lost-driving-license','cairo-giza-traffic-units'],'car-license-renewal':['vehicle-inspection-renew','vehicle-license-lost','vehicle-first-license','vehicle-ownership-transfer','vehicle-data-certificate','car-poa'],'marriage-doc':['marriage-cert','marriage-doc-copy','divorce-doc-mechanized','divorce-doc-copy','marital-affairs-poa'],'military-cert':['travel-permit'],'ration-card':['ration-card-service'],insurance:['social-insurance-print'],'work-stub':['work-stub-profession-change','work-stub-verify','work-permit','skill-measure-cert','practice-license'],'tax-card':['tax-card-extract','e-invoice-receipt','commercial-reg','gafi-company','real-estate-tax'],notary:['legal-aid-notary','notary-appointment-booking','property-dispositions-cert','travel-declaration-family','mfa-attestation'],'case-data-inquiry':['civil-case-filing-lawyer','case-inquiries-lawyer'],'smart-electricity-meter':['power-bill-installment','water-meter-install'],takaful:['integrated-card']}
const SVC_GROUPED=new Set(Object.values(SVC_GROUPS).flat())
// The authority's conditions text can run to several thousand characters. The screen shows its opening and
// lets the reader open the rest, rather than printing a wall of text in the conditions block or the source panel.
function ClampText({text,limit=220}){
  const [open,setOpen]=useState(false)
  const full=String(text==null?'':text)
  if(full.length<=limit)return <>{full}</>
  return <>{open?full:full.slice(0,limit).trimEnd()+'… '}<button type="button" onClick={()=>setOpen(v=>!v)} className="font-bold text-brand dark:text-mint">{open?'اقفل':'اقرا الباقي'}</button></>
}
function Services({initialId,onClearInitial,remoteCfg={},onOpenCommunity,lang='ar'}){
  const [itemsBase,setItems]=useState(()=>BUILTIN.map(row=>latinDigitsDeep(row))),[research,setResearch]=useState(null),[openId,setOpenId]=useState(initialId||null),[stack,setStack]=useState([]),[view,setView]=useState('list'),[placesAsk,setPlacesAsk]=useState(0),[paper,setPaper]=useState(null)
  const [cloudFields,setCloudFields]=useState({})
  const [q,setQ]=useState(''),[cat,setCat]=useState(ts('الكل')),[catOpen,setCatOpen]=useState(false)
  const [favs,setFavs]=useState(()=>{const v=ls.getJson('rafeeq_fav_services',[]);return Array.isArray(v)?v:[]})
  const [feePick,setFeePick]=useState({})
  // Adding to مشاويري used to show nothing but the button label flipping. The toast says it once and fades.
  const [tripToast,setTripToast]=useState(null),tripToastTimer=useRef(null)
  const [clearAsk,setClearAsk]=useState(false)
  // Item 20: «أقرب مكتب ليا» asks this component for one office instead of unfolding the offices list.
  const [nearAsk,setNearAsk]=useState(0)
  const flashTrip=msg=>{setTripToast(msg);clearTimeout(tripToastTimer.current);tripToastTimer.current=setTimeout(()=>setTripToast(null),TRIP_TOAST_MS)}
  useEffect(()=>()=>clearTimeout(tripToastTimer.current),[])
  const toggleFav=(e,id)=>{e?.stopPropagation?.();haptic(8);const next=favs.includes(id)?favs.filter(x=>x!==id):[...favs,id];setFavs(next);ls.set('rafeeq_fav_services',JSON.stringify(next))}
  const [varPick,setVarPick]=useState(()=>lsJ('rfq_svc_var',{})),[docHave,setDocHave]=useState(()=>lsJ('rfq_svc_have',{})),[trips,setTrips]=useState(()=>{const v=lsJ('rfq_trips',[]);return Array.isArray(v)?v:[]})
  useEffect(()=>{if(initialId){setOpenId(initialId);setStack([]);setView('list');onClearInitial?.()}},[initialId])
  useEffect(()=>{loadRefCollection('services').then(fs=>{const merged=mergeServiceCatalog(BUILTIN,fs);if(merged){setItems(merged.map(row=>latinDigitsDeep(row)));setCloudFields(remoteServiceFields(fs))}}).catch(()=>{})},[])
  // Storing a basket that has rows in it is what makes this device one that has held a basket, and that
  // is the only evidence the one-time cleanup accepts before it deletes anything on the account.
  useEffect(()=>lsS('rfq_svc_var',varPick),[varPick]);useEffect(()=>lsS('rfq_svc_have',docHave),[docHave]);useEffect(()=>{lsS('rfq_trips',trips);if(trips.length)markBasketHeld(localStorage)},[trips])
  // A row that came down from the account has to reach this screen now, not on the next launch. The
  // sync announces what it restored, and the basket is one of the lists it can restore.
  useEffect(()=>{const onRestored=e=>{const cols=e?.detail?.collections||[];if(!cols.includes('expenses'))return;const v=lsJ('rfq_trips',[]);setTrips(Array.isArray(v)?v:[])};
    window.addEventListener(RESTORED_EVENT,onRestored);return()=>window.removeEventListener(RESTORED_EVENT,onRestored)},[])
  const appContent=usePublishedConfig('appContent',normalizeAppContent)
  const VARIANTS0=useMemo(()=>mergeServiceRequestCases(mergeVariantOverrides(BUILTIN_VARIANTS,appContent.items),itemsBase),[appContent,itemsBase])
  useEffect(()=>{let live=true;import('./data/serviceResearch').then(m=>{if(live)setResearch(m.SERVICE_RESEARCH)}).catch(()=>{});return()=>{live=false}},[])
  const VARIANTS=useMemo(()=>enforceNationalIdEligibility(mergeBundledRequestCases(overlayVariants(VARIANTS0,research),SERVICE_REQUEST_CASES)),[VARIANTS0,research])
  const allItems=useMemo(()=>overlayServices(itemsBase,VARIANTS0,research,cloudFields),[itemsBase,VARIANTS0,research,cloudFields])
  const items=useMemo(()=>allItems,[allItems])
  const byId=id=>items.find(x=>x.id===id)
  // «مشاويري» is counted, drawn and previewed from one list, so the number on the button, the rows on
  // the screen and the card on the home screen cannot disagree. See utils/tripBasket.js.
  const catalogHas=id=>allItems.some(x=>x.id===id)
  const liveTrips=tripsWithService(trips,byId)
  // A row the catalog has never heard of can never be opened or drawn again, so it is taken out of the
  // phone and out of the account once, with a tombstone, instead of sitting there counting itself.
  useEffect(()=>{const gone=orphanTrips(trips,catalogHas);if(!gone.length)return
    const keys=new Set(gone.map(r=>r.k));setTrips(current=>current.filter(r=>!keys.has(r.k)))
    import('./utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',gone,'rfq_trips')).catch(()=>{})},[trips,allItems])
  const sorted=[...items].sort((a,b)=>serviceSortKey(a.id)-serviceSortKey(b.id))
  const qWords=searchWords(q)
  const nq=qWords.length>0
  const rowSearchWords=s=>searchWords([s.name,pickLang(s,'name',lang),...(VARIANTS[s.id]||[]).map(v=>v.name)].filter(Boolean).join(' '))
  const rowHit=s=>wordsHit(rowSearchWords(s),qWords)
  const filtered=sorted.filter(s=>(nq||!SVC_GROUPED.has(s.id))&&(cat==='الكل'||SVC_CATS[cat]?.includes(s.id)||(SVC_GROUPS[s.id]||[]).some(id=>SVC_CATS[cat]?.includes(id)))&&(!qWords.length||rowHit(s)))
  const findDep=(t,cur)=>{const id=paperIssuerId(t,cur);return id?byId(id):null}
  const goSvc=id=>{setStack(s=>[...s,openId]);setOpenId(id);setView('list')}
  const back=()=>{if(stack.length){setOpenId(stack[stack.length-1]);setStack(s=>s.slice(0,-1))}else setOpenId(null)}
  // The paper page (19 Dec): a paper row used to be a tick box and a dead end — where the paper comes from, how it
  // is issued and what it costs were only reachable through the «محتاج ورق تاني الأول؟» fold, and only for the
  // papers that fold listed. The row itself now opens the three answers, from the checklist, the conditional
  // papers fold and the missing papers in «مشاويري», so every paper in the app has the same page behind it.
  const openPaper=(s,v,doc,from='list')=>{const p=paperOf(doc);setPaper({svcId:s?s.id:'',svcName:s?s.name:'',caseName:v?v.name:'',text:p.text,if:p.if,condition:p.condition,from});setView('paper')}
  const varsOf=s=>VARIANTS[s.id]||[]
  const curVarOf=s=>varsOf(s).find(v=>v.id===varPick[s.id])
  const docsRaw=(s,v)=>(v&&v.docs)||s.docs||[],docsOf=tripDocs,stepsOf=(s,v)=>{const rs=s.steps||[],vs=(v&&v.steps)||[];return vs.length>rs.length?vs:rs},feesOf=(s,v)=>feeRowsForReader((v&&v.fees)||s.fees||[])
  const dk=docKey
  const tripKey=(s,v)=>`${s.id}.${v?v.id:'x'}`
  const inTrip=(s,v)=>trips.some(t=>t.k===tripKey(s,v))
  const toggleTrip=(s,v)=>{haptic(10);const added=!inTrip(s,v);const row={k:tripKey(s,v),svc:s.id,name:s.name,v:v?v.id:null,fee:feePick[s.id]||0,feePicked:feePick[s.id]!=null};setTrips(t=>added?[...t,row]:t.filter(x=>x.k!==tripKey(s,v)))
    // The basket is on the account, so a row that only stops being here is a row the next restore
    // brings back. The delete travels as a tombstone, the way it does for every other list there.
    if(!added)import('./utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',[row],'rfq_trips')).catch(()=>{})
    flashTrip(tripToastText(added,s.name))}
  const tripToastEl=tripToast&&<div role="status" aria-live="polite" data-testid="trip-toast" className="rf-toast-down fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl bg-nile px-4 py-2.5 text-center text-xs font-bold text-white shadow-xl">{tripToast}</div>
  const doc=(t,i,have,s,v)=>{const key=dk(s,v,i),dep=findDep(docText(t),s.id)
    return <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-night-line">
      <button onClick={()=>setDocHave(p=>({...p,[key]:!p[key]}))} className="flex items-center gap-2 text-right">{docHave[key]?<CheckSquare size={18} className="text-emerald"/>:<Square size={18}/>}<span className={docHave[key]?'line-through opacity-60':''}>{t}</span></button>
      {dep&&!docHave[key]&&<button onClick={()=>goSvc(dep.id)} className="rounded-lg bg-emerald/15 px-2 py-1 text-xs font-bold text-brand-ink dark:text-mint">{ts('إزاي أطلعها؟')}</button>}
    </div>}

  if(view==='trips'){
    // نفس الحساب اللي بقى في utils/tripPapers، اللي بيستخدمه كمان كارت «ورق ناقص» — مكان واحد للقاعدة.
    const rows=tripRows(liveTrips,byId,varsOf).map(({trip,service,variant})=>({t:trip,s:service,v:variant}))
    // missingTripDocs reads {service, variant}, which is the shape tripRows returns; handing it the
    // screen's {t,s,v} rows gave it undefined and it threw on service.docs, so the whole «مشاويري»
    // screen crashed as soon as one errand was in the basket.
    const {missing}=missingTripDocs(tripRows(liveTrips,byId,varsOf),docHave)
    const {total,unknown}=tripFeeTotals(rows.map(({t,s,v})=>feesOf(s,v)[t.fee]||feesOf(s,v)[0]),feeNum)
    return <div className="space-y-3">
      <div className={cardCls+' flex items-center justify-between gap-2'}><button onClick={()=>setView('list')} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">{ts('رجوع')}</button><h2 className="flex-1 text-sm font-bold">{ts('مشاويري')}</h2>{!!rows.length&&<button type="button" data-testid="basket-clear" onClick={()=>{haptic(8);setClearAsk(true)}} className="text-xs font-bold text-slate-500 underline dark:text-slate-400">{ts('امسح سلة الحساب')}</button>}</div>
      <ConfirmModal open={clearAsk} danger title={ts("امسح سلة الحساب")} message={ts("هيتشال كل اللي في السلة على حسابك، ومش هيرجع.")} confirmText={ts("امسح")} cancelText={ts("إلغاء")} onConfirm={async()=>{setClearAsk(false);const r=await clearBasketNow();if(r?.ok){setTrips([]);flashTrip(ts('اتفضّت المشاويري'))}else flashTrip(r?.reason==='not-signed-in'||r?.reason==='no-client'?ts('محتاج تسجل دخول عشان تمسح من الحساب'):ts('مقدرناش نمسح سلة الحساب، جرّب تاني'))}} onCancel={()=>setClearAsk(false)}/>
      {!!rows.length&&(()=>{const gone=rows.some(r=>r.v?.removedVariant),n=Object.keys(missing).length,ready=!gone&&n===0
        return <section aria-label={ts("قبل ما تنزل")} className={cardCls+' space-y-1 text-sm'}>
          <p className="font-bold">{ts('قبل ما تنزل')}</p>
          <p className={ready?'text-emerald':'text-slate-600 dark:text-slate-300'}>{gone?ts('فيه حالة اتحذفت من الخدمة. افتحها وراجع الأوراق الأول.'):ready?ts('أوراقك كلها متعلّم عليها. راجع الرسوم قبل الدفع، لأنها بتتغير.'):ts('لسه ناقصك {count} {documents} من الأوراق المطلوبة. التفاصيل تحت.', {count: n, documents: n>10?ts('ورقة'):ts('ورق')})}</p>
        </section>})()}
      {!rows.length&&<EmptyState title={ts("مفيش مشاوير لسه.")} description={ts("افتح أي مصلحة، اختار اللي عايز تعمله، واضغط «ضيف لمشاويري».")} action={<button type="button" onClick={()=>setView('list')} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-xs font-bold text-white">{ts('افتح المصالح')}</button>}/>}
      {rows.map(({t,s,v})=>{const ds=docsOf(s,v),uncond=ds.map((_,i)=>i).filter(i=>!docIf(docsRaw(s,v)[i])),done=uncond.filter(i=>docHave[dk(s,v,i)]).length,f=feesOf(s,v)[t.fee]||feesOf(s,v)[0]
        return <div key={t.k} className={cardCls+' space-y-1.5 text-sm'}>
          <p className="font-bold">{s.name}{v?` — ${v.name}`:''}</p>
          {(()=>{const fr=tripFeeRows(f,t.feePicked===false&&feesOf(s,v).length>1);return <>
            <p className="text-xs text-slate-500">{englishUiText("الأوراق:", lang)}{" "}{v?.removedVariant?ts('مش محسوبة للحالة المحذوفة'):ts('{done} من {total}', {done: done, total: uncond.length})}</p>
            <p data-testid="trip-fee-amount" className="text-xs text-slate-500">{englishUiText("الرسوم:", lang)}{" "}{fr&&fr.amount?fr.amount:ts('غير معلنة')}{fr&&fr.tag?` · ${fr.tag}`:''}</p>
            {fr&&fr.variant&&<p data-testid="trip-fee-category" className="text-xs text-slate-500">{englishUiText("الفئة:", lang)}{" "}{fr.variant}{fr.defaultVariant?ts(' (الافتراضية)'):''}</p>}
          </>})()}
          <div className="flex gap-2 pt-1 text-xs"><button onClick={()=>{if(v)setVarPick(p=>({...p,[s.id]:v.id}));goSvc(s.id)}} className="rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-brand-ink dark:text-mint">{ts('افتح')}</button><button onClick={()=>{setTrips(x=>x.filter(y=>y.k!==t.k));import('./utils/syncDeletion.js').then(m=>m.tombstoneNow('expenses',[t],'rfq_trips')).catch(()=>{})}} className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">{ts('شيل')}</button></div>
        </div>})}
      {!!rows.length&&<div className={cardCls+' space-y-2 text-xs'}>
        <p className="text-sm font-bold">{rows.some(r=>r.v?.removedVariant)?ts('إجمالي الرسوم المتوقعة: غير متاح لوجود حالة محذوفة'):<>{englishUiText("إجمالي الرسوم المتوقعة:", lang)}{" "}{total}{" "}{englishUiText("ج.م", lang)}{unknown?` + ${arCount(unknown,UNPUBLISHED_TRIP_COUNT)}`:''}</>}</p>
        <p className="text-slate-500">{rows.some(r=>r.feePicked)?ts('الرقم تقديري حسب الفئة اللي اخترتها، والأسعار بتتغير فراجعها قبل الدفع.'):ts('الرقم تقديري على الفئة الافتراضية، والأسعار بتتغير فراجعها قبل الدفع.')}</p>
        <button onClick={()=>{haptic(10);const txt='مشاويري من تطبيق رفيق:\n'+rows.map(r=>'• '+r.s.name+(r.v?' ('+r.v.name+')':'')).join('\n')+'\nإجمالي الرسوم التقديرية: '+(rows.some(r=>r.v?.removedVariant)?ts('مش محسوب للحالة المحذوفة'):total+ts(' ج.م'))+'\nالأوراق الناقصة: '+(rows.some(r=>r.v?.removedVariant)?ts('غير متاحة للحالة المحذوفة'):Object.keys(missing).length?Object.keys(missing).join(ts('، ')):ts('كل الأوراق جاهزة'))+'\n'+withReferral(SHARE_SITE,ownReferral());if(isNative()){import('@capacitor/share').then(({Share})=>Share.share({title:ts('مشاويري من رفيق'),text:txt})).catch(()=>window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'))}else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')}} className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white"><Share2 size={14}/>{ts('مشاركة مشواري واتساب')}</button>
        <div><p className="mb-1 text-sm font-bold">{rows.some(r=>r.v?.removedVariant)?ts('الأوراق الناقصة: غير متاحة للحالة المحذوفة'):ts('الأوراق الناقصة ({count})', {count: Object.keys(missing).length})}</p>
          {Object.keys(missing).length?<ul className="space-y-1.5">{Object.entries(missing).map(([d,ss])=>
            <li key={d} className="flex items-center justify-between gap-2"><span>{d}{ts(' (مطلوبة في {count})', {count: arCount(ss.length,REQUIRED_TRIP_COUNT)})}</span><button type="button" onClick={()=>openPaper(null,null,d,'trips')} className="shrink-0 rounded-lg bg-emerald/15 px-2 py-1 text-xs font-bold text-brand-ink dark:text-mint">{ts('إزاي أطلعها؟')}</button></li>)}</ul>:<p className="font-bold text-emerald">{rows.some(r=>r.v?.removedVariant)?ts('قائمة أوراق الحالة المحذوفة غير متاحة؛ لا يعني ذلك اكتمال الأوراق. راجع المصدر الرسمي.'):ts('كل الأوراق جاهزة معاك.')}</p>}
        </div></div>}
    </div>}

  if(view==='paper'&&paper){
    const askService=paper.svcId?byId(paper.svcId):null
    // The issuing record is the paper's own service in this catalogue; without one the page says which of the
    // three answers the authority does not publish rather than inventing any of them.
    // The kind comes first: a photocopy, a form, a field and a sentence about the service are not documents, and
    // only a document has an issuing authority. The authority table then answers the ones the catalogue has no page
    // for, and the page says which of the three answers is still not published.
    const cls=classifyPaper(paper.text,paper.svcId)
    const looked=cls.looked||paperLooked(paper.text)
    const issuer=cls.kind==='issued'&&cls.serviceId?paperIssuer(paper.text,paper.svcId,byId):null
    const authority=issuer?null:(cls.authority||(cls.kind==='copy'?paperAuthority(paper.text):null))
    return <PaperGuide paper={paper} service={askService} issuer={issuer} authority={authority} kind={cls.kind} looked={looked} onBack={()=>setView(paper.from==='trips'?'trips':'list')} onOpenService={id=>{setView('list');goSvc(id)}} onOpenAuthority={url=>{try{window.open(url,'_blank','noreferrer')}catch{}}}/>
  }
  const cur=openId?byId(openId):null
  if(cur){
    const vs=varsOf(cur),v=curVarOf(cur)
    const ds=docsRaw(cur,v),fs=feesOf(cur,v),st=stepsOf(cur,v),pf=fs[feePick[cur.id]||0]||fs[0]
    const tplHas=normalizeOptions(cur,v,fs).some(o=>o.fee||o.duration)
    // Case first (main, 9 Dec): until a case is picked the page shows the chooser and one line, and the
    // price and the papers stay hidden. The case, the price, the papers is the order he asked for.
    const needCase=vs.length>0&&!v
    // Item 19: on the passport the cases ARE the age split (أقل من 15 / 15 سنة وأكتر), so the line above the
    // chooser names it instead of saying «اختار حالتك» to someone who does not yet know the age decides the
    // papers and the fee. The id card has no under-15 case in its data at all, so it keeps the generic line and
    // the gap is reported rather than invented here.
    const ageSplitCase=vs.some(x=>/أقل من 15/.test(String(x.name||'')))&&vs.some(x=>/15 سنة وأكتر/.test(String(x.name||'')))
    // One channel answer for the badge, the fee lines and the papers footnote, so the screen cannot say
    // «حضوري» in one place and «أونلاين» in another.
    const chAll=serviceChannel(cur,v,vs)
    const doneDocs=ds.filter((d,i)=>!docIf(d)&&docHave[dk(cur,v,i)]).length
    const durChecked=!cur.checkedAt||(cur.checkedFields||[]).some(f=>/delivery-time|duration/.test(f))
    const estDuration=(v&&v.duration)||(durChecked?cur.duration:null)||(cur.checkedAt&&cur.duration?ts('مش متحققة'):null)||ts('اسأل المكتب')
    const office=(v&&v.office)||cur.office||(cur.checkedAt?ts('راجع أقرب مكتب في الدليل'):cur.source)||ts('راجع أقرب مكتب في الدليل')
    // Every citation the papers carry lives in the one «المصادر» fold, so no paper row shows a source of its own.
    const tripBtn=<button type="button" onClick={()=>toggleTrip(cur,v)} className={'rounded-xl px-4 py-2 text-xs font-bold '+(inTrip(cur,v)?'bg-slate-100 text-nile dark:bg-slate-700 dark:text-white':'border border-brand/40 bg-brand/10 text-brand')}>{inTrip(cur,v)?ts('شيل من مشاويري ✓'):ts('ضيف لمشاويري')}</button>
    return <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="w-full text-center">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{lang==='en'?'Prepare your papers':ts('جهّز ورقك')}</p>
          <h2 className="text-lg font-extrabold leading-7 text-nile dark:text-white">{lang==='en'?pickLang(cur,'name',lang):cur.name}</h2>
          {(()=>{const ch=chAll;if(!ch.online&&!ch.office&&!ds.length&&!st.length)return null;const href=(v&&v.link)||cur.link||'';return <div data-testid="service-channel" className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
            <span data-testid="service-channel-badge" className={'rounded-full px-2 py-0.5 text-xs font-bold '+(ch.online?'bg-emerald/15 text-brand-ink dark:text-mint':'bg-slate-100 text-nile dark:bg-slate-700 dark:text-white')}>{ch.online?ts('أونلاين'):ts('حضوري')}</span>
            {ch.online&&/^https:\/\//.test(href)&&<a data-testid="service-channel-link" href={href} target="_blank" rel="noreferrer" className="rounded-lg bg-brand px-2.5 py-1 text-xs font-bold text-white">{lang==='en'?'Open the service page':channelLinkLabel(href)}</a>}
          </div>})()}
        </div>
      </div>

      {/* Cost, time and where to go: first thing under the stepper */}
      {!!vs.length&&<section aria-label={ts("نوع الحالة")} className="space-y-1.5">
        <p className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">{lang==='en'?'Your case':ts('1. اختار حالتك')}</p>
        <div className="flex flex-wrap gap-1.5 px-1 pb-0.5">
          {!BUILTIN_VARIANTS[cur.id]?.length&&<button type="button" aria-pressed={!v} onClick={()=>setVarPick(p=>({...p,[cur.id]:null}))} className={'min-h-9 max-w-full rounded-full border px-3 py-1 text-center text-xs font-bold '+(v?'border-slate-200/80 bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300':'border-brand bg-brand/10 text-brand dark:text-mint')}>{ts('الدليل الأساسي للخدمة')}</button>}
          {vs.map(x=>{const isAct=!!(v&&v.id===x.id);return <button key={x.id} type="button" aria-pressed={isAct} onClick={()=>x.goto?goSvc(x.goto):setVarPick(p=>({...p,[cur.id]:x.id}))} className={'min-h-9 max-w-full rounded-full border px-3 py-1 text-center text-xs font-bold '+(isAct?'border-brand bg-brand/10 text-brand dark:text-mint':'border-slate-200/80 bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}>{cur.id==='id-card'&&x.id==='first'?ts(x.name):x.name}{submissionChannel(cur,x).online&&<span className="ms-1 text-[12px] font-normal opacity-80">{ts('· بتتعمل أونلاين')}</span>}</button>})}
        </div>
      </section>}
      {cur.id==='id-card'&&<p data-testid="national-id-eligibility" className="px-1 text-xs text-slate-600 dark:text-slate-300">{ts(ID_ELIGIBILITY_NOTICE)}</p>}
      {needCase&&<p data-testid="service-pick-case" data-age-split={ageSplitCase?'':'no'} className="rounded-2xl bg-paper px-3 py-2.5 text-xs font-bold leading-6 text-nile dark:bg-night dark:text-slate-200">{ageSplitCase?(lang==='en'?'Pick your age first, above: under 15, or 15 and over. The papers and the fee follow from it.':ts('اختار سنك فوق الأول: أقل من 15 سنة، أو 15 سنة وأكتر. الأوراق والرسوم بتتغير على حسب السن.')):(lang==='en'?'Pick your case above first, then the fee and the papers that belong to it.':ts('اختار حالتك فوق الأول، وبعدها تشوف الرسوم والأوراق اللي تخصها.'))}</p>}
      {!needCase&&<>
          {(()=>{
            const depFees=ds.map((d,i)=>docHave[dk(cur,v,i)]?null:findDep(docText(d),cur.id)?.fees?.[0]).filter(Boolean)
            const est=feeEstimate(pf,depFees),feeUnconfirmed=feeIsUnconfirmed(pf),extraRange=est.extra,totalRange=est.total,extraDocsFee=extraRange.max
            // A dated reported fee is a stated amount, so it gets the same expected total the trips screen shows.
            // The tag rides on the number when the figure is not the authority's own current tariff.
            const feeTagNow=feeTag(pf),showTotal=!!totalRange&&ds.length>0&&(extraDocsFee>0||!!feeTagNow)
            const dynDur=dynamicDuration(pf?.label,pf?.state,feeUnconfirmed,estDuration)
            return <>
              <section aria-label={ts("نوع الطلب والسعر")} className="space-y-1.5"><p className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">{lang==='en'?'Type and price':ts('2. النوع والسعر')}</p>{(()=>{
                // The estimate was computed here and never shown: dynamicDuration's result went into dynDur and
                // nothing rendered it, so the screen sold the price and kept the wait to itself. The line appears
                // whenever the data has a duration, marked as an estimate with the page it came from, and it stays
                // out when the selected option's chip already prints the same text.
                const knownDur=(v&&v.duration)||(durChecked?cur.duration:null)||''
                if(!knownDur)return null
                const selDur=(()=>{const opts=normalizeOptions(cur,v,fs).filter(o=>o.fee||o.duration);const sel=opts.find(o=>o.idx===(feePick[cur.id]||0))||opts[0];return String(sel?.duration||'')})()
                if(selDur&&selDur===String(dynDur))return null
                const fromVariant=!!(v&&v.duration)
                return <p data-testid="service-duration" className="px-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{lang==='en'?'Estimated time: ':ts('المدة التقديرية: ')}<b>{dynDur}</b>{fromVariant?(lang==='en'?' — from this route':ts(' — من مسار الطلب')):(lang==='en'?' — from the service page':ts(' — من صفحة الخدمة'))}{cur.duration&&!durChecked?(lang==='en'?' (the page is not verified)':ts(' (الصفحة مش متحققة)')):''}</p>
              })()}{(()=>{// Item 19 (main, 10 Dec): a case whose own fee is not published must not inherit the service tariff.
              // The passport's under-15 case has no fee row of its own, so the priced options above it (the adult
              // 705) were printed as if they were the child's. The case says who sets the fee, before any number.
              if(v?.feeUnpublished)return <section aria-label={ts("الرسم")} className="space-y-1.5">
                <p className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">{lang==='en'?'The fee':ts('الرسم')}</p>
                <p data-testid="service-fee-unpublished" className="rounded-xl bg-paper px-3 py-2 text-xs leading-6 text-nile dark:bg-night dark:text-slate-200">{lang==='en'?'The fee is set by the Passports Department.':(v.feeNote||ts('الرسم بيتحدد من مصلحة الجوازات'))}</p>
              </section>
              const opts=normalizeOptions(cur,v,fs),known=opts.filter(o=>o.fee||o.duration),where=(v&&v.where)||cur.where||'',chan=(v&&v.channel)||cur.channel||'unknown',chanNote=(v&&v.channelNote)||cur.channelNote||''
                // A chip says what the money buys, not only what the form is called. The sector page sells
                // «مستعجلة» (72 ساعة) beside «عاجلة في نفس اليوم» (305), and two chips reading «مستعجل» and
                // «عاجل» with only a number apart left the reader guessing which one arrives today: the delivery
                // time rides on the chip itself, and the selected chip keeps its summary line underneath.
                if(opts.length>=2&&known.length){const sel=opts.find(o=>o.idx===(feePick[cur.id]||0))||opts[0];/* The chips are the counter choice: the four in-office prices, each with the waiting time it buys. The online prices are a different channel with different rules (no «خاصة», no 305), so they are printed as their own list in the tariff table below, never mixed into the same four chips (main, 27 Dec 2026: «تطبع القايمتين بالحرف مفصولين بقناة»). */const chips=opts.filter(o=>o.channel!=='online');return <div className="space-y-1"><div data-testid="service-options" className="flex flex-wrap gap-1.5">{chips.map(o=>{const on=o.idx===sel.idx;return <button key={o.idx} type="button" aria-pressed={on} onClick={()=>setFeePick(p=>({...p,[cur.id]:o.idx}))} className={'flex min-h-9 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-2xl border px-3 py-1 text-start text-xs '+(on?'border-brand bg-brand/10 text-nile shadow-sm dark:text-white':'border-slate-200 bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}><span className="min-w-0 break-words font-extrabold">{String(o.label||'').trim()}</span>{o.fee&&<span className="min-w-0 break-words font-bold text-brand rf-num dark:text-mint">{o.fee}</span>}{o.duration&&<span className="min-w-0 break-words font-semibold text-slate-500 dark:text-slate-400">{o.duration}</span>}{o.feeTag&&<span className="rounded-md bg-gold/20 px-1 text-amber-700 dark:text-gold">{o.feeTag}</span>}</button>})}</div>{(sel.duration||sel.durationNote||channelBadge(sel.channel))&&<p data-testid="service-option-summary" className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{[channelBadge(sel.channel),sel.durationNote].filter(Boolean).join(' · ')}</p>}</div>}
                // A price names its own source. The tariff block above is the estimate's basis, not this row's, so the
                // row carries the fee's date and the link the record holds instead of leaving the reader to guess which
                // of the links below belongs to the number.
if(opts.length===1&&known.length){const o=opts[0];return <p data-testid="service-options" className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-white">{[o.label,o.fee,o.duration].filter(Boolean).join(' · ')}{o.feeTag&&<span className="ms-1 text-amber-700 dark:text-gold">({o.feeTag})</span>}</p>}
                // A chosen request type with no price of its own must not erase the tariff the service publishes.
                // Only rows that open with an amount and a currency word count as prices: real-estate-tax publishes
                // percentages and exemption thresholds, and those in a two-column fee grid read as fees.
                // integrated-card / تجديد is excluded by name: its own note says «تذكر الصفحتان 50 جنيهًا إداريًا
                // دون تاريخ تعريفة واضح، فلا نعرضه كسعر حالي أو إجمالي ولا ننقل حسابًا أو كود دفع», so its base
                // rows (50 and 110) must not appear as a price column. tax-card-extract's «بدون رسوم» is scoped in
                // its own label to الإصدار لأول مرة, so it is not the fee for تجديد أو بدل فاقد أو تالف and stays out.
                // 8 Dec (Ahmed): «منقول من تقرير» was printed on every priced line, and it does not need to be shown
                // there at all: a line that carries a number shows the number only, and where the number came from
                // lives in the «المصادر» fold, which lists every fee row with its state, its sentence and its page. A
                // row with no number keeps its statement, because there the state is the whole of what the row says.
                const priceOf=o=>/^\s*[+]?\d[\d.,]*\s*(جنيه|جنيهًا|جنيهات)/.test(o.fee)&&!o.fee.includes('%')
                const rawFees=feesOf(cur,null)
                const tariff=['integrated-card.renew'].includes(`${cur.id}.${v?.id||''}`)?[]:normalizeOptions({...cur,options:null},null,rawFees).map(o=>{const raw=rawFees[o.idx]||{};return {...o,label:String(raw.label||o.label),state:raw.state,source:raw.source,sourceUrl:raw.sourceUrl,sourceDate:raw.sourceDate,sourceDateKind:raw.sourceDateKind,sourceReachable:raw.sourceReachable}}).filter(o=>priceOf(o)||(o.state&&!o.fee))
                if(tariff.length)return <div data-testid="service-options-tariff" className="space-y-2">
                  <p className="text-xs font-bold text-nile dark:text-white">{ts('التعريفة الرسمية للخدمة')}</p>
                  {(()=>{
                    return <div data-testid="service-tariff-chips" className="flex flex-wrap gap-1.5">{tariff.map(o=>{const on=(feePick[cur.id]||0)===o.idx;const two=String(o.label||'').trim();return <button key={o.idx} type="button" aria-pressed={on} onClick={()=>setFeePick(p=>({...p,[cur.id]:o.idx}))} className={'flex min-h-9 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-2xl border px-3 py-1 text-start text-xs '+(on?'border-brand bg-brand/10 text-nile shadow-sm dark:text-white':'border-slate-200 bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}><span className="min-w-0 break-words font-extrabold">{two}</span>{o.fee&&<span className="min-w-0 break-words font-bold text-brand rf-num dark:text-mint">{o.fee}</span>}{!o.fee&&<span data-testid="service-tariff-state" className="shrink-0 rounded-md bg-gold/20 px-1 text-xs font-bold text-amber-700 dark:text-gold">{((feeStateOf(o)||{}).badge)||ts('راجع الجهة')}</span>}</button>})}</div>
                  })()}



                  <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{feeCaveat(chAll.online)}{where&&(ts(' · المكان: ')+where)}</p>
                </div>
                // A request type a service publishes without a price is still a real choice: id-card's عادي، مستعجل،
                // خاصة (24 ساعة)، VIP، فوري are exactly what a person is choosing between, and «اسأل المكتب» alone
                // says none of it. A label that is itself a fee statement (رسم البطاقة، الرسوم مش منشورة…) adds nothing
                // to the caveat and stays out, so those cases keep today's line.
                const askLine=[channelBadge(chan)&&(channelBadge(chan)+(chanNote?': '+chanNote:'')),feeAskLine(chAll.online),where&&(ts('المكان: ')+where)].filter(Boolean).join(' · ')
                const labels=opts.filter(o=>o.label)
                if(labels.length>1)return <div data-testid="service-options-labels" className="flex flex-wrap gap-1.5">{labels.map(o=>{const on=(feePick[cur.id]||0)===o.idx;return <button key={o.idx} type="button" aria-pressed={on} onClick={()=>setFeePick(p=>({...p,[cur.id]:o.idx}))} className={'flex min-h-9 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-2xl border px-3 py-1 text-start text-xs '+(on?'border-brand bg-brand/10 text-nile shadow-sm dark:text-white':'border-slate-200 bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}><span className="min-w-0 break-words font-extrabold">{o.label}</span>{o.fee&&<span className="min-w-0 break-words font-bold text-brand rf-num dark:text-mint">{o.fee}</span>}</button>})}</div>




                const typeName=labels.length===1&&labels[0].label.length<=40&&!/(رسم|رسوم|تعريفة|غير مؤكد|منشور|لم نثبت)/.test(labels[0].label)?labels[0].label:''
                return <p data-testid="service-options-unknown" className="text-xs leading-6 text-slate-500 dark:text-slate-400">{[typeName,askLine].filter(Boolean).join(' · ')}</p>})()}</section>
              {showTotal&&<div className="rounded-2xl border border-brand/25 bg-brand/5 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-nile dark:text-mint">{extraDocsFee>0?ts('إجمالي تقديري (الإجراء + أوراق ناقصة):'):ts('إجمالي تقديري:')}</span>
                <span className="font-extrabold text-brand rf-num">{formatFeeRange(totalRange)}{extraDocsFee===0&&feeTagNow&&<span className="ms-1 rounded-md bg-gold/20 px-1.5 text-amber-700 dark:text-gold">{feeTagNow}</span>}</span>
                {extraDocsFee>0&&<p data-testid="service-total-breakdown" className="basis-full text-xs font-normal leading-5 text-slate-500 dark:text-slate-400">{englishUiText("الرسم", lang)}{" "}{formatFeeRange(est.base)}{" "}{englishUiText("+ أوراق ناقصة", lang)}{" "}{formatFeeRange(est.extra)}</p>}
              </div>}
            </>
          })()}

      <div className="empty:hidden rounded-3xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-night-line dark:bg-night-2 space-y-2.5 text-sm leading-6">
          {!!ds.length&&(()=>{const rows=ds.map((d,i)=>({d,i,key:dk(cur,v,i),checked:!!docHave[dk(cur,v,i)],dep:findDep(docText(d),cur.id),nm:docText(d),iff:docIf(d)})).filter(r=>!/^لم نثبت/.test(String(r.nm)))
            if(!rows.length)return null
            const main=rows.filter(r=>!r.iff),extra=rows.filter(r=>r.iff)
            // One line per linked service instead of a button on every paper that needs it.
            const depRows=[...new Map(main.filter(r=>r.dep&&!r.checked).map(r=>[r.dep.id,r.dep])).values()]
            return <section data-testid="service-docs" aria-label={ts("الورق المطلوب")} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-nile dark:text-white">{ts('الورق المطلوب')}</h3>
                <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-bold text-brand dark:bg-night rf-num">{doneDocs}{" "}{englishUiText("من", lang)}{" "}{main.length}</span>
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-night-line">
                {main.map(r=><li key={r.key} className="flex items-start gap-2 py-1">
                  <button type="button" aria-pressed={r.checked} aria-label={ts('علّم على الورقة')} onClick={()=>{haptic(6);setDocHave(p=>({...p,[r.key]:!p[r.key]}))}} className="flex min-h-11 min-w-11 shrink-0 items-start justify-center pt-1">
                    {r.checked
                      ?<span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-white"><CheckCircle2 size={13}/></span>
                      :<span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600"/>}
                  </button>
                  <button type="button" data-testid="paper-open" onClick={()=>openPaper(cur,v,r.d,'list')} className="flex min-w-0 flex-1 items-start gap-1 text-right">
                    <span className="min-w-0 flex-1">
                      {r.iff&&<span className="block text-xs font-bold leading-5 text-brand-ink dark:text-mint">{r.iff}</span>}
                      <span className={'block text-xs font-bold leading-5 '+(r.checked?'text-slate-400 line-through':'text-nile dark:text-slate-100')}>{r.nm}</span>
                      {docCondition(docsRaw(cur,v)[r.i])&&<span className="mt-0.5 block text-xs font-normal leading-4 text-slate-500 dark:text-slate-400">{docCondition(docsRaw(cur,v)[r.i])}</span>}
                    </span>
                    <ChevronLeft size={14} className="mt-1 shrink-0 text-slate-400 dark:text-slate-500"/>
                  </button>
                </li>)}
              </ul>
              {!!(cur.docsSource||'').trim()&&<p data-testid="service-docs-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('مصدر القايمة: ')}{cur.docsSource}</p>}
              {(()=>{const n=docsReadNote(cur.id);return n&&<p data-testid="service-docs-read" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{(lang==='en'?'Read from ':ts('المصدر: '))}{n.title}{lang==='en'?' on ':ts(' · آخر مراجعة ')}<bdi dir="auto">{arDate(n.readDate)}</bdi></p>})()}
              {extra.length>0&&<details data-testid="service-docs-conditional" className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="cursor-pointer select-none font-bold text-nile dark:text-white">{englishUiText("أوراق زيادة لحالتك (", lang)}{extra.length})</summary><ul className="mt-2 divide-y divide-slate-100 dark:divide-night-line">{extra.map(r=><li key={r.key} className="flex items-start gap-2 py-1">
                  <button type="button" aria-pressed={r.checked} aria-label={ts('علّم على الورقة')} onClick={()=>{haptic(6);setDocHave(p=>({...p,[r.key]:!p[r.key]}))}} className="flex min-h-11 min-w-11 shrink-0 items-start justify-center pt-1">
                    {r.checked
                      ?<span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-white"><CheckCircle2 size={13}/></span>
                      :<span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600"/>}
                  </button>
                  <button type="button" data-testid="paper-open" onClick={()=>openPaper(cur,v,r.d,'list')} className="flex min-w-0 flex-1 items-start gap-1 text-right">
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-5 text-brand-ink dark:text-mint">{r.iff}</span>
                      <span className={'block text-xs leading-5 '+(r.checked?'text-slate-400 line-through':'text-slate-600 dark:text-slate-300')}>{r.nm}</span>
                    </span>
                    <ChevronLeft size={14} className="mt-1 shrink-0 text-slate-400 dark:text-slate-500"/>
                  </button>
                </li>)}</ul></details>}
              {depRows.length>0&&<details data-testid="service-docs-deps" className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="cursor-pointer select-none font-bold text-nile dark:text-white">{englishUiText("محتاج ورق تاني الأول؟ (", lang)}{depRows.length})</summary><div className="mt-2 space-y-1">{depRows.map(d=><div key={d.id} className="flex items-center justify-between gap-2"><span className="text-xs font-medium leading-5 text-slate-600 dark:text-slate-300">{englishUiText("محتاج", lang)}{" "}{d.name}{englishUiText("؟ اعملها الأول", lang)}</span><button type="button" onClick={()=>goSvc(d.id)} className="shrink-0 rounded-lg bg-brand/10 px-2 py-1 text-xs font-bold text-brand-ink dark:text-mint">{ts('افتحها')}</button></div>)}</div></details>}
            </section>})()}

          {!ds.length&&<p data-testid="docs-not-published" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{docsNotice(cur,v)}</p>}
          {cur.calcNote&&<section data-testid="service-calc-note" aria-label={ts("إزاي بتتحسب")} className="space-y-1.5"><h3 className="text-[13px] font-extrabold text-nile dark:text-white">{ts('إزاي بتتحسب')}</h3><ul className="space-y-1">{String(cur.calcNote).split('\n').map(l=>l.trim()).filter(Boolean).map((l,i)=><li key={i} className="text-xs leading-5 text-slate-600 dark:text-slate-300">{l}</li>)}</ul></section>}
          {<section aria-label={ts("الخطوات")} className="space-y-1.5"><h3 className="text-[13px] font-extrabold text-nile dark:text-white">{ts('الخطوات')}</h3>{st.length?<ol className="space-y-1">{stepsFor(cur,v).map((d,i)=><li key={i} className="flex items-start gap-2 text-xs leading-5 text-slate-600 dark:text-slate-300"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-xs font-extrabold text-brand rf-num dark:bg-night dark:text-mint">{i+1}</span><span className="min-w-0">{d}</span></li>)}</ol>:<p data-testid="steps-not-published" className="text-xs leading-6 text-slate-600 dark:text-slate-300">{stepsNotice(cur,v)}</p>}</section>}
         {visibleNote(cur)&&<details data-testid="service-conditions" className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="cursor-pointer select-none font-bold text-nile dark:text-white">{ts('الشروط والتفاصيل من الجهة')}</summary><p className="mt-2 rounded-2xl bg-paper p-3 text-xs leading-6 text-nile dark:bg-night dark:text-mint"><ClampText text={visibleNote(cur)}/></p></details>}


          {hasNearbyBlock(cur.id,appContent.items)&&<button type="button" data-testid="service-nearest-office" onClick={()=>{haptic(6);setNearAsk(k=>k+1)}} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">{ts('أقرب مكتب ليا')}</button>}
          {hasNearbyBlock(cur.id,appContent.items)&&<NearestOffice lang={lang} single hideButton ask={nearAsk}/>}
          {hasNearbyBlock(cur.id,appContent.items)&&<details data-testid="service-places-fold" id="svc-places-fold" className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="cursor-pointer select-none font-bold text-nile dark:text-white">{ts('المكاتب والخدمات القريبة')}</summary><div id="svc-places" className="mt-2"><Places id={cur.id} lang={lang} autoLocate={placesAsk}/><OfficesDirectory id={cur.id} lang={lang}/><div className="mt-2">{tripBtn}</div></div></details>}
          {!hasNearbyBlock(cur.id,appContent.items)&&tripBtn}
          {tripToastEl}
          {(()=>{
            const SN_RE=/مصادر إخبارية|قُرئت|مقروءة|غير مؤرخة|نوفمبر 2026|مش اعتماد|لم نثبت/
            const isSn=t=>String(t).length>140||SN_RE.test(String(t))
            const lines=[v&&v.note,visibleNote(cur)?'':cur.note].flatMap(t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean))
            const onl=v&&v.online!==undefined?v.online:(cur.online?pickLang(cur,'online',lang):'')
            const sn=[...lines.filter(isSn),...(onl&&!tplHas&&isSn(onl)?[String(onl)]:[]),...ds.filter(d=>/^لم نثبت/.test(docText(d)))],keep=lines.filter(l=>!isSn(l))
            const vname=String(v?.name||'')
            const passportFee=cur.id==='passport'||cur.id==='passport-renew'
            const passportSummary=passportFee?feesOf(cur,v).filter(f=>f?.label&&f?.price).map(f=>`${f.label}: ${f.price}`).join(ts('، ')):''
            const short=(cur.id==='driving'||cur.id==='driving-renew')?ts('الرسوم والتفاصيل تختلف من مرور لمرور، اتأكد من وحدتك.'):passportFee?(/فاقد|ضائع|تالف|مسروق/.test(vname)?ts('ابلّغ عن الفقد في قسم الشرطة وجهّز صور البطاقة، واسأل الجوازات عن الرسم.'):ts('الرسوم المنشورة: {summary}. راجع الجوازات قبل الدفع.', {summary: passportSummary})):''
            const g=getServiceGovernance(cur.id)
            return <>
              <p className="rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-nile dark:bg-night dark:text-slate-200">{String((v&&v.warning)||cur.warning||'').slice(0,80)||papersFootnote(chAll.online)}</p>
              <details data-testid="service-source-row" className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="cursor-pointer select-none font-bold text-nile dark:text-white">{ts('تفاصيل وملاحظات')}</summary>
                <div className="mt-2 space-y-2 leading-5 text-slate-600 dark:text-slate-300">
                  {(()=>{const ch=chAll;return !ch.online&&ch.unsettled?<p data-testid="service-channel-unsettled" className="font-bold text-nile dark:text-white">{UNSETTLED_LINE}</p>:null})()}
                  {short&&<p>{short}</p>}
                  {keep.map((line,i)=><p key={i}><ClampText text={line}/></p>)}
                  {tplHas&&(()=>{const ov=v&&v.online!==undefined?v.online:null,t=ov!==null?ov:(cur.online?pickLang(cur,'online',lang):'');return t?<p>{t}</p>:null})()}
                  {((v&&v.sourceNote)||cur.sourceNote)&&<p>{(v&&v.sourceNote)||cur.sourceNote}</p>}
                  {(()=>{const st=catalogEvidence(cur).state;return st==='stale'?<p data-testid="service-source-stale">{ts('المراجعة قديمة · محتاجة تحديث')}</p>:null})()}
                  {cur.contentEdit?.verification==='unconfirmed'&&<p data-testid="service-manual-edit-detail">{ts('التعديل اليدوي مسجّل بتاريخ')} <bdi dir="auto">{arDate(String(cur.contentEdit.recordedAt||'').slice(0,10))}</bdi>{ts('، ومش مراجعة رسمية أو اعتماد للرسوم، والمصدر القديم يخص النسخة السابقة أو الحقول غير المعدّلة.')}</p>}
                  {sn.map((line,i)=><p key={i}><ClampText text={line}/></p>)}
                  {vs.length>0&&<p>{VARIANTS_NOTE}</p>}
            {Array.isArray(v?.sources)&&<div className="flex flex-col gap-1 text-xs">{v.sources.filter(source=>/^https:\/\//.test(source.url)).map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="break-words font-bold text-brand underline dark:text-mint">{source.label}</a>)}</div>}
            {cur.radarNote?.verification==='unconfirmed'&&<p data-testid="service-radar-note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{englishUiText("ملاحظة لسه ما اتأكدتش من مصدر رسمي:", lang)}{" "}{cur.radarNote.text}. <a href={/^https:\/\//.test(cur.radarNote.sourceUrl||'')?cur.radarNote.sourceUrl:undefined} target="_blank" rel="noreferrer" className="underline">{ts('مصدر الملاحظة')}</a>{ts('. الملاحظة مش استبدال للرسوم أو الأوراق المعروضة، ومش مراجعة جديدة لكل حقول الخدمة.')}</p>}
            {cur.contentEdit?.verification==='unconfirmed'&&<p data-testid="service-manual-source" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{englishUiText("فيه حقول اتعدّلت يدويًا ولسه ما اتأكدتش:", lang)}{" "}{(Array.isArray(cur.contentEdit.fields)?cur.contentEdit.fields:[]).map(k=>({name:ts('اسم الخدمة'),online:ts('طريقة التقديم'),docs:ts('الأوراق'),steps:ts('الخطوات'),fees:ts('الرسوم'),link:ts('الرابط'),note:ts('الملاحظة'),source:ts('المصدر')}[k]||k)).join(ts('، '))}.</p>}
            {v&&v.logisticsSource&&<p data-testid="variant-logistics-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('طريقة التقديم أو المدة أو الرسوم معدّلة من فريق رفيق. المصدر:')} <a href={v.logisticsSource.url} target="_blank" rel="noreferrer" className="underline">{v.logisticsSource.url}</a>{" "}{englishUiText("(تاريخ", lang)}{" "}{v.logisticsSource.date}{englishUiText("). حالة كل رسم مستقلة، والمصدر لا يؤكد كل البيانات.", lang)}</p>}
            {/* 10 Dec, Ahmed (item 13): no row carries the word «المصدر» beside it any more. The disclosure that the content
    was edited stays; where it came from lives on the sources page. */}
                  {v&&v.contentSource&&<p data-testid="variant-content-source" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{ts('محتوى معدّل من فريق رفيق.')}</p>}
                  <p className="text-slate-500 dark:text-slate-400">{lang==='en'?'Rafeeq is independent and not affiliated with any government body. Confirm fees with the authority before you pay.':ts('رفيق تطبيق مصري مستقل ومش تابع لأي جهة حكومية. اتأكد من الرسوم مع الجهة قبل ما تدفع.')}</p>
                </div>
              </details>
            </>
          })()}
      </div>
      </>}
      {(()=>{const ol=serviceOfficialLinks(cur),en=lang==='en',cls='inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-brand underline dark:text-mint',mutedCls='inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-slate-500 dark:text-slate-400';return <div data-testid="service-official-links" className="mt-4 space-y-2">
        {!ol.authority&&!ol.portal&&<p className="text-xs leading-6 text-amber-800 dark:text-amber-200">{ts('المصدر الحكومي المباشر غير متاح أو غير مصنف. راجع الجهة المختصة قبل الاعتماد على البيانات.')}</p>}
        {(ol.authority||ol.portal||ol.other||ol.directory)&&<div className="flex flex-wrap gap-2">
          {ol.authority&&<a data-testid="service-authority-link" className={cls} href={ol.authority.url} target="_blank" rel="noreferrer">{ol.authority.official===false?<>{ol.authority.label} · <bdi dir="ltr" className="shrink-0 whitespace-nowrap">{ol.authority.host}</bdi></>:<>{en?'Official site: ':ts('الموقع الرسمي: ')}{ol.authority.label}</>}<ExternalLink size={14}/></a>}
          {ol.directory&&<a data-testid="service-directory-link" className={mutedCls} href={ol.directory.url} target="_blank" rel="noreferrer">{ol.directory.label}<ExternalLink size={14}/></a>}
          {ol.portal&&<a data-testid="service-portal-link" className={cls} href={ol.portal.url} target="_blank" rel="noreferrer">{ol.portal.label}<ExternalLink size={14}/></a>}
        </div>}
      </div>})()}
          <div className="flex items-center justify-between gap-3 text-xs">
            <Report s={cur} lang={lang}/>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="service-share-card" onClick={()=>{shareTextCard(buildServiceShareCard(cur),ts('خلاصة ')+cur.name)}} className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald/15 px-3 py-2 text-xs font-bold text-brand-ink">{ts('شارك المصلحة على واتساب')}</button>
            <button type="button" onClick={async()=>{const blob=await generateServiceSummaryCardPng(cur,v);await shareOrDownloadPngBlob(blob,`rafeeq-service-${cur.id||'guide'}.png`,ts('خلاصة {name} — رفيق', {name: cur.name}))}} className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-white"><Camera size={14} aria-hidden="true"/>{ts('بطاقة المصلحة')}</button>
          </div>
    </div>}

  return <div className="space-y-3">
    <div className={cardCls+' space-y-2.5'}>
      <div className="space-y-2">
        {/* Ahmed, 9 Dec, item 18: the field had no icon, so nothing said it was a search box. */}
        <div className="relative">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto text-slate-400"/>
          <input aria-label={ts("ابحث عن خدمة أو ورقة")} className="w-full rounded-2xl border border-slate-200 bg-paper py-2.5 pe-3.5 ps-10 text-sm outline-none focus:border-brand dark:border-night-line dark:bg-night" placeholder={ts("ابحث عن خدمة أو ورقة")} value={q} onChange={e=>setQ(e.target.value)}/>
        </div>
        {/* The row used to carry three different jobs at once: your saved trips, the community feed, and the nearest
            office. The two that act on this screen's papers stay together; the community link gets its own row so it
            reads as a way out of the screen, not a third tool. */}
        <div className="flex flex-col gap-2">
          <button onClick={()=>setView('trips')} className="inline-flex min-h-11 w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-brand/15 px-2 text-xs font-bold text-brand-ink dark:text-mint"><ShoppingBag size={14}/>{liveTrips.length?ts('مشاويري ({count})', {count: liveTrips.length}):ts('مشاويري')}</button>
          <NearestOffice lang={lang} inline single/>
        </div>
        {onOpenCommunity&&<button onClick={onOpenCommunity} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 text-xs font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-mint"><span className="inline-flex items-center gap-1.5"><MessageSquare size={14} aria-hidden="true"/>{lang==='en'?'Ask someone who filed it':ts('اسأل مجرب')}</span><span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{lang==='en'?'People who filed the same paper':ts('تجارب الناس في نفس الورق')}</span></button>}
      </div>
      <OfficesDirectoryAll lang={lang}/>
      {(()=>{const cats=['الكل',...Object.keys(SVC_CATS).filter(c=>true)]
        return <div role="group" aria-label={ts("تصنيف الخدمات")} className="space-y-1.5">
          {/* The current category and the toggle sat bunched at the start of a full-width strip, leaving 115px of empty
              dark band on a 360 screen, so the row read as a broken control. They now share the row like a two-up switch. */}
          <div className="sticky top-0 z-10 flex items-center gap-1.5 bg-paper/95 px-1 py-1 backdrop-blur dark:bg-night/95">
            <span data-testid="service-cat-current" className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center overflow-hidden whitespace-nowrap rounded-2xl bg-brand px-2 py-2 text-center text-xs font-bold leading-4 text-white">{cat}</span>
            <button type="button" data-testid="service-cats-toggle" aria-expanded={catOpen} aria-controls="service-cats-panel" onClick={()=>setCatOpen(o=>!o)} className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-2xl bg-slate-100 px-2 py-2 text-center text-xs font-bold leading-4 dark:bg-slate-700">{englishUiText("التصنيفات (", lang)}{cats.length})</button>
          </div>
          {catOpen&&<div id="service-cats-panel" data-testid="service-cats-panel" className="flex flex-wrap gap-1.5 px-1 pb-0.5">{cats.map(c=><button key={c} type="button" aria-pressed={cat===c} onClick={()=>{setCat(c);setCatOpen(false)}} className={'rf-tap min-h-11 rounded-2xl px-4 py-2 text-center text-xs font-bold leading-4 '+(cat===c?'bg-brand text-white':'bg-slate-100 dark:bg-slate-700')}>{c}</button>)}</div>}
        </div>})()}
    </div>
    {(()=>{
      // 9 Dec, the eye pass: the cell stacked the name on its own filled box with the star on a second row under
      // it, so a two-word service made a card half empty and the titles sat at different heights. One surface now:
      // the name on the card itself and the height follows the words. 3:26, his call: the star leaves the row and
      // sits in the card's end corner, still a 44px target, so the name gets the full card width and never truncates.
      const renderRow=s=>{const isFav=favs.includes(s.id);return <div key={s.id} className={'relative flex w-full items-center rounded-3xl bg-white p-1.5 text-right font-bold shadow-sm dark:bg-night-2'}>
      <button type="button" onClick={()=>{setStack([]);setOpenId(s.id)}} className="rf-tap flex min-h-11 w-full items-center rounded-2xl ps-1 pe-12 py-1 text-start text-[13.5px] font-bold leading-5 text-nile dark:text-white">{s.name}</button>
      <button onClick={e=>toggleFav(e,s.id)} aria-label={isFav?ts('شيل {name} من المفضلة', {name: s.name}):ts('ثبّت {name} في المفضلة', {name: s.name})} aria-pressed={isFav} className={'absolute end-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg '+(isFav?'text-gold':'text-slate-400 dark:text-slate-500')}><Star size={16} fill={isFav?'currentColor':'none'}/></button>
    </div>}
      // 32: an empty result used to render nothing at all, so the screen read as if the services had gone. It now
      // says so and offers the closest rows to the query instead of a blank page.
      if(!filtered.length){
        const near=[...sorted].filter(s=>qWords.some(w=>rowSearchWords(s).some(x=>x.includes(w)))).slice(0,4)
        return <div data-testid="services-no-results" className={cardCls+' space-y-2'}>
          <p className="text-sm font-bold text-nile dark:text-white">{nq?ts('مفيش نتائج لـ«{query}»', {query: q.trim()}):ts('مفيش خدمات في القسم ده')}</p>
          <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{nq?ts('جرّب كلمة واحدة زي «جواز» أو «بطاقة»، أو اختار قسم من فوق.'):ts('اختار قسم تاني من فوق.')}</p>
          {near.length>0&&<><p className="pt-1 text-xs font-extrabold text-slate-500 dark:text-slate-400">{ts('أقرب خدمات:')}</p><div data-testid="svc-grid" className="grid grid-cols-2 gap-2">{near.map(renderRow)}</div></>}
        </div>
      }
      const favFirst=a=>(favs.includes(a.id)?0:1)
      if(nq||cat!=='الكل')return <div data-testid="svc-grid" className="grid grid-cols-2 gap-2">{[...filtered].sort((a,b)=>favFirst(a)-favFirst(b)).map(renderRow)}</div>
      const favRows=filtered.filter(x=>favs.includes(x.id)),seen=new Set(favRows.map(x=>x.id)),secs=[...(favRows.length?[{name:ts('المفضلة'),rows:favRows}]:[]),...Object.keys(SVC_CATS).map(name=>{const ids=SVC_CATS[name];const rows=ids.map(id=>filtered.find(x=>x.id===id)).filter(x=>x&&!seen.has(x.id));rows.forEach(x=>seen.add(x.id));return {name,rows}})]
      const other=filtered.filter(x=>!seen.has(x.id))
      if(other.length)secs.push({name:ts('أخرى'),rows:other})
      return secs.filter(g=>g.rows.length).map(g=><section key={g.name} data-testid="svc-family" aria-label={g.name} className="space-y-2"><h2 className="px-1 pt-1 text-xs font-extrabold text-slate-600 dark:text-slate-400">{g.name}</h2><div data-testid="svc-grid" className="grid grid-cols-2 gap-2">{g.rows.map(renderRow)}</div></section>)
    })()}
    <div data-testid="services-ref-status"><RefStatus compact names={['services']} onRefreshed={out=>{const fs=out[0]&&out[0].docs;const merged=mergeServiceCatalog(BUILTIN,fs);if(merged){setItems(merged.map(row=>latinDigitsDeep(row)));setCloudFields(remoteServiceFields(fs))}}}/></div>
    <div data-testid="services-holidays-block" className="mt-2 border-t border-line pt-3 dark:border-night-line"><HolidaysCard lang={lang}/></div>
  </div>
}

function Emergency({lang='ar',extra=[]}){
  const emergencyContent=usePublishedConfig('appContent',normalizeAppContent)
  const all=[...mergeEmergencyOverrides(EMERGENCY,emergencyContent?.items),...(Array.isArray(extra)?extra:[])]
  const BIG=['122','123','180']
  const big=BIG.map(num=>all.find(r=>r[1]===num)).filter(Boolean)
  const rest=all.filter(r=>!big.includes(r))
  const label=(n,p)=>{const enE=lang==='en'?EN_EMERGENCY[p]:null;return enE?enE.n:n}
  // Every number says which page of its own authority carries it. A source line under the list would leave each
  // number unattributed, and an unattributed emergency number is the one thing a reader must not have to guess about.
  const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}}
  // 9 Dec, measured at 390 and 360 on 030a2b18: the host was drawn at 12dp with no line control, so the long ones
  // broke inside the domain - «eservices.eehc.» over «gov.eg» - and those cards grew a 30dp source line against 15dp
  // for the rest, which also pushed their number down. It is one line at 9.5dp now, the size at which every host in
  // the list fits the card at 360 and at 390, and a host with more than three labels keeps its last three behind an
  // ellipsis, so the authority and its TLD are what stay readable. The full host is on the link's title and the href
  // is untouched.
  // 9 Dec, second pass: the type floor test bans text-[Npx] below 12 on every .jsx in src, so the link is text-xs
  // and the label is the registrable domain - the subdomain is what made it too wide for one line at 12dp. The full
  // host stays on the title and the href, and the sources screen still prints it whole.
  const regDomain=url=>{const p=hostOf(url).split('.');return p.length>3?p.slice(-3).join('.'):hostOf(url)}
  const sourceLink=src=>src&&src.url?<a href={src.url} target="_blank" rel="noreferrer" title={hostOf(src.url)} className="mt-0.5 block w-full whitespace-nowrap text-xs leading-4 text-slate-500 underline dark:text-slate-400" dir="ltr">{regDomain(src.url)}</a>:null
  return <div className="space-y-3">
    {big.length>0&&<div className="grid grid-cols-3 gap-2" data-testid="emergency-big">{big.map(([n,p,,src])=><div key={p} className="flex min-h-[104px] flex-col items-center justify-center gap-1 rounded-3xl bg-white p-3 text-center shadow-sm ring-1 ring-emerald/20 dark:bg-night-2"><a href={'tel:'+p} aria-label={label(n,p)+' '+p} className="rf-press flex min-h-[72px] w-full flex-col items-center justify-center gap-1.5"><span className="grid h-10 w-10 place-items-center rounded-full bg-emerald/10 text-brand-ink dark:text-mint"><Phone size={20}/></span><span className="text-sm font-bold">{label(n,p)}</span><span className="text-lg font-black text-brand dark:text-mint" dir="ltr">{p}</span></a>{sourceLink(src)}</div>)}</div>}
    {/* The name used to sit inside the 40px icon circle, so a name longer than «النجدة» overflowed the circle and
        printed over its own description and over the number. The name is a line of text now, the circle is gone from
        this grid, and both the name and the description wrap inside the card instead of spilling past it. */}
    {/* 9 Dec, measured at 390 and 360 on 030a2b18: the number sat at three heights in one row - 121 at y294, 129 at
        y303, 137 at y318 - because each card centred its own stack and the descriptions are different lengths. The
        anchor fills the card and bottom-aligns its contents, so the number sits on one line across the row whatever
        the description does. The small phone glyph that only the shorter cards carried before their number is gone:
        one field, one form, 180 and 121 print the same way.
        The description is clamped to two lines, not three, and the thirteen notes in services.js were rewritten to fit
        two lines at 360 (measured: 88dp wide, 12/16.5, each one two lines). Removing break-words alone did not stop the
        mid-word cut: the clamp trims the last visible line to make room for its own ellipsis, so a word can still lose
        its tail («الأموم…» for «الأمومة»). A note that fits in two lines never reaches that trim. */}
    <div className="grid grid-cols-2 gap-2 min-[500px]:grid-cols-3">{rest.map(([n,p,d,src])=>{const enE=lang==='en'?EN_EMERGENCY[p]:null;const nm=enE?enE.n:n,ds=enE?enE.d:d,long=p.length>7;return <div key={p} className="flex min-h-[104px] min-w-0 flex-col items-center justify-between gap-1 rounded-3xl bg-white p-2 text-center shadow-sm ring-1 ring-emerald/20 dark:bg-night-2"><a href={'tel:'+p} aria-label={nm+' '+p} className="rf-press flex min-h-[44px] w-full min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="line-clamp-2 w-full break-words text-xs font-bold leading-tight text-brand-ink dark:text-mint">{nm}</span>{ds&&<span className="w-full text-xs leading-snug text-slate-500 dark:text-slate-400">{ds}</span>}<span className={'flex w-full items-center justify-center gap-1 font-black leading-tight text-brand dark:text-mint '+(long?'text-xs tracking-tight':'text-lg')} dir="ltr">{p}</span></a>{sourceLink(src)}</div>})}</div>
  </div>
}

function PfSheet({open,onClose,title,children}){
  const panelRef=useModal(open,onClose)
  if(!open)return null
  // portal: the page wrapper and the tab bar would otherwise clip or cover the sheet
  return createPortal(<div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/45 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
    <div ref={panelRef} tabIndex={-1} onClick={e=>e.stopPropagation()} className="rf-sheet-up max-h-[88vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[26px] bg-white px-4 pb-8 pt-3 dark:bg-night-2 sm:rounded-[26px]">
      <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-night-line sm:hidden"/>
      <div className="sticky -top-3 z-10 -mx-4 mb-3 flex items-center justify-between bg-white px-4 py-2 dark:bg-night-2"><h2 className="text-base font-bold text-nile dark:text-white">{title}</h2><button type="button" onClick={onClose} aria-label={englishUiText("إغلاق")} className="grid h-9 w-9 place-items-center rounded-full bg-paper text-slate-500 dark:bg-night dark:text-slate-300"><X size={17}/></button></div>
      {children}
    </div>
  </div>,document.body)
}
function PfGroup({id,title,children,note}){
  return <section id={id} className="mb-5 scroll-mt-20">
    {title&&<h2 className="mb-2 px-1 text-[12px] font-bold tracking-wide text-slate-600 dark:text-slate-400">{title}</h2>}
    <div className="overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">{children}</div>
    {note&&<p className="mt-1.5 px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{note}</p>}
  </section>
}
function PfRow({icon:I,label,hint,onClick,href,danger,badge,end}){
  const inner=<>
    <span className={'grid h-9 w-9 shrink-0 place-items-center rounded-xl '+(danger?'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300':'bg-mint-wash text-brand dark:bg-brand/15 dark:text-brand-light')}><I size={17}/></span>
    <span className="min-w-0 flex-1 text-start">
      <span className={'block text-[14px] font-semibold '+(danger?'text-rose-700 dark:text-rose-300':'text-nile dark:text-white')}>{label}</span>
      {hint&&<span className="block text-xs leading-5 text-slate-500 dark:text-slate-400">{hint}</span>}
    </span>
    {badge>0&&<span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{badge}</span>}
    {end===undefined?<ChevronLeft size={17} className="shrink-0 text-slate-300 ltr:rotate-180 dark:text-slate-500"/>:end}
  </>
  const cls='flex w-full items-center gap-3 border-b border-line px-4 py-3 last:border-0 transition-colors hover:bg-paper active:bg-paper dark:border-night-line dark:hover:bg-night'
  return href?<a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>:<button type="button" onClick={onClick} className={cls}>{inner}</button>
}
function PfSegment({value,onChange,options}){
  return <div className="flex gap-1 rounded-2xl bg-paper p-1 dark:bg-night">{options.map(([k,l,I])=><button key={k} type="button" onClick={()=>{haptic(6);onChange(k)}} aria-pressed={value===k} className={'flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition-colors '+(value===k?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-600 dark:text-slate-300')}>{I&&<I size={14}/>}{l}</button>)}</div>
}

// The claim the device retries. It answers true only when the server took the code, so the caller can
// leave the code where it is and say so once, in «حسابي».
async function claimReferralCode(code, token) {
  try {
    const r = await fetch(apiUrl('/api/community'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ action: 'claim_referral', code }) })
    const j = await r.json().catch(() => ({}))
    return Boolean(r.ok && j.ok)
  } catch { return false }
}

function Profile({theme='light',setTheme=()=>{},appTheme="classic",setAppTheme=()=>{},showPush,onOpenSupport,unreadSupport=0,remoteCfg={},lang="ar",setLang=()=>{},rewardGrants=[],studioAssets=[],openSourcesReq=0,accountTools,onOpenPermissions=()=>{}}){
  const en=lang==='en'
  const [themeMsg,setThemeMsg]=useState('')
  const [au,setAu]=useState(auth.currentUser),[aerr,setAerr]=useState(''),[gBusy,setGBusy]=useState(false)
  const [nprefs,setNprefs]=useState(()=>getNotifPrefs())
  const [hapticLvl,setHapticLvl]=useState(()=>getHapticLevel())
  const {isPro:profIsPro,expiresAt:profProUntil,packageName:profPackage}=useSubscription()
  const [cName,setCName]=useState('')
  const [cAv,setCAv]=useState('av_1')
  const [cGen,setCGen]=useState('unspecified')
  const [cMsg,setCMsg]=useState('')
  const [cBusy,setCBusy]=useState(false)
  const [cStats,setCStats]=useState({points:0,badges:[],customTag:null,referralsCount:0})
  // A referral code waiting on the server: shown as one line with a retry, never as a popup.
  const [pendingRef,setPendingRef]=useState(()=>pendingReferral(globalThis.localStorage))
  const [refBusy,setRefBusy]=useState(false)
  const [cUsername,setCUsername]=useState('')
  const [cColor,setCColor]=useState('')
  const [cFrame,setCFrame]=useState('default')
  const [prevAv,setPrevAv]=useState('') // preview of a locked avatar or frame, never saved
  const [prevFrame,setPrevFrame]=useState('')
  const [backgroundId,setBackgroundId]=useState('')
  const [sheet,setSheet]=useState(null)
  const [page,setPage]=useState(null)
  // A screen that asks for the sources page opens it here: the request is a counter, so asking twice opens twice.
  useEffect(()=>{if(openSourcesReq)setPage('sources')},[openSourcesReq])
  const gridRef=useRef(null)
  const [liveIds,setLiveIds]=useState([])
  useEffect(()=>{
    if(sheet!=='edit')return
    let frame=0
    let tries=0
    let retryFrame=0
    let root=gridRef.current
    const measure=()=>{
      frame=0
      if(!root)return
      const vh=window.innerHeight||document.documentElement.clientHeight
      const vw=window.innerWidth||document.documentElement.clientWidth
      const cards=Array.from(root.querySelectorAll('[data-avatar-card]'))
      const next=[]
      for(const el of cards){
        // Only the pro-only avatars animate: a free avatar renders still by design, so counting one spent part of
        // the twelve-card budget on a card that could never move.
        if(el.dataset.avatarAnim!=='1')continue
        const r=el.getBoundingClientRect()
        if(r.height>0&&r.bottom>0&&r.top<vh&&r.right>0&&r.left<vw)next.push(el.dataset.avatarCard||'')
        if(next.length===12)break
      }
      setLiveIds(prev=>prev.length===next.length&&prev.every((id,i)=>id===next[i])?prev:next)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)}
    const start=()=>{
      if(!root){
        // The grid mounts inside the sheet, so on the first frame after it opens the ref can still be empty.
        if(tries++<180)retryFrame=requestAnimationFrame(start)
        return
      }
      measure()
      window.addEventListener('scroll',schedule,{passive:true,capture:true})
      window.addEventListener('resize',schedule)
    }
    start()
    return()=>{
      window.removeEventListener('scroll',schedule,{capture:true})
      window.removeEventListener('resize',schedule)
      if(frame)cancelAnimationFrame(frame)
      if(retryFrame)cancelAnimationFrame(retryFrame)
    }
  },[sheet])
  const [testMsg,setTestMsg]=useState('')
  const [previewPlaying,setPreviewPlaying]=useState(false)
  const [updMsg,setUpdMsg]=useState('')
  const [installed,setInstalled]=useState({version:APP_VERSION,build:APP_BUILD})
  useEffect(()=>{installedAppVersion().then(setInstalled)},[])
  const checkingUpdateRef=useRef(false)
  const [delOpen,setDelOpen]=useState(false)
  const [delCancelOpen,setDelCancelOpen]=useState(false)
  const [delReq,setDelReq]=useState(null)
  const [delBusy,setDelBusy]=useState(false)
  const closeSheet=()=>{setSheet(null);if(previewPlaying){stopAdhanPreview();setPreviewPlaying(false)}}
  const advicePolicy=getAdvicePolicy()
  const updPref=next=>{haptic(6);setNprefs(next);saveNotifPrefs(next);if(next.general!==nprefs.general){import('./firebase').then(m=>next.general===false?m.disablePushToken():m.registerNativePushToken(true)).catch(()=>{})}try{window.dispatchEvent(new Event('rfq_renewal_pref'))}catch{};if(next.family===false)syncGroup('fam',[]).catch(()=>{});if(next.general===false)syncGroup('vault',[]).catch(()=>{});if(isNative())autoScheduleStartupReminders(remoteCfg?.smartNotificationTemplates).catch(()=>{})}
  useEffect(()=>onAuthStateChanged(auth,u=>{
    setAu(u)
    if(u?.uid){
      readCommunityProfile(u.uid).then(sn=>{
        if(sn.exists()){const d=sn.data();setCName(d.displayName||u.displayName||'');setCUsername(d.username||suggestUsername(u.displayName,u.email,u.uid));setCAv(d.avatarId||pickDefaultAvatar(u.uid).id);setCGen(d.gender||'unspecified');setCColor(d.nameColor||'');setCFrame(d.frameId||'default');setBackgroundId(d.backgroundId||'');setCStats({points:d.points||0,badges:d.badges||[],customTag:d.customTag||null,referralCode:d.referralCode||'',referredBy:d.referredBy||'',referralsCount:Number(d.referralsCount||0),postsCount:Number(d.postsCount||0),commentsCount:Number(d.commentsCount||0),likesReceived:Number(d.likesReceived||0),bestAnswersCount:Number(d.bestAnswersCount||0),manualBadges:Array.isArray(d.manualBadges)?d.manualBadges:[],isPro:d.isPro===true})}
        else{setCName(u.displayName||u.email?.split('@')[0]||'');setCUsername(suggestUsername(u.displayName,u.email,u.uid));setCAv(pickDefaultAvatar(u.uid).id);setCGen('unspecified')}
      }).catch(()=>{})
    }
  }),[])
  // Signing in carries this device's own records (expenses, budgets, khatma, family, meds) up to the
  // account once a day. Silent by design: it reports through the 'rfq-user-sync' event and never
  // blocks the screen, and an anonymous session is not an account so it never runs at all.
  // The trigger is the app coming back to the screen as well as the account appearing: an Android
  // WebView can stay in memory for a week, and a phone that never restarted never caught up with the
  // other device. The daily marker is still what decides whether anything is read.
  // An older vault on this device moves to the signed-in account before any screen reads it, whichever
  // screen that is: the vault tab, the timeline or the delete-account guard.
  useEffect(()=>{ensureVaultScope(vaultScopeFor(au?.uid)).catch(()=>{})},[au?.uid])
  useEffect(()=>{if(!au?.uid||au.isAnonymous)return;return startUserDataSync({user:au,storage:localStorage,db,doc:typeof document==='undefined'?null:document,win:typeof window==='undefined'?null:window})},[au?.uid])
  // The daily pass reconciles; this is what saves. A finished action is uploaded at once, because the person may close the
  // phone in the next second - the owner's own example: add an expense, then wipe the phone.
  useEffect(()=>{if(!au?.uid||au.isAnonymous)return;return startSaveOnChange({user:au,storage:localStorage,db,win:typeof window==='undefined'?null:window})},[au?.uid])
  const claimWaitingReferral=async () => {
    const token = await auth.currentUser?.getIdToken().catch(() => '')
    if (!token) return
    const outcome = await claimPendingReferral({ storage: globalThis.localStorage, claim: code => claimReferralCode(code, token) })
    setPendingRef(outcome.state === 'failed' ? outcome.code : '')
    if (outcome.state === 'claimed') setCMsg(homeProfileText(lang, "كود الدعوة اتسجل ✓"))
  }
  // First chance after signing in, and again whenever the connection comes back.
  useEffect(() => {
    if (!au?.email || !pendingReferral(globalThis.localStorage)) return
    claimWaitingReferral()
    const online = () => claimWaitingReferral()
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [au?.uid])
  const retryReferral = async () => {
    if (refBusy) return
    setRefBusy(true)
    try { await claimWaitingReferral() } finally { setRefBusy(false) }
  }

  const saveCommunityProf=async e=>{
    e.preventDefault();if(!au?.email||cBusy)return
    setCBusy(true);setCMsg('')
    try{
      const tok=await au.getIdToken()
      const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'update_profile',displayName:cName,username:cUsername,avatarId:cAv,frameId:cFrame,backgroundId,gender:cGen,nameColor:cColor})})
      const j=await r.json().catch(()=>({}))
      if(r.ok&&j.ok){setCMsg(homeProfileText(lang, "تم حفظ ملفك وتحديث منشوراتك بنجاح."));window.dispatchEvent(new CustomEvent('rfq_profile_updated',{detail:j.profile}));setSheet(null)}else setCMsg(j.error||homeProfileText(lang, "تعذر الحفظ"))
    }catch(err){setCMsg(failureText(err, lang))}finally{setCBusy(false)}
  }
  const accountDeletionApi=async(action,extra={})=>{
    const u=auth.currentUser
    if(!u?.email)throw new Error('sign in required')
    const tok=await u.getIdToken()
    const r=await fetch(apiUrl('/api/account'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok}`},body:JSON.stringify({action,...extra})})
    const result=await r.json().catch(()=>({}))
    if(!r.ok||result?.ok!==true)throw new Error(result?.error||'deletion request failed')
    return result
  }
  const deletionDate=iso=>{const d=new Date(iso);return Number.isFinite(d.getTime())?d.toLocaleDateString(en?'en-GB':'ar-EG',{day:'numeric',month:'long',year:'numeric'}):''}
  useEffect(()=>{
    if(!au?.email){setDelReq(null);return}
    let alive=true
    accountDeletionApi('deletion_status').then(r=>{if(alive)setDelReq(r.request||null)}).catch(()=>{})
    return()=>{alive=false}
  },[au?.uid,au?.email])
  const deleteAccount=async()=>{
    if(delBusy)return
    setDelBusy(true);setDelOpen(false);setCMsg(en?'Registering your deletion request…':homeProfileText(lang, "جاري تسجيل طلب حذف الحساب…"))
    try{
      const result=await accountDeletionApi('request_deletion',{confirm:true,source:'app'})
      setDelReq(result.request||null)
      const when=deletionDate(result.request?.scheduledFor)
      setCMsg(en?`Deletion request registered. Your account will be deleted automatically on ${when}. You can cancel before then.`:homeProfileText(lang, "اتسجل طلب الحذف. حسابك هيتحذف تلقائيًا يوم {when}، وتقدر تلغي الطلب قبل المعاد ده.", {when}))
    }catch{setCMsg(en?'We could not register the deletion request. Try again or use the account-deletion page.':homeProfileText(lang, "تعذر تسجيل طلب الحذف. حاول تاني أو استخدم صفحة حذف الحساب."))}
    finally{setDelBusy(false)}
  }
  const cancelDeletion=async()=>{
    if(delBusy)return
    setDelBusy(true);setDelCancelOpen(false);setCMsg(en?'Cancelling your deletion request…':homeProfileText(lang, "جاري إلغاء طلب حذف الحساب…"))
    try{
      await accountDeletionApi('cancel_deletion')
      setDelReq(null);setCMsg(en?'Deletion request cancelled. Your account stays as it is.':homeProfileText(lang, "اتلغى طلب الحذف. حسابك هيفضل زي ما هو."))
    }catch{setCMsg(en?'We could not cancel the deletion request. It may already be due or being processed.':homeProfileText(lang, "تعذر إلغاء طلب الحذف. ممكن يكون معاده جه أو بدأ تنفيذه."))}
    finally{setDelBusy(false)}
  }
  const checkUpdates=async()=>{
    if(checkingUpdateRef.current)return
    checkingUpdateRef.current=true
    setUpdMsg(homeProfileText(lang, "جاري الفحص..."))
    try{
      const info=await checkForAppUpdate()
      setInstalled(await installedAppVersion())
      if(!info){setUpdMsg(homeProfileText(lang, "لا يوجد تحديث أحدث متاح حالياً."));return}
      setUpdMsg(homeProfileText(lang, "المتاح: v")+info.version+' (Build '+info.build+')')
      const result=await downloadAndInstallApk(info,p=>setUpdMsg(homeProfileText(lang, "جاري تحميل التحديث ")+p+'%...'))
      if(result==='needs_permission'){setUpdMsg(homeProfileText(lang, "اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط مرة أخرى."));return}
      if(typeof result==='string'&&result.startsWith('error:')){setUpdMsg(homeProfileText(lang, "تعذر التحميل داخل التطبيق: ")+result.slice(6));return}
      if(result){setUpdMsg(homeProfileText(lang, "تم التحميل. أكمل التثبيت من نافذة أندرويد."));return}
      await applyOtaOrStoreUpdate(info)
    }catch(error){
      if(error?.code==='invalid_update_manifest')setUpdMsg(homeProfileText(lang, "بيانات التحديث المنشور مش متطابقة، ما بدأش التنزيل. جرّب لاحقاً أو تواصل مع الدعم."))
      else setUpdMsg(homeProfileText(lang, "تعذر فحص التحديث. تأكد من الاتصال وحاول مرة أخرى."))
    }
    finally{checkingUpdateRef.current=false}
  }

  const tier=getTierForPoints(cStats.points||0)
  const myRefCode=cStats.referralCode||(au?.uid&&au?.email?referralCodeForUid(au.uid):'')
  const shareBase=fillInviteCode(remoteCfg?.shareMessage||homeProfileText(lang, "أنا بستخدم تطبيق رفيق — تطبيق مصري شامل للخدمات الحكومية والمواصلات، وفيه مصحف بيحمّل الصفحات وقت القراءة! نزّله من هنا واستخدم كود الدعوة بتاعي {CODE} عشان تاخد نقاط هدية فورًا:"))
  useEffect(()=>{rememberOwnReferral(myRefCode)},[myRefCode])
  const shareLink=withReferral(remoteCfg?.shareUrl||(remoteCfg?.playStoreEnabled&&remoteCfg?.playStoreUrl)||SHARE_SITE,myRefCode)
  const shareApp=async()=>{try{if(window?.Capacitor?.isNativePlatform?.()){const {Share}=await import('@capacitor/share');await Share.share({title:homeProfileText(lang,'تطبيق رفيق'),text:shareBase,url:shareLink,dialogTitle:homeProfileText(lang,'مشاركة تطبيق رفيق')});return}}catch{}try{if(navigator.share){await navigator.share({title:homeProfileText(lang,'تطبيق رفيق'),text:shareBase,url:shareLink});return}}catch{}navigator.clipboard?.writeText(`${shareBase}\n${shareLink}`);setCMsg(homeProfileText(lang,'تم نسخ رسالة المشاركة والرابط ✓'))}
  const prayersOn=Object.values(nprefs.prayers||{}).filter(v=>v!=='off').length
  const frameOwned=frame=>rewardGrants.some(item=>item.kind==='frame'&&item.target===frame)
  const avatarOwned=avatar=>rewardGrants.some(item=>item.kind==='avatar'&&item.target===avatar)
  const allowedCosmetic=(def, owned)=>!def?.proOnly||owned||profIsPro&&!def.vipOnly
  const shownFrame=allowedCosmetic(AVATAR_FRAMES.find(row=>row.id===cFrame),frameOwned(cFrame))?cFrame:'default'
  const shownAvatar=allowedCosmetic(AVATARS.find(row=>row.id===cAv),avatarOwned(cAv))?cAv:'av_1'
  const studioAvatar=visibleProfileAsset(studioAssets,cAv,'avatar',profIsPro)
  const studioFrame=visibleProfileAsset(studioAssets,cFrame,'frame',profIsPro)
  const studioBackground=visibleProfileAsset(studioAssets,backgroundId,'background',profIsPro)
  const seasonalBadges=SEASONAL_BADGES.filter(badge=>rewardGrants.some(item=>item.kind==='badge'&&item.target===badge.id))
  const profileStickers=cosmeticTargets('emote').filter(sticker=>sticker.icon&&rewardGrants.some(item=>item.kind==='emote'&&item.target===sticker.id))

  const themeName=(APP_THEMES.find(t=>t.id===appTheme)||{}).label||''
  const socials=[[homeProfileText(lang, "فيسبوك"),remoteCfg.fbUrl],[homeProfileText(lang, "إنستجرام"),remoteCfg.igUrl],[homeProfileText(lang, "تيك توك"),remoteCfg.ttUrl],[homeProfileText(lang, "يوتيوب"),remoteCfg.ytUrl]].filter(([,u])=>u)

  return <div className="rf-profile mx-auto max-w-2xl">
    {showPush&&<section id="pf-account" aria-label={homeProfileText(lang, "حسابك وبروفايلك")} className="mb-5 scroll-mt-20">
      {au?.email?<div className="overflow-hidden rounded-[24px] border border-line bg-white dark:border-night-line dark:bg-night-2">
        {/* With no background of their own this card was one flat green rectangle, which is what read as «كارت
            فاضي» beside the home card (Ahmed, 8 Dec, 19:22). The app's own gradient fills it instead, and a
            member's own background still wins whenever they have one. */}
        <div className={'relative px-4 pb-4 pt-5 text-white '+(studioBackground?'bg-nile':'bg-gradient-to-br from-nile to-emerald')}>
          {studioBackground&&<img src={studioBackground.image} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"/>}
          {/* 9 Dec, at 320: «Ahmed Gamal» needed 130dp and the row gave it 122dp, so the name ended in an ellipsis.
              The 8dp comes from this row's gap, not from the type: 14dp -> 6dp leaves the name 138dp, one line, and
              the 18px Alexandria stays. Measured at 320 and 360. */}
          <div className="relative flex items-center gap-1.5">
            <div className="shrink-0"><AvatarSvg avatarId={shownAvatar} frameId={shownFrame} studioAvatar={studioAvatar} studioFrame={studioFrame} isPro={profIsPro} size="md" bareFrame={shownFrame==='default'&&!studioFrame}/></div>
            <div className="min-w-0 flex-1">
              {/* رفيق Pro is the first thing the header says: a member reads their plan above their own name,
                  and a free member reads the way in from the same place instead of hunting for a card below. */}
              <div className="mb-1 flex">{profIsPro
                ? <span data-pro-badge="pro" className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-extrabold text-white"><Crown size={11} aria-hidden="true"/>{homeProfileText(lang, "رفيق Pro")}</span>
                : (PRO_UPSELL_ENABLED && <button type="button" data-pro-badge="free" onClick={()=>requestOpenSubscription()} className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-xs font-extrabold text-brass ring-1 ring-brass/40"><Crown size={11} aria-hidden="true"/>{homeProfileText(lang, "اشترك في رفيق Pro · شوف المزايا")}</button>)}</div>
              <p className={'break-words text-lg font-extrabold '+(profIsPro&&cColor?'rf-glow-name':'')} title={cName||au.displayName||''} style={{color:profIsPro&&cColor?(NAME_ON_DARK[cColor.toUpperCase()]||liftForDark(cColor,nileHex())):'#fff'}}>{cName||au.displayName||homeProfileText(lang, "ملفك الشخصي")}</p>
              {cUsername&&<p className="truncate text-[12px] font-semibold text-mint" dir="ltr" title={'@'+cUsername} style={{textAlign:'start'}}>@{cUsername}</p>}
              <p className="break-all text-xs leading-5 text-white/60" dir="ltr" title={au.email} style={{textAlign:'start'}}>{au.email}</p>
            </div>
            <button type="button" onClick={()=>setSheet('edit')} className="shrink-0 rounded-xl bg-white/12 px-3 py-2 text-[12px] font-bold text-white ring-1 ring-white/20 hover:bg-white/20">{en?'Edit':homeProfileText(lang, "تعديل")}</button>
          </div>
        </div>
        {!!(seasonalBadges.length+profileStickers.length)&&<div className="flex flex-wrap gap-2 px-4 py-2">{seasonalBadges.map(badge=><span key={badge.id} className="rounded-full bg-mint-wash px-2 py-1 text-xs font-bold text-nile">{badge.symbol} {badge.label}</span>)}{profileStickers.map(sticker=><span key={sticker.id} title={sticker.label} className="rounded-full bg-paper px-2 py-1 text-xs font-bold text-nile">{sticker.icon} {sticker.label}</span>)}</div>}
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center rtl:divide-x-reverse dark:divide-night-line dark:border-night-line">
          <div className="px-2 py-3"><p className="rf-num text-lg font-extrabold text-nile dark:text-white">{cStats.points||0}</p><p className="text-xs text-slate-500">{en?'Points':homeProfileText(lang, "نقطة")}</p></div>
          <div className="px-2 py-3"><p className="truncate text-xs font-extrabold text-nile dark:text-white">{en?(tier.en||tier.label):tier.label}</p><span className="mx-auto mt-0.5 flex items-center justify-center"><RankInsignia rankId={tier.id} size={18}/></span><p className="mt-0.5 text-xs text-slate-500">{en?'Level':homeProfileText(lang, "المستوى")}</p></div>
          <div className="px-2 py-3"><p className="rf-num text-lg font-extrabold text-nile dark:text-white">{cStats.referralsCount||0}</p><p className="text-xs text-slate-500">{en?'Invites':homeProfileText(lang, "دعوة")}</p></div>
        </div>
        {(()=>{
          // Two different things used to share this row: awards a person earned, and «رفيق Pro», which is a
          // subscription the server granted as a badge id. They now read as what they are - a headed row of
          // achievements, and a labelled subscription with the date the card above already shows. Old profile docs
          // still carry pro_supporter, so it is filtered out here rather than shown as an award.
          // This row used to print whatever badge ids the profile doc happened to hold, so a member whose counters
          // were stale, or corrected by hand, saw awards the app never gave, in the same styling as one it did. The
          // earned set is now the rule the server awards from, computed here from the stats on the doc, and every
          // earnable badge that is not earned yet renders in one locked state showing how far along it is.
          const earned=computeEarnedBadges(cStats).filter(b=>b!=='pro_supporter'&&BADGE_DEFS[b])
          const locked=EARNED_BADGE_IDS.filter(b=>!earned.includes(b))
          const progressOf=b=>{const rule=EARNED_BADGE_PROGRESS[b];if(!rule)return'';return Math.min(Number(cStats[rule.stat]||0),rule.target)+'/'+rule.target}
          // With nothing earned yet the row would be five counters at zero, which reads as a scoreboard rather than an
          // invitation. It shows the one badge the member is closest to instead, so the first thing they read is the
          // next thing they can do.
          const nextUp=locked.slice().sort((a,b)=>{const ra=Number(cStats[EARNED_BADGE_PROGRESS[a].stat]||0)/EARNED_BADGE_PROGRESS[a].target,rb=Number(cStats[EARNED_BADGE_PROGRESS[b].stat]||0)/EARNED_BADGE_PROGRESS[b].target;return rb-ra})[0]
          const proUntil=profIsPro&&profProUntil?dmyOf(Date.parse(profProUntil)):''
          // The plan and its date are named once, in the subscription card. This chip only says what that card
          // cannot: the plan is still a trial. (Ahmed, 8 Dec: one «رفيق Pro · حتى …» on the screen.)
          const proLabel=/تجريب|trial/i.test(String(profPackage||''))&&proUntil?homeProfileText(lang, "تجربة حتى {proUntil}", {proUntil: (proUntil)}):''
          return <div className="border-b border-line px-4 py-3 dark:border-night-line">
            <p className="mb-1.5 text-[12px] font-bold text-slate-500 dark:text-slate-400">{en?'Badges':homeProfileText(lang, "الشارات")}</p>
            {!earned.length&&<p className="mb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">{homeProfileText(lang, "الشارة الجاية:")}{" "}{BADGE_DEFS[nextUp].label} · <span dir="ltr">{progressOf(nextUp)}</span></p>}
            <div className="flex flex-wrap gap-1.5">{earned.map(b=><span key={b} className={'rounded-full px-2 py-0.5 text-xs font-bold '+BADGE_DEFS[b].color}>{BADGE_DEFS[b].label}</span>)}{!!earned.length&&locked.map(b=><span key={b} title={BADGE_DEFS[b].label+homeProfileText(lang, " — لسه")} className="rounded-full border border-dashed border-line px-2 py-0.5 text-xs font-bold text-slate-500 dark:border-night-line dark:text-slate-400">{BADGE_DEFS[b].label} · <span dir="ltr">{progressOf(b)}</span></span>)}{proLabel&&<span className="rounded-full bg-nile px-2 py-0.5 text-xs font-bold text-brass dark:bg-brass dark:text-nile">{proLabel}</span>}</div>
          </div>
        })()}
        {myRefCode&&<div className="p-4">
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-brand/40 bg-mint-wash/50 p-3 dark:bg-brand/10">
            <Gift size={20} className="shrink-0 text-brand"/>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-nile dark:text-white">{en?'Your invite code':homeProfileText(lang, "كود الدعوة بتاعك")}</p>
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en?`Friend gets ${remoteCfg?.communityPointsRules?.referralInvitee??5} pts & you get ${remoteCfg?.communityPointsRules?.referralInviter??15} pts`:homeProfileText(lang, "صاحبك ياخد {remoteCfg__communityPointsRules__referralInvitee__5} نقاط وإنت تاخد {remoteCfg__communityPointsRules__referralInviter__15}", {remoteCfg__communityPointsRules__referralInvitee__5: (remoteCfg?.communityPointsRules?.referralInvitee??5), remoteCfg__communityPointsRules__referralInviter__15: (remoteCfg?.communityPointsRules?.referralInviter??15)})}</p>
            </div>
            <button type="button" onClick={()=>{navigator.clipboard?.writeText(myRefCode);haptic(8);setCMsg(homeProfileText(lang, "تم نسخ كود الدعوة ✓"))}} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-2.5 py-1.5 font-mono text-[13px] font-extrabold tracking-wider text-brand shadow-sm dark:bg-night-2" dir="ltr" aria-label={homeProfileText(lang, "نسخ كود الدعوة")}>{myRefCode}<Copy size={13}/></button>
          </div>
          <button type="button" onClick={shareApp} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-[13px] font-bold text-white"><Share2 size={15}/>{en?'Share Rafeeq with friends':homeProfileText(lang, "شارك رفيق مع صحابك")}</button>
        </div>}
        {pendingRef&&<div className="px-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/40 dark:bg-amber-950/30">
            <p className="text-[12px] font-bold text-amber-900 dark:text-amber-200">{en?'That invite code was not registered — try again':homeProfileText(lang, "كود الدعوة ما اتسجلش — جرّب تاني")}</p>
            <button type="button" disabled={refBusy} onClick={retryReferral} className="rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-amber-900 shadow-sm disabled:opacity-60 dark:bg-night-2 dark:text-amber-200">{en?'Retry':homeProfileText(lang, "جرّب تاني")}</button>
          </div>
        </div>}
        {cMsg&&<p role="status" className="border-t border-line px-4 py-2.5 text-[12px] font-bold text-brand dark:border-night-line dark:text-mint">{cMsg}</p>}
      </div>
      :<div className="rounded-[24px] border border-line bg-white p-5 text-center dark:border-night-line dark:bg-night-2">
        <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-brand/15"><User size={26}/></span>
        <h2 className="text-base font-bold text-nile dark:text-white">{en?'Sign in to Rafeeq':homeProfileText(lang, "سجّل دخولك")}</h2>
        <p className="mx-auto mb-4 mt-1 max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{homeProfileText(lang, "التطبيق شغال من غير حساب. لو سجّلت بجوجل هتوصلك ردودنا ورسائلك على أي جهاز، وتاخد كود دعوة ونقاط.")}</p>
        <GoogleSignInButton busy={gBusy} onClick={async()=>{setAerr('');setGBusy(true);try{await signInWithGoogle()}catch(e){setAerr(googleErrorText(e));logGoogleSignInFailure(e)}finally{setGBusy(false)}}} label={gBusy?homeProfileText(lang, "جاري الدخول..."):homeProfileText(lang, "المتابعة بجوجل")} className="py-3.5 text-base font-extrabold"/>
        {aerr&&<p className="mt-2 text-xs text-red-600">{aerr}</p>}
        {cMsg&&<p className="mt-2 text-xs font-bold text-brand">{cMsg}</p>}
      </div>}
    </section>}

    <section id="pf-notif" className="mb-5 scroll-mt-20">
      <h2 className="sr-only">{en?'Notifications':homeProfileText(lang, "الإشعارات")}</h2>
      <NotificationHealth/>
      <div className="mt-2.5 overflow-hidden rounded-[20px] border border-line bg-white dark:border-night-line dark:bg-night-2">
        <PfRow icon={Bell} label={en?'Prayer alerts & sounds':homeProfileText(lang, "تنبيهات الصلاة والنغمات")} hint={homeProfileText(lang, "{prayersOn} من 5 صلوات · {nprefs_adhanStyle____silent}", {prayersOn: (prayersOn), nprefs_adhanStyle____silent: (nprefs.adhanStyle==='silent'?homeProfileText(lang, "صامت"):homeProfileText(lang, "صوتي"))})} onClick={()=>setSheet('notif')}/>
        <PfRow icon={ShieldCheck} label={en?'App permissions':homeProfileText(lang, "أذونات التطبيق")} hint={en?'Location, notifications and battery':homeProfileText(lang, "الموقع والإشعارات والبطارية")} onClick={onOpenPermissions}/>
      </div>
    </section>

    <PfGroup id="pf-look" title={en?'Appearance and haptics':homeProfileText(lang, "المظهر والاهتزاز")}>
      <div className="space-y-3 border-b border-line p-4 dark:border-night-line">
        {/* 16 Dec: the mode picker is back. The 10 Dec note said a choice that leads to an unfinished theme is worse
            than no choice; the owner has since said the opposite out loud (7-8 Dec: themes on every screen, 30 Nov:
            auto by default), so the choice returns and a stored value is respected. */}
        <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Mode':homeProfileText(lang, "الوضع")}</p>
        <PfSegment value={theme} onChange={setTheme} options={[['light',en?'Light':homeProfileText(lang, "فاتح"),Sun],['dark',en?'Dark':homeProfileText(lang, "غامق"),Moon],['amoled','AMOLED',Moon],['system',en?'Auto':homeProfileText(lang, "تلقائي"),SunMoon]]}/>


        <p className="pt-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Language':homeProfileText(lang, "اللغة / Language")}</p>
        <PfSegment value={lang} onChange={setLang} options={[['ar',homeProfileText(lang, "العربية")],['en','English']]}/>
        <p className="pt-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">{en?'Vibration strength':homeProfileText(lang, "قوة الاهتزاز")}</p>
        <PfSegment value={hapticLvl} onChange={v=>{const next=setHapticLevel(v,true);setHapticLvl(next)}} options={HAPTIC_LEVELS.map(h=>[h.id,h.label])}/>
      </div>
      <PfRow icon={Palette} label={en?'Color themes':homeProfileText(lang, "ثيمات الألوان")} hint={themeName} onClick={()=>setSheet('themes')}/>
    </PfGroup>

    <PfGroup id="pf-app" title={en?'Help':homeProfileText(lang, "المساعدة")}>
      {onOpenSupport&&<PfRow icon={MessageSquare} label={homeProfileText(lang, "تواصل معانا والرسائل")} hint={en?'Questions, problems, suggestions':homeProfileText(lang, "سؤال، مشكلة، أو اقتراح")} badge={unreadSupport} onClick={onOpenSupport}/>}
      {!STORE_BUILD&&<PfRow icon={RefreshCw} label={en?'Check for updates':homeProfileText(lang, "التحقق من التحديثات")} hint={updMsg||`v${installed.version} (Build ${installed.build})`} onClick={checkUpdates}/>}
      <PfRow icon={BookOpen} label={en?'Information sources':homeProfileText(lang, "مصادر المعلومات")} hint={en?'Prices and how to verify them':homeProfileText(lang, "مصادر الأسعار وطريقة التحقق")} onClick={()=>setSheet('sources')}/>
      <PfRow icon={Landmark} label={en?'All sources':homeProfileText(lang, "كل المصادر")} hint={en?'Every line, the page that says it, and the date it was read':homeProfileText(lang, "كل سطر والصفحة اللي بتقوله وتاريخ قراءتها")} onClick={()=>setPage('sources')}/>
      <PfRow icon={ShieldCheck} label={en?'Privacy policy':homeProfileText(lang, "سياسة الخصوصية")} hint={en?'Local encryption & data rights':homeProfileText(lang, "خصوصية بياناتك وحذف الحساب")} onClick={()=>setSheet('privacy')}/>
      <PfRow icon={FileText} label={en?'Terms of use':homeProfileText(lang, "شروط الاستخدام")} hint={en?'The rules for using Rafeeq':homeProfileText(lang, "قواعد استخدام رفيق وحقوقك")} href="/terms.html"/>
    </PfGroup>

    <div className="mb-5 rounded-2xl bg-paper p-3 dark:bg-night-2"><SocialLinks lang={lang}/></div>
    {accountTools&&<div className="mb-5 space-y-3" id="pf-plan">{accountTools}</div>}
    <section id="pf-support" className="mb-5 scroll-mt-20">
      <h2 className="mb-2 px-1 text-[12px] font-bold tracking-wide text-slate-600 dark:text-slate-400">{en?'Support Rafeeq':homeProfileText(lang, "ادعم رفيق")}</h2>
      <div className="rounded-[20px] border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
        <p className="mb-3 flex items-start gap-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300"><Heart size={16} className="mt-1 shrink-0 text-rose-500"/>{homeProfileText(lang, "رفيق مجاني ومن غير إعلانات مزعجة. لو فادك، أي دعم بسيط بيفرق، ولو مش قادر فمشاركته مع صحابك كفاية. الدعم هنا تبرع اختياري تمامًا ومبيديش أي مزايا أو شارات أو اشتراك Pro.")}</p>
        <div className="flex gap-2">
          <a className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-xs font-bold text-white" href={INSTAPAY} target="_blank" rel="noreferrer"><InstaPayLogo/>{homeProfileText(lang, "إنستا باي")}</a>
          <a className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-paper py-2.5 text-xs font-bold text-nile dark:bg-night dark:text-white" href={PAYPAL} target="_blank" rel="noreferrer"><PayPalLogo/>PayPal</a>
        </div>
        {!!socials.length&&<div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3 dark:border-night-line">{socials.map(([l,u])=><a key={l} href={u} target="_blank" rel="noreferrer" className="rounded-lg bg-paper px-3 py-1.5 text-xs font-bold text-nile dark:bg-night dark:text-slate-200">{l}</a>)}</div>}
      </div>
    </section>

    {showPush&&au?.email&&<PfGroup title={en?'Account':homeProfileText(lang, "الحساب")}>
      <PfRow icon={LogOut} label={en?'Sign out':homeProfileText(lang, "تسجيل خروج")} onClick={()=>signOutEverywhere()} end={null}/>
      {delReq?.state==='requested'
        ? <PfRow icon={Trash2} danger label={en?'Account deletion scheduled':homeProfileText(lang, "حذف الحساب مجدول")} hint={en?`Automatic on ${deletionDate(delReq.scheduledFor)} · tap to cancel`:homeProfileText(lang, "هيتنفذ تلقائي يوم {deletionDate_delReq_scheduledFor} · دوس للإلغاء", {deletionDate_delReq_scheduledFor: (deletionDate(delReq.scheduledFor))})} onClick={()=>setDelCancelOpen(true)} end={null}/>
        : delReq?.state==='executing'||delReq?.state==='failed'
          ? <PfRow icon={Trash2} danger label={en?'Account deletion in progress':homeProfileText(lang, "حذف الحساب بيتنفذ")} hint={en?'The request can no longer be cancelled':homeProfileText(lang, "الطلب ما بقاش قابل للإلغاء")} end={null}/>
          : <PfRow icon={Trash2} danger label={en?'Delete my account & data':homeProfileText(lang, "حذف حسابي وبياناتي")} hint={en?'Runs after 7 days · you can cancel':homeProfileText(lang, "بيتنفذ بعد 7 أيام وتقدر تلغي")} onClick={()=>setDelOpen(true)} end={null}/>}
    </PfGroup>}
    <ConfirmModal open={delOpen} danger title={en?'Delete account and data':homeProfileText(lang, "حذف الحساب والبيانات")} message={en?'Are you sure? The request will be registered now and your account and linked data will be deleted automatically after 7 days. You can cancel any time before the deletion date.':homeProfileText(lang, "متأكد؟ الطلب هيتسجل دلوقتي، وحسابك والبيانات المرتبطة بيه هيتحذفوا أوتوماتيك بعد 7 أيام. تقدر تلغي الطلب في أي وقت قبل يوم التنفيذ.")} confirmText={en?'Yes, register deletion':homeProfileText(lang, "أيوه، سجّل طلب الحذف")} onCancel={()=>setDelOpen(false)} onConfirm={deleteAccount}/>
    <ConfirmModal open={delCancelOpen} title={en?'Cancel deletion request':homeProfileText(lang, "إلغاء طلب حذف الحساب")} message={en?'Cancel the scheduled deletion? Your account and data will stay as they are.':homeProfileText(lang, "تلغي طلب الحذف المجدول؟ حسابك وبياناتك هيفضلوا زي ما هما.")} confirmText={en?'Yes, cancel deletion':homeProfileText(lang, "أيوه، إلغاء الحذف")} onCancel={()=>setDelCancelOpen(false)} onConfirm={cancelDeletion}/>
    {/* Item 56 (video): the account menu never said what this app is and is not. The sentence already exists -
        it is the one every public-service screen ends with, and it is editable from the dashboard - so the account
        menu shows that one rather than a second wording that could drift from it. */}
    <div className="mb-3 px-1"><IndependenceBanner lang={lang} /></div>
    <p className="pb-2 text-center text-xs text-slate-600 dark:text-slate-400" dir="ltr">Rafeeq v{installed.version} · build {installed.build}</p>

        <PfSheet open={sheet==='widgets'} onClose={closeSheet} title={en?'Home screen widgets':homeProfileText(lang, "ويدجت الشاشة الرئيسية")}>
      <div className="space-y-3 text-xs">
        <p className="rounded-2xl bg-paper px-3 py-2.5 leading-6 text-slate-600 dark:bg-night dark:text-slate-300">
          {en?`Long-press your Android home screen → Widgets → Rafeeq to add any of these ${WIDGET_DEFS.length} widgets:`:homeProfileText(lang, "اضغط ضغطة مطوّلة على الشاشة الرئيسية للموبايل ← الويدجت (Widgets) ← رفيق، واختار من الـ {WIDGET_DEFS_length} ويدجت عشان تضيفها:", {WIDGET_DEFS_length: (WIDGET_DEFS.length)})}
        </p>
        <div className="space-y-2">
          {WIDGET_DEFS.map(w=><div key={w.id} className="rounded-2xl border border-line bg-white p-3 dark:border-night-line dark:bg-night">
            <p className="font-extrabold text-nile dark:text-white">{w.title}</p>
            <p className="text-sm font-bold">{w.desc}</p>
          </div>)}
        </div>
        <button type="button" onClick={async()=>{const r=await syncAllWidgets();setCMsg(r.ok?homeProfileText(lang, "تمت مزامنة بيانات الويدجت بنجاح"):homeProfileText(lang, "تعذرت المزامنة"));closeSheet()}} className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">{homeProfileText(lang, "تحديث ومزامنة بيانات الويدجت الآن")}</button>
      </div>
    </PfSheet>
    <PfSheet open={sheet==='edit'} onClose={closeSheet} title={en?'Edit profile':homeProfileText(lang, "تعديل البروفايل")}>
      <form onSubmit={saveCommunityProf} className="space-y-4">
        <div className="flex flex-col items-center gap-1"><AvatarSvg avatarId={prevAv||shownAvatar} frameId={prevFrame||shownFrame} studioAvatar={prevAv||prevFrame?null:studioAvatar} studioFrame={prevAv||prevFrame?null:studioFrame} isPro={profIsPro||!!(prevAv||prevFrame)} size="md"/>{(prevAv||prevFrame)&&<p role="status" className="text-xs font-bold text-gold">{homeProfileText(lang, "معاينة بس. محتاج رفيق Pro عشان تستخدمه.")} <button type="button" onClick={()=>{setPrevAv('');setPrevFrame('')}} className="underline">{homeProfileText(lang, "إلغاء المعاينة")}</button> <button type="button" onClick={openProUpsell} className="underline">{homeProfileText(lang, "اشترك في Pro")}</button></p>}</div>
        <label className="block"><span className="mb-1 block text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "الاسم الظاهر للناس")}</span><input value={cName} onChange={e=>setCName(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm dark:border-night-line dark:bg-night"/></label>
        <label className="block"><span className="mb-1 block text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "اسم المستخدم")}</span><input value={cUsername} onChange={e=>setCUsername(normalizeUsername(e.target.value))} dir="ltr" placeholder="username" className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm dark:border-night-line dark:bg-night"/><span className="mt-1 block text-xs text-slate-500">{homeProfileText(lang, "الاسم المخصص من الإدارة هيفضل محفوظ طالما ما غيّرتوش. اختيار اسم جديد يخضع للحدود العادية.")}</span></label>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "النوع")}</p><div className="flex flex-wrap gap-1.5">{GENDERS.map(g=><button type="button" key={g.id} onClick={()=>setCGen(g.id)} className={'rounded-xl px-3 py-1.5 text-[12px] font-bold '+(cGen===g.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{g.label}</button>)}</div></div>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "الصورة الرمزية")}</p>
          <div ref={gridRef} className="grid grid-cols-5 gap-1.5 sm:grid-cols-7">{[...AVATARS.filter(a=>!a.proOnly&&!a.vipOnly),...(Array.isArray(remoteCfg?.customAvatars)?remoteCfg.customAvatars.filter(ca=>ca.public||ca.url===cAv).map(ca=>({id:ca.url,proOnly:false,vipOnly:false})):[]),...AVATARS.filter(a=>a.proOnly&&!a.vipOnly||a.vipOnly&&(a.id===cAv||avatarOwned(a.id)))].map(a=>{const lk=!allowedCosmetic(a,avatarOwned(a.id));return <button type="button" key={a.id} aria-disabled={lk} onClick={()=>{if(lk){setPrevAv(a.id);return}setPrevAv('');setCAv(a.id)}} data-avatar-card={a.id} data-avatar-anim={a.proOnly&&!a.vipOnly?'1':'0'} className={'relative flex flex-col items-center rounded-xl p-1 '+(lk?' opacity-40':'')}><span className="relative inline-flex"><AvatarSvg still={!liveIds.includes(a.id)} entrance avatarId={a.id} frameId="default" isPro={a.proOnly} size="sm"/>{cAv===a.id&&<span data-avatar-selected="1" className="absolute -start-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-brand text-white shadow ring-2 ring-white dark:ring-night-2"><svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden="true"><path d="M2.5 6.4l2.3 2.3 4.7-4.9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>}</span>{a.proOnly&&<span className="mt-0.5 inline-flex items-center gap-0.5 whitespace-nowrap rounded bg-nile px-1 text-xs font-bold text-brass">{lk&&<ProLockIcon size={8}/>}{a.vipOnly?'VIP':'PRO'}</span>}</button>})}</div>
        </div>
        <div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "الإطار")}</p><div className="flex flex-wrap gap-1.5">{AVATAR_FRAMES.filter(f=>!f.vipOnly||f.id===cFrame||frameOwned(f.id)).map(f=>{const lk=!allowedCosmetic(f,frameOwned(f.id));return <button type="button" key={f.id} aria-disabled={lk} onClick={()=>{if(lk){setPrevFrame(f.id);return}setPrevFrame('');setCFrame(f.id)}} className={'rounded-xl px-2.5 py-1.5 text-xs font-bold '+(cFrame===f.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')+(lk?' opacity-40':'')}>{f.label}{f.proOnly?' ★':''}</button>})}</div></div>
        {studioAssets.length>0&&<div className="space-y-3">
          {Object.entries({avatar:lang==='en'?'Studio avatars':homeProfileText(lang, "صور الاستوديو"),frame:lang==='en'?'Studio frames':homeProfileText(lang, "إطارات الاستوديو"),background:lang==='en'?'Backgrounds':homeProfileText(lang, "الخلفيات")}).map(([kind,label])=>{
            const rows=studioAssets.filter(asset=>asset.kind===kind)
            if(!rows.length)return null
            const selected={avatar:cAv,frame:cFrame,background:backgroundId}[kind]
            const choose={avatar:setCAv,frame:setCFrame,background:setBackgroundId}[kind]
            return <fieldset key={kind}>
              <legend className="mb-1 text-xs font-bold">{label}</legend>
              <div className="flex flex-wrap gap-2">
                {kind==='background'&&<button type="button" className="rounded-lg border border-line px-2 text-xs" onClick={()=>setBackgroundId('')}>{lang==='en'?'Default':homeProfileText(lang, "الافتراضية")}</button>}
                {rows.map(asset=><button type="button" key={asset.id} aria-pressed={selected===asset.id} aria-disabled={asset.access==='pro'&&!profIsPro} onClick={()=>{if(asset.access==='pro'&&!profIsPro){openProUpsell();return}choose(asset.id)}} className="flex max-w-32 flex-col items-center gap-1 rounded-lg border border-line p-1 text-xs disabled:opacity-50">
                  <img src={asset.image} alt="" className={'h-10 object-cover rounded '+(kind==='background'?'w-24':'w-10')}/><span className="break-words">{asset.name}{asset.access==='pro'?homeProfileText(lang, " · رفيق Pro"):''}</span>
                </button>)}
              </div>
            </fieldset>
          })}
        </div>}
        {profIsPro&&<div><p className="mb-1.5 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "لون الاسم المتوهج")+homeProfileText(lang, " (رفيق Pro)")}</p><div className="flex flex-wrap gap-1.5">{PRO_NAME_COLORS.map(nc=><button type="button" key={nc.id} onClick={()=>setCColor(nc.hex)} className={'rounded-xl bg-paper px-2.5 py-1.5 text-xs font-bold dark:bg-night '+(cColor===nc.hex?'ring-2 ring-brand':'')} style={nc.hex?{color:nc.hex}:undefined}>{nc.label}</button>)}</div></div>}
        {cMsg&&<p className="text-[12px] font-bold text-brand">{cMsg}</p>}
        <button type="submit" disabled={cBusy} className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{cBusy?homeProfileText(lang, "جاري الحفظ..."):homeProfileText(lang, "حفظ")}</button>
      </form>
    </PfSheet>

    <PfSheet open={sheet==='notif'} onClose={closeSheet} title={homeProfileText(lang, "تنبيهات الصلاة والنغمات")}>
      <div className="space-y-4 text-xs">
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "كل صلاة")}</p><button type="button" onClick={()=>updPref({...nprefs,prayers:{Fajr:'off',Dhuhr:'off',Asr:'off',Maghrib:'off',Isha:'off'}})} className="shrink-0 whitespace-nowrap rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{homeProfileText(lang, "كتم الكل")}</button></div>
          <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {[['Fajr',homeProfileText(lang, "الفجر")],['Dhuhr',homeProfileText(lang, "الظهر")],['Asr',homeProfileText(lang, "العصر")],['Maghrib',homeProfileText(lang, "المغرب")],['Isha',homeProfileText(lang, "العشاء")]].map(([k,lbl])=>(
              <div key={k} className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 last:border-0 dark:border-night-line">
                <span className="text-[13px] font-bold">{lbl}</span>
                <div className="flex gap-1 rounded-xl bg-paper p-0.5 dark:bg-night">
                  {[['adhan',homeProfileText(lang, "صوت")],['silent',homeProfileText(lang, "صامت")],['off',homeProfileText(lang, "إيقاف")]].map(([m,ml])=>(
                    <button key={m} type="button" onClick={()=>updPref({...nprefs,prayers:{...nprefs.prayers,[k]:m}})} className={'rounded-lg px-2.5 py-1 font-bold transition-colors '+((nprefs.prayers?.[k]||'adhan')===m?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-500 dark:text-slate-400')}>{ml}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "نمط التنبيه")}</p>
            <button type="button" onClick={async()=>{if(previewPlaying){stopAdhanPreview();setPreviewPlaying(false);return}setTestMsg('');setPreviewPlaying(true);const r=await previewAdhanSound(nprefs.muezzin,nprefs.adhanStyle,()=>setPreviewPlaying(false),'Fajr');if(!r?.ok){setPreviewPlaying(false);setTestMsg(r?.reason==='silent'?homeProfileText(lang, "الوضع صامت حالياً."):homeProfileText(lang, "تعذر تشغيل الصوت، تأكد من رفع صوت الجهاز."))}}} className="shrink-0 whitespace-nowrap flex items-center gap-1 rounded-lg bg-mint-wash px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/15 dark:text-mint"><Volume2 size={13}/>{previewPlaying?homeProfileText(lang, "إيقاف"):homeProfileText(lang, "اسمع")}</button>
          </div>
          <PfSegment value={nprefs.adhanStyle} onChange={v=>updPref({...nprefs,adhanStyle:v})} options={ADHAN_STYLES.map(s=>[s.id,s.label])}/>
          {/* The adhan itself: one recording for every prayer or one per prayer, previewed and stopped in place. */}
          {nprefs.adhanStyle!=='silent'&&<div className="mt-3"><AdhanPicker prefs={nprefs} onChange={next=>updPref(next)} onMessage={setTestMsg} lang={lang}/></div>}
          {/* The preview buttons have always set a sentence here when the sound could not play; nothing rendered it, so
              «تعذر تشغيل الصوت» never reached the person. The line shows whatever the last action actually reported. */}
          {testMsg&&<p role="status" aria-live="polite" className="mt-2 rounded-lg bg-paper px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:bg-night dark:text-slate-300">{testMsg}</p>}
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "هزاز الإشعارات")}</p>
          <PfSegment value={nprefs.vibration!==false?'on':'off'} onChange={v=>updPref({...nprefs,vibration:v==='on'})} options={[['on',homeProfileText(lang, "مفعّل")],['off',homeProfileText(lang, "بدون هزاز")]]}/>
        </div>
        <div className={APP_TONES.filter(t=>!(remoteCfg?.disabledTones||[]).includes(t.id)||t.id==='default').length>1?'':'hidden'}>
          <div className="mb-2 flex items-center justify-between"><p className="text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "نغمة التذكيرات والرسائل")}</p>
            {(nprefs.appTone||'default')!=='default'&&<button type="button" onClick={async()=>{const ok=await previewRafeeqChime(nprefs.appTone||'default');setTestMsg(ok?homeProfileText(lang, "تم تشغيل نغمة الإشعار"):homeProfileText(lang, "تأكد من رفع صوت الموبايل."))}} className="shrink-0 whitespace-nowrap flex items-center gap-1 rounded-lg bg-mint-wash px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/15 dark:text-mint"><Volume2 size={13}/>{homeProfileText(lang, "اسمع")}</button>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {APP_TONES.filter(t=>!(remoteCfg?.disabledTones||[]).includes(t.id)||t.id==='default').map(t=>(
              <button type="button" key={t.id} onClick={()=>{updPref({...nprefs,appTone:t.id});if(t.id!=='default')previewRafeeqChime(t.id)}} className={'rounded-xl px-3 py-1.5 text-xs font-bold '+((nprefs.appTone||'default')===t.id?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{t.label}</button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "النصائح والتذكيرات الاختيارية (بصوت / صامت / إيقاف)")}</p>
          <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
            {SMART_NOTIF_CATEGORIES.map(cat=>{
              const cur=nprefs[cat.key]||DEFAULT_NOTIF_PREFS[cat.key]||'off'
              // The panel's copy for this category; the code string is the floor.
              const catCopy=runtimeCopyFor('cat_'+cat.key,cat.label,cat.sub)
              return (
                <div key={cat.key} className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 last:border-0 dark:border-night-line">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[12px] font-bold text-nile dark:text-white">{catCopy.title}</span>
                    {catCopy.body&&<span className="block text-xs text-slate-500 dark:text-slate-400">{catCopy.body}</span>}
                  </div>
                  <div className="flex shrink-0 gap-1 rounded-xl bg-paper p-0.5 dark:bg-night">
                    {[['sound',homeProfileText(lang, "بصوت"),Volume2],['silent',homeProfileText(lang, "صامت"),BellOff],['off',homeProfileText(lang, "إيقاف"),Ban]].map(([m,ml,Ic])=>(
                      <button key={m} type="button" onClick={()=>{
                        const patch={[cat.key]:m}
                        if(cat.key==='smartFasting')patch.fasting=(m!=='off')
                        updPref({...nprefs,...patch})
                      }} className={'whitespace-nowrap rounded-lg px-2 py-1 text-xs font-bold transition-colors '+(cur===m?'bg-white text-brand shadow-sm dark:bg-night-2 dark:text-brand-light':'text-slate-500 dark:text-slate-400')}><Ic size={12} className="ml-1 inline" aria-hidden="true"/>{ml}</button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <p className="rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-slate-500 dark:bg-night dark:text-slate-400">{homeProfileText(lang, "مواقيت الصلاة وتذكيراتك اللي ضبطتها بنفسك بتوصل دايماً.")}{" "}{advicePolicy.enabled?homeProfileText(lang, "النصائح والتذكيرات الاختيارية بتتوقف في ساعات الهدوء، وبحد أقصى {advicePolicy_maxPerDay} في اليوم.", {advicePolicy_maxPerDay: (advicePolicy.maxPerDay)}):homeProfileText(lang, "النصائح الاختيارية موقوفة حالياً من إعدادات رفيق.")}</p>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "ساعات الهدوء للنصائح")}</p>
          <PfSegment value={nprefs.quietHours?.enabled===false?'off':'on'} onChange={v=>updPref({...nprefs,quietHours:{...(nprefs.quietHours||DEFAULT_NOTIF_PREFS.quietHours),enabled:v==='on'}})} options={[['on',homeProfileText(lang, "مفعّلة")],['off',homeProfileText(lang, "مقفولة")]]}/>
          {nprefs.quietHours?.enabled!==false&&(()=>{const qh=nprefs.quietHours||DEFAULT_NOTIF_PREFS.quietHours;return <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-1.5">{homeProfileText(lang, "من")} <input dir="ltr" type="time" value={qh.from||'23:00'} onChange={e=>{if(e.target.value)updPref({...nprefs,quietHours:{...qh,enabled:true,from:e.target.value}})}} className="rounded-lg border border-line bg-white px-2 py-1 dark:border-night-line dark:bg-night"/></label>
            <label className="flex items-center gap-1.5">{homeProfileText(lang, "لحد")} <input dir="ltr" type="time" value={qh.to||'06:30'} onChange={e=>{if(e.target.value)updPref({...nprefs,quietHours:{...qh,enabled:true,to:e.target.value}})}} className="rounded-lg border border-line bg-white px-2 py-1 dark:border-night-line dark:bg-night"/></label>
          </div>})()}
        </div>
        {isNative()&&<div className="rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-slate-500 dark:bg-night dark:text-slate-400">
          <p>{homeProfileText(lang, "لو موبايلك على «عدم الإزعاج»، أندرويد بيكتم أذان رفيق زي أي إشعار. افتح إعدادات الإشعارات واختار قناة الصلاة وفعّل «تجاوز عدم الإزعاج» (الاسم بيختلف حسب الموبايل).")}</p>
          <button type="button" onClick={()=>openNotificationSettings()} className="rf-press mt-2 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white">{homeProfileText(lang, "افتح إعدادات الإشعارات")}</button>
        </div>}
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "تذكيرات الوثائق والخدمات اللي ضبطتها")}</p>
          <PfSegment value={nprefs.family!==false&&nprefs.general!==false?'on':'off'} onChange={v=>updPref({...nprefs,family:v==='on',general:v==='on'})} options={[['on',homeProfileText(lang, "شغّالة")],['off',homeProfileText(lang, "متوقفة")]]}/>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-slate-500">{homeProfileText(lang, "تنبيه قبل انتهاء الاشتراك (اختياري)")}</p>
          <PfSegment value={nprefs.renewalReminders===true?'on':'off'} onChange={v=>updPref({...nprefs,renewalReminders:v==='on'})} options={[['on',homeProfileText(lang, "شغّال")],['off',homeProfileText(lang, "متوقف")]]}/>
        </div>
      </div>
    </PfSheet>

    <PfSheet open={sheet==='themes'} onClose={closeSheet} title={en?'Color themes':homeProfileText(lang, "ثيمات الألوان")}>
      <p className="mb-3 text-[12px] text-slate-500">{profIsPro?homeProfileText(lang, "كل الثيمات مفتوحة لك."):homeProfileText(lang, "بعض الثيمات حصرية لمشتركي رفيق Pro.")}</p>
      <div className="grid grid-cols-2 gap-2">
        {APP_THEMES.map(th=>{const isThPro=th.proOnly||remoteCfg?.proThemes?.includes?.(th.id);const lk=isThPro&&!profIsPro&&!rewardGrants.some(item=>item.kind==='theme'&&item.target===th.id);return <button type="button" key={th.id} aria-disabled={lk} onClick={()=>{haptic(6);if(lk){setThemeMsg(homeProfileText(lang, "هذه السمة متاحة لمشتركي رفيق Pro فقط."));openProUpsell();return}setThemeMsg('');setAppTheme(th.id)}} className={'flex items-center gap-2.5 rounded-2xl border p-3 text-start text-[12px] font-bold transition '+(appTheme===th.id?'border-brand ring-2 ring-brand/40':'border-line dark:border-night-line')+(lk?' opacity-60':'')}>
          <span className="h-7 w-7 shrink-0 rounded-full" style={{background:th.preview}}/>
          <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5"><span className="max-w-full leading-5">{th.label}</span>
          {lk&&<span className="inline-flex items-center gap-0.5 rounded bg-nile px-1.5 text-xs text-brass"><ProLockIcon size={10}/>PRO</span>}</span>
          {appTheme===th.id&&<CheckCircle2 size={16} className="text-brand"/>}
        </button>})}
      </div>
      {themeMsg&&<p className="mt-3 text-xs font-semibold text-brass-deep dark:text-brass">{themeMsg}</p>}
    </PfSheet>

    <PfSheet open={sheet==='sources'} onClose={closeSheet} title={en?'Information sources':homeProfileText(lang, "مصادر المعلومات")}>
      <div className="space-y-4 text-xs leading-7 text-slate-600 dark:text-slate-300">
        <p>{homeProfileText(lang, "رفيق تطبيق مصري مستقل، لا يمثل جهة حكومية أو بنكًا. دي مصادر قسم الأسعار، وباقي الأقسام تعرض المراجع الخاصة بها عند الحاجة.")}</p>
        <div><h3 className="font-bold">{homeProfileText(lang, "أسعار العملات")}</h3><p>{homeProfileText(lang, "جنيه: أسعار البنك المركزي وأسعار البنوك المعروضة. المصدر ووقت التحديث يظهران بجوار البيانات، والأسعار استرشادية.")}</p><a className="underline text-brand" href="https://geneh.app/en/rates" target="_blank" rel="noreferrer">{homeProfileText(lang, "جنيه، أسعار العملات ·")} <bdi dir="ltr">{siteLabel('https://geneh.app/en/rates')}</bdi></a></div>
        <div><h3 className="font-bold">{homeProfileText(lang, "أسعار الدهب المحلي")}</h3><p>{homeProfileText(lang, "دليلك، بنقل سعر بيع آي صاغة للمشتري لعيارات18 و21 و24 والجنيه الدهب. ليس متوسط السوق ولا أفضل سعر مضمون. السعر لا يشمل المصنعية والدمغة، وقد يختلف عند التاجر. لا نستبدله بسعر عالمي محوّل.")}</p><a className="underline text-brand" href="https://getdaleelak.com/ar/api" target="_blank" rel="noreferrer">{homeProfileText(lang, "دليلك، بيانات الأسعار ·")} <bdi dir="ltr">{siteLabel('https://getdaleelak.com/ar/api')}</bdi></a></div>
        <p>{homeProfileText(lang, "وقت التحديث هو وقت بيانات المصدر، مش وقت فتحك للتطبيق. السعر للمعلومة فقط، وليس توصية بالشراء أو البيع. اتأكد من البنك أو التاجر قبل أي معاملة.")}</p>
        <button type="button" className="w-full rounded-xl bg-brand py-2 text-white" onClick={closeSheet}>{homeProfileText(lang, "رجوع لحسابي")}</button>
      </div>
    </PfSheet>
    <PfPage open={page==='sources'} onClose={()=>setPage(null)} title={en?'All sources':homeProfileText(lang, "كل المصادر")} lang={lang}>
      <SourcesPage lang={lang}/>
    </PfPage>
    <PfSheet open={sheet==='privacy'} onClose={closeSheet} title={en?'Privacy Policy & Data Rights':homeProfileText(lang, "سياسة الخصوصية وحذف البيانات")}>
      <div className="space-y-4 text-xs leading-7 text-slate-600 dark:text-slate-300">
        <p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">{privacyIdentity}</p>
        {privacySections.map(section=><section key={section.title} className="space-y-2"><h3 className="text-sm font-extrabold text-nile dark:text-white">{section.title}</h3>{section.paragraphs.map(text=><p key={text}>{text}</p>)}</section>)}
        <a href="/privacy.html" target="_blank" rel="noreferrer" className="block break-words font-bold text-brand underline">{homeProfileText(lang, "سياسة الخصوصية في المتصفح")}</a>
        <button type="button" onClick={closeSheet} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-center text-xs font-extrabold text-white">{homeProfileText(lang, "رجوع لحسابي")}</button>
      </div>
    </PfSheet>
  </div>
}

function Report({s,lang='ar'}){
  const [open,setO]=useState(false),[t,setT]=useState(''),[st,setSt]=useState('')
  // The button is disabled while the field is empty. Before, pressing it with nothing typed returned early and
  // said nothing at all - no request, no write, no status line - so a reader pressed again and could not tell
  // whether a blank report had been filed. The guard stays as the last line of defence.
  const send=async()=>{if(!t.trim())return;try{const u=await ensureAuth();let ip='',country='',countryName='',city='';try{const geo=await (await fetch(apiUrl('/api/ip'))).json();ip=geo.ip||'';country=geo.country||'';countryName=geo.countryName||'';city=geo.city||''}catch{}const ua=navigator.userAgent||'';const appType=isNative()?'تطبيق أندرويد (APK)':'نسخة الويب (Web / PWA)';const androidMatch=ua.match(/Android\s+([0-9.]+)(?:;\s*([^;)]+))?/i);const deviceModel=androidMatch?`Android ${androidMatch[1]}${androidMatch[2]?' · '+androidMatch[2].replace(/Build\/.*/i,'').trim():''}`:/iPhone|iPad/i.test(ua)?'آيفون iOS':/Windows/i.test(ua)?'كمبيوتر Windows':'متصفح ويب';const payload={text:t.trim(),serviceId:s.id,serviceName:s.name,uid:u.uid,email:u.email||'',name:u.displayName||'',ip,country,countryName,city,appType,appVersion:await ticketAppVersion(),deviceModel,device:ua.slice(0,160),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()}
    if(u.isAnonymous){await writeTicket({db,payload,anonUid:u.uid+'_'+Math.floor(Date.now()/864e5)})}else{await writeTicket({db,payload})}
    setSt(homeProfileText(lang, "تم الإرسال، شكراً ليك. هتلاقي الرد في قسم تواصل معانا."));setT('');setO(false)}catch(e){setSt(e?.code==='permission-denied'?homeProfileText(lang, "وصلت لحد البلاغات المتاح النهارده. تقدر تبعت بلاغ تاني بكرة، أو سجّل دخولك بحساب Google."):(failureText(e, lang, homeProfileText(lang, "مقدرناش نوصّل البلاغ دلوقتي. حاول تاني بعد شوية."))))}}
  return <div>{!open&&<button className="text-xs underline" onClick={()=>{setO(true);setSt('')}}>{homeProfileText(lang, "بلّغ عن غلطة في المعلومة")}</button>}
    {open&&<div className="space-y-2"><textarea className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-700" rows={3} maxLength={900} placeholder={homeProfileText(lang, "إيه الغلطة اللي لاحظتها؟")} value={t} onChange={e=>setT(e.target.value)}/><button className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400" onClick={send} disabled={!t.trim()}>{homeProfileText(lang, "إرسال")}</button></div>}
    {st&&<p className="text-xs">{st}</p>}</div>
}

const secs=t=>t?.seconds||0
const tsSecs=t=>{if(!t)return 0;if(t.seconds)return t.seconds;if(typeof t.toDate==='function')return t.toDate().getTime()/1000;if(t instanceof Date)return t.getTime()/1000;if(typeof t==='number')return t>1e12?t/1000:t;if(typeof t==='string'){const m=Date.parse(t);return Number.isNaN(m)?0:m/1000}return 0}
// A source link says where it goes: the site, not the word "source", so a reader knows the origin without tapping.
const siteLabel=url=>{try{return new URL(String(url)).hostname.replace(/^www\./,'')}catch{return 'المصدر'}}
// The label the service itself gives that link when it has one, so the line reads in Arabic; the bare host only when
// the link is not in the service's own source list.
const dmyOf=ms=>{const d=new Date(ms);return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()}
const tAgo=t=>{const s=tsSecs(t);const d=Date.now()/1000-s;return !s?'':d<60?'دلوقتي':d<3600?Math.floor(d/60)+' د':d<86400?Math.floor(d/3600)+' س':dmyOf(s*1000)}

function useMyTickets(){
  const [u,setU]=useState(auth.currentUser),[source,setSource]=useState({uid:null,state:'loading',items:[]}),[revision,setRevision]=useState(0)
  const liveKey=useRef(null)
  // The live page as the listener last delivered it, and the older pages the person asked for. Kept in refs so a
  // snapshot never has to wait for a re-render to know what it is holding.
  const liveRows=useRef([]),olderRef=useRef({rows:[],done:false,busy:false,error:''})
  const [,setOlderTick]=useState(0)
  // The composite index ships with this code, so there is a window where the ordered query fails with
  // failed-precondition. Falling back to the query the app shipped before keeps the screen working; the order and
  // the cap come back on their own once the index is there and the app is opened again. The fallback is a retry,
  // not a third reason to re-attach: the effect still re-runs only for a different account or an explicit retry.
  const plainRef=useRef(false)
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{
    const uid=u?.uid
    if(!uid){liveKey.current=null;setSource({uid:null,state:'signed-out',items:[]});return}
    // The listener stays attached while the page is hidden. Dropping it and re-attaching on return was never free:
    // Firestore releases a target's resume token when its last listener goes away, so each return to the screen
    // downloaded the whole query again. Kept attached, a change costs one read and coming back costs none. A
    // different account or an explicit retry still starts empty.
    const key=uid+'|'+revision
    if(liveKey.current!==key){liveKey.current=key;liveRows.current=[];olderRef.current={rows:[],done:false,busy:false,error:''};setSource({uid,state:'loading',items:[]})}
    // The list is capped at the same page the popup listener uses: a listener on every ticket a person ever wrote is
    // a live target over the whole history. Ordered by `ts` (when the ticket was created), so the newest ten are the
    // ten that stay — not the ten Firestore happens to return first, which is what a bare limit would give.
    const ticketsQuery=plainRef.current
      ? query(collection(db,'tickets'),where('uid','==',uid))
      : query(collection(db,'tickets'),where('uid','==',uid),orderBy('ts','desc'),limit(MESSAGES_PAGE))
    return onSnapshot(ticketsQuery,{includeMetadataChanges:true},snapshot=>{
      const rows=snapshot.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>secs(b.updatedAt||b.ts)-secs(a.updatedAt||a.ts))
      liveRows.current=rows
      setSource({uid,state:snapshot.metadata.fromCache?'cached':'ready',items:rows})
    },error=>{
      // The index is the only thing that can answer this query and it may not be published yet: the ordered query
      // asks again without it rather than showing an empty list as if the person had no tickets.
      if(!plainRef.current&&error?.code==='failed-precondition'){plainRef.current=true;setRevision(value=>value+1);return}
      setSource(previous=>({uid,state:'error',items:previous.uid===uid?previous.items:[]}))
    })
  },[u?.uid,revision])
  const visible=source.uid===u?.uid?source:{uid:u?.uid,state:u?.uid?'loading':'signed-out',items:[]}
  const older=olderRef.current
  // Newest page live, older pages on request: the cap on the listener is a window, so the window needs a way back.
  const items=mergeTicketPages(visible.items,older.rows,secs)
  return {...visible,items,retry:()=>setRevision(value=>value+1),
    // `capped` is whether the newest page is the whole list. Without the index the list is the old unordered one:
    // it is neither capped nor pageable, so neither the line nor the button may claim otherwise.
    capped:!plainRef.current,
    hasOlder:!plainRef.current&&Boolean(u?.uid)&&visible.state!=='loading'&&visible.items.length>=MESSAGES_PAGE&&!older.done,
    olderBusy:older.busy,olderError:older.error,
    // One page per press, from the oldest ticket on screen. A page that comes back short ends the history.
    loadOlder:async()=>{
      const state=olderRef.current
      if(state.busy||state.done)return
      const known=[...liveRows.current,...state.rows].map(row=>tsSecs(row?.ts)).filter(n=>n>0)
      if(!known.length)return
      state.busy=true;state.error=''
      setOlderTick(value=>value+1)
      try{
        const before=Timestamp.fromDate(new Date(Math.min(...known)*1000))
        const snap=await getDocs(query(collection(db,'tickets'),where('uid','==',u.uid),where('ts','<',before),orderBy('ts','desc'),limit(MESSAGES_PAGE)))
        for(const row of snap.docs)state.rows.push({...row.data(),id:row.id})
        if(olderPageExhausted(snap.size,MESSAGES_PAGE))state.done=true
      }catch{state.error='مقدرناش نحمّل التذاكر الأقدم. جرّب تاني.'}
      finally{state.busy=false;setOlderTick(value=>value+1)}
    }}
}
// A personal inbox is a window, not a history. These two queries used to be unbounded: every message ever addressed
// to the account was downloaded again on each launch and each reconnect, so the list grew with the account and so
// did the reads. The newest page stays live; anything older is read only when the person asks for it.
export const MESSAGES_PAGE = 100
export const MESSAGES_WINDOW_DAYS = 30
export const messagesSince = (now = Date.now()) => Timestamp.fromDate(new Date(now - MESSAGES_WINDOW_DAYS * 86400e3))

function useInbox(){
  const [u,setU]=useState(auth.currentUser),[m,setM]=useState([])
  const [firstSeenMs]=useState(()=>getOrInitFirstSeenMs())
  const [signal,setSignal]=useState(()=>appSettingsState())
  const partsRef=useRef({a:[],b:[],c:[],p:[]}),inboxUid=useRef(null),olderRef=useRef({rows:[],done:false,busy:false}),syncRef=useRef(()=>{}),[,setOlderTick]=useState(0)
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  // The owner's signal rides the settings/app document the shell already reads, so asking whether
  // anything was published costs no read of its own.
  useEffect(()=>subscribeAppSettings(setSignal),[])
  useEffect(()=>{
    // The listeners stay attached while the page is hidden, for the same reason as the ticket list above: an
    // unsubscribed query loses its resume token, so re-attaching on every return downloaded the whole list again.
    // Each listener still replaces its own rows, and a different account still starts from empty.
    if(inboxUid.current!==(u?.uid||'')){inboxUid.current=u?.uid||'';partsRef.current={a:[],b:[],c:[],p:[]}}
    const parts=partsRef.current;const older=olderRef.current;const sync=()=>{
      const byId=new Map()
      for(const row of [...parts.p,...parts.a,...parts.b,...parts.c,...older.rows])if(row?.id&&!byId.has(row.id))byId.set(row.id,row)
      const merged=[...byId.values()].sort((x,y)=>toMillis(y.ts)-toMillis(x.ts))
      setM(filterMessagesForUser(merged.filter(msg=>!msg.scheduledForMs||Number(msg.scheduledForMs)<=Date.now()),firstSeenMs))
    }
    syncRef.current=sync
    const apply=(k,s)=>{parts[k]=s.docs.map(d=>({...d.data(),id:d.id}));sync()}
    // A bounded query needs its composite index. Until that index is READY the plain query keeps the inbox working,
    // so a build that lands before the index does not leave the screen empty.
    const sub=(k,q,plain)=>{
      let fallback=null
      const stop=onSnapshot(q,s=>apply(k,s),err=>{
        if(fallback||!plain||String(err?.code||'')!=='failed-precondition')return
        fallback=onSnapshot(plain,s=>apply(k,s),()=>{})
      })
      return()=>{stop();if(fallback)fallback()}
    }
    // Announcements used to be a listener on the whole `messages` collection, which is the read that put
    // the project over its daily free tier. The copy on the device is shown at once and read again only
    // when the owner's signal moved; the two personal queries below stay live because they are tiny.
    parts.a=readAnnouncements(u?.uid)?.rows||[]
    sync()
    let alive=true,timer=0
    const armScheduled=()=>{
      clearTimeout(timer)
      const at=nextScheduledAt(parts.a)
      if(at>0)timer=setTimeout(()=>{sync();armScheduled()},Math.min(Math.max(at-Date.now()+500,1000),30*60e3))
    }
    if(u?.uid)refreshAnnouncements({uid:u.uid,signal}).then(copy=>{if(!alive||!copy)return;parts.a=copy.rows;sync();armScheduled()})
    const subs=[]
    // A popup is the one announcement that cannot wait for the owner's signal: it covers the screen and
    // is meant to be read now. Its own query is bounded to a page and ordered by ts, so the newest popup
    // is the one that answers, and it rides the composite index messages(to, kind, ts). Until that index
    // answers, the popup still arrives with the cached list.
    subs.push(sub('p',popupQuery(db,{collection,limit,orderBy,query,where})))
    if(u?.email){const plain=query(collection(db,'messages'),where('to','==',u.email.toLowerCase()));subs.push(sub('b',query(plain,where('ts','>=',messagesSince()),orderBy('ts','desc'),limit(MESSAGES_PAGE)),plain))}
    if(u?.uid){const plain=query(collection(db,'messages'),where('toUids','array-contains',u.uid));subs.push(sub('c',query(plain,where('ts','>=',messagesSince()),orderBy('ts','desc'),limit(MESSAGES_PAGE)),plain))}
    return()=>{alive=false;clearTimeout(timer);subs.forEach(f=>f())}
  },[u?.uid,u?.email,signal])
  // The list keeps its identity so the toast effect that watches it does not re-run on every render; the two
  // methods ride along on the array the screen already reads.
  return Object.assign(m,{
    hasOlder:!olderRef.current.done&&Boolean(u?.uid||u?.email),
    loadOlder:async()=>{
      const older=olderRef.current
      if(older.busy||older.done)return
      const parts=partsRef.current
      const known=[...parts.p,...parts.a,...parts.b,...parts.c,...older.rows].map(row=>toMillis(row?.ts)).filter(n=>n>0)
      if(!known.length)return
      older.busy=true
      try{
        const before=Timestamp.fromDate(new Date(Math.min(...known)))
        const pages=[]
        if(u?.email)pages.push(query(collection(db,'messages'),where('to','==',u.email.toLowerCase()),where('ts','<',before),orderBy('ts','desc'),limit(MESSAGES_PAGE)))
        if(u?.uid)pages.push(query(collection(db,'messages'),where('toUids','array-contains',u.uid),where('ts','<',before),orderBy('ts','desc'),limit(MESSAGES_PAGE)))
        let found=0
        for(const page of pages){const snap=await getDocs(page);found+=snap.size;for(const row of snap.docs)older.rows.push({...row.data(),id:row.id})}
        if(found<MESSAGES_PAGE)older.done=true
        syncRef.current()
        setOlderTick(value=>value+1)
      }catch{}finally{older.busy=false}
    }
  })
}

function Support({tickets,listState='loading',retryTickets,capped=true,hasOlder=false,loadOlder,olderBusy=false,olderError='',lang='ar'}){
  const [sel,setSel]=useState(null),[nw,setNw]=useState(false),[threadSource,setThreadSource]=useState({ticketId:null,state:'loading',items:[]}),[threadRevision,setThreadRevision]=useState(0),[draft,setDraft]=useState('')
  const pending=useRef(false)
  const [busy,setBusy]=useState(false)
  const u=auth.currentUser
  const [f,setF]=useState({kind:'اقتراح خدمة',name:u?.displayName||'',email:u?.email||'',text:''}),[st,setSt]=useState('')
  const [sug,setSug]=useState(false)
  const [sugSent,setSugSent]=useState(0)
  const cur=tickets.find(x=>x.id===sel)
  const thread=threadSource.ticketId===sel?threadSource.items:[]
  const threadState=threadSource.ticketId===sel?threadSource.state:'loading'
  const receiptAttempts=useRef(new Set())
  const [receiptErrors,setReceiptErrors]=useState(()=>new Set()),[receiptRevision,setReceiptRevision]=useState(0)
  const receiptKey=getTicketReceiptKey(cur,u?.uid,receiptRevision),receiptTicketId=cur?.id
  useEffect(()=>{
    setThreadSource({ticketId:sel,state:'loading',items:[]})
    if(!sel)return
    return onSnapshot(query(collection(db,'tickets',sel,'thread'),orderBy('ts','desc'),limit(MESSAGES_PAGE)),{includeMetadataChanges:true},snapshot=>setThreadSource({ticketId:sel,state:snapshot.metadata.fromCache?'cached':'ready',items:snapshot.docs.map(d=>({...d.data(),id:d.id})).reverse()}),()=>setThreadSource(previous=>({ticketId:sel,state:'error',items:previous.ticketId===sel?previous.items:[]})))
  },[sel,threadRevision])
  // One attempt per owner/ticket/reply version. A failed optimistic write must not retry itself.
  useEffect(()=>{
    if(!receiptKey||receiptAttempts.current.has(receiptKey))return
    receiptAttempts.current.add(receiptKey)
    updateDoc(doc(db,'tickets',receiptTicketId),{unreadUser:false}).catch(()=>setReceiptErrors(previous=>new Set([...previous,receiptKey])))
  },[receiptKey,receiptTicketId])
  const create=async()=>{
    if(pending.current)return
    if(!f.name.trim()||!f.email.includes('@')||!f.text.trim()){setSt(homeProfileText(lang, "اكتب الاسم والإيميل والرسالة عشان نقدر نرد عليك"));return}
    pending.current=true;setBusy(true);setSt('')
    try{const c=await ensureAuth();if(c.isAnonymous){setSt(homeProfileText(lang, "سجّل دخولك بحساب Google الأول عشان تقدر تواصل مع فريق رفيق."));pending.current=false;setBusy(false);return}let ip='',country='',countryName='',city='';try{const geo=await (await fetch(apiUrl('/api/ip'))).json();ip=geo.ip||'';country=geo.country||'';countryName=geo.countryName||'';city=geo.city||''}catch{}
      const ua=navigator.userAgent||''
      const isApk=isNative()
      const appType=isApk?'تطبيق أندرويد (APK)':'نسخة الويب (Web / PWA)'
      const androidMatch=ua.match(/Android\s+([0-9.]+)(?:;\s*([^;)]+))?/i)
      const iosMatch=ua.match(/(iPhone|iPad|iPod).*OS\s+([0-9_]+)/i)
      const deviceModel=androidMatch?`Android ${androidMatch[1]}${androidMatch[2]?' · '+androidMatch[2].replace(/Build\/.*/i,'').trim():''}`:iosMatch?`${iosMatch[1]} (iOS ${iosMatch[2].replace(/_/g,'.')})`:/Windows/i.test(ua)?'كمبيوتر Windows':/Mac/i.test(ua)?'جهاز Mac':'متصفح ويب'
      const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''
      const screenRes=typeof window!=='undefined'&&window.screen?`${window.screen.width}x${window.screen.height}`:''
      const r=await writeTicket({db,payload:{text:f.text.trim(),kind:f.kind,serviceId:'suggestion',serviceName:f.kind,uid:c.uid,name:f.name.trim(),email:f.email.trim().toLowerCase(),ip,country,countryName,city,timezone:tz,appType,appVersion:await ticketAppVersion(),deviceModel,screenRes,device:ua.slice(0,160),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()}})
      setF({...f,text:''});setNw(false);setSt('');setSel(r.id)
    }catch{setSt(homeProfileText(lang, "مقدرناش نوصّل الرسالة دلوقتي. حاول تاني بعد شوية."))}finally{pending.current=false;setBusy(false)}}
  const reply=async()=>{const text=draft.trim();if(pending.current||!text||!canReplyToTicket(cur))return
    pending.current=true;setBusy(true);setSt('')
    try{
      await writeTicketReply({db,ticketId:cur.id,text});setDraft('')
    }catch{setSt(homeProfileText(lang, "الرسالة ما اتحفظتش. النص لسه موجود، اتأكد من الاتصال وحاول تاني."))}finally{pending.current=false;setBusy(false)}}
  const box='rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700 w-full'
  if(cur)return <div className="space-y-3">
    <div className={cardCls+' flex items-center gap-2'}><button disabled={busy} onClick={()=>{setSel(null);setSt('')}} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">{homeProfileText(lang, "رجوع")}</button><h2 className="flex-1 truncate text-sm font-bold">{cur.serviceId!=='suggestion'&&cur.serviceName?homeProfileText(lang, "بلاغ: {name}", {name:cur.serviceName}):homeProfileText(lang, cur.kind?ticketKindLabel(cur.kind):'رسالة')}</h2><StatusBadge {...getTicketStatusMeta(cur.status)} label={homeProfileText(lang, getTicketStatusMeta(cur.status).label)}/></div>
    <div className={cardCls+' flex flex-col gap-2'}>
      {receiptKey&&receiptErrors.has(receiptKey)&&<p role="status" className="text-xs text-red-600">{homeProfileText(lang, "علامة القراءة ما اتحفظتش، من غير تغيير حالة التذكرة.")}<button onClick={()=>setReceiptRevision(value=>value+1)} className="ms-2 font-bold underline">{homeProfileText(lang, "إعادة حفظ علامة القراءة")}</button></p>}
      {threadState==='loading'&&<p role="status" className="text-xs text-slate-500">{homeProfileText(lang, "جاري تحميل الردود…")}</p>}
      {threadState==='cached'&&<p role="status" className="text-xs text-slate-500">{homeProfileText(lang, "الردود من النسخة المحفوظة، ولسه ما اتأكدتش من السيرفر.")}</p>}
      {threadState==='error'&&<p role="status" className="text-xs text-red-600">{homeProfileText(lang, "الردود ما اتحمّلتش بالكامل.")}<button onClick={()=>setThreadRevision(value=>value+1)} className="ms-2 font-bold underline">{homeProfileText(lang, "حاول تاني")}</button></p>}
      {thread.length>=MESSAGES_PAGE&&<p role="status" className="text-xs leading-5 text-slate-500 dark:text-slate-400">{lang==='en' ? homeProfileText(lang, "هتشوف هنا آخر {count} رد بس، والردود الأقدم مش ظاهرة.", {count:MESSAGES_PAGE}) : <>بينعرض آخر {MESSAGES_PAGE} رد بس، والردود الأقدم من كده مش ظاهرة هنا.</>}</p>}
      {[{by:'user',text:cur.text,ts:cur.ts},...(cur.reply?[{by:'staff',text:cur.reply}]:[]),...thread].map((x,i)=><div key={x.id||i} className={'flex max-w-[85%] flex-col gap-0.5 '+(x.by==='staff'?'self-start':'self-end')}>
        <div className={'rounded-2xl px-3 py-2 text-sm leading-6 '+(x.by==='staff'?'bg-slate-100 dark:bg-slate-700':'bg-brand text-white')}>{x.text}</div>
        <span className="px-1 text-xs text-slate-500">{x.by==='staff'?homeProfileText(lang, "فريق رفيق"):homeProfileText(lang, "أنت")} {tAgo(x.ts)}</span></div>)}
      {!canReplyToTicket(cur)&&<div className="mt-2 rounded-2xl border border-softgray bg-cream p-3 text-center text-xs dark:border-night-line dark:bg-night">
        <p className="font-semibold text-ink dark:text-softgray">{homeProfileText(lang, "تم إغلاق هذه التذكرة مع حفظ سجل المحادثة بالكامل.")}</p>
        <button onClick={()=>{setSel(null);setNw(true)}} className="mt-2 rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-white">{homeProfileText(lang, "فتح تذكرة جديدة")}</button>
      </div>}
    </div>
    {st&&<p role="status" className="text-xs text-red-600">{st}</p>}
    {canReplyToTicket(cur)&&<div className="flex gap-2"><input disabled={busy} maxLength={900} className={box} placeholder={homeProfileText(lang, "اكتب رسالتك...")} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&reply()}/><button disabled={busy||!draft.trim()} onClick={reply} className="shrink-0 rounded-xl bg-brand px-5 text-sm font-bold text-white">{busy?homeProfileText(lang, "جاري الإرسال…"):homeProfileText(lang, "إرسال")}</button></div>}
  </div>
  return <div className="space-y-3">
    <div className={cardCls+' flex items-center justify-between gap-2'}>
      <div><h2 className="flex items-center gap-2 font-bold"><Lightbulb size={18} className="text-brand"/>{lang==='en'?'Suggest or report':'اقترح أو بلّغ'}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{lang==='en'?'A missing product, a correction to a line or a service, a wrong fact, or an idea.':'منتج ناقص، تعديل على خط أو خدمة، معلومة غلط، أو فكرة.'}</p></div>
      <button disabled={busy} onClick={()=>setSug(true)} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">{lang==='en'?'New suggestion':'اقتراح جديد'}</button>
    </div>
    {sug&&<SuggestionSheet open onClose={()=>setSug(false)} onSent={()=>setSugSent(n=>n+1)} initialType="general" lang={lang}/>}
    <MySuggestions uid={u?.uid} lang={lang} refreshKey={sugSent}/>
    <div className={cardCls+' flex items-center justify-between gap-2'}>
      <div><h2 className="flex items-center gap-2 font-bold"><MessageSquare size={18} className="text-emerald"/>{homeProfileText(lang, "تواصل معانا")}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{homeProfileText(lang, "اقتراح، مشكلة، أو سؤال؟ ابعت وهنرد عليك هنا في المحادثة.")}</p></div>
      <button disabled={busy} onClick={()=>setNw(v=>!v)} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">{nw?homeProfileText(lang, "إلغاء"):'رسالة جديدة'}</button>
    </div>
    {nw&&<div className={cardCls+' space-y-2.5'}>
      <select disabled={busy} className={box} value={f.kind} onChange={e=>setF({...f,kind:e.target.value})}>{['اقتراح خدمة','مشكلة في التطبيق','معلومة غلط','استفسار','أخرى'].map(k=><option key={k} value={k}>{homeProfileText(lang, k)}</option>)}</select>
      <input disabled={busy} className={box} placeholder={homeProfileText(lang, "اسمك")} value={f.name} onChange={e=>setF({...f,name:e.target.value})}/>
      <input disabled={busy} className={box} dir="ltr" placeholder={homeProfileText(lang, "البريد الإلكتروني")} value={f.email} onChange={e=>setF({...f,email:e.target.value})}/>
      <textarea disabled={busy} className={box} rows={4} maxLength={900} placeholder={homeProfileText(lang, "اكتب رسالتك...")} value={f.text} onChange={e=>setF({...f,text:e.target.value})}/>
      <button disabled={busy} onClick={create} className="rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white">{busy?homeProfileText(lang, "جاري الإرسال…"):homeProfileText(lang, "إرسال")}</button>
      {st&&<p className="text-xs font-semibold text-red-600">{st}</p>}
    </div>}
    {tickets.map(x=><button key={x.id} disabled={busy} onClick={()=>{setSel(x.id);setSt('')}} className={cardCls+' flex w-full items-start justify-between gap-2 text-right'}>
      <div className="min-w-0"><p className="text-sm font-bold">{x.serviceId!=='suggestion'&&x.serviceName?homeProfileText(lang, "بلاغ: {name}", {name:x.serviceName}):homeProfileText(lang, x.kind?ticketKindLabel(x.kind):'رسالة')}</p><p className="truncate text-xs text-slate-500">{x.lastBy==='staff'&&x.lastReply?x.lastReply:x.text}</p></div>
      <div className="shrink-0 text-left text-xs text-slate-500">{tAgo(x.updatedAt||x.ts)}{x.unreadUser&&<span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500"/>}<br/>{x.status==='answered'?homeProfileText(lang, "تم الرد"):x.status==='closed'?homeProfileText(lang, "مقفولة"):homeProfileText(lang, "قيد المراجعة")}</div>
    </button>)}
    {capped&&hasOlder&&<p role="status" className="px-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{lang==='en' ? homeProfileText(lang, "هتشوف هنا آخر {count} تذاكر بس، والأقدم من كده مش ظاهر.", {count:MESSAGES_PAGE}) : <>بينعرض آخر {MESSAGES_PAGE} تذاكر بس، والأقدم من كده مش ظاهر هنا.</>}</p>}
    {hasOlder&&<button type="button" disabled={olderBusy} onClick={loadOlder} className={cardCls+' w-full text-center text-xs font-bold text-nile disabled:opacity-60 dark:text-white'}>{olderBusy?homeProfileText(lang, "بيتحمّل…"):homeProfileText(lang, "اعرض التذاكر الأقدم")}</button>}
    {olderError&&<p role="alert" className="px-1 text-xs font-semibold text-red-600">{olderError}</p>}
    {listState==='loading'&&<p role="status" className={cardCls+' text-sm'}>{homeProfileText(lang, "جاري تحميل سجل المحادثات…")}</p>}
    {listState==='cached'&&<p role="status" className={cardCls+' text-sm'}>{homeProfileText(lang, "المعروض نسخة محفوظة على الجهاز لو متاحة، ولسه ما اتأكدش من السيرفر. السجل ممكن يكون ناقص.")}</p>}
    {listState==='error'&&<ErrorState title={homeProfileText(lang, "سجل المحادثات ما اتحمّلش من السيرفر.")} description={homeProfileText(lang, "مفيش تأكيد إن القائمة كاملة. جرّب تحميلها تاني.")} onRetry={retryTickets} lang={lang}/>}
    {listState==='signed-out'&&<p role="status" className={cardCls+' text-sm'}>{homeProfileText(lang, "سجل المحادثات مش متاح قبل تسجيل الدخول.")}</p>}
    {!tickets.length&&!nw&&listState==='ready'&&<EmptyState title={homeProfileText(lang, "لسه مفيش محادثات.")} description={homeProfileText(lang, "ابعتلنا أي حاجة على بالك، ورد رفيق بيوصلك هنا.")} action={<button type="button" onClick={()=>{setSel(null);setNw(true)}} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-xs font-bold text-white">{homeProfileText(lang, "رسالة جديدة")}</button>}/>}
  </div>
}

// The Android keyboard opens over the page: the WebView shrinks, so a fixed bottom-0 tab bar lands in the
// middle of the screen above the keyboard. Track a focused field plus the visual viewport shrinking, and take
// the bar out of the way while typing.
function useKeyboardOpen(){
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    if(typeof window==='undefined')return
    const isField=el=>!!el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.isContentEditable)
    const baseH=window.innerHeight
    const settle=()=>{const vv=window.visualViewport;const visible=vv?vv.height:window.innerHeight;setOpen(isField(document.activeElement)&&visible<baseH-120)}
    const onFocus=()=>{if(!isField(document.activeElement))return;setOpen(true);setTimeout(settle,300)}
    const onBlur=()=>{setTimeout(()=>{if(!isField(document.activeElement))setOpen(false)},80)}
    document.addEventListener('focusin',onFocus,true)
    document.addEventListener('focusout',onBlur,true)
    window.visualViewport?.addEventListener('resize',settle)
    window.addEventListener('resize',settle)
    return()=>{document.removeEventListener('focusin',onFocus,true);document.removeEventListener('focusout',onBlur,true);window.visualViewport?.removeEventListener('resize',settle);window.removeEventListener('resize',settle)}
  },[])
  return open
}

function Inbox({msgs,onOpenMsg,onLoadOlder,hasOlder,lang='ar'}){
  return <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
    <h2 className="mb-3 text-sm font-extrabold text-nile dark:text-white">{homeProfileText(lang, "رسائل وإشعارات من رفيق")}</h2>
    {msgs.length?<div className="divide-y divide-slate-200/80 dark:divide-night-line">{msgs.map((x,i)=>{
      const isActionable=!!(x.postId||x.targetTab||String(x.from||'').startsWith('community'))
      return <button type="button" key={x.id||i} onClick={()=>onOpenMsg?.(x)} className={'flex w-full items-start justify-between gap-3 py-3 text-right transition '+(isActionable?'cursor-pointer hover:bg-paper/70 active:scale-[0.99] dark:hover:bg-night/60 rounded-xl px-2':'px-1')}>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[13px] font-bold text-nile dark:text-white">{x.title}</p>
          <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{x.body}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{[tAgo(x.ts),isActionable?'اضغط لفتح المشاركة ←':''].filter(Boolean).join(' · ')}</p>
        </div>
        {isActionable&&<ChevronLeft size={16} className="mt-1 shrink-0 text-brand"/>}
      </button>
    })}</div>:<div className="flex flex-col items-center gap-2 px-2 py-8 text-center">
      <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-2xl bg-paper text-brand dark:bg-night dark:text-mint"><Bell size={20}/></span>
      <p className="text-xs font-bold text-nile dark:text-white">{homeProfileText(lang, "مفيش رسائل أو إشعارات دلوقتي.")}</p>
      <p className="max-w-[36ch] text-xs leading-5 text-slate-500 dark:text-slate-400">{homeProfileText(lang, "هتلاقي هنا تنبيهات المواقيت والتحديثات وردود رفيق على رسائلك.")}</p>
    </div>}
    {onLoadOlder&&hasOlder&&<button type="button" onClick={onLoadOlder} className="mt-3 w-full rounded-xl border border-line py-2 text-xs font-bold text-nile transition hover:bg-paper dark:border-night-line dark:text-white dark:hover:bg-night">{homeProfileText(lang, "تحميل الرسائل الأقدم")}</button>}
  </div>
}

const TOUR_STEPS=[
  {t:'خلّص ورقك',d:'أوراق أكتر من 60 خدمة حكومية، أقرب مكتب على الخريطة، وطرق المترو والترددي والقطارات.'},
  {t:'صلاتك ومصحفك أوفلاين',d:'مصحف كامل، بيحمّل الصفحات وقت القراءة، مواقيت الصلاة، صوت مؤذن وإشعار أذان مخصص، وإذاعة القرآن بعدة سيرفرات.'},
  {t:'اسأل مجرب بحسابك',d:'اختار اسم مستخدم فريد (@username)، شارك تجاربك، ورد على التعليقات بالمنشن مع نقاط وبادجات.'},
  {t:'حساباتك ومستنداتك',d:'حاسبة فواتير الكهرباء والمياه، وخزنة مستنداتك المحلية.'},
  {t:'خصّص شكل تطبيقك',d:'6 ثيمات ألوان متناسقة، وضع نهاري وليلي، وقابلية تعديل ملفك وإشعاراتك في أي وقت من حسابك.'}
]

function Tour({onClose}){
  const [step,setStep]=useState(0),cur=TOUR_STEPS[step]
  const tx=uiTextMap(usePublishedConfig('appContent',normalizeAppContent))
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-5">
    <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-right shadow-xl dark:bg-night-2">
      <p className="mb-1 text-xs font-bold text-emerald">{englishUiText("جولة سريعة")}{" ("}{englishUiText("الخطوة")}{" "}{step+1}{" "}{englishUiText("من")}{" "}{TOUR_STEPS.length}{")"}</p>
      <h3 className="mb-2 text-lg font-bold">{cur.t}</h3>
      <p className="mb-5 text-sm leading-7 text-slate-600 dark:text-slate-300">{cur.d}</p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={onClose} className="text-xs font-semibold text-slate-500">{tx('walkthrough-skip')}</button>
        <div className="flex gap-2">
          {step>0&&<button onClick={()=>setStep(s=>s-1)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold dark:bg-slate-700">{tx('walkthrough-back')}</button>}
          {step<TOUR_STEPS.length-1
            ?<button onClick={()=>setStep(s=>s+1)} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{tx('walkthrough-next')}</button>
            :<button onClick={onClose} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{tx('walkthrough-start')}</button>}
        </div>
      </div>
    </div>
  </div>
}

const CardsGallery=lazy(()=>import('./components/CardsGallery'))
const ProductsDirectory=lazy(()=>import('./components/ProductsDirectory'))
const HOME_CARDS=[
  {id:'community',t:'اسأل مجرب',d:'غرف نقاش ونقاط وبادجات',I:IcAsk,core:false},
  {id:'expenses',t:'مصروفاتك',d:'سجّل مصروفك في ثواني',I:IcWallet,core:false},
  {id:'cards',t:'بطاقة اليوم',d:'بطاقة جديدة كل يوم، احفظها وابعتها',I:IcCard,core:false},
  {id:'products',t:'دليل المنتجات',d:'ابحث بالاسم أو الباركود',I:IcBag,core:false},
  {id:'services',t:'خلّص ورقك',d:'الأوراق والرسوم وأقرب مكتب',I:IcPapers,core:true},
  {id:'transit',t:'أروح إزاي؟',d:'مترو، ترددي، وقطارات',I:IcTransit,core:true},
  {id:'worship',t:'صلاتك ومصحفك',d:'مصحف بيحمّل الصفحات وقت القراءة، مواقيت، وأذكار',I:IcWorship,core:true},
  {id:'bills',t:'فاتورتك بكام؟',d:'حاسبة شرائح الكهرباء والمياه',I:IcBolt,core:false},
  {id:'vault',t:'الخزنة',d:'مستنداتك بقفل',I:IcVault,core:false},
  {id:'schools',t:'مدارس ولادك',d:'بوابات ومواقع',I:IcSchool,core:false},
  {id:'emergency',t:'النجدة',d:'أرقام ساخنة',I:IcEmergency,core:false},
  {id:'goals',t:'أهدافك',d:'أهدافك وتقدّمك وإنجازاتك',I:IcGoals,core:false},
  {id:'abroad',t:'سفر وفلوس',d:'عملات ودهب وتأشيرات وسفارات',I:IcAbroad,core:false}
]


export default function SuperApp({theme='light',setTheme=()=>{}}){
  const [themeIntro,setThemeIntro]=useState(()=>{try{return localStorage.getItem('rfq_theme_intro_pending')==='1'}catch{return false}})
  useEffect(()=>{document.documentElement.classList.add('rf-app-on');return()=>document.documentElement.classList.remove('rf-app-on')},[])
  // On Wi-Fi the whole mushaf downloads by itself at first open so a page never waits.
  useEffect(()=>{startMushafAutoWatch()},[])
  // The service keeps a recitation playing after the page is gone, so the app asks what it is doing as soon as it
  // starts. Any screen that shows playback is then right on its first paint, not only after Worship is opened.
  useEffect(()=>{syncWithService()},[])
  const closeThemeIntro=()=>{try{localStorage.removeItem('rfq_theme_intro_pending');localStorage.setItem('rfq_theme_intro_done','1')}catch{}setThemeIntro(false)}
  const [whatsNewInstalled,setWhatsNewInstalled]=useState({version:APP_VERSION,build:APP_BUILD})
  useEffect(()=>{installedAppVersion().then(setWhatsNewInstalled)},[])
  const {isPro:appIsPro,ownExpiresAt:proExpiry,loading:entitlementLoading}=useSubscription()
  const policy=usePublishedConfig('entitlements',entitlementPolicy)
  // The prayer table the panel published (19 Dec 2026): a method's angle or precaution minutes corrected from
  // the dashboard reaches the device's own computation on the next content read, without a release. The rows
  // are re-validated by prayerMethodOverrideMap, so a damaged document leaves the shipped angles in place.
  const prayerTable=usePublishedConfig('appContent',normalizeAppContent)
  useEffect(()=>{setPrayerMethodOverrides(prayerMethodOverrideMap(prayerTable?.items))},[prayerTable])
  const {value:live,status:liveStatus}=usePublishedConfig('liveControl',liveConfiguration,true)
  const {value:dailyConfig,status:dailyStatus}=usePublishedConfig('cardTemplates',publicCardsStudio,true)
  const cardsActive=liveSection(live,'cards').state==='active'
  useDailyCardNotifications(dailyConfig,cardsActive&&liveStatus==='ready'&&dailyStatus==='ready')
  const [cardId,setCardId]=useState('')
  const [remoteCfg,setRemoteCfg]=useState({disabledTabs:[],socialLinks:{}})
  const [appTheme,setAppTheme]=useState(()=>{try{return localStorage.getItem('rfq_app_theme')||'classic'}catch{return 'classic'}})
  const rewardGrants=useRewardGrants()
  const studio=usePublishedConfig('profileAssets',profileAssets)
  const preferredTheme=APP_THEMES.find(theme=>theme.id===appTheme)
  const preferredThemeIsPaid=preferredTheme?.proOnly||remoteCfg.proThemes?.includes?.(appTheme)
  const effectiveTheme=preferredTheme&&(!preferredThemeIsPaid||appIsPro||rewardGrants.some(item=>item.kind==='theme'&&item.target===appTheme))?appTheme:'classic'
  useEffect(()=>{document.documentElement.setAttribute('data-theme',effectiveTheme);try{localStorage.setItem('rfq_app_theme',appTheme||'classic')}catch{}},[appTheme,effectiveTheme])
  const {lang,setLang,t}=useAppLang()
  // The Play listing every update screen may open, or '' - the published settings decide, and a store address in the
  // code is not a fallback (23 Dec 2026: the listing answers 404, so a hardcoded one is a dead button).
  const playListing=publishedPlayListing(remoteCfg)
  const storeUpdateNote=lang==='en'?'The next version installs from Google Play. That listing is not public yet, so there is nothing to open.':'الإصدار الجاي بيتنزّل من جوجل بلاي. الصفحة لسه مش متاحة، فمفيش حاجة تتفتح دلوقتي.'
  const VALID_TABS=['home',...LIVE_SECTION_IDS]
  const [worshipSub,setWorshipSub]=useState('prayers')
  const [expenseAdd,setExpenseAdd]=useState(false)
  // 9 Dec: the app always started on home, even though every tab change writes the tab to rfq_last_tab. Ahmed
  // asked for the trains tab to open on itself. The stored tab is restored only when it is still a live tab,
  // so a removed section or a first run lands on home as before.
  const [tab,setTab]=useState(()=>{const last=ls.get('rfq_last_tab');return VALID_TABS.includes(last)?last:'home'})
  // The vault is one store per account, and the scope has to be right before any screen reads it. This
  // used to be set inside Profile, which never renders until its own tab is opened: someone who opened
  // the vault first read the guest store, and the guest store could claim the device's older vault
  // before the account's scope was known, stranding the documents under the guest name.
  setVaultScope(auth.currentUser?.uid)
  // قراية الجهاز محتاجة إشارة تتغيّر: المزامنة في الخلفية وشاشات تانية بتكتب نفس المفاتيح، والتطبيق
  // ممكن يفضل مفتوح أيام. العدّاد ده بيزيد لما البيانات تتغيّر أو اليوم يتغيّر، فالبطاقة ما تفضلش قديمة.
  const [appDataTick,setAppDataTick]=useState(0)
  useEffect(()=>subscribeAppData({win:window,doc:document,restoredEvent:RESTORED_EVENT,onChange:()=>setAppDataTick(n=>n+1)}),[])
  // بطاقة «ورق ناقص» بتتحسب هنا، من نفس مفاتيح «مشاويري» على الجهاز وبالكتالوج المحمّل، وبتتسلّم لشاشة
  // البطاقات كـprop — الشاشة ما تحمّلش الخدمات تاني، عشان ما يبقاش عندنا نسختين من نفس الحقيقة.
  const cardPersonal=useMemo(()=>{
    const read=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??fallback}catch{return fallback}}
    const serviceOf=id=>BUILTIN.find(x=>x.id===id)
    const variantListOf=id=>BUILTIN_VARIANTS[id]||[]
    const card=tripPapersCard(tripRows(read('rfq_trips',[]),serviceOf,variantListOf),read('rfq_svc_have',{}),cairoDay())
    return card?[card]:[]
  },[appDataTick])
  // بطاقة النهارده محسوبة هنا مرة واحدة: مربّع الرئيسية وشاشة البطاقات بياخدوا نفس البطاقة ونفس السجل.
  const { card: dayCard } = useDailyCardToday(dailyConfig, cardPersonal, undefined, dailyStatus)
  // Arrival direction and tab pop are told, not inferred. The ref holds the tab
  // that was on screen during the previous render, so the new pane reads the
  // direction on its very first paint, which is when the animation starts.
  const prevTabRef=useRef(tab)
  const pageDir=TAB_ORDER.indexOf(tab)>=0&&TAB_ORDER.indexOf(tab)<TAB_ORDER.indexOf(prevTabRef.current)?'back':'forward'
  useEffect(()=>{prevTabRef.current=tab},[tab])
  const firstTabRef=useRef(true)
  useEffect(()=>{
    if(firstTabRef.current){firstTabRef.current=false;return}
    const b=document.querySelector('.rf-tabbar button[data-tab="'+tab+'"]')
    if(b)motion.pop(b)
  },[tab])
  const keyboardOpen=useKeyboardOpen()
  // The shell's scroller (10 Dec). Declared with the other hooks, not beside the JSX that uses it: the tab-change
  // effect above reads it, and a value used before its declaration is a ReferenceError at render.
  const shellScrollRef=useRef(null)
  const section=liveSection(live,tab,lang)
  const visible=id=>liveSection(live,id).state!=='hidden'
  const activePane=section.state==='active'
  const [targetSvc,setTargetSvc]=useState(null)
  const [productQuery,setProductQuery]=useState('')
  const [schoolQuery,setSchoolQuery]=useState('')
  const [transitFocus,setTransitFocus]=useState(null)
  const [visaCountry,setVisaCountry]=useState('')
  const [ok,setOk]=useState(ls.get('disclaimer')==='1')
  const [onbStep,setOnbStep]=useState(0)
  const [tour,setTour]=useState(false)
  // First-open permissions ask: once-forever flag, skippable, re-settable any time from the profile
  const [permsIntro,setPermsIntro]=useState(()=>{try{return localStorage.getItem('rfq_perms_done')!=='1'}catch{return false}})
  const closePermsIntro=reason=>{try{localStorage.setItem('rfq_perms_done','1')}catch{}if(reason==='skip'){ls.set('push_prompt_shown','1');setPushPrompt(false)}setPermsIntro(false)}
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    if(entitlementLoading)return
    const syncNotices=()=>syncProExpiryNotices(proExpiry,policy).catch(()=>{})
    syncNotices()
    window.addEventListener('rfq_renewal_pref',syncNotices)
    return()=>window.removeEventListener('rfq_renewal_pref',syncNotices)
  },[appIsPro,proExpiry,entitlementLoading,policy])
  const [appUpdate,setAppUpdate]=useState(null)
  // Whether settings/app actually arrived. A read that failed leaves it false, and the update gate then applies
  // the baked floor instead of quietly deciding there is nothing to say.
  const cfgLoaded=useRef(false)
  const [updPct,setUpdPct]=useState(null)
  const [remoteVersion,setRemoteVersion]=useState(null)
  const [whatsNew,setWhatsNew]=useState(false)
  // Update prompt: optional (dismissible), mandatory (blocking) or silent — set from the dashboard
  useEffect(()=>{
    let live=true
    installedAppVersion().then(inst=>{
      if(!live)return
      const stored=Number(ls.get('rfq_upd_dismissed')||0)
      const kept=settleOfferedBuild(stored,remoteVersion?.build)
      if(kept!==stored)ls.set('rfq_upd_dismissed',String(kept))
      // The manifest only supplies the download link. The decision runs off the Firestore config and the baked
      // floor, so a failed manifest fetch can no longer delete the prompt: it used to return early here.
      const configRead=cfgLoaded.current&&Number(remoteCfg?.minSupportedBuild||0)>0
      const mode=decideUpdateUi({currentBuild:inst.build,remote:remoteVersion||null,cfg:remoteCfg,dismissedBuild:kept,configRead})
      setAppUpdate(mode==='none'?null:{...(remoteVersion||{}),mode})
    }).catch(()=>{})
    return()=>{live=false}
  },[remoteVersion,remoteCfg])
  // "What's new" once after an update
  useEffect(()=>{
    const last=Number(ls.get('rfq_last_build')||0)
    if(shouldShowWhatsNew({currentBuild:APP_BUILD,lastSeenBuild:last,cfg:remoteCfg}))setWhatsNew(true)
    ls.set('rfq_last_build',String(APP_BUILD))
  },[remoteCfg.showWhatsNew])
  useEffect(()=>{if(!isNative())return;import('./utils/playBilling').then(m=>m.isAndroidApp()&&m.recheckPlaySubscription({getIdToken:async()=>(await ensureAuth()).getIdToken()})).catch(()=>{})},[])
  const [rateOpen,setRateOpen]=useState(false),[supportChoiceOpen,setSupportChoiceOpen]=useState(false)
  const [pushBanner,setPushBanner]=useState(null)
  const [pushPrompt,setPushPrompt]=useState(false)
  const [pushBusy,setPushBusy]=useState(false)
  const [pushStatus,setPushStatus]=useState('')
  const [pushDeniedHelp,setPushDeniedHelp]=useState(false)
  // One reading of the notification permission for the whole home screen. The banner asks only while
  // that reading says it is not granted, and it closes itself the moment any screen lands the grant.
  const [pushVerdict,setPushVerdict]=useState(null)
  useEffect(()=>{
    let live=true
    const read=()=>readNotificationPermission().then(v=>{if(live)setPushVerdict(v)}).catch(()=>{})
    read()
    const off=onNotificationPermission(read)
    const onBack=()=>{if(document.visibilityState!=='hidden')read()}
    window.addEventListener('focus',onBack);document.addEventListener('visibilitychange',onBack)
    return()=>{live=false;off();window.removeEventListener('focus',onBack);document.removeEventListener('visibilitychange',onBack)}
  },[])
  // `push_prompt_shown` records that the banner was offered; it must not hide a banner that is already
  // on screen, so the render only refuses while the verdict says granted, refused or snoozed.
  // Closing the sheet is when the home banner must read again: the sheet is where most grants happen,
  // and the banner underneath it must not still be asking for something just granted.
  useEffect(()=>{
    if(permsIntro)return
    readNotificationPermission().then(v=>{if(v?.granted){setPushPrompt(false);ls.set('push_prompt_dismissed','1')}}).catch(()=>{})
  },[permsIntro])
  const pushAllowed=!!pushVerdict&&!pushVerdict.granted&&pushVerdict.status!=='unsupported'&&ls.get('push_prompt_dismissed')!=='1'&&Number(ls.get('push_prompt_snooze')||0)<=Date.now()
  // Live in-app notices. While the app is open, Android draws no push, and a person who has just opened
  // Rafeeq does not need one: the right surface is the one thing that is true at this minute - a prayer
  // that has just come in, the adhkar window, tonight's fast. Each notice carries a key, so it is shown
  // once and never repeated.
  const [liveNotice,setLiveNotice]=useState(null)
  const notifCopyRef=useRef({})
  const [,setNotifCopyVersion]=useState(0)
  useEffect(()=>{let alive=true;loadNotificationCopyOverrides().then(rows=>{if(alive){notifCopyRef.current=rows||{};setRuntimeCopy(rows||{});setNotifCopyVersion(v=>v+1)}}).catch(()=>{});return()=>{alive=false}},[])
  useEffect(()=>{
    let alive=true
    const tick=()=>{
      try{
        const {snapshot,calendar}=readCachedPrayerSchedule()
        if(!snapshot?.timings)return
        let templates=DEFAULT_SMART_TEMPLATES
        try{const cached=JSON.parse(localStorage.getItem('rfq_smart_templates')||'null');if(Array.isArray(cached)&&cached.length)templates=cached}catch{}
        // The panel's copy wins where it has a value, and the code string stays the floor: a reminder a reviewer edited
        // reaches the device without a build, and a failed read leaves the message exactly as it was.
        const copy=notifCopyRef.current||{}
        templates=templates.map(tpl=>{const c=copyFor('smart_'+tpl.id,tpl.title,tpl.body,copy);return c.title===tpl.title&&c.body===tpl.body?tpl:{...tpl,title:c.title,body:c.body}})
        const notice=dueLiveNotice({now:new Date(),snapshot,calendar,templates,prefs:getNotifPrefs(),seenKey:ls.get('rfq_live_notice_seen')||''})
        if(alive&&notice){setLiveNotice(notice);ls.set('rfq_live_notice_seen',notice.key)}
      }catch{}
    }
    tick()
    const timer=setInterval(tick,60000)
    return()=>{alive=false;clearInterval(timer)}
  },[])
  const [recentTabs,setRecentTabs]=useState(()=>pushRecentSection(ls.getJson('rfq_recent_tabs',[]),''))
  const [visited,setVisited]=useState(()=>{const v=ls.getJson('rafeeq_visited_tabs',[]);return Array.isArray(v)?v:[]})
  const ticketSource=useMyTickets(),myTickets=ticketSource.items,inbox=useInbox(),[seenPop,setSeenPop]=useState(()=>{const v=ls.getJson('rfq_seen_pop',[]);return Array.isArray(v)?v:[]})
  const [communityRoom,setCommunityRoom]=useState('services')
  const [seenInbox,setSeenInbox]=useState(()=>{const v=ls.getJson('rfq_seen_inbox',[]);return Array.isArray(v)?v:[]})
  const unreadInbox=inbox.filter(x=>!seenInbox.includes(x.id)).length
  const unread=myTickets.filter(x=>x.unreadUser).length
  const popup=ok?inbox.find(x=>x.kind==='popup'&&!seenPop.includes(x.id)):null
  const [needUname,setNeedUname]=useState(null)
  const [unameAvatar,setUnameAvatar]=useState('av_1')
  const [unameVal,setUnameVal]=useState('')
  const [unameRef,setUnameRef]=useState('')
  useEffect(()=>{ // invite code from a ?ref= web link or the Play install referrer, used only to prefill the invite box
    let alive=true
    const apply=c=>{if(alive&&c)setUnameRef(v=>v||c)}
    try{const s=referralFromSearch(window.location.search);if(s)localStorage.setItem('rf_ref',s);apply(localStorage.getItem('rf_ref')||'')}catch{}
    getInstallReferrer().then(r=>{const c=referralFromInstallReferrer(r);if(c){try{localStorage.setItem('rf_ref',c)}catch{};apply(c)}}).catch(()=>{})
    return()=>{alive=false}
  },[])
  const [unameErr,setUnameErr]=useState('')
  const [unameBusy,setUnameBusy]=useState(false)
  // Separate from unameBusy: the save button must not read «جاري الحفظ…» while the person is leaving.
  const [unameCancelBusy,setUnameCancelBusy]=useState(false)
  // A username step that arrives while the first-run sheet is open waits here instead of opening
  // underneath it, where nobody can see it.
  const [unamePending,setUnamePending]=useState(null)
  const permsSheetOpenRef=useRef(false)
  const feedbackVisible=ok&&rateOpen&&!tour&&!needUname&&!popup
  const feedbackRef=useModal(feedbackVisible||supportChoiceOpen,()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);setSupportChoiceOpen(false);requestAnimationFrame(()=>document.getElementById('app-content')?.focus({preventScroll:true}))})
  useEffect(()=>{if(supportChoiceOpen)feedbackRef.current?.querySelector('button')?.focus({preventScroll:true})},[supportChoiceOpen])
  const closeSupportChoice=()=>{setSupportChoiceOpen(false);requestAnimationFrame(()=>document.getElementById('app-content')?.focus({preventScroll:true}))}
  useEffect(()=>onAuthStateChanged(auth,u=>{
    setVaultScope(u?.uid)
    syncUser()
    if(u?.email){
      if(isNative())registerNativePushToken(false).catch(()=>{})
      readCommunityProfile(u.uid).then(sn=>{
        const d=sn.exists()?sn.data():null
        if(isStoredUsername(d?.username)){
          ls.set('rfq_has_uname_'+u.uid,'1')
          setNeedUname(null)
        }else if(ls.get('rfq_has_uname_'+u.uid)!=='1'&&ls.get('rfq_skip_uname_'+u.uid)!=='1'){
          // The first-run sheet paints above this modal (both are fixed inset-0 z-50 siblings), so a
          // prompt opened while the sheet is up is invisible. Hold it until the sheet is gone.
          if(permsSheetOpenRef.current)setUnamePending(u)
          else{setUnameVal(suggestUsername(u.displayName,u.email,u.uid,Number(remoteCfg?.minUsernameLen)||5));setNeedUname(u)}
        }
      }).catch(()=>{})
    }else{setNeedUname(null);setUnamePending(null)}
  }),[])

  useEffect(()=>{log(tab)},[tab])
  useEffect(()=>{
    const routeFromNotif=(extra,title='',body='')=>{
      const txt=`${title} ${body}`
      // update pushes carry the Play listing; only play.google.com links open externally
      if(extra?.openUrl&&/^https:\/\/play\.google\.com\//.test(String(extra.openUrl))){openUpdateInBrowser(String(extra.openUrl));return}
      if(extra?.billsSub==='expenses'||extra?.targetTab==='expenses'){setExpenseAdd(!!extra.expenseAdd);setTab('expenses');ls.set('rfq_last_tab','expenses');return}
      if(extra?.worshipIntent){
        queueWorshipIntent(extra.worshipIntent)
        if(extra.worshipIntent.sub)setWorshipSub(extra.worshipIntent.sub)
      }
      if(extra?.postId){
        try{
          sessionStorage.setItem('rfq_focus_post',String(extra.postId))
          if(extra.commentId)sessionStorage.setItem('rfq_focus_comment',String(extra.commentId))
        }catch{}
        window.dispatchEvent(new CustomEvent('rfq_open_post',{detail:{postId:String(extra.postId),commentId:String(extra.commentId||'')}}))
        setTab('community');ls.set('rfq_last_tab','community')
        return
      }
      if(extra?.serviceId){
        const found=BUILTIN.find(x=>x.id===extra.serviceId)
        if(found){setTargetSvc(found.id);setTab('services');ls.set('rfq_last_tab','services');return}
      }
      const target=extra?.targetTab||(/صلاة|أذان|الفجر|الظهر|العصر|المغرب|العشاء|الأذكار|القرآن|مصحف|الكهف|استخارة/.test(txt)?'worship':/رد جديد من فريق رفيق|تذكرة|الدعم/.test(txt)?'support':/ذكرك|منشن|علق على منشورك|المجتمع|إعجاب جديد/.test(txt)?'community':extra?.tab||'')
      // the support chat lives on the 'suggest' tab; 'support' alone would open an empty screen
      const dest=target==='support'?'suggest':target
      if(dest&&VALID_TABS.includes(dest)){
        if(dest==='cards')setCardId(/^[a-z0-9_-]{1,40}$/.test(extra?.cardId||'')?extra.cardId:'')
        setTab(dest);ls.set('rfq_last_tab',dest)
      }
    }
    try{
      const params=new URLSearchParams(window.location.search)
      const urlTab=params.get('tab')
      const urlIntent=urlTab?deepLinkRouteFromParams(params):null
      if(urlIntent)routeFromNotif(urlIntent)
      else if(urlTab)routeFromNotif({targetTab:urlTab,cardId:params.get('card')})
    }catch{}
    let active=true
    const listeners=[]
    const listen=async (plugin,event,listener)=>{
      const handle=await plugin.addListener(event,data=>{if(active)listener(data)})
      if(active)listeners.push(handle)
      else await handle.remove()
    }
    if(isNative()){
      retireFamilyReminders().catch(()=>{})
      autoScheduleStartupReminders().catch(()=>{})
      registerNativePushToken(false).catch(()=>{})
      syncAllWidgets().catch(()=>{})
      const refreshUpdate=()=>checkForAppUpdate().then(u=>{if(active)setRemoteVersion(u);if(u)notifyAppUpdate(u)}).catch(error=>{if(active&&error?.code==='invalid_update_manifest')console.warn('Published Android update metadata was rejected by validation.')})
      refreshUpdate().catch(()=>{})
      import('@capacitor/local-notifications').then(({LocalNotifications})=>listen(LocalNotifications,'localNotificationActionPerformed',ev=>{
        const n=ev?.notification||{}
        routeFromNotif(n.extra||{},n.title,n.body)
      })).catch(()=>{})
      import('@capacitor/push-notifications').then(({PushNotifications})=>listen(PushNotifications,'pushNotificationActionPerformed',ev=>{
        const n=ev?.notification||{}
        routeFromNotif(n.data||{},n.title,n.body)
      })).catch(()=>{})
      import('@capacitor/app').then(async({App})=>{
        const routeLink=({url}={})=>{
          const intent=parseAppDeepLink(url)
          if(active&&intent)routeFromNotif(intent)
        }
        await listen(App,'appStateChange',({isActive})=>{if(isActive){refreshUpdate().catch(()=>{});syncAllWidgets().catch(()=>{})}})
        await listen(App,'appUrlOpen',routeLink)
        routeLink(await App.getLaunchUrl())
      }).catch(()=>{})
    }
    return()=>{active=false;listeners.forEach(handle=>{handle.remove().catch(()=>{})})}
  },[])
  useEffect(()=>{if(!ok||isNative()||!('Notification' in window)||Notification.permission!=='granted')return;enablePush(VAPID_KEY).catch(()=>{})},[ok])
  useEffect(()=>{
    const ping=async()=>{try{const u=await ensureAuth();if(u.isAnonymous)return;await setDoc(doc(db,'presence',u.uid),{tab,ts:serverTimestamp()},{merge:true})}catch{}}
    const visible=()=>typeof document==='undefined'||document.visibilityState!=='hidden'
    const tick=()=>{if(visible())ping()}
    tick();const iv=setInterval(tick,600000)
    const onInst=()=>{try{if(ls.get('rfq_install_logged'))return;ls.set('rfq_install_logged',String(Date.now()))}catch{};log('install')}
    addEventListener('appinstalled',onInst)
    return()=>{clearInterval(iv);removeEventListener('appinstalled',onInst)}
  },[tab])
  // First open on this install: fire the install event once (at-most-once per
  // browser profile; log() itself skips anonymous users, so only signed-in
  // installs are counted). Shares its flag with the appinstalled listener.
  useEffect(()=>{
    try{
      if(ls.get('rfq_install_logged'))return
      ls.set('rfq_install_logged',String(Date.now()))
    }catch{}
    log('install')
  },[])
  useEffect(()=>{
    try{
      const v=Number(ls.get('rfq_visits_count')||0)+1;ls.set('rfq_visits_count',String(v))
      if(remoteCfg?.feedbackEnabled===false)return
      const last=Number(ls.get('rfq_fb_last')||0)
      if(!last){ls.set('rfq_fb_last',String(Date.now()));return}
      if(feedbackDue({enabled:remoteCfg?.feedbackEnabled,interval:remoteCfg?.feedbackIntervalDays,last,visits:v})){
        const tm=setTimeout(()=>setRateOpen(true),2200)
        return()=>clearTimeout(tm)
      }
    }catch{}
  },[remoteCfg?.feedbackEnabled,remoteCfg?.feedbackIntervalDays])
  useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>{cfgLoaded.current=true;const cfg=d.exists()?d.data():null;publishAppSettings(cfg);if(cfg){const x=cfg;if(x.notice)setNotice(x.notice);setRemoteCfg(x);syncRemoteAudioConfig(x);if(Array.isArray(x.smartNotificationTemplates)&&x.smartNotificationTemplates.length){try{localStorage.setItem('rfq_smart_templates',JSON.stringify(x.smartNotificationTemplates))}catch{}if(isNative())scheduleSmartNotifications(x.smartNotificationTemplates).catch(()=>{})}try{document.documentElement.style.fontSize=x.uiScale==='compact'?'14.5px':x.uiScale==='large'?'17.5px':'16px'}catch{}}}).catch(()=>{cfgLoaded.current=true;publishAppSettingsFailure()})},[])
  // A session that stays open still learns that something was published: the same settings document is
  // re-read when the app comes back to the foreground and, while it stays open, once every thirty minutes.
  // It used to be every five, which is one read every five minutes for every visible device all day, to
  // follow a document the owner edits a few times a week. Coming back to the app is the case that matters,
  // and it is now read whenever the app has been away for more than a minute, instead of being held back
  // by the same gate that paced the drip.
  useEffect(()=>{
    const OPEN_EVERY=30*60e3, RESUME_FLOOR=60e3
    let last=Date.now()
    const check=resume=>{
      try{if(document.visibilityState==='hidden')return}catch{}
      if(Date.now()-last<(resume?RESUME_FLOOR:OPEN_EVERY))return
      last=Date.now()
      getDoc(doc(db,'settings','app')).then(d=>publishAppSettings(d.exists()?d.data():null)).catch(()=>publishAppSettingsFailure())
    }
    const timer=setInterval(()=>check(false),60e3)
    const onVisible=()=>check(true)
    document.addEventListener('visibilitychange',onVisible)
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)}
  },[])
  useEffect(()=>{
    let unsub=()=>{}
    onForegroundPush(p=>{
      const title=p?.notification?.title||'إشعار جديد من رفيق'
      const body=p?.notification?.body||''
      if(body||title)setPushBanner({title,body})
    }).then(fn=>{unsub=fn})
    return()=>unsub()
  },[])

  const [exitToast,setExitToast]=useState(false)
  const lastBackPressRef=useRef(0)
  const modalRef=useRef({})
  modalRef.current={needUname,tour,permsIntro,rateOpen,popup,seenPop,ok,themeIntro}
  permsSheetOpenRef.current=!!(ok&&!themeIntro&&permsIntro&&tab==='home')
  // «إلغاء تسجيل الدخول والمتابعة كزائر» has to mean it: sign the account out, restore the anonymous
  // session, and drop the skip flag the old behaviour left behind. If the sign-out fails the modal stays
  // open with the reason, instead of closing on a promise it did not keep.
  const dismissNeedUname=async()=>{
    if(unameCancelBusy)return
    const uid=needUname?.uid
    if(!uid){setNeedUname(null);setUnameErr('');return}
    setUnameCancelBusy(true);setUnameErr('')
    const r=await returnToGuest({uid,signOut:signOutEverywhere,ensureAuth,storage:window.localStorage}).catch(()=>({signedOut:false}))
    setUnameCancelBusy(false)
    if(!r.signedOut){setUnameErr('مقدرناش نلغي تسجيل الدخول. جرّب تاني.');return}
    setNeedUname(null)
  }
  // The held username step opens the moment the first-run sheet closes, on its own.
  useEffect(()=>{
    if(!unamePending||permsSheetOpenRef.current)return
    setUnameVal(suggestUsername(unamePending.displayName,unamePending.email,unamePending.uid,Number(remoteCfg?.minUsernameLen)||5))
    setNeedUname(unamePending)
    setUnamePending(null)
  },[unamePending,permsIntro,tab,ok,themeIntro])
  useEffect(()=>{if(needUname){try{history.pushState({rfqModal:'uname'},'')}catch{}}},[!!needUname])
  useEffect(()=>{if(permsIntro&&ok&&!themeIntro){try{history.pushState({rfqModal:'perms'},'')}catch{}}},[permsIntro,ok,themeIntro])
  useEffect(()=>{
    const handleBack=(isCap=false,previousTab)=>{
      if(dismissActiveModal())return true
      const m=modalRef.current
      // The sheet is painted above the username modal, so back must close what the person can see.
      if(m.permsIntro&&m.ok&&!m.themeIntro){closePermsIntro('back');return true}
      if(m.needUname){dismissNeedUname();return true}
      if(m.rateOpen){ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);return true}
      if(m.tour){ls.set('tour_done','1');setTour(false);return true}
      if(m.popup){const n=[...m.seenPop,m.popup.id];setSeenPop(n);ls.set('rfq_seen_pop',JSON.stringify(n));return true}
      if(isCap){
        setTab(cur=>{
          if(cur!=='home'){ls.set('rfq_last_tab','home');return 'home'}
          const nowMs=Date.now()
          if(nowMs-lastBackPressRef.current<2200){
            import('@capacitor/app').then(({App})=>App.exitApp()).catch(()=>{})
          }else{
            lastBackPressRef.current=nowMs
            setExitToast(true)
            setTimeout(()=>setExitToast(false),2100)
          }
          return cur
        })
      }else{
        const destination=VALID_TABS.includes(previousTab)?previousTab:'home'
        setTab(destination);ls.set('rfq_last_tab',destination)
      }
      return false
    }
    const onPop=event=>{if(!hasActiveModal()&&!hasPendingModalBack())handleBack(false,event.state?.rfqTab)}
    addEventListener('popstate',onPop)
    let capHandle=null
    if(isNative()){
      import('@capacitor/app').then(({App})=>App.addListener('backButton',()=>{handleBack(true)})).then(h=>{capHandle=h}).catch(()=>{})
    }
    return()=>{removeEventListener('popstate',onPop);capHandle?.remove?.()}
  },[])
  useEffect(()=>{window.scrollTo(0,0);if(shellScrollRef.current)shellScrollRef.current.scrollTop=0},[tab])
  const [abroadSection,setAbroadSection]=useState('currency')
  useEffect(()=>{const h=()=>openPortal('profile');window.addEventListener('rfq_open_pro',h);return()=>window.removeEventListener('rfq_open_pro',h)})
  const openPortal=(id,worshipIntent,opts)=>{if(!VALID_TABS.includes(id))return;haptic(6);if(id==='expenses')setExpenseAdd(false);if(id!==tab){try{if(opts?.replace)history.replaceState({rfqTab:id},'');else history.pushState({rfqTab:id},'')}catch{}}
    if(id==='abroad'){setAbroadSection(worshipIntent?.section||'currency');setVisaCountry(worshipIntent?.section==='visas'?worshipIntent?.country||'':'')}
    if(id==='products')setProductQuery(worshipIntent?.query||'')
    if(id==='schools')setSchoolQuery(worshipIntent?.query||'')
    if(id==='transit')setTransitFocus(worshipIntent||null)
    // Opening the section without naming a service means the hub. Clearing here is what makes the home card
    // land on the list even when a notification or the schools screen left a service pending.
    if(id==='services')setTargetSvc(worshipIntent?.service||null)
    if(id==='worship'&&worshipIntent?.sub){
      setWorshipSub(worshipIntent.sub)
      queueWorshipIntent(worshipIntent)
    }
    if(!visited.includes(id)){const next=[...visited,id];setVisited(next);ls.set('rafeeq_visited_tabs',JSON.stringify(next))}
    if(id==='inbox'&&inbox.length){const ids=[...new Set([...seenInbox,...inbox.map(x=>x.id)])];setSeenInbox(ids);ls.set('rfq_seen_inbox',JSON.stringify(ids))}
    if(id!==tab){const nextRecent=pushRecentSection(recentTabs,tab);setRecentTabs(nextRecent);ls.set('rfq_recent_tabs',JSON.stringify(nextRecent))}
    setTab(id);ls.set('rfq_last_tab',id)
  }
  const openCommunityRoom=r=>{setCommunityRoom(r);openPortal('community')}
  // The transport screen carries one small «المصادر» line instead of a source line under every row: it opens the
  // single sources page inside «حسابي», which is the only place a citation is printed now.
  const [sourcesReq,setSourcesReq]=useState(0)
  const openSources=()=>{setSourcesReq(x=>x+1);setTab('profile');ls.set('rfq_last_tab','profile')}
  // Any screen's «المصادر» control asks for the one sources page through this event, so no screen needs the
  // callback threaded through its parents.
  useEffect(()=>{const h=()=>openSources();window.addEventListener('rfq:open-sources',h);return()=>window.removeEventListener('rfq:open-sources',h)},[])

  const handleDisclaimerAgree=()=>{
    ls.set('disclaimer','1');setOk(true)
    readNotificationPermission().then(v=>{
      if(!v)return
      if(v.needsSettings){if(ls.get('push_denied_seen')!=='1')setPushDeniedHelp(true);return}
      if(shouldAskForNotifications({verdict:v,dismissed:ls.get('push_prompt_dismissed')==='1',shown:ls.get('push_prompt_shown')==='1',snoozeUntil:Number(ls.get('push_prompt_snooze')||0)})){ls.set('push_prompt_shown','1');setPushPrompt(true)}
    }).catch(()=>{})
  }

  const askSystemPush=async()=>{
    if(pushBusy)return
    setPushBusy(true);setPushStatus(lang==='en'?'Asking for notification permission...':'جاري طلب صلاحية الإشعارات...')
    try{
      let r
      if(isNative()){
        r=await requestAllNotificationPermissions()
        await registerNativePushToken(true).catch(()=>{})
        if(r.ok){const detail=await ensurePermission();if(!detail.ok)r={...detail,ok:false};else r={...r,msg:'تم تفعيل إشعارات رفيق بنجاح. '+detail.msg}}
      }else r=await enablePush(VAPID_KEY)
      setPushStatus(r.msg||'')
      // The banner is about the permission, not about the push token: a granted permission closes it
      // even when the server token failed, or the same request keeps coming back from the top.
      const v=await readNotificationPermission().catch(()=>null)
      if(v?.granted){setPushPrompt(false);ls.set('push_prompt_dismissed','1');announceNotificationPermission();if(isNative())autoScheduleStartupReminders().catch(()=>{})}
      else if(v?.needsSettings){setPushPrompt(false);ls.set('push_prompt_dismissed','1');if(ls.get('push_denied_seen')!=='1'){ls.set('push_denied_seen','1');setPushDeniedHelp(true)}}
    }catch(e){setPushStatus((lang==='en'?'Could not turn notifications on: ':'تعذر تفعيل الإشعارات: ')+(failureText(e, lang, lang==='en'?'Try again.':'حاول مرة أخرى.')))}
    finally{setPushBusy(false)}
  }

  const lbl=(k,fb)=>liveSection(live,k,lang).title||(lang==='ar'&&remoteCfg?.labels?.[k]?.trim())||fb
  // The tab bar reads settings/navigation, and the code list is the floor: no document, a failed read or a document
  // that would break navigation all end at the five tabs the app ships with.
  const navDocument=usePublishedConfig('navigation',normalizeNavigationDocument)
  const TAB_FACES={home:IcHome,services:IcPapers,transit:IcTransit,worship:IcWorship,profile:IcProfile}
  const tabs=appTabIds(navDocument,visible).map(id=>[id,lbl(id,t(id)),TAB_FACES[id]]).filter(([id,,Ic])=>!!Ic)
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
  const goHome=()=>openPortal('home')
  // The wordmark is the way home from anywhere. It replaces the section in the history instead of
  // pushing home on top of it, so the back gesture goes back to what came before the section and
  // never lands on the screen you just left.

  if(!ok){
    const slides=[
      {t:'خلّص ورقك',d:'أوراق ورسوم عشرات المصالح الحكومية، أقرب مكتب، وخطوط المترو والترددي.'},
      {t:'مستنداتك بأمان',d:'خزنة مستندات في مكان واحد.'},
      {t:'صلاتك ومصحفك أوفلاين',d:'مصحف كامل، بيحمّل الصفحات وقت القراءة، مواقيت الصلاة والأذان، وإذاعة القرآن.'}
    ]
    const curSlide=slides[onbStep]||slides[0]
    // Ahmed, 15 Dec (after 2.11.2/455: «الألوان تعبانة»): the first screen a person meets is dark, not a white card
    // floating in a pale page. The card fills the space between the skip row and the legal line instead of sitting in
    // the middle of two large empty bands, and the one action is the app's green.
    return <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center bg-[#091D20] p-4 text-right" dir="rtl">
      <div className="flex justify-start">
        <button type="button" onClick={handleDisclaimerAgree} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-3.5 text-[13px] font-bold text-slate-300">{englishUiText("تخطّي", lang)}</button>
      </div>
      <div className="mt-2 rounded-[28px] border border-white/10 bg-white/5 p-6">
        <div>
          <div className="mb-4 flex justify-center"><Logo s={72}/></div>
          <h1 className="text-center text-2xl font-bold text-white">{curSlide.t}</h1>
          <p className="mt-2 text-center text-xs leading-6 text-slate-300">{curSlide.d}</p>
        </div>
        <div>
          <div className="flex justify-center gap-1.5">{slides.map((_,i)=><span key={i} className={'h-2 rounded-full transition-all '+(onbStep===i?'w-6 bg-brand':'w-2 bg-white/20')}/>)}</div>
          <div className="mt-4 flex gap-2">
            {onbStep<2
              ?<button type="button" className="w-full rounded-2xl bg-brand py-3.5 text-sm font-bold text-white" onClick={()=>setOnbStep(s=>s+1)}>{englishUiText("التالي", lang)}</button>
              :<button type="button" className="w-full rounded-2xl bg-brand py-3.5 text-sm font-bold text-white" onClick={handleDisclaimerAgree}>{englishUiText("موافق، يلا بينا", lang)}</button>}
          </div>
        </div>
      </div>
      {/* Ahmed, 8 Dec: the legal line sat inside the promise. It stands alone now, under the card. */}
      {lang==='en' ? <p className="mt-3 text-center text-xs leading-6 text-slate-400">{englishUiText("رفيق تطبيق مصري مستقل ولا يمثل جهة رسمية.", lang)}</p> : <p className="mt-3 text-center text-xs leading-6 text-slate-400">رفيق تطبيق مصري مستقل ولا يمثل جهة رسمية.</p>}
    </div>
  }


  // The assistant's mark is fixed above the tab bar, so the scroll container has to end above it: the mark's own
  // 52dp plus 16dp of air on top of the 138dp the tab bar already needs. Without it the last card of any screen sat
  // under the mark (9 Dec, validator: «بذل منتجك» at 390, the row under it at 320). The padding does not follow the
  // keyboard - the mark leaves when the keyboard opens, and a page that shortens under a typing thumb is worse
  // than 68dp of air.
  const askEntryShown=liveSection(live,'ask').state==='active'&&tab!=='ask'
  // 16 Dec, Muse's last word on the floating mark: it hides while the page is moving, comes back when the page
  // stops, and stays hidden when the stop is at the end of the content - the one moment the mark would sit over
  // the last control on the screen (the «النجدة» button on the home screen, «المصادر الرسمية» on transport).
  const [markHidden,setMarkHidden]=useState(false)
  useEffect(()=>{
    const el=shellScrollRef.current
    if(!el)return
    let timer=0
    // A screen whose content fits entirely is not «at the end»: nothing can slide under the mark there, so the mark
    // stays. Only a page that can actually scroll, and has reached its last 12px, keeps it hidden.
    const atEnd=()=>el.scrollHeight>el.clientHeight+12&&el.scrollTop+el.clientHeight>=el.scrollHeight-12
    const settle=()=>{clearTimeout(timer);timer=setTimeout(()=>setMarkHidden(atEnd()),350)}
    const onScroll=()=>{setMarkHidden(true);settle()}
    setMarkHidden(atEnd())
    el.addEventListener('scroll',onScroll,{passive:true})
    return()=>{clearTimeout(timer);el.removeEventListener('scroll',onScroll)}
  },[tab,askEntryShown])
  // The shell (10 Dec, Ahmed): the document used to scroll while the tab bar and the assistant's mark were `fixed`,
  // so any card slid under them mid-scroll - the reminders text vanished behind the bar at 320 and the mark ate a
  // corner of whatever sat beneath it. Bottom padding could only protect the end of the page, never the middle. The
  // app is a fixed viewport now with one scroller inside it, and the mark's shelf and the tab bar are laid out under
  // that scroller instead of floating over it, so nothing can pass under either of them. Only the scroller scrolls.
  return <div className={"relative mx-auto flex h-[100dvh] w-full max-w-xl flex-col overflow-hidden "+(tab==='products'?'px-2':'px-4')} lang={lang} dir={lang==='en'?'ltr':'rtl'}>
    <div ref={shellScrollRef} data-testid="app-scroller" className={"min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}>
    <a href="#app-content" onClick={e=>{e.preventDefault();document.getElementById('app-content')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 dark:focus:bg-night-2">{lang==='en'?'Skip to content':'انتقل إلى المحتوى'}</a>
    {topToast&&<div className="rf-toast-down fixed inset-x-4 top-3 z-50 mx-auto flex max-w-md items-center gap-1 rounded-2xl border border-brand/30 bg-nile text-white shadow-xl">
      <button type="button" onClick={()=>{const pid=topToast.postId||'';const cid=topToast.commentId||'';const isComm=topToast.from==='community_mention'||topToast.from==='community_reply'||topToast.from==='community_like'||!!pid;setTopToast(null);if(pid){try{sessionStorage.setItem('rfq_focus_post',pid);if(cid)sessionStorage.setItem('rfq_focus_comment',cid)}catch{}window.dispatchEvent(new CustomEvent('rfq_open_post',{detail:{postId:pid,commentId:cid}}))}openPortal(isComm?'community':'inbox')}} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-start">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-white"><Bell size={15}/></span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-brass">{topToast.title||'إشعار جديد'}</p>
            <p className="truncate text-xs text-white/90">{topToast.body}</p>
          </div>
        </div>
      </button>
      <button type="button" onClick={()=>setTopToast(null)} aria-label={lang==='en'?'Dismiss notification':'اقفل الإشعار'} className="me-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"><X size={16}/></button>
    </div>}

    <header className={"rf-appbar sticky top-0 z-30 mb-2 flex items-center justify-between gap-2 border-b border-transparent pb-2 pt-[calc(env(safe-area-inset-top,0px)+8px)] dark:border-white/10 "+(tab==='products'?'-mx-2 px-2':'-mx-4 px-4')}>
      {isHome
        ?<div className="flex min-w-0 items-center gap-2.5">
          {/* Ahmed, 9 Dec (17:11 video): «اللوجو فوق يرجع للرئيسية». The mark is the mark again - the assistant
              stopped borrowing this slot - and pressing it goes home from anywhere. The assistant's way in is the
              entry at the bottom of the screen now. */}
          <button type="button" onClick={goHome} aria-label={t('backHome')} data-testid="home-logo-home" className="rf-press shrink-0 rounded-[28%]"><Logo s={34}/></button>
          <div className="min-w-0 leading-tight">
            <p className="text-base font-bold text-nile dark:text-white">{t('appName')}</p>
            {appIsPro&&<p data-pro-badge="appbar" className="text-xs font-semibold text-mint">Pro</p>}
          </div>
        </div>
        :<div className="flex min-w-0 flex-1 items-center gap-1">
          <button onClick={goHome} className="rf-icon-btn" aria-label={t('backHome')}>{lang==='en'?<ArrowLeft size={19}/>:<ArrowRight size={19}/>}</button>
          {/* The brand sits in the mark on a sub-screen, not as a word beside the title: «رفيق» + «فواتيرك بكام؟» read as one
              sentence at 14px/700 next to 15px/700 (Ahmed, 8 Dec). The mark still goes home, and a rule separates it. */}
          <button type="button" onClick={goHome} aria-label={t('backHome')} className="rf-press flex shrink-0 items-center rounded-[28%]"><Logo s={22}/></button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-night-line"/>
          {/* Measured on a 360 screen (9 Dec): the section title had 123px, and «صلاتك ومصحفك» needs 129px at 15px,
              so it wrapped and the second line sat on the header rule. At 14px it needs 121px and stays on one line;
              leading-5 keeps a two-line title (narrower than 360) inside the header instead of clipping it. */}
          <h1 className="min-w-0 break-words text-[14px] font-bold leading-5 text-nile sm:text-[17px] sm:leading-6 dark:text-white">{section.state==='hidden'?(lang==='en'?'Section unavailable':'القسم غير متاح'):section.title||sectionTitle(tab)}</h1>
        </div>}
      <div className="flex shrink-0 items-center gap-1">
        {!isHome&&hasTutorial(tab)&&<button onClick={()=>setHelpSignal(x=>x+1)} className="rf-icon-btn" aria-label={lang==='en'?'How this section works':'شرح القسم'}><HelpCircle size={19}/></button>}
        {unread>0&&visible('suggest')&&<button onClick={()=>openPortal('suggest')} className="rf-icon-btn relative" aria-label={t('supportAria')}><MessageSquare size={18}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-paper dark:ring-night"/></button>}
        {visible('inbox')&&<button onClick={()=>openPortal('inbox')} className="rf-icon-btn relative" aria-label={t('notificationsAria')}><Bell size={19}/>{unreadInbox>0&&<span className="absolute right-1 top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-600 px-1 text-xs font-extrabold text-white ring-2 ring-paper dark:ring-night">{unreadInbox>9?'9+':unreadInbox}</span>}</button>}
      </div>
    </header>
      {tab!=='emergency'&&['active','maintenance'].includes(liveSection(live,'ask').state)&&<div className="flex shrink-0 items-center" data-testid="assistant-floating-host">
        {liveSection(live,'ask').state==='active'&&<AiAssistant remoteCfg={remoteCfg} lang={lang} tab={tab} autoOpen={tab==='ask'} openService={id=>openPortal('services',{service:id})} onClosed={()=>{if(tab==='ask')openPortal('home',null,{replace:true})}}/>}
        {/* Ahmed, 9 Dec (17:11 video): ««اسأل رفيق» لوجو تحت بينبض يفتح المساعد». The entry sits at the bottom of
            every screen but the assistant's own, above the tab bar and clear of it, and it leaves with the bar when
            the keyboard is up so it never sits on top of a field. */}
        {/* The mark is not drawn here any more: it has its own shelf under the scroller (10 Dec). */}
        {liveSection(live,'ask').state==='maintenance'&&tab!=='ask'&&<button type="button" onClick={()=>openPortal('ask')}  className="mb-3 min-h-[44px] rounded-full bg-nile px-2.5 py-1.5 text-[12px] font-bold text-white">{lang==='en'?'Ask Rafeeq':'اسأل رفيق'}</button>}
      </div>}

    <OfflineModeNotice lang={lang}/>
    {/* Said once, only when there is something to say: records came back, or a record left because
        another phone deleted it. Silence about a deletion is the defect this answers. */}
    <SyncNotice lang={lang}/>
    {pushBanner&&<div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-brand p-3.5 text-xs text-white shadow-sm">
      <div><p className="font-bold">{pushBanner.title}</p><p className="mt-0.5">{pushBanner.body}</p></div>
      <button onClick={()=>setPushBanner(null)} aria-label={englishUiText("إغلاق", lang)}><X size={16}/></button>
    </div>}

    {appUpdate&&appUpdate.mode==='optional'&&<div className="mb-4 rounded-2xl border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-[13px] font-bold text-nile dark:text-white">{lang==='en'?'Update available':'فيه تحديث جديد'} <span className="font-medium text-slate-500 rf-num" dir="ltr">v{appUpdate.version}</span></p><p className="text-xs text-slate-500 dark:text-slate-400">{lang==='en'?'Optional — install whenever you like.':'اختياري، نزّله وقت ما تحب.'}</p></div>
        <div className="flex shrink-0 gap-1.5">
          <button onClick={()=>{ls.set('rfq_upd_dismissed',String(appUpdate.build||0));setAppUpdate(null)}} className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500">{lang==='en'?'Later':'بعدين'}</button>
          <button disabled={updPct!==null} onClick={async()=>{if(STORE_BUILD){if(!openUpdateInBrowser(playListing))setNotice(storeUpdateNote);return}setUpdPct(0);const ok=await downloadAndInstallApk(appUpdate,p=>setUpdPct(p));if(ok==='needs_permission'){setUpdPct(null);setNotice('اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط «حدّث» مرة أخرى.');return}if(typeof ok==='string'&&ok.startsWith('error:')){setUpdPct(null);setNotice('تعذر تحميل التحديث داخل التطبيق: '+ok.slice(6));return}setUpdPct(null);if(!ok)applyOtaOrStoreUpdate(appUpdate);else setNotice('كمّل التثبيت من شاشة أندرويد. لو خرجت منها قبل التثبيت، تقدر تحاول تاني.')}} className="shrink-0 whitespace-nowrap rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{updPct!==null?`${updPct}%`:(lang==='en'?'Update':'حدّث')}</button>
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
        <button disabled={updPct!==null||(STORE_BUILD&&!playListing)} onClick={async()=>{if(STORE_BUILD){if(!openUpdateInBrowser(playListing))setNotice(storeUpdateNote);return}if(!appUpdate?.apkUrl){openUpdateInBrowser(UPDATE_FALLBACK_URL);return}setUpdPct(0);const ok=await downloadAndInstallApk(appUpdate,p=>setUpdPct(p));if(ok==='needs_permission'){setUpdPct(null);setNotice('اسمح بتثبيت التطبيقات من الإعدادات ثم اضغط «حدّث» مرة أخرى.');return}if(typeof ok==='string'&&ok.startsWith('error:')){setUpdPct(null);setNotice('تعذر تحميل التحديث داخل التطبيق: '+ok.slice(6));return}setUpdPct(null);if(!ok)applyOtaOrStoreUpdate(appUpdate);else setNotice('كمّل التثبيت من شاشة أندرويد. لو خرجت منها قبل التثبيت، تقدر تحاول تاني.')}} className="mt-5 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{updPct!==null?`${lang==='en'?'Downloading':'جاري التحميل'} ${updPct}%`:(STORE_BUILD&&!playListing?storeUpdateNote:(lang==='en'?'Update now':'حدّث دلوقتي'))}</button>
      </div>
    </div>}
    {whatsNew&&<div className="fixed inset-0 z-[65] flex items-end justify-center bg-night/50 sm:items-center" role="dialog" aria-modal="true" onClick={()=>setWhatsNew(false)}>
      <div className="rf-sheet-up w-full max-w-md rounded-t-[26px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-3 sm:rounded-[26px] dark:bg-night-2" onClick={e=>e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line dark:bg-night-line"/>
        <p className="text-xs font-semibold text-brand rf-num" dir="ltr" style={{textAlign:'start'}}>v{whatsNewInstalled.version} · Build {whatsNewInstalled.build}</p>
        <h2 className="mt-1 text-lg font-bold text-nile dark:text-white">{lang==='en'?"What's new":'الجديد في رفيق'}</h2>
        <ul className="mt-3 space-y-2.5 text-[13px] leading-6 text-ink dark:text-slate-200">{(releaseNotes(remoteCfg,remoteVersion||{},lang).length?releaseNotes(remoteCfg,remoteVersion||{},lang):[lang==='en'?'Performance and stability improvements.':'تحسينات في السرعة والثبات.']).map((n,i)=><li key={i} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"/>{n}</li>)}</ul>
        <button onClick={()=>setWhatsNew(false)} className="mt-5 w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white">{lang==='en'?'Got it':'تمام'}</button>
      </div>
    </div>}
    {notice&&<div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">{notice}</div>}

    {liveNotice&&<div className="mb-4 flex items-start gap-2 rounded-3xl border border-brand/30 bg-white p-4 shadow-sm dark:border-brand/40 dark:bg-night-2">
      <Bell size={17} className="mt-0.5 shrink-0 text-emerald"/>
      <button type="button" onClick={()=>{const dest=liveNotice.targetTab;setLiveNotice(null);if(dest&&VALID_TABS.includes(dest)){setTab(dest);ls.set('rfq_last_tab',dest)}}} className="min-w-0 flex-1 text-start">
        <p className="text-sm font-bold text-nile dark:text-white">{liveNotice.title}</p>
        {liveNotice.body?<p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-300">{liveNotice.body}</p>:null}
      </button>
      {lang==='en' ? <button type="button" aria-label={englishUiText("إغلاق", lang)} onClick={()=>setLiveNotice(null)} className="rf-hit shrink-0 rounded-lg p-1 text-slate-400"><X size={15}/></button> : <button type="button" aria-label="إغلاق" onClick={()=>setLiveNotice(null)} className="rf-hit shrink-0 rounded-lg p-1 text-slate-400"><X size={15}/></button>}
    </div>}

    {pushPrompt&&pushAllowed&&!themeIntro&&tab==='worship'&&<div className="mb-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
      <h3 className="mb-1 flex items-center gap-2 font-bold"><Bell size={17} className="text-emerald"/>{englishUiText("خليك على علم — من غير ما تفتح رفيق", lang)}</h3>
      <p className="mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">{englishUiText("'الإشعارات هي اللي بتوصلك وانت مش فاتح التطبيق: تنبيه الصلاة، أذكار الصباح والمساء، وتذكير صيام بكرة، ولو نزل تحديث جديد. مش هتوصلك إعلانات ولا رسائل تقولك «افتح التطبيق»، وكل نوع تقدر تقفله لوحده من حسابي.'", lang)}</p>
      <div className="flex gap-2">
        <button disabled={pushBusy} onClick={askSystemPush} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{pushBusy?(lang==='en'?'Turning on...':'جاري التفعيل...'):(lang==='en'?'Allow notifications':'اسمح بالإشعارات')}</button>
        <button disabled={pushBusy} onClick={()=>{setPushPrompt(false);ls.set('push_prompt_snooze',String(Date.now()+7*86400000));ls.set('push_prompt_shown','')}} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-700 disabled:opacity-60">{englishUiText("مش دلوقتي", lang)}</button>
      </div>
      {pushStatus&&<p role="status" className="mt-2 text-xs font-semibold leading-5 text-brand dark:text-mint">{pushStatus}</p>}
    </div>}

    {pushDeniedHelp&&!themeIntro&&tab==='worship'&&<div className="mb-4 rounded-3xl border border-amber-300 bg-amber-50 p-4 text-xs leading-6 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">{englishUiText("الإشعارات مقفولة على موبايلك", lang)}</p>
        <button onClick={()=>{setPushDeniedHelp(false);ls.set('push_denied_seen','1')}}><X size={15}/></button>
      </div>
      <p className="mt-1">{englishUiText("من غير إذن الإشعارات، الصلاة والأذكار وتذكير صيام بكرة مش هيوصلوك وانت مش فاتح التطبيق. باقي رفيق شغال عادي زي ما هو. لو عايز تفعّلها: إعدادات الموبايل > التطبيقات > رفيق > الإشعارات (أو إعدادات الموقع في المتصفح)، أو من هنا في أي وقت.", lang)}</p>
      <p className="mt-1">{isNative()?(lang==='en'?'In-app alerts keep working while the app is open.':'التنبيهات جوّه التطبيق هتفضل شغالة وانت فاتحه.'):(lang==='en'?'If the browser does not support background notifications, alerts stay in-app and only while it is open.':'ولو المتصفح مش بيدعم إشعارات الخلفية، هتفضل التنبيهات جوّه التطبيق بس وانت فاتحه.')}</p>
      {isNative()&&<button type="button" onClick={()=>{openNotificationSettings();setPushDeniedHelp(false);ls.set('push_denied_seen','1')}} className="mt-2 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-amber-200 dark:text-amber-950">{englishUiText("افتح إعدادات الإشعارات", lang)}</button>}
    </div>}

    {popup&&!themeIntro&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"><div className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 text-right shadow-xl dark:bg-night-2"><h3 className="font-bold">{popup.title}</h3><p className="text-sm leading-7">{popup.body}</p><button onClick={()=>{const n=[...seenPop,popup.id];setSeenPop(n);ls.set('rfq_seen_pop',JSON.stringify(n))}} className="w-full rounded-2xl bg-brand py-2.5 text-sm font-bold text-white">{englishUiText("تمام", lang)}</button></div></div>}

    {needUname&&<div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
      <form onSubmit={async e=>{e.preventDefault();if(unameBusy||unameCancelBusy)return;setUnameErr('');const clean=normalizeUsername(unameVal);const minL=Number(remoteCfg?.minUsernameLen)||5;if(clean.length<minL){setUnameErr(lang==='en'?`At least ${minL} English letters, numbers, or _ without spaces.`:`لازم تكتب ${minL} حروف إنجليزي أو أرقام على الأقل، من غير مسافات.`);return}setUnameBusy(true);try{const tok=await needUname.getIdToken();const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'update_profile',displayName:needUname.displayName||clean,username:clean,avatarId:unameAvatar||'av_1'})});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok){if(unameRef.trim()){rememberReferral(globalThis.localStorage,unameRef);claimPendingReferral({storage:globalThis.localStorage,claim:code=>claimReferralCode(code,tok)}).catch(()=>{})}setNeedUname(null)}else{const alt=suggestUsername(needUname.displayName,needUname.email,needUname.uid,Number(remoteCfg?.minUsernameLen)||5,true);setUnameErr((j.error||(lang==='en'?'Username taken':'الاسم مستخدم بالفعل'))+` — جرب: @${alt}`)}}catch(er){setUnameErr(failureText(er, 'ar'))}finally{setUnameBusy(false)}}} className={"w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 shadow-2xl dark:bg-night-2 "+(lang==='en'?'text-left':'text-right')}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-nile dark:text-mint">{lang==='en'?'Pick Your Avatar & Username':'اختار شخصيتك واسم المستخدم'}</h3>
          <button type="button" onClick={dismissNeedUname} disabled={unameCancelBusy} aria-label={englishUiText("إلغاء", lang)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-night"><X size={16}/></button>
        </div>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-300">{lang==='en'?`Choose an avatar and confirm your unique @username (min. ${Number(remoteCfg?.minUsernameLen)||5} characters) to finish signing in:`:`اختار شكل شخصيتك وأكّد اسم المستخدم الفريد (@username — ${Number(remoteCfg?.minUsernameLen)||5} حروف على الأقل) لإتمام تسجيل الدخول:`}</p>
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
        <button type="submit" disabled={unameBusy||unameCancelBusy} className="rf-grad-btn w-full rounded-2xl py-2.5 text-sm font-bold">{unameBusy?(lang==='en'?'Saving...':'جاري الحفظ...'):(lang==='en'?'Confirm & Continue':'تأكيد وحفظ الحساب')}</button>
        <button type="button" onClick={dismissNeedUname} disabled={unameCancelBusy} className="w-full rounded-2xl py-1.5 text-xs font-bold text-slate-500 hover:text-rose-600 disabled:opacity-60">{unameCancelBusy?(lang==='en'?'Signing out…':'جاري الخروج…'):(lang==='en'?'Cancel sign-in and continue as guest':'إلغاء تسجيل الدخول والمتابعة كزائر')}</button>
        {/* Signing out is honest, but the guest session that follows is a new anonymous uid, so their
            tickets are not on the screen they come back to. Say where they went instead of leaving an
            empty list to be read as a loss. */}
        <p className="text-xs leading-5 text-slate-400 dark:text-slate-500">{lang==='en'?'Your tickets and points stay on your Google account, and come back when you sign in with it again.':'تذاكرك ونقاطك محفوظة على حساب جوجل، وترجع لما تسجّل بيه تاني.'}</p>
      </form>
    </div>}
    {tour&&<Tour onClose={()=>{ls.set('tour_done','1');setTour(false)}}/>}
    {ok&&!themeIntro&&permsIntro&&tab==='home'&&<FirstRunPermissions onClose={closePermsIntro} lang={lang}/>}
    <div ref={feedbackRef} tabIndex={-1}>
    {feedbackVisible&&<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="feedback-dialog-title" tabIndex={-1} className={"rf-sheet-up w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 shadow-2xl dark:bg-night-2 "+(lang==='en'?'text-left':'text-right')}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2"><Star size={20} className="text-brass"/><h3 id="feedback-dialog-title" className="text-base font-extrabold text-nile dark:text-white">{t('fbTitle')}</h3></div>
          <button aria-label={lang==='en'?'Close rating and support reminder':'إغلاق تذكير التقييم والدعم'} onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false)}} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={16}/></button>
        </div>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{t('fbBody')}</p>
        <div className="grid grid-cols-1 gap-2">
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);if(remoteCfg?.playStoreUrl)window.open(remoteCfg.playStoreUrl,'_blank','noreferrer');else openPortal('suggest')}} className="rf-press w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">{t('fbRate')}</button>
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);openPortal('suggest')}} className="rf-press w-full rounded-2xl border border-softgray bg-cream py-2.5 text-xs font-bold text-nile dark:border-night-line dark:bg-night dark:text-mint">{t('fbContact')}</button>
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false);setSupportChoiceOpen(true)}} className="rf-press w-full rounded-2xl border border-brass/40 bg-brass/10 py-2.5 text-xs font-bold text-amber-900 dark:text-brass">{t('fbSupport')}</button>
        </div>
        <SocialLinks lang={lang}/>
        <div className="flex items-center justify-between pt-1 text-xs font-semibold text-slate-500">
          <button onClick={()=>{ls.set('rfq_fb_last',String(Date.now()));setRateOpen(false)}} className="hover:underline">{t('fbLater')}</button>
        </div>
      </div>
    </div>}

    <SupportChoiceDialog externalModalRef={feedbackRef} open={supportChoiceOpen} onClose={closeSupportChoice} lang={lang}/>
    </div>
    <PfSheet open={themeIntro} onClose={closeThemeIntro} title={englishUiText("مظهر التطبيق", lang)}>
      <p className="mb-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{englishUiText("رفيق فاتح أو غامق أو AMOLED أو تلقائي. التلقائي بيمشي على إعداد موبايلك، يعني غامق لو موبايلك غامق. تقدر تغيّره في أي وقت من «حسابي».", lang)}</p>
      <div className="mb-3"><PfSegment value={theme} onChange={setTheme} options={[['light','فاتح',Sun],['dark','غامق',Moon],['amoled','AMOLED',Moon],['system','تلقائي',SunMoon]]}/></div>
      <button type="button" onClick={closeThemeIntro} className="w-full rounded-2xl bg-brand px-4 py-3 text-sm font-bold text-white">{englishUiText("تمام", lang)}</button>
    </PfSheet>
    <main id="app-content" tabIndex={-1}>
    <ErrorBoundary resetKey={tab} lang={lang} onHome={()=>{setTab('home');ls.set('rfq_last_tab','home')}}><div key={tab} className="rf-page-enter" data-m-dir={pageDir}>{activePane&&tab!=='home'&&tab!=='inbox'&&tab!=='suggest'&&tab!=='profile'&&!themeIntro&&<SectionTutorial tab={tab} openSignal={helpSignal}/>}<LazySection lang={lang} text={lang==='en'?'Loading...':'جاري تحميل القسم...'}>
      {!activePane&&<section className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-night-line dark:bg-night-2" aria-live="polite">
        <h1 className="text-xl font-extrabold">{section.state==='hidden'?(lang==='en'?'Section unavailable':'القسم غير متاح'):(section.title||(lang==='en'?'Under maintenance':'القسم تحت الصيانة'))}</h1>
        {section.state==='maintenance'&&<p>{section.message||(lang==='en'?'Please try again later.':'جرّب تاني بعد شوية.')}</p>}
        <button type="button" className="rounded-xl bg-brand px-4 py-2 font-bold text-white" onClick={()=>openPortal('home')}>{t('home')}</button>
      </section>}
      {activePane&&<>
      {tab==='home'&&<HomeHub dayCard={dayCard} live={live} cards={HOME_CARDS} SearchComponent={GlobalSearch} searchSections={HOME_CARDS.map(x=>({id:x.id,title:lang==='en'?(t('card_'+x.id+'_t')||x.t):x.t,desc:x.t+' '+x.d}))} setWorshipSub={setWorshipSub} openPortal={openPortal} openService={id=>openPortal('services',{service:id})} visited={visited} recent={recentTabs} openTour={()=>setTour(true)} onAddExpense={()=>{openPortal('expenses');setExpenseAdd(true)}} disabledTabs={(remoteCfg?.disabledTabs||[]).filter(id=>!['home','profile','emergency','services','worship'].includes(id)&&!live?.cards?.some(row=>row.id===id&&row.state))} t={t} lang={lang} remoteCfg={remoteCfg}/>}
      {tab==='services'&&<Services initialId={targetSvc} onClearInitial={()=>setTargetSvc(null)} remoteCfg={remoteCfg} onOpenCommunity={()=>openCommunityRoom('services')} lang={lang}/>}
      {tab==='transit'&&<Transit onOpenCommunity={()=>openCommunityRoom('transit')} onOpenSources={openSources} remoteCfg={remoteCfg} lang={lang} focus={transitFocus} onConsumeFocus={()=>setTransitFocus(null)}/>}
      {tab==='worship'&&<Worship remoteCfg={remoteCfg} initialSub={worshipSub} lang={lang}/>}
      {tab==='bills'&&<BillCalculator remoteCfg={remoteCfg} lang={lang} setLang={setLang}/>}
      {tab==='expenses'&&<Expenses focusAdd={expenseAdd} lang={lang}/>}
      {tab==='community'&&<Community studioAssets={studio?.assets} initialRoom={communityRoom} onOpenProfile={()=>openPortal('profile')} remoteCfg={remoteCfg} lang={lang}/>}
      {tab==='vault'&&<Vault policy={policy} remoteCfg={remoteCfg} lang={lang}/>}
      {tab==='cards'&&<CardsGallery key={cardId} initialId={cardId} lang={lang} title={section.title} personal={cardPersonal}/>}
      {tab==='products'&&<ProductsDirectory lang={lang} title={section.title} initialQuery={productQuery} onConsumeInitialQuery={()=>setProductQuery('')}/>}
      {tab==='schools'&&<Schools onOpenService={id=>openPortal('services',{service:id})} lang={lang} initialQuery={schoolQuery} onConsumeInitialQuery={()=>setSchoolQuery('')}/>}
      {tab==='abroad'&&<Abroad lang={lang} initialSection={abroadSection} initialCountry={visaCountry} onOpenSupport={visible('suggest')?()=>openPortal('suggest'):undefined}/>}
      {['services','transit','schools','abroad'].includes(tab)&&<IndependenceBanner lang={lang} className="mt-6"/>}
      {tab==='goals'&&<Goals lang={lang}/>}
      {tab==='emergency'&&<Emergency lang={lang} extra={remoteCfg?.extraEmergency||[]}/>}
      {tab==='inbox'&&<div className="space-y-3"><Inbox lang={lang} msgs={inbox} onOpenMsg={x=>{const pid=x.postId||'';const cid=x.commentId||'';if(pid){try{sessionStorage.setItem('rfq_focus_post',pid);if(cid)sessionStorage.setItem('rfq_focus_comment',cid)}catch{}window.dispatchEvent(new CustomEvent('rfq_open_post',{detail:{postId:pid,commentId:cid}}));openPortal('community')}else if(x.targetTab){openPortal(x.targetTab)}else if(String(x.from||'').startsWith('community')){openPortal('community')}}} onLoadOlder={inbox.loadOlder} hasOlder={inbox.hasOlder}/></div>}
      {tab==='suggest'&&<Support tickets={myTickets} listState={ticketSource.state} retryTickets={ticketSource.retry} capped={ticketSource.capped} hasOlder={ticketSource.hasOlder} loadOlder={ticketSource.loadOlder} olderBusy={ticketSource.olderBusy} olderError={ticketSource.olderError} lang={lang}/>}
      {/* Ahmed, 9 Dec (17:11 video): «الصفحة البيضاء «اسأل رفيق» تتشال». The ask tab drew a white card under the
          sheet for no reason; openPortal('ask') already opens the sheet through autoOpen, and the sheet covers the
          screen, so nothing is drawn behind it. Closing the sheet on this tab returns to the home screen instead of
          leaving a blank page under it (onClosed on the assistant host above). */}
      <ProUpsellHost policy={policy} lang={lang} goToAccount={()=>{setTab('profile');ls.set('rfq_last_tab','profile')}}/>{tab==='profile'&&<div className="space-y-4"><Profile theme={theme} setTheme={setTheme} openSourcesReq={sourcesReq} accountTools={<><ProBanner lang={lang}/><SubscriptionCard lang={lang} policy={policy} playSettings={remoteCfg}/><RewardsCenter lang={lang} surface="profile"/></>} studioAssets={studio?.assets} rewardGrants={rewardGrants} appTheme={appTheme} setAppTheme={setAppTheme} showPush={true} onOpenPermissions={()=>{setTab('home');ls.set('rfq_last_tab','home');setPermsIntro(true)}} onOpenSupport={visible('suggest')?()=>openPortal('suggest'):undefined} unreadSupport={unread} remoteCfg={remoteCfg} lang={lang}/></div>}
      </>}
    </LazySection></div></ErrorBoundary>
    </main>
    </div>

    {exitToast&&<div className="fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 pointer-events-none"><div className="rounded-full bg-nile/95 px-4 py-2 text-xs font-bold text-white shadow-xl ring-1 ring-white/15">{englishUiText("اضغط رجوع مرة تانية لإغلاق التطبيق", lang)}</div></div>}
    <ConfirmHost/>
    {/* The mark's shelf: an opaque strip the scroller ends above, so the mark has a place of its own instead of
        sitting on top of a card. Drawn only when the mark is, and it leaves with the mark while a keyboard is up. */}
    {askEntryShown&&!keyboardOpen&&!(permsIntro&&ok&&!themeIntro)&&<div data-testid="ask-shelf" aria-hidden={markHidden||undefined} className={"pointer-events-none absolute bottom-[93px] right-4 z-40 transition-[opacity,visibility] duration-200 "+(markHidden?'invisible opacity-0':'visible opacity-100')}><div className={markHidden?'pointer-events-none':'pointer-events-auto'}><AskEntry onOpen={()=>openPortal('ask')}/></div></div>}
    <nav className={'rf-tabbar relative z-30 shrink-0 transition-transform duration-200 border-t border-line bg-white pb-[max(env(safe-area-inset-bottom,0px),24px)] dark:border-night-line dark:bg-night-2 '+(keyboardOpen?'translate-y-full opacity-0 pointer-events-none':'')+(permsIntro&&ok&&!themeIntro?' invisible pointer-events-none':'')} aria-label={lang==='en'?'Main':'التنقل الرئيسي'} aria-hidden={(keyboardOpen||(permsIntro&&ok&&!themeIntro))||undefined}>
      <div className="mx-auto flex max-w-xl">
        {tabs.map(([k,l,I])=>{
          const active=tab===k
          return <button key={k} data-tab={k} onClick={()=>openPortal(k)} aria-current={active?'page':undefined} className={'rf-press relative flex min-h-12 min-w-0 flex-1 flex-col items-center justify-start gap-1 px-0.5 pb-2 pt-2.5 text-center text-xs leading-tight '+(active?'font-bold text-brand':'font-medium text-slate-500 dark:text-slate-400')}>
            <I size={19} aria-hidden="true"/><span className="whitespace-nowrap">{l}</span>
          </button>
        })}
      </div>
    </nav>
  </div>
        }


