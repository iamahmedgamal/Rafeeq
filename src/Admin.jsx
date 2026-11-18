import { apiUrl } from './utils/apiBase'
import {useEffect,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteDoc,doc,getCountFromServer,getDoc,getDocs,limit,onSnapshot,orderBy,query,serverTimestamp,setDoc,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'
import {BUILTIN} from './data/services'
import {APP_VERSION,APP_BUILD} from './utils/updater'
import AdminDesk from './AdminDesk'
import AdminAudience from './AdminAudience'
import AdminPrices from './AdminPrices'
import AdminHealth from './AdminHealth'
import AdminPromos from './AdminPromos'
import AdminRadar from './AdminRadar'
import AdminTransit from './AdminTransit'
import AdminCharts from './AdminCharts'
import AdminCommunity from './AdminCommunity'
import AdminAutomation from './AdminAutomation'
import LandingMockups from './components/LandingMockups'
import ErrorBoundary from './components/ui/ErrorBoundary'
import ConfirmModal from './components/ui/ConfirmModal'
import {audit} from './audit'
import {APP_TONES,ADHAN_STYLES,PRAYER_VOICES,previewAdhanSound,previewRafeeqChime} from './utils/notificationPrefs'
import {APP_THEMES,AVATARS,AVATAR_FRAMES,BADGE_DEFS} from './utils/communityProfile'
import AvatarSvg from './components/AvatarSvg'
import {LayoutDashboard,Landmark,BadgeDollarSign,Radio,LifeBuoy,Users,Bell,Activity,Shield,Train,Ticket,Settings,PanelRightClose,PanelRightOpen,GraduationCap,Baby,Globe,Volume2} from 'lucide-react'

export const PERMS={
  services:'تعديل الخدمات والأسعار',
  catalog:'المدارس والمواصلات',
  tickets:'التذاكر وخدمة العملاء',
  outbound:'الرسائل والإشعارات',
  analytics:'الاطلاع على الإحصائيات',
  settings:'إعدادات التطبيق'
}
const ROLE_PRESETS={
  support:{tickets:true,outbound:true,analytics:true},
  community_mod:{tickets:true,analytics:true},
  editor:{services:true,catalog:true,analytics:true},
  full:{services:true,catalog:true,tickets:true,outbound:true,analytics:true,settings:true}
}
export {can,useAuthRole} from './adminAuth'
import {can,useAuthRole} from './adminAuth'

const col=n=>collection(db,n)
const cnt=async q=>{try{return (await getCountFromServer(q)).data().count}catch{return 0}}
const inp='w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const btn='rounded-xl px-4 py-2 text-sm font-semibold'
const card='rf-admin-card rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const empty={name:'',online:'',docs:'',steps:'',fees:'',link:'',note:'',source:''}
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
const today=()=>new Date().toISOString().slice(0,10)
const exportCsv=(filename,headers,rows)=>{
  const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`
  const csv='\uFEFF'+[headers.map(esc).join(','),...rows.map(r=>r.map(esc).join(','))].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename;a.click()
}

export default function Admin(){
  const s=useAuthRole(),{user,role,loading}=s
  const [tab,setTab]=useState('home'),[msg,setMsg]=useState('')
  const [d,setD]=useState({services:[],tickets:[],msgs:[],staff:[],users:[],events:[],redemptions:[],st:{},apk:'',notice:'',onlineCount:0,tokensCount:0})
  const [f,setF]=useState(empty),[eid,setEid]=useState(null)
  const [a,setA]=useState({email:'',role:'admin',perms:{}}),[apk,setApk]=useState(''),[notice,setNotice]=useState(''),[playUrl,setPlayUrl]=useState(''),[fbUrl,setFbUrl]=useState(''),[igUrl,setIgUrl]=useState(''),[ttUrl,setTtUrl]=useState(''),[ytUrl,setYtUrl]=useState(''),[adsOn,setAdsOn]=useState(false),[adminDark,setAdminDark]=useState(false),[latestBuild,setLatestBuild]=useState(''),[bundleUrl,setBundleUrl]=useState('')
  const [labelsCfg,setLabelsCfg]=useState({}),[fbOn,setFbOn]=useState(true),[fbDays,setFbDays]=useState('3')
  const [tariffsUpdatedAt,setTariffsUpdatedAt]=useState('نوفمبر 2026')
  const [peakLive,setPeakLive]=useState(()=>{try{return Number(localStorage.getItem('rfq_peak_live')||0)}catch{return 0}})
  const [lang,setLang]=useState(()=>{try{return localStorage.getItem('rfq_admin_lang')||'ar'}catch{return 'ar'}})
  const [radioOverride,setRadioOverride]=useState('')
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
  const [ptsCfg,setPtsCfg]=useState({post:1,comment:1,like:5,bestAnswer:20,dailyActionCap:10,dailyLikeCap:25})
  const [playOn,setPlayOn]=useState(false)
  const [uiScale,setUiScale]=useState('normal')
  const [badgeSize,setBadgeSize]=useState('tiny')
  const [aiStats,setAiStats]=useState({total:0,ok:0,fallback:0,avgMs:0})
  const [landingCta,setLandingCta]=useState('')
  const [landingBadge,setLandingBadge]=useState('')
  const [landingNotice,setLandingNotice]=useState('')
  const [landingShowMockups,setLandingShowMockups]=useState(true)
  const [landingShowPlans,setLandingShowPlans]=useState(true)
  const [landingShowFaq,setLandingShowFaq]=useState(true)
  const [landingShowSupport,setLandingShowSupport]=useState(true)
  const [proPriceMonthly,setProPriceMonthly]=useState('49')
  const [proPriceYearly,setProPriceYearly]=useState('399')
  const [defaultPrayerStyle,setDefaultPrayerStyle]=useState('voice')
  const [defaultAppTone,setDefaultAppTone]=useState('tone1')
  const [prayerAudioOverrides,setPrayerAudioOverrides]=useState({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:''})
  const [disabledTones,setDisabledTones]=useState([])
  const [shareMsg,setShareMsg]=useState('')
  const [shareUrl,setShareUrl]=useState('')
  const [famJson,setFamJson]=useState('')
  const [famGuides,setFamGuides]=useState([])
  const [auditLogs,setAuditLogs]=useState([])
  const [proThemes,setProThemes]=useState(APP_THEMES.filter(t=>t.proOnly).map(t=>t.id))
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false)
  const [mobileNavOpen,setMobileNavOpen]=useState(false)
  const [schoolImportText,setSchoolImportText]=useState('')
  const [patchJson,setPatchJson]=useState('')
  const [uniJson,setUniJson]=useState('')
  const [uniPreview,setUniPreview]=useState(null)
  const [aiDiag,setAiDiag]=useState('')
  const [dbQ,setDbQ]=useState('')
  const [user360,setUser360]=useState(null)
  const [u360Edit,setU360Edit]=useState(null)
  const [u360Posts,setU360Posts]=useState([])
  const [u360Days,setU360Days]=useState(30)
  const [u360MsgTitle,setU360MsgTitle]=useState('')
  const [u360MsgBody,setU360MsgBody]=useState('')
  const [schoolsList,setSchoolsList]=useState([])
  const [openSet,setOpenSet]=useState({dashTools:false,remote:true,schools:false,patcher:false})
  const [confirmDlg,setConfirmDlg]=useState(null)
  const [cmdOpen,setCmdOpen]=useState(false)
  const [cmdQuery,setCmdQuery]=useState('')
  const [livePreviewOpen,setLivePreviewOpen]=useState(false)
  const [customFaqs,setCustomFaqs]=useState([])
  const [newFaqQ,setNewFaqQ]=useState('')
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
    tariffsUpdatedAt:tariffsUpdatedAt.trim()||'نوفمبر 2026',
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
    playStoreEnabled:playOn,
    uiScale,
    badgeSize,
    landingCta:landingCta.trim(),
    landingBadge:landingBadge.trim(),
    landingNotice:landingNotice.trim(),
    landingShowMockups,
    landingShowPlans,
    landingShowFaq,
    landingShowSupport,
    proPriceMonthly:Math.max(1,Number(proPriceMonthly)||49),
    proPriceYearly:Math.max(1,Number(proPriceYearly)||399),
    defaultPrayerStyle,
    defaultAppTone,
    prayerAudioOverrides,
    disabledTones,
    shareMessage:shareMsg.trim(),
    shareUrl:shareUrl.trim(),
    peakLive,
    labels:labelsCfg,
    feedbackEnabled:fbOn,
    feedbackIntervalDays:Math.max(1,Number(fbDays)||3),
    customFaqs
  })

  const saveAllSettings=(sectionLabel='الإعدادات')=>run(async()=>{
    await setDoc(doc(db,'settings','app'),buildSettingsPayload(),{merge:true})
    await audit('save_settings',sectionLabel)
  })

  const loadStatic=async()=>{
    try{
      const st={
        events:await cnt(col('events')),
        installs:await cnt(query(col('events'),where('p','==','install'))),
        usersTotal:await cnt(col('users'))
      }
      const ap=await getDoc(doc(db,'settings','app'))
      const apkUrl=ap.exists()?ap.data().apkUrl||'':'',appNotice=ap.exists()?ap.data().notice||'':''
      const apd=ap.exists()?ap.data():{}
      setApk(apkUrl);setNotice(appNotice);setPlayUrl(apd.playStoreUrl||'');setFbUrl(apd.fbUrl||'');setIgUrl(apd.igUrl||'');setTtUrl(apd.ttUrl||'');setYtUrl(apd.ytUrl||'');setAdsOn(!!apd.adsEnabled);setLatestBuild(String(apd.latestBuild||''));setBundleUrl(apd.bundleUrl||'');setTariffsUpdatedAt(apd.tariffsUpdatedAt||'نوفمبر 2026');setRadioOverride(apd.radioStreamOverride||'');setLandingTitle(apd.landingTitle||'');setLandingSubtitle(apd.landingSubtitle||'');setWelcomeTitle(apd.welcomeTitle||'');setDisabledTabs(Array.isArray(apd.disabledTabs)?apd.disabledTabs:[]);setProThemes(Array.isArray(apd.proThemes)?apd.proThemes:APP_THEMES.filter(t=>t.proOnly).map(t=>t.id));setMetroLine4On(!!apd.metroLine4Enabled);setMinUnameLen(String(apd.minUsernameLen||5));setVaultDays(Array.isArray(apd.vaultAlertDays)?apd.vaultAlertDays.join(','):'30,15,1,0');setCustomAvatars(Array.isArray(apd.customAvatars)?apd.customAvatars:[]);setCustomFaqs(Array.isArray(apd.customFaqs)?apd.customFaqs:[]);setAiOn(apd.aiEnabled!==false);setAiFreeLim(String(apd.aiDailyFreeLimit||5));setAiProLim(String(apd.aiDailyProLimit||25));setPtsCfg(apd.communityPointsRules||{post:1,comment:1,like:5,bestAnswer:20,dailyActionCap:10,dailyLikeCap:25});setPlayOn(!!apd.playStoreEnabled);setUiScale(apd.uiScale||'normal');setBadgeSize(apd.badgeSize||'tiny');setLandingCta(apd.landingCta||'');setLandingBadge(apd.landingBadge||'');setLandingNotice(apd.landingNotice||'');setLandingShowMockups(apd.landingShowMockups!==false);setLandingShowPlans(apd.landingShowPlans!==false);setLandingShowFaq(apd.landingShowFaq!==false);setLandingShowSupport(apd.landingShowSupport!==false);setProPriceMonthly(String(apd.proPriceMonthly||49));setProPriceYearly(String(apd.proPriceYearly||399));setDefaultPrayerStyle(apd.defaultPrayerStyle||'voice');setDefaultAppTone(apd.defaultAppTone||'tone1');setPrayerAudioOverrides({Fajr:'',Dhuhr:'',Asr:'',Maghrib:'',Isha:'',...(apd.prayerAudioOverrides||{})});setDisabledTones(Array.isArray(apd.disabledTones)?apd.disabledTones:[]);setShareMsg(apd.shareMessage||'');setShareUrl(apd.shareUrl||'https://rafeeq-eg.vercel.app/')
      if(Number(apd.peakLive||0)>peakLive)setPeakLive(Number(apd.peakLive));setLabelsCfg(apd.labels||{});setFbOn(apd.feedbackEnabled!==false);setFbDays(String(apd.feedbackIntervalDays||3))
      let staff=[]
      if(role==='owner'||role==='superadmin')staff=(await getDocs(col('admins'))).docs.map(x=>({...x.data(),email:x.id}))
      let tokensCount=0
      let users=[],events=[],redemptions=[],payReqs=[],cProfs=[]
      try{users=(await getDocs(query(col('users'),limit(500)))).docs.map(x=>x.data())}catch{}
      try{events=(await getDocs(query(col('events'),orderBy('ts','desc'),limit(200)))).docs.map(x=>x.data())}catch{}
      try{redemptions=(await getDocs(query(col('promoRedemptions'),limit(100)))).docs.map(x=>x.data())}catch{}
      try{payReqs=(await getDocs(query(col('paymentRequests'),orderBy('createdAt','desc'),limit(200)))).docs.map(x=>({id:x.id,...x.data()}))}catch{}
      try{cProfs=(await getDocs(query(col('communityProfiles'),limit(200)))).docs.map(x=>({uid:x.id,...x.data()}))}catch{}
      try{setFamGuides((await getDocs(query(col('familyGuides'),limit(100)))).docs.map(x=>({id:x.id,...x.data()})))}catch{}
      try{setAuditLogs((await getDocs(query(col('auditLog'),orderBy('ts','desc'),limit(50)))).docs.map(x=>({id:x.id,...x.data()})))}catch{}
      try{const al=(await getDocs(query(col('aiUsageLogs'),orderBy('ts','desc'),limit(100)))).docs.map(x=>x.data());const okC=al.filter(x=>x.ok&&!x.fallbackUsed).length;const fbC=al.filter(x=>x.fallbackUsed).length;const avg=al.length?Math.round(al.reduce((s,x)=>s+(Number(x.latencyMs)||0),0)/al.length):0;setAiStats({total:al.length,ok:okC,fallback:fbC,avgMs:avg})}catch{}
      if(can(s,'outbound'))tokensCount=await cnt(col('fcmTokens'))
      setD(prev=>({...prev,st,staff,users,events,redemptions,payReqs,cProfs,apk:apkUrl,notice:appNotice,tokensCount}))
    }catch(e){setMsg('تعذر التحميل: '+e.message)}
  }

  useEffect(()=>{
    if(!role)return
    loadStatic()
    const unsubs=[]
    unsubs.push(onSnapshot(col('services'),snap=>setD(p=>({...p,services:snap.docs.map(x=>({...x.data(),id:x.id}))})),()=>{}))
    if(can(s,'tickets')){
      unsubs.push(onSnapshot(query(col('tickets'),orderBy('ts','desc'),limit(150)),snap=>setD(p=>({...p,tickets:snap.docs.map(x=>({...x.data(),id:x.id}))})),()=>{}))
    }
    if(can(s,'outbound')){
      unsubs.push(onSnapshot(query(col('messages'),orderBy('ts','desc'),limit(60)),snap=>setD(p=>({...p,msgs:snap.docs.map(x=>({...x.data(),id:x.id}))})),()=>{}))
    }
    unsubs.push(onSnapshot(col('presence'),snap=>{
      const cutoff=Date.now()-180000
      const active=snap.docs.filter(x=>{const ts=x.data().ts?.toMillis?.();return ts&&ts>cutoff}).length
      setD(p=>({...p,onlineCount:active}))
      setPeakLive(prev=>{
        const next=Math.max(prev,active)
        if(next>prev){try{localStorage.setItem('rfq_peak_live',String(next))}catch{}}
        return next
      })
    },()=>{}))
    return()=>unsubs.forEach(u=>u())
  },[role])

  const run=async fn=>{setMsg('');try{await fn();setMsg('تم الحفظ بنجاح')}catch(e){setMsg('فشل: '+e.message)}}
  useEffect(()=>{document.documentElement.classList.toggle('dark',adminDark);try{localStorage.setItem('rfq_admin_dark',adminDark?'1':'0')}catch{}},[adminDark])
  useEffect(()=>{
    const onKey=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setCmdOpen(v=>!v)}}
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[])
  const shell=c=><div className={(adminDark?'dark ':'')+'rf-admin-shell min-h-screen bg-cream p-4 text-navy dark:bg-night dark:text-line'} dir={lang==='ar'?'rtl':'ltr'}><div className="mx-auto max-w-6xl">{c}</div></div>
  const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setMsg(e.message))
  if(loading)return shell(<p>جاري التحميل...</p>)
  if(!user||!user.email)return shell(<div className="mt-24 text-center"><h1 className="mb-2 text-2xl font-bold">لوحة إدارة رفيق</h1><p className="mb-6 text-sm">للمصرّح لهم فقط</p>
    <button className={btn+' bg-navy text-white'} onClick={login}>تسجيل الدخول بحساب Google</button>{msg&&<p className="mt-3 text-sm text-red-600">{msg}</p>}</div>)
  if(!role)return shell(<div className="mt-24 text-center"><p className="mb-4">هذا الحساب ({user.email}) غير مصرّح له بالدخول.</p><button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>signOut(auth)}>تسجيل الخروج</button></div>)

  const top=role==='owner'||role==='superadmin'
  const openCount=d.tickets.filter(x=>x.status==='open').length
  const answeredCount=d.tickets.filter(x=>x.status==='answered').length
  const tabs=lang==='ar'
    ?[['home','نظرة عامة'],['services','الخدمات'],...(can(s,'services')?[['prices','أسعار الخدمات'],['radar','استخراج البيانات والرادار'],['automation','مركز الأتمتة والمراقبة']]:[]),...(can(s,'tickets')?[['tickets',`التذاكر والدعم (${openCount})`],['community','المجتمع والأعضاء']]:[]),...(can(s,'outbound')?[['msgs','العملاء والإشعارات']]:[]),...(top?[['health','التكاملات والتدقيق'],['staff','المشرفون']]:[]),...(can(s,'catalog')?[['transit','المواصلات المجتمعية'],['schools','دليل المدارس'],['family','الأسرة والخزنة']]:[]),...(can(s,'settings')?[['promos','البرومو والاشتراكات'],['website','الويب سايت'],['audio','الأذان والنغمات'],['set','الإعدادات العامة']]:[])]
    :[['home','Overview'],['services','Services'],...(can(s,'services')?[['prices','Service prices'],['radar','Web Extraction & Radar'],['automation','Automation Center']]:[]),...(can(s,'tickets')?[['tickets',`Support tickets (${openCount})`],['community','Community & Users']]:[]),...(can(s,'outbound')?[['msgs','Customers & notifications']]:[]),...(top?[['health','Integrations & audit'],['staff','Administrators']]:[]),...(can(s,'catalog')?[['transit','Community Transit'],['schools','Schools'],['family','Family & Vault']]:[]),...(can(s,'settings')?[['promos','Promos & Pro'],['website','Website'],['audio','Adhan & Tones'],['set','General Settings']]:[])]

  const TAB_ICONS={home:LayoutDashboard,services:Landmark,prices:BadgeDollarSign,radar:Radio,automation:Activity,tickets:LifeBuoy,community:Users,msgs:Bell,health:Activity,staff:Shield,transit:Train,schools:GraduationCap,family:Baby,promos:Ticket,website:Globe,audio:Volume2,set:Settings}
  const groups=[
    [lang==='ar'?'نظرة عامة':'Overview',['home']],
    [lang==='ar'?'المستخدمون والمجتمع':'Users & Community',['tickets','community']],
    [lang==='ar'?'التشغيل والمحتوى والأتمتة':'Operations & Automation',['automation','radar','services','prices','transit','schools','family']],
    [lang==='ar'?'الاشتراكات والباقات':'Subscriptions & Promos',['promos']],
    [lang==='ar'?'النظام والتخصيص':'System & Customization',['website','audio','msgs','health','staff','set']]
  ]

  const fld=(k,p,rows)=>rows?<textarea className={inp} rows={rows} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>:<input className={inp} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>
  const saveSvc=()=>run(async()=>{if(!f.name.trim())throw new Error('اكتب اسم الخدمة')
    await setDoc(doc(db,'services',eid||'s'+Date.now()),{name:f.name,online:f.online,docs:lines(f.docs),steps:lines(f.steps),
      fees:lines(f.fees).map(l=>{const [x,...y]=l.split(':');return{label:x.trim(),price:y.join(':').trim()}}),link:f.link,note:f.note,source:f.source,verifiedAt:today()})
    setF(empty);setEid(null)})
  const editSvc=x=>{setEid(x.id);setF({name:x.name||'',online:x.online||'',docs:(x.docs||[]).join('\n'),steps:(x.steps||[]).join('\n'),fees:(x.fees||[]).map(z=>z.label+':'+z.price).join('\n'),link:x.link||'',note:x.note||'',source:x.source||''});scrollTo(0,0)}

  const applyJsonPatch=()=>run(async()=>{
    const parsed=JSON.parse(patchJson.trim())
    const colName=parsed.collection||'services'
    const items=Array.isArray(parsed)?parsed:(parsed.items||[parsed])
    let n=0
    for(const it of items.slice(0,200)){
      const docId=it.id||`p_${Date.now()}_${n}`
      await setDoc(doc(db,colName,docId),{...it,id:docId,updatedAt:today()},{merge:true})
      n++
    }
    setPatchJson('')
    setMsg(`تم تطبيق ${n} تحديث في ${colName} لحظياً على التطبيق والويبسايت!`)
  })

  const resetTestAnalytics=async()=>{
    setConfirmDlg({title:'تصفير الإحصائيات التجريبية',message:'هل أنت متأكد من تصفير الأحداث وتثبيت PWA وذروة المتصلين؟ لن يتم حذف المستخدمين.',onConfirm:()=>run(async()=>{
      const evSnap=await getDocs(query(col('events'),limit(300)))
      for(const docSnap of evSnap.docs)await deleteDoc(docSnap.ref)
      await setDoc(doc(db,'settings','app'),{peakLive:0,analyticsResetAt:new Date().toISOString()},{merge:true})
      setPeakLive(0)
      try{localStorage.removeItem('rfq_peak_live')}catch{}
      await loadStatic()
    })})
  }
  const exportFullDashboardJson=()=>{
    const payload={exportedAt:new Date().toISOString(),stats:d.st,users:d.users,communityProfiles:d.cProfs||[],paymentRequests:d.payReqs||[],redemptions:d.redemptions,services:d.services,tickets:d.tickets}
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rafeeq-dashboard-${today()}.json`;a.click()
  }
  const proUsersCount=(d.cProfs||[]).filter(x=>x.isPro).length
  const approvedPays=(d.payReqs||[]).filter(x=>x.status==='activated'||x.status==='code_sent')
  const pendingPays=(d.payReqs||[]).filter(x=>x.status==='pending').length
  const totalEgp=approvedPays.filter(x=>x.currency==='EGP').reduce((s,x)=>s+(Number(x.amount)||0),0)
  const totalUsd=approvedPays.filter(x=>x.currency==='USD').reduce((s,x)=>s+(Number(x.amount)||0),0)
  const openUser360=(uid)=>{if(!uid)return;const u=(d.users||[]).find(x=>x.uid===uid)||{uid};const cp=(d.cProfs||[]).find(c=>c.uid===uid);setUser360({u,cp});setU360Edit({displayName:cp?.displayName||u.name||'',username:cp?.username||'',customTag:cp?.customTag||'',avatarId:cp?.avatarId||'av_1',frameId:cp?.frameId||'default',points:cp?.points??0,badges:(cp?.manualBadges||[]).join(', ')});getDocs(query(collection(db,'communityPosts'),where('uid','==',uid),limit(10))).then(s=>setU360Posts(s.docs.map(x=>({...x.data(),id:x.id})))).catch(()=>setU360Posts([]))}
  const dbNeedle=dbQ.trim().toLowerCase()
  const mergedUsersMap={}
  ;(d.users||[]).forEach(u=>{if(u?.uid)mergedUsersMap[u.uid]=u})
  ;(d.cProfs||[]).forEach(cp=>{if(cp?.uid&&!mergedUsersMap[cp.uid])mergedUsersMap[cp.uid]={uid:cp.uid,name:cp.displayName||'',email:cp.email||''}})
  const dbMatches=dbNeedle?Object.values(mergedUsersMap).filter(u=>{
    const cp=(d.cProfs||[]).find(c=>c.uid===u.uid)
    return [u.name,u.email,u.uid,u.device,cp?.username,cp?.displayName].some(v=>String(v||'').toLowerCase().includes(dbNeedle))
  }).slice(0,15):[]

  return shell(<div>
    <div className="rf-admin-header mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3"><img src="/icon.svg" alt="Rafeeq" className="h-11 w-11 rounded-xl"/><div><h1 className="text-xl font-bold">{lang==='ar'?'لوحة إدارة رفيق':'Rafeeq Admin Console'}</h1><p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{user.email} · {role} · v{APP_VERSION} (Build {APP_BUILD})</p></div></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn+' bg-nile text-white dark:bg-brand'} onClick={()=>setCmdOpen(true)}>⌘ بحث وأوامر سريعة (Ctrl+K)</button>
        <button type="button" className={btn+' bg-mint-wash text-brand dark:bg-night-2 dark:text-mint'} onClick={()=>setLivePreviewOpen(v=>!v)}>📱 {livePreviewOpen?'إغلاق المعاينة':'معاينة الموبايل الحية'}</button>
        <button className={btn+' bg-white shadow-sm dark:bg-night-2 dark:text-line'} onClick={()=>setAdminDark(v=>!v)}>{lang==='en'?(adminDark?'Light':'Dark'):(adminDark?'نهاري':'ليلي')}</button>
        <button className={btn+' bg-white shadow-sm dark:bg-night-2 dark:text-line'} onClick={()=>setLang(l=>{const n=l==='ar'?'en':'ar';try{localStorage.setItem('rfq_admin_lang',n)}catch{};return n})}>{lang==='ar'?'EN':'عربي'}</button>
        <button className={btn+' bg-white shadow-sm dark:bg-night-2 dark:text-line'} onClick={loadStatic}>{lang==='ar'?'تحديث الإحصائيات':'Refresh'}</button>
        <button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>signOut(auth)}>{lang==='ar'?'خروج':'Sign out'}</button>
      </div>
    </div>

    <div className="mb-3 flex items-center justify-between gap-2 md:hidden">
      <button type="button" onClick={()=>setMobileNavOpen(v=>!v)} className={btn+' bg-white shadow-sm dark:bg-night-2 dark:text-line'}>
        {mobileNavOpen?(lang==='ar'?'إغلاق القائمة ✕':'Close Menu ✕'):(lang==='ar'?'قائمة الأقسام ☰':'Sections ☰')}
      </button>
      <span className="text-xs font-extrabold text-brand">{(tabs.find(([k])=>k===tab)||[])[1]||tab}</span>
    </div>

    <div className={'grid grid-cols-1 gap-4 md:items-start '+(sidebarCollapsed?'md:grid-cols-[68px_1fr]':'md:grid-cols-[245px_1fr]')}>
      <aside className={(mobileNavOpen?'block ':'hidden md:block ')+'rf-admin-sidebar rounded-2xl border border-softgray bg-white p-2.5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-2.5 md:sticky md:top-4'}>
        <div className="hidden md:flex items-center justify-between px-1">
          {!sidebarCollapsed&&<span className="text-[11px] font-extrabold text-nile dark:text-mint">{lang==='ar'?'وحدة التحكم':'Operations'}</span>}
          <button type="button" onClick={()=>setSidebarCollapsed(c=>!c)} title={sidebarCollapsed?'توسيع القائمة':'طي القائمة'} className="rounded-lg bg-paper p-1.5 text-nile dark:bg-night dark:text-mint">{sidebarCollapsed?<PanelRightOpen size={15}/>:<PanelRightClose size={15}/>}</button>
        </div>
        {groups.map(([grp,keys])=>{
          const items=tabs.filter(([k])=>keys.includes(k))
          if(!items.length)return null
          return <div key={grp} className="rf-admin-nav-group rounded-xl bg-paper p-2 dark:bg-night">
            {!sidebarCollapsed&&<p className="rf-admin-nav-label mb-1.5 px-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">{grp}</p>}
            <div className="flex flex-wrap gap-1 md:flex-col">{items.map(([k,l])=>{const Icon=TAB_ICONS[k]||LayoutDashboard;return <button key={k} title={l} onClick={()=>{setTab(k);setMobileNavOpen(false)}} aria-current={tab===k?'page':undefined} className={'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-right text-xs font-bold transition '+(sidebarCollapsed?'justify-center ':'')+(tab===k?'bg-nile text-white dark:bg-brand':'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-night-2')}><Icon size={15} className="shrink-0"/>{!sidebarCollapsed&&<span className="truncate">{l}</span>}</button>})}</div>
          </div>
        })}
      </aside>

      <main className="rf-admin-main min-w-0 space-y-4">
        {(openCount>0||pendingPays>0)&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brass/50 bg-brass/15 px-4 py-2.5 text-xs font-bold text-nile dark:text-brass">
          <span>تنبيهات تحتاج مراجعتك الآن: {openCount>0?`تذاكر مفتوحة (${openCount}) `:''}{pendingPays>0?`· طلبات دفع معلّقة (${pendingPays})`:''}</span>
          <div className="flex gap-1.5">
            {openCount>0&&<button type="button" onClick={()=>setTab('tickets')} className="rounded-xl bg-nile px-2.5 py-1 text-[11px] text-white">فتح التذاكر</button>}
            {pendingPays>0&&<button type="button" onClick={()=>setTab('promos')} className="rounded-xl bg-brand px-2.5 py-1 text-[11px] text-white">مراجعة الدفع</button>}
          </div>
        </div>}
        {msg&&<p className="rounded-xl border border-softgray bg-white px-3 py-2 text-sm font-semibold shadow-sm dark:border-night-line dark:bg-night-2 dark:text-line">{msg}</p>}

        {user360&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4" onClick={()=>setUser360(null)}>
      <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto space-y-4 rounded-3xl bg-white p-5 text-right shadow-2xl dark:bg-night-2" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-softgray pb-2 dark:border-night-line">
          <div><h3 className="font-extrabold text-base">ملف المستخدم — {user360.cp?.displayName||user360.u.name||'زائر'}</h3><p className="text-xs text-slate-400" dir="ltr">{user360.u.email||'—'} · @{user360.cp?.username||'بدون يوزرنيم'} · كود الدعوة: {user360.cp?.referralCode||'—'} · مدعو من: {user360.cp?.referredBy||'مباشر'} · عدد دعواته: {(d.cProfs||[]).filter(x=>x.referredBy&&x.referredBy===user360.cp?.referralCode).length}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-brand">النقاط: {user360.cp?.points??0}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">المشاركات: {u360Posts.length}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">المدفوعات: {(d.payReqs||[]).filter(p=>p.uid===user360.u.uid).length}</span>
            <span className="rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-slate-200">التذاكر: {(d.tickets||[]).filter(t=>t.uid===user360.u.uid).length}</span>
          </div></div>
          <button onClick={()=>setUser360(null)} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-night">إغلاق</button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold text-brand">{user360.cp?.isPro?'PRO':'مجاني'}</p><p className="text-[10px] text-slate-500">الاشتراك</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold">{user360.cp?.points||0}</p><p className="text-[10px] text-slate-500">نقاط المجتمع</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.appVersion?`v${user360.u.appVersion}`:'—'}</p><p className="text-[10px] text-slate-500">إصدار التطبيق</p></div>
          <div className="rounded-xl bg-cream p-2 dark:bg-night"><p className="font-extrabold" dir="ltr">{user360.u.lastIp||'—'}</p><p className="text-[10px] text-slate-500">{user360.u.platform||'web'} · IP</p></div>
        </div>
        {user360.u.device&&<p className="rounded-xl bg-cream px-2.5 py-1.5 text-[10px] text-slate-500 dark:bg-night" dir="ltr">{user360.u.device}</p>}
        {u360Edit&&<div className="space-y-2.5 rounded-2xl border border-softgray p-3 dark:border-night-line">
          <p className="text-xs font-extrabold text-brand-deep dark:text-brand-mint">تخصيص الحساب (اختيار مرئي مباشر)</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">الاسم الظاهر</label><input className={inp} value={u360Edit.displayName} onChange={e=>setU360Edit({...u360Edit,displayName:e.target.value})} placeholder="الاسم الظاهر"/></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">اسم المستخدم (@username)</label><input className={inp} dir="ltr" value={u360Edit.username} onChange={e=>setU360Edit({...u360Edit,username:e.target.value})} placeholder="username"/></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">لقب مخصص (Tag)</label><input className={inp} value={u360Edit.customTag} onChange={e=>setU360Edit({...u360Edit,customTag:e.target.value})} placeholder="مثال: مؤسس، خبير معتمد"/></div>
            <div><label className="mb-1 block text-[10px] font-bold text-slate-500">نقاط المجتمع</label><input type="number" min="0" className={inp} value={u360Edit.points??0} onChange={e=>setU360Edit({...u360Edit,points:Number(e.target.value)||0})}/></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-[10px] font-bold text-slate-500">إطار الصورة</label><select className={inp} value={u360Edit.frameId||'default'} onChange={e=>setU360Edit({...u360Edit,frameId:e.target.value})}>{AVATAR_FRAMES.map(fr=><option key={fr.id} value={fr.id}>{fr.label}</option>)}</select></div>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-500">اختر الأفاتار (يشمل PRO و VIP):</label>
            <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl bg-paper p-2 dark:bg-night">
              <div className="col-span-full flex flex-wrap items-center gap-2 pb-1">
                <label className="cursor-pointer rounded-xl bg-brand/15 px-2.5 py-1 text-[10px] font-bold text-brand hover:bg-brand/25">
                  رفع صورة أفاتار مخصصة
                  <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=128;c.height=128;c.getContext('2d').drawImage(img,0,0,128,128);setU360Edit(p=>({...p,avatarId:c.toDataURL('image/jpeg',0.75)}))};img.src=r.result};r.readAsDataURL(f)}}/>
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
          <div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-[10px] font-bold text-slate-500">إدارة اشتراك Pro (حدد عدد الأيام):</label>
            <div className="flex flex-wrap items-center gap-1.5">
              {[7,30,90,365].map(dn=><button type="button" key={dn} onClick={()=>setU360Days(dn)} className={'rounded-lg px-2 py-1 text-[10px] font-bold '+(Number(u360Days)===dn?'bg-brand text-white':'bg-white dark:bg-night-2')}>{dn} يوم</button>)}
              <input type="number" min="1" max="365" value={u360Days} onChange={e=>setU360Days(Math.max(1,Math.min(365,Number(e.target.value)||1)))} className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold dark:border-night-line dark:bg-night-2"/>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/promo'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_extend',uid:user360.u.uid,addDays:Number(u360Days)||30})});const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر التفعيل');setUser360(x=>x?{...x,cp:{...(x.cp||{}),isPro:true}}:null);setMsg(`تم منح اشتراك Pro (${u360Days} يوم) للمستخدم ✓`);await loadStatic()})} className={btn+' bg-brand-deep text-brand-gold'}>منح Pro ({u360Days} يوم) ★</button>
              <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/promo'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_revoke_sub',uid:user360.u.uid})});const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر الإلغاء');setUser360(x=>x?{...x,cp:{...(x.cp||{}),isPro:false}}:null);setMsg('تم سحب اشتراك Pro من المستخدم ✓');await loadStatic()})} className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'}>سحب Pro</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_ban_mute',targetUid:user360.u.uid,muteHours:24})});setMsg('تم كتم المستخدم 24 ساعة في المجتمع')})} className={btn+' bg-amber-100 text-amber-900'}>كتم 24 ساعة</button>
            <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const nextBan=!user360.cp?.banned;await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_ban_mute',targetUid:user360.u.uid,banned:nextBan})});setUser360(x=>x?{...x,cp:{...(x.cp||{}),banned:nextBan}}:null);setMsg(nextBan?'تم حظر المستخدم من المجتمع':'تم فك حظر المستخدم')})} className={btn+' bg-rose-100 text-rose-800'}>{user360.cp?.banned?'فك الحظر':'حظر من المجتمع'}</button>
            <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const nextVer=!user360.cp?.isVerified;const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_verify',targetUid:user360.u.uid,verified:nextVer})});if(!r.ok)throw new Error('تعذر تحديث التوثيق');setUser360(x=>x?{...x,cp:{...(x.cp||{}),isVerified:nextVer}}:null);setMsg(nextVer?'تم توثيق الحساب بالشارة الزرقاء ✓':'تم إلغاء توثيق الحساب')})} className={btn+' col-span-2 '+(user360.cp?.isVerified?'bg-sky-600 text-white':'bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300')}>{user360.cp?.isVerified?'موثّق بالشارة الزرقاء ✓ (اضغط لإلغاء التوثيق)':'توثيق الحساب بالشارة الزرقاء ✓'}</button>
          </div>
          <div className="space-y-1.5 rounded-xl bg-paper p-2.5 dark:bg-night">
            <label className="block text-[10px] font-bold text-slate-500">إرسال رسالة / إشعار مباشر لهذا المستخدم:</label>
            <input className={inp} value={u360MsgTitle} onChange={e=>setU360MsgTitle(e.target.value)} placeholder="عنوان الرسالة (مثال: تفعيل حسابك)"/>
            <div className="flex gap-1.5">
              <input className={inp} value={u360MsgBody} onChange={e=>setU360MsgBody(e.target.value)} placeholder="نص الرسالة..."/>
              <button type="button" onClick={()=>run(async()=>{if(!u360MsgBody.trim())return;await addDoc(col('messages'),{title:u360MsgTitle.trim()||'رسالة من إدارة رفيق',body:u360MsgBody.trim(),kind:'inbox',to:'group',toUids:[user360.u.uid],from:user.email,ts:serverTimestamp()});const tok=await auth.currentUser.getIdToken();await fetch(apiUrl('/api/notify'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({uids:[user360.u.uid],title:u360MsgTitle.trim()||'رفيق',body:u360MsgBody.trim()})}).catch(()=>{});setU360MsgTitle('');setU360MsgBody('');setMsg('تم إرسال الرسالة والتنبيه للمستخدم ✓')})} className={btn+' shrink-0 bg-brand text-white'}>إرسال</button>
            </div>
          </div>
          <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const manualBadges=u360Edit.badges.split(',').map(s=>s.trim()).filter(Boolean);const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_update_user',targetUid:user360.u.uid,displayName:u360Edit.displayName,username:u360Edit.username,customTag:u360Edit.customTag||null,avatarId:u360Edit.avatarId,frameId:u360Edit.frameId||'default',points:Number(u360Edit.points)||0,pointsReason:'تعديل إداري من لوحة التحكم ملف المستخدم',manualBadges})});const j=await r.json();if(!r.ok)throw new Error(j.error||'فشل التحديث');setUser360(x=>x?{...x,cp:j.profile}:null);setMsg('تم تحديث بيانات المستخدم بنجاح ✓');await loadStatic()})} className={btn+' w-full bg-brand text-white'}>حفظ تعديلات المستخدم</button>
        </div>}
        {!!u360Posts.length&&<div><p className="text-xs font-bold mb-1">منشورات المستخدم ({u360Posts.length}):</p>
          {u360Posts.map(p=><div key={p.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-[11px] dark:bg-night">
            <span className="truncate flex-1">[{p.status||'active'}] {p.title||p.body?.slice(0,55)}</span>
            <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'delete_item',targetType:'post',postId:p.id})});setU360Posts(ps=>ps.filter(x=>x.id!==p.id));setMsg('تم حذف المنشور')})} className="text-rose-600 font-bold shrink-0">حذف</button>
          </div>)}
        </div>}
        <div><p className="text-xs font-bold mb-1">طلبات الدفع ({(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).length}):</p>
          {(d.payReqs||[]).filter(r=>r.uid===user360.u.uid).map(r=><div key={r.id} className="flex items-center justify-between gap-2 rounded bg-cream p-1.5 mb-1 text-[11px] dark:bg-night"><div className="min-w-0"><p className="font-bold">{r.planLabel||r.plan} · {r.amount} {r.currency} · <span className={r.status==='approved'?'text-emerald-600':r.status==='rejected'?'text-rose-600':'text-amber-600'}>{r.status||'pending'}</span></p>{(r.payerAccount||r.txRef)&&<p className="text-[10px] text-slate-500 truncate">{r.payerAccount||''} {r.txRef?`· ${r.txRef}`:''}</p>}</div>{r.receiptData&&<a href={r.receiptData} target="_blank" rel="noreferrer" className="shrink-0"><img src={r.receiptData} alt="إيصال" className="h-10 w-10 rounded-lg border object-cover"/></a>}</div>)}
        </div>
        <div><p className="text-xs font-bold mb-1">التذاكر ({(d.tickets||[]).filter(x=>x.uid===user360.u.uid).length}):</p>
          {(d.tickets||[]).filter(x=>x.uid===user360.u.uid).slice(0,5).map(x=><p key={x.id} className="text-[11px] rounded bg-cream p-1.5 mb-1 dark:bg-night">[{x.status}] {(x.text||'').slice(0,90)}</p>)}
        </div>
        <div className="pt-2 border-t border-softgray dark:border-night-line">
          <button type="button" onClick={()=>setConfirmDlg({title:'حذف بيانات المستخدم',message:`هل تريد حذف سجل ${user360.u.email||user360.u.uid} من الداشبورد؟`,danger:true,onConfirm:()=>run(async()=>{await deleteDoc(doc(db,'users',user360.u.uid)).catch(()=>{});await deleteDoc(doc(db,'communityProfiles',user360.u.uid)).catch(()=>{});await deleteDoc(doc(db,'fcmTokens',user360.u.uid)).catch(()=>{});setUser360(null);await loadStatic()})})} className="w-full rounded-xl bg-rose-50 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">حذف بيانات المستخدم</button>
        </div>
      </div>
    </div>}

        {cmdOpen&&<div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/70 p-4 pt-16 backdrop-blur-sm" onClick={()=>setCmdOpen(false)}>
          <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-4 shadow-2xl dark:border-night-line dark:bg-night-2 space-y-3" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line pb-2 dark:border-night-line">
              <span className="text-xs font-extrabold text-nile dark:text-mint">⚡ لوحة الأوامر والانتقال الفوري (Command Palette)</span>
              <button type="button" onClick={()=>setCmdOpen(false)} className="rounded-lg bg-paper px-2 py-0.5 text-xs font-bold dark:bg-night">ESC ✕</button>
            </div>
            <input autoFocus className={inp} value={cmdQuery} onChange={e=>setCmdQuery(e.target.value)} placeholder="اكتب اسم قسم، مصلحة حكومية، أو اسم مستخدم للقفز فوراً..."/>
            <div className="max-h-64 overflow-y-auto space-y-1 text-xs">
              {tabs.filter(([k,l])=>!cmdQuery.trim()||l.toLowerCase().includes(cmdQuery.toLowerCase())||k.includes(cmdQuery.toLowerCase())).map(([k,l])=>(
                <button key={k} type="button" onClick={()=>{setTab(k);setCmdOpen(false);setCmdQuery('')}} className="flex w-full items-center justify-between rounded-xl bg-paper px-3 py-2 text-right font-bold hover:bg-mint-wash dark:bg-night dark:hover:bg-night-line">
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
              <h3 className="text-sm font-extrabold text-nile dark:text-white">📱 محاكي الموبايل والويبسايت الحي (Live Mobile Preview)</h3>
              <p className="text-xs text-slate-500">عاين شكل شاشات التطبيق والهوية البصرية والنصوص الترحيبية مباشرة أثناء إدارتك للداشبورد</p>
            </div>
            <button type="button" onClick={()=>setLivePreviewOpen(false)} className="rounded-xl bg-paper px-3 py-1 text-xs font-bold dark:bg-night">إغلاق المعاينة</button>
          </div>
          <LandingMockups isEn={lang==='en'}/>
        </div>}

        <ConfirmModal open={!!confirmDlg} danger={confirmDlg?.danger} title={confirmDlg?.title} message={confirmDlg?.message} onCancel={()=>setConfirmDlg(null)} onConfirm={()=>{const fn=confirmDlg?.onConfirm;setConfirmDlg(null);fn?.()}}/>
        <ErrorBoundary resetKey={tab} lang={lang} onHome={()=>setTab('home')}>
          {tab==='home'&&<div className="space-y-4">
            <div className="space-y-2 rounded-2xl border border-softgray bg-white px-4 py-3 text-xs shadow-sm dark:border-night-line dark:bg-night-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                  <span className="text-nile dark:text-mint">ملخص التشغيل</span>
                  <span className="rounded-lg bg-paper px-2 py-0.5 font-bold text-slate-500 dark:bg-night">v{APP_VERSION} · Build {APP_BUILD}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={()=>setTab('automation')} className="rounded-xl bg-nile px-2.5 py-1 font-bold text-brass dark:bg-brand dark:text-white">🤖 مركز الأتمتة (7 مهام)</button>
                  <button type="button" onClick={()=>setTab('radar')} className="rounded-xl bg-brand px-2.5 py-1 font-bold text-white">⚡ استخراج البيانات والرادار</button>
                  <button type="button" onClick={()=>setTab('website')} className="rounded-xl bg-brand/10 px-2.5 py-1 font-bold text-brand dark:bg-night dark:text-mint">الويب سايت</button>
                  <button type="button" onClick={()=>setTab('audio')} className="rounded-xl bg-brand/10 px-2.5 py-1 font-bold text-brand dark:bg-night dark:text-mint">الأذان والنغمات</button>
                  <button type="button" onClick={()=>setTab('tickets')} className="rounded-xl bg-nile/10 px-2.5 py-1 font-bold text-nile dark:bg-night dark:text-mint">التذاكر</button>
                  <button type="button" onClick={exportFullDashboardJson} className="rounded-xl bg-paper px-2.5 py-1 font-bold text-nile dark:bg-night dark:text-slate-200">تصدير JSON</button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                <span className="rounded-lg bg-paper px-2 py-0.5 text-nile dark:bg-night dark:text-slate-200">{d.st.usersTotal||d.users.length||0} مستخدم</span>
                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{proUsersCount} Pro</span>
                <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{pendingPays} دفع معلّق</span>
                <span className="rounded-lg bg-emerald/15 px-2 py-0.5 text-brand dark:text-mint">{openCount} تذكرة مفتوحة</span>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-night dark:text-slate-300">{d.onlineCount??0} متصل</span>
              </div>
              <p className="text-[10px] leading-5 text-slate-500 dark:text-slate-400">اختصارات: مركز الأتمتة واستخراج البيانات · الموقع التسويقي · الأصوات · الدعم · تصدير تقرير كامل للمراجعة.</p>
            </div>
            <div className={card+' space-y-2'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold">بحث سريع في قاعدة البيانات (الاسم، الإيميل، @username، الـ UID، الجهاز)</p>
                <span className="text-[10px] text-slate-400">الدخول بجوجل فقط — لا توجد كلمات مرور</span>
              </div>
              <input className={inp} value={dbQ} onChange={e=>setDbQ(e.target.value)} placeholder="ابحث عن أي مستخدم في قاعدة البيانات..."/>
              {dbNeedle&&<div className="space-y-1.5 pt-1">
                {dbMatches.map(u=>{const cp=(d.cProfs||[]).find(c=>c.uid===u.uid);return <div key={u.uid} onClick={()=>openUser360(u.uid)} className="cursor-pointer flex flex-wrap items-center justify-between gap-2 rounded-xl border border-softgray bg-cream px-3 py-2 text-xs hover:border-brand dark:border-night-line dark:bg-night">
                  <div><span className="font-bold">{cp?.displayName||u.name||'زائر'}</span> {cp?.username&&<span dir="ltr" className="text-brand">@{cp.username}</span>} <span dir="ltr" className="text-slate-400">{u.email||'—'}</span></div>
                  <div className="flex items-center gap-2"><span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold dark:bg-night-2">{cp?.isPro?'PRO':'مجاني'}</span><button type="button" onClick={()=>openUser360(u.uid)} className="rounded bg-brand px-2 py-0.5 text-[10px] font-bold text-white">ملف المستخدم</button></div>
                </div>})}
                {!dbMatches.length&&<p className="text-xs text-slate-400">لا توجد نتائج مطابقة.</p>}
              </div>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 rf-num">
              <div className={card}><p className="text-2xl font-extrabold text-brand">{d.onlineCount??0}</p><p className="text-xs font-bold">متصلين الآن</p><p className="text-[10px] text-slate-500 dark:text-slate-400">ذروة: {peakLive}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-nile dark:text-mint">{d.st.usersTotal||d.users.length||0}</p><p className="text-xs font-bold">المسجلين</p><p className="text-[10px] text-slate-500 dark:text-slate-400">PWA: {d.st.installs||0} · Push: {d.tokensCount||0}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-nile dark:text-mint">{(d.events||[]).filter(e=>e.p==='landing_visit').length}</p><p className="text-xs font-bold">زيارات الموقع</p><p className="text-[10px] text-slate-500 dark:text-slate-400">إجمالي التفاعلات: {(d.events||[]).length}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-brand">{proUsersCount}</p><p className="text-xs font-bold">مشتركي Pro الفعليين</p><p className="text-[10px] text-slate-500 dark:text-slate-400">أكواد مفعّلة: {d.redemptions.length}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-brand">{totalEgp} ج</p><p className="text-xs font-bold">مبيعات إنستا باي</p><p className="text-[10px] text-slate-500 dark:text-slate-400">طلبات معلّقة: {pendingPays}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-brand" dir="ltr">${totalUsd}</p><p className="text-xs font-bold">مبيعات PayPal</p><p className="text-[10px] text-slate-500 dark:text-slate-400">عمليات مقبولة: {approvedPays.length}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-amber-600 dark:text-brass">{openCount}</p><p className="text-xs font-bold">تذاكر مفتوحة</p><p className="text-[10px] text-slate-500 dark:text-slate-400">خدمات: {d.services.length}</p></div>
              <div className={card}><p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{pendingPays}</p><p className="text-xs font-bold">طلبات دفع معلّقة</p><p className="text-[10px] text-slate-500 dark:text-slate-400">إجمالي الطلبات: {(d.payReqs||[]).length}</p></div>
            </div>

                        <div className="rounded-2xl border border-line bg-gradient-to-l from-nile to-brand p-4 text-white shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-brass">📊 قمع التحويل والنمو التنفيذي (Executive Conversion Funnel)</span>
                <span className="text-[11px] text-white/80">تحديث لحظي من قاعدة البيانات</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center text-xs">
                <div className="rounded-xl bg-white/10 p-2.5"><p className="text-lg font-extrabold text-white">{(d.events||[]).filter(e=>e.p==='landing_visit').length}</p><p className="text-[10px] text-white/80">1. زيارات الويبسايت</p></div>
                <div className="rounded-xl bg-white/10 p-2.5"><p className="text-lg font-extrabold text-mint">{d.st.usersTotal||d.users.length||0}</p><p className="text-[10px] text-white/80">2. الحسابات المسجلة</p></div>
                <div className="rounded-xl bg-white/10 p-2.5"><p className="text-lg font-extrabold text-white">{d.tokensCount||0}</p><p className="text-[10px] text-white/80">3. مفعّلو الإشعارات</p></div>
                <div className="rounded-xl bg-white/15 p-2.5 ring-1 ring-brass/50"><p className="text-lg font-extrabold text-brass">{proUsersCount}</p><p className="text-[10px] text-brass">4. مشتركو رفيق برو ★</p></div>
              </div>
            </div>

            <AdminCharts users={d.users} tickets={d.tickets} events={d.events} redemptions={d.redemptions} lang={lang}/>

            <div className={card}>
              <button type="button" onClick={()=>setOpenSet(o=>({...o,dashTools:!o.dashTools}))} className="flex w-full items-center justify-between text-sm font-extrabold text-nile dark:text-mint">
                <span>أدوات التصدير (JSON / CSV) وتصفير التجارب</span>
                <span className="text-xs text-brand">{openSet.dashTools?'إخفاء ▲':'فتح ▼'}</span>
              </button>
              {openSet.dashTools&&<div className="mt-3 flex flex-wrap gap-2">
              <button className={btn+' bg-brand text-white'} onClick={exportFullDashboardJson}>تصدير الداشبورد كاملة (JSON)</button>
              <button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-users-${today()}.csv`,['UID','الاسم','البريد','المنصة','PWA'],(d.users||[]).map(u=>[u.uid,u.name,u.email,u.platform,u.standalone?'yes':'no']))}>تصدير المستخدمين (CSV)</button>
              <button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-payments-${today()}.csv`,['ID','المستخدم','البريد','الباقة','الطريقة','المبلغ','العملة','الحالة'],(d.payReqs||[]).map(r=>[r.id,r.username,r.email,r.planLabel,r.method,r.amount,r.currency,r.status]))}>تصدير المدفوعات (CSV)</button>
              <button className={btn+' bg-slate-100 dark:bg-night dark:text-line'} onClick={()=>exportCsv(`rafeeq-tickets-${today()}.csv`,['ID','الاسم','البريد','القسم','الحالة','الرسالة','الرد','الجهاز'],d.tickets.map(x=>[x.id,x.name,x.email,x.serviceName,x.status,x.text,x.reply,x.device]))}>تصدير التذاكر (CSV)</button>
              <button className={btn+' bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'} onClick={resetTestAnalytics}>تصفير الإحصائيات التجريبية</button>
            </div>}</div>
          </div>}

          {tab==='services'&&<div className="space-y-3">
            {can(s,'services')&&<div className={card+' space-y-2'}><h2 className="font-bold">{eid?'تعديل خدمة':'إضافة خدمة'}</h2>
              {fld('name','اسم الخدمة')}{fld('online','هل تتم أونلاين؟')}{fld('docs','الأوراق (سطر لكل ورقة)',3)}{fld('steps','الخطوات (سطر لكل خطوة)',3)}{fld('fees','الرسوم (البند:السعر في كل سطر)',3)}{fld('link','الرابط الرسمي')}{fld('source','المصدر')}{fld('note','ملاحظة')}
              <div className="flex flex-wrap gap-2"><button className={btn+' bg-brand text-white'} onClick={saveSvc}>حفظ</button>
                {eid&&<button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>{setEid(null);setF(empty)}}>إلغاء التعديل</button>}
                <button className={btn+' bg-slate-200 dark:bg-night-line dark:text-line'} onClick={()=>run(async()=>{for(const x of BUILTIN)await setDoc(doc(db,'services',x.id),x)})}>رفع الخدمات الأساسية</button></div></div>}
            {d.services.map(x=><div key={x.id} className={card+' flex items-center justify-between'}><div><p className="font-semibold">{x.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">آخر مراجعة: {x.verifiedAt||'—'}</p></div>
              {can(s,'services')&&<div className="flex gap-3 text-sm"><button className="text-brand font-bold" onClick={()=>editSvc(x)}>تعديل</button><button className="text-red-500 font-bold" onClick={()=>setConfirmDlg({title:'حذف الخدمة',message:'هل تريد حذف هذه الخدمة؟',danger:true,onConfirm:()=>run(()=>deleteDoc(doc(db,'services',x.id)))})}>حذف</button></div>}</div>)}
            {!d.services.length&&<p className="text-sm">لا توجد خدمات بعد. اضغط "رفع الخدمات الأساسية".</p>}
          </div>}

          {tab==='radar'&&can(s,'services')&&<AdminRadar/>}
          {tab==='automation'&&(can(s,'services')||can(s,'settings'))&&<AdminAutomation setMsg={setMsg}/>}
          {tab==='transit'&&can(s,'catalog')&&<AdminTransit/>}
          {tab==='promos'&&can(s,'settings')&&<AdminPromos/>}
          {tab==='tickets'&&can(s,'tickets')&&<AdminDesk onOpenUser={uid=>{const u=d.users.find(x=>x.uid===uid)||{uid,email:'',name:''};openUser360(u.uid||uid)}}/>}
          {tab==='community'&&<AdminCommunity onInspectUser={openUser360}/>}
          {tab==='msgs'&&can(s,'outbound')&&<AdminAudience/>}
          {tab==='prices'&&can(s,'services')&&<AdminPrices/>}
          {tab==='health'&&top&&<div className="space-y-4">
            <AdminHealth/>
            <div className={card+' space-y-2'}>
              <h3 className="text-sm font-bold">📋 سجل العمليات الإدارية (Audit Logs — آخر {auditLogs.length} عملية)</h3>
              <div className="max-h-72 overflow-y-auto space-y-1.5 text-xs">
                {auditLogs.map(al=>(
                  <div key={al.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 dark:bg-night">
                    <div>
                      <span className="font-extrabold text-brand">{al.action}</span>
                      <span className="mx-1.5 text-slate-500">·</span>
                      <span>{al.detail}</span>
                    </div>
                    <span className="text-[10px] text-slate-400" dir="ltr">{al.actor||''}</span>
                  </div>
                ))}
                {!auditLogs.length&&<p className="text-slate-400">لا توجد عمليات مسجلة بعد.</p>}
              </div>
            </div>
          </div>}

          {tab==='staff'&&top&&<div className="space-y-3"><div className={card+' space-y-2'}><input className={inp} dir="ltr" placeholder="البريد الإلكتروني للمشرف" value={a.email} onChange={e=>setA({...a,email:e.target.value})}/>
            <select className={inp} value={a.role} onChange={e=>setA({...a,role:e.target.value})}>{role==='owner'&&<option value="superadmin">Super Admin</option>}<option value="admin">Admin</option><option value="community_mod">أدمن مجتمع (Community Admin)</option><option value="moderator">Moderator</option></select>
            {a.role!=='superadmin'&&<div className="space-y-2"><div className="flex flex-wrap gap-2"><span className="text-xs font-bold text-slate-500 dark:text-slate-400">قوالب جاهزة:</span>
              {[['support','دعم فني فقط'],['editor','محرر محتوى'],['full','صلاحيات كاملة']].map(([pk,pl])=><button key={pk} onClick={()=>setA({...a,perms:{...ROLE_PRESETS[pk]}})} className="rounded-xl bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 text-xs font-semibold">{pl}</button>)}</div>
              <div className="grid grid-cols-2 gap-1 text-sm">{Object.entries(PERMS).map(([k,l])=><label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!a.perms[k]} onChange={e=>setA({...a,perms:{...a.perms,[k]:e.target.checked}})}/>{l}</label>)}</div></div>}
            <button className={btn+' bg-brand text-white'} onClick={()=>a.email.includes('@')&&run(async()=>{await setDoc(doc(db,'admins',a.email.trim().toLowerCase()),{role:a.role,perms:a.role==='superadmin'?{}:a.perms});audit('إضافة أو تعديل مشرف',a.email+' · '+a.role);await loadStatic()})}>حفظ المشرف</button></div>
            {d.staff.map(x=><div key={x.email} className={card+' flex items-center justify-between'}><span dir="ltr" className="text-sm">{x.email} · {x.role}</span>
              <button className="text-sm text-red-500 font-bold" onClick={()=>run(async()=>{await deleteDoc(doc(db,'admins',x.email));audit('حذف مشرف',x.email);await loadStatic()})}>حذف</button></div>)}</div>}

          {tab==='schools'&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-sm">دليل المدارس — المزامنة والاستيراد والإدارة</h2>
                <button type="button" className="text-xs font-bold text-brand underline" onClick={()=>run(async()=>{const s=await getDocs(query(col('schoolsCatalog'),limit(100)));setSchoolsList(s.docs.map(x=>({id:x.id,...x.data()})))})}>عرض المدارس المضافة ({schoolsList.length})</button>
              </div>
              <button className={btn+' bg-brand-deep text-white dark:bg-brand'} onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/sync-schools'),{method:'POST',headers:{Authorization:'Bearer '+tok}});const j=await r.json();if(!r.ok)throw new Error(j.error||'فشلت المزامنة');setMsg(`تمت مزامنة ${j.count} مدرسة من EgyptSchools.info`)})}>مزامنة دليل المدارس الآن (EgyptSchools.info)</button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">لإضافة مدارس بملف JSON، استخدم «مستورد JSON الموحد الذكي» من تبويب الإعدادات ليتم فرزها واستيرادها تلقائياً.</p>
              {!!schoolsList.length&&<div className="max-h-72 space-y-1.5 overflow-y-auto pt-2 border-t border-softgray dark:border-night-line">
                {schoolsList.map(sc=><div key={sc.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                  <div><p className="font-bold">{sc.name}</p><p className="text-[10px] text-slate-500">{sc.gov||''} · {sc.area||''} · {sc.type||''} {sc.fees?`· ${sc.fees}`:''}</p></div>
                  <button type="button" onClick={()=>run(async()=>{await deleteDoc(doc(db,'schoolsCatalog',sc.id));setSchoolsList(l=>l.filter(x=>x.id!==sc.id))})} className="text-rose-600 font-bold">حذف</button>
                </div>)}
              </div>}
            </div>
          </div>}
          {tab==='website'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">🌐 التحكم الكامل في الويب سايت (Landing Page)</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={inp} value={landingTitle} onChange={e=>setLandingTitle(e.target.value)} placeholder="عنوان الموقع الرئيسي"/>
                <input className={inp} value={landingBadge} onChange={e=>setLandingBadge(e.target.value)} placeholder="شارة الهيدر"/>
                <input className={inp+' sm:col-span-2'} value={landingSubtitle} onChange={e=>setLandingSubtitle(e.target.value)} placeholder="الوصف الرئيسي في الموقع"/>
                <input className={inp+' sm:col-span-2'} value={landingNotice} onChange={e=>setLandingNotice(e.target.value)} placeholder="شريط إعلان أعلى الويب سايت"/>
                <input className={inp} value={landingCta} onChange={e=>setLandingCta(e.target.value)} placeholder="نص زرار الموقع (CTA)"/>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" className={inp} value={proPriceMonthly} onChange={e=>setProPriceMonthly(e.target.value)} placeholder="شهري ج.م"/>
                  <input type="number" className={inp} value={proPriceYearly} onChange={e=>setProPriceYearly(e.target.value)} placeholder="سنوي ج.م"/>
                </div>
                <input className={inp} dir="ltr" value={fbUrl} onChange={e=>setFbUrl(e.target.value)} placeholder="رابط فيسبوك"/>
                <input className={inp} dir="ltr" value={igUrl} onChange={e=>setIgUrl(e.target.value)} placeholder="رابط إنستجرام"/>
                <input className={inp} dir="ltr" value={ttUrl} onChange={e=>setTtUrl(e.target.value)} placeholder="رابط تيك توك"/>
                <input className={inp} dir="ltr" value={ytUrl} onChange={e=>setYtUrl(e.target.value)} placeholder="رابط يوتيوب"/>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={landingShowMockups} onChange={e=>setLandingShowMockups(e.target.checked)}/>معاينة الشاشات</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={landingShowPlans} onChange={e=>setLandingShowPlans(e.target.checked)}/>باقات مجاني/Pro</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={landingShowFaq} onChange={e=>setLandingShowFaq(e.target.checked)}/>الأسئلة الشائعة</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={landingShowSupport} onChange={e=>setLandingShowSupport(e.target.checked)}/>أزرار الدعم</label>
              </div>
              <div className="rounded-2xl border border-line bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">❓ إدارة الأسئلة الشائعة في الويب سايت (FAQ Manager — {customFaqs.length})</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input className={inp} value={newFaqQ} onChange={e=>setNewFaqQ(e.target.value)} placeholder="السؤال (مثال: هل التطبيق يعمل بدون إنترنت؟)"/>
                  <div className="flex gap-1.5">
                    <input className={inp} value={newFaqA} onChange={e=>setNewFaqA(e.target.value)} placeholder="الإجابة المختصرة..."/>
                    <button type="button" onClick={()=>{if(!newFaqQ.trim()||!newFaqA.trim())return;setCustomFaqs(prev=>[...prev,{id:'faq_'+Date.now(),q:newFaqQ.trim(),a:newFaqA.trim()}]);setNewFaqQ('');setNewFaqA('')}} className="shrink-0 rounded-xl bg-nile px-3 py-1.5 text-xs font-bold text-white dark:bg-brand">+ إضافة</button>
                  </div>
                </div>
                {!!customFaqs.length&&<div className="space-y-1 pt-1">
                  {customFaqs.map(fq=><div key={fq.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 text-xs dark:bg-night-2">
                    <div className="min-w-0"><p className="font-bold truncate">{fq.q}</p><p className="text-[11px] text-slate-500 truncate">{fq.a}</p></div>
                    <button type="button" onClick={()=>setCustomFaqs(prev=>prev.filter(x=>x.id!==fq.id))} className="text-rose-600 font-bold shrink-0">حذف</button>
                  </div>)}
                </div>}
              </div>

                            <div className="rounded-2xl border border-brand/30 bg-mint-wash/40 p-3 dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">🎁 رسالة ورابط دعوة الأصدقاء (Referral & Share Settings)</p>
                <p className="text-[11px] text-slate-500">تحكّم في نص الرسالة والرابط الذي يشاركه المستخدمون عند الضغط على «شارك التطبيق مع صحابك» (استخدم الرمز <code>{'{CODE}'}</code> ليتم استبداله بكود دعوة المستخدم تلقائياً):</p>
                <input className={inp} dir="ltr" value={shareUrl} onChange={e=>setShareUrl(e.target.value)} placeholder="https://rafeeq-eg.vercel.app/"/>
                <textarea rows={2} className={inp} value={shareMsg} onChange={e=>setShareMsg(e.target.value)} placeholder="أنا بستخدم تطبيق رفيق — نزّله من هنا واستخدم كود الدعوة بتاعي {CODE} عشان تاخد نقط هدية فوراً:"/>
              </div>

              <button className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('إعدادات الويب سايت')}>حفظ إعدادات الويب سايت</button>
            </div>

            <div className={card+' space-y-3'}>
              <h3 className="font-bold text-sm">🎨 مولّد بطاقات السوشيال ميديا التلقائي (Auto Social Media Card PNG 1080×1080)</h3>
              <p className="text-xs text-slate-500">صمّم وحمّل بوست سوشيال ميديا رسمي بهوية رفيق (أخضر نيلي + زمردي + ذهبي) جاهز للنشر على فيسبوك وإنستجرام بضغطة زر وبدون أي برامج تصميم.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={inp} value={socialPostTitle} onChange={e=>setSocialPostTitle(e.target.value)} placeholder="عنوان البوست الرئيسي"/>
                <input className={inp} value={socialPostTag} onChange={e=>setSocialPostTag(e.target.value)} placeholder="الشارة العلوية (Tag)"/>
                <textarea rows={2} className={inp+' sm:col-span-2'} value={socialPostBody} onChange={e=>setSocialPostBody(e.target.value)} placeholder="نص البوست التفصيلي..."/>
              </div>
              <button type="button" onClick={()=>{
                const cv=document.createElement('canvas');cv.width=1080;cv.height=1080
                const ctx=cv.getContext('2d')
                const grd=ctx.createLinearGradient(0,0,1080,1080)
                grd.addColorStop(0,'#123F46');grd.addColorStop(1,'#168B78')
                ctx.fillStyle=grd;ctx.fillRect(0,0,1080,1080)
                ctx.fillStyle='rgba(255,255,255,0.08)'
                ctx.beginPath();ctx.arc(920,160,260,0,Math.PI*2);ctx.fill()
                ctx.fillStyle='#F4B942';ctx.font='bold 34px Alexandria, sans-serif';ctx.textAlign='right'
                ctx.fillText(socialPostTag,980,160)
                ctx.fillStyle='#FFFFFF';ctx.font='800 62px Alexandria, sans-serif'
                ctx.fillText(socialPostTitle.slice(0,38),980,310)
                ctx.fillStyle='#E4F2EE';ctx.font='600 36px Alexandria, sans-serif'
                const words=socialPostBody.split(' ');let line='';let y=430
                for(const w of words){
                  const test=line+w+' '
                  if(ctx.measureText(test).width>880){ctx.fillText(line,980,y);line=w+' ';y+=64}else line=test
                }
                if(line)ctx.fillText(line,980,y)
                ctx.fillStyle='#F4B942';ctx.fillRect(100,900,880,90)
                ctx.fillStyle='#123F46';ctx.font='bold 36px Alexandria, sans-serif';ctx.textAlign='center'
                ctx.fillText('حمّل تطبيق رفيق مجاناً · rafeeq-eg.vercel.app',540,958)
                const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download=`rafeeq-social-${today()}.png`;a.click()
                setMsg('تم توليد وتحميل بطاقة السوشيال ميديا (1080×1080 PNG) بنجاح ✓')
              }} className={btn+' bg-nile text-white dark:bg-brand'}>تحميل بطاقة البوست (PNG 1080×1080) ⬇️</button>
            </div>
          </div>}

          {tab==='audio'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">🔊 إدارة أصوات الأذان ونغمات الإشعارات</h2>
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
          </div>}

          {tab==='family'&&can(s,'catalog')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">👶 إدارة إرشادات الأسرة والأطفال وتنبيهات الخزنة</h2>
              <div><label className="block text-[10px] font-bold text-slate-500 mb-1">تنبيهات انتهاء مستندات الخزنة (بالأيام قبل الانتهاء):</label><input className={inp} dir="ltr" value={vaultDays} onChange={e=>setVaultDays(e.target.value)} placeholder="30,15,1,0"/></div>
              {famGuides.length>0&&<div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <span className="text-xs font-extrabold text-nile dark:text-mint">👶 إرشادات الأسرة السحابية المفعّلة ({famGuides.length})</span>
                <div className="max-h-48 space-y-1 overflow-y-auto pt-1">{famGuides.map(fg=><div key={fg.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 text-[11px] dark:bg-night-2"><span className="truncate font-bold">{fg.q||fg.title}</span><button type="button" onClick={()=>run(async()=>{await deleteDoc(doc(db,'familyGuides',fg.id));loadStatic()})} className="text-rose-600 font-bold">حذف</button></div>)}</div>
              </div>}
              <button className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('إعدادات الأسرة والخزنة')}>حفظ إعدادات الأسرة والخزنة</button>
            </div>
          </div>}

          {tab==='set'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold">{lang==='en'?'App Settings & Remote Config':'إعدادات التطبيق والتحكم عن بُعد (Remote Config)'}</h2>
              <div><label className="mb-1 block text-xs font-bold">رابط تحميل الـ APK المباشر (GitHub Releases)</label><input className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://github.com/.../releases/download/..."/></div>
              <div><label className="mb-1 block text-xs font-bold">رابط Google Play (عند النشر يتحول زر الموقع تلقائياً)</label><input className={inp} dir="ltr" value={playUrl} onChange={e=>setPlayUrl(e.target.value)} placeholder="https://play.google.com/store/apps/details?id=eg.rafeeq.app"/></div>
              <div><label className="mb-1 block text-xs font-bold">رسالة تنبيه عامة أعلى التطبيق (اختياري)</label><input className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder="اتركه فارغاً لإخفاء التنبيه"/></div>
              <p className="text-xs font-bold text-brand">الإصدار الحالي في التطبيق: v{APP_VERSION} (Build {APP_BUILD})</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><input className={inp} dir="ltr" type="number" value={latestBuild} onChange={e=>setLatestBuild(e.target.value)} placeholder="أحدث رقم بناء OTA (مثال: 175)"/><input className={inp} dir="ltr" value={bundleUrl} onChange={e=>setBundleUrl(e.target.value)} placeholder="رابط حزمة التحديث الداخلي dist.zip (اختياري)"/></div>
              <div><label className="mb-1 block text-xs font-bold">تاريخ تحديث تعريفات الكهرباء والمياه (يظهر في الحاسبة)</label><input className={inp} value={tariffsUpdatedAt} onChange={e=>setTariffsUpdatedAt(e.target.value)} placeholder="مثال: نوفمبر 2026"/></div>
              <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={adsOn} onChange={e=>setAdsOn(e.target.checked)}/> تفعيل الإعلانات (عند الجاهزية)</label>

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
                  <div><label className="block text-[10px] font-bold text-slate-500 mb-1">تنبيهات انتهاء مستندات الخزنة (بالأيام قبل الانتهاء):</label><input className={inp} dir="ltr" value={vaultDays} onChange={e=>setVaultDays(e.target.value)} placeholder="30,15,1,0"/></div>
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
                    <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_generate_tips'})});const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر التوليد');setMsg(`تم توليد ${j.count} نصائح ذكية وحفظها للمراجعة ✓`)})} className={btn+' bg-nile text-white'}>توليد 5 نصائح ذكية لبنك الإشعارات ✨</button>
                    <button type="button" onClick={async()=>{setAiDiag('جاري فحص اتصال Gemini...');try{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'})});const j=await r.json().catch(()=>({}));if(r.ok&&j?.answer)setAiDiag('✅ Gemini API شغال على Vercel بنجاح');else setAiDiag('❌ تعذر الاتصال بـ Gemini: '+(j?.error||r.status)+' (راجع GEMINI_API_KEY في Vercel)')}catch(e){setAiDiag('❌ خطأ شبكة: '+e.message)}}} className={btn+' bg-brand/10 text-brand'}>فحص اتصال Gemini AI 🔍</button>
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
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.map(x=>x.id===ca.id?{...x,public:!x.public}:x))} className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold dark:bg-night">{ca.public?'متاح للكل':'خاص/VIP'}</button>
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

              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">🏆 قواعد النقط في المجتمع (بدون خصم ديسلايك)</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[['post','بوست'],['comment','تعليق'],['like','لايك'],['bestAnswer','أفضل إجابة'],['dailyActionCap','سقف يومي'],['dailyLikeCap','سقف لايكات']].map(([k,lb])=>(
                    <label key={k} className="space-y-0.5"><span className="text-[10px] font-bold">{lb}</span><input type="number" className={inp} value={ptsCfg[k]??0} onChange={e=>setPtsCfg(p=>({...p,[k]:Number(e.target.value)||0}))}/></label>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-nile dark:text-mint">🤖 مراقبة اسأل رفيق (AI)</span>
                  <span className="text-[11px] font-bold text-slate-500">طلبات: {aiStats.total} · نجاح: {aiStats.ok} · محلي: {aiStats.fallback} · متوسط: {aiStats.avgMs}ms</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={playOn} onChange={e=>setPlayOn(e.target.checked)}/>تفعيل زر تقييم Google Play</label>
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

              <button className={btn+' bg-brand text-white'} onClick={()=>saveAllSettings('الإعدادات العامة')}>{lang==='en'?'Save Settings':'حفظ الإعدادات'}</button>
            </div>

            <div className={card+' space-y-2.5'}>
              <p className="font-bold text-sm">📦 مستورد JSON الموحد الذكي (يرفع ويوزع كل الأقسام تلقائياً)</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">ارفع أو الصق ملف JSON واحد (مدارس، خطوط مواصلات/باصات، إرشادات أسرة، أو خدمات)، وسيتم فرزهم وتوزيعهم تلقائياً بعد المعاينة.</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-xl bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand">📁 اختيار ملف JSON<input type="file" accept=".json,application/json" className="hidden" onChange={async e=>{const f=e.target.files?.[0];if(f)setUniJson(await f.text())}}/></label>
                <button type="button" onClick={()=>{try{const p=JSON.parse(uniJson);const sch=p.schools||p.schools_delta||[];const trB=p.transport_delta?.group_transport_routes||[];const trD=p.transit||p.transitData||[];const fam=p.family||p.familyGuides||p.family_parenting_delta?.content||[];const svc=p.services||(p.collection==='services'?p.items:[])||[];setUniPreview({sch,trB,trD,fam,svc})}catch{setMsg('تنسيق JSON غير صالح')}}} className={btn+' bg-nile text-white text-xs'}>معاينة وتصنيف الملف</button>
              </div>
              <textarea rows={4} className={inp} dir="ltr" value={uniJson} onChange={e=>setUniJson(e.target.value)} placeholder='{"schools":[...],"transit":[...],"familyGuides":[...],"services":[...]}'/>
              {uniPreview&&<div className="rounded-xl bg-paper p-3 text-xs space-y-2 dark:bg-night">
                <p className="font-bold text-nile dark:text-mint">المعاينة: مدارس ({uniPreview.sch.length}) · باصات/مواصلات ({uniPreview.trB.length+uniPreview.trD.length}) · إرشادات أسرة ({uniPreview.fam.length}) · خدمات ({uniPreview.svc.length})</p>
                <button type="button" onClick={()=>run(async()=>{
                  let total=0
                  for(const sItem of uniPreview.sch){const id=sItem.id||('sc_'+Date.now()+'_'+total);await setDoc(doc(db,'schoolsCatalog',id),{id,name:sItem.name||sItem.name_ar||'',gov:sItem.gov||sItem.city||'',area:sItem.area||'',type:sItem.type||(Array.isArray(sItem.curricula)?sItem.curricula.join(' / '):''),fees:typeof sItem.fees==='string'?sItem.fees:'وفق الدليل',updatedAt:today()},{merge:true});total++}
                  for(const bItem of uniPreview.trB){await setDoc(doc(db,'transitData',bItem.id||('bus_'+Date.now()+'_'+total)),{id:bItem.id,type:'bus',no:`نقل جماعي ${bItem.route_number||''}`,route:bItem.stops_sequence_text||'',updatedAt:today()},{merge:true});total++}
                  for(const tItem of uniPreview.trD){await addDoc(col('transitData'),{...tItem,updatedAt:serverTimestamp()});total++}
                  for(const fItem of uniPreview.fam){await addDoc(col('familyGuides'),{id:fItem.id,type:'qa',age:fItem.age||'0–3 سنوات',q:fItem.q||fItem.title_ar||'',a:fItem.a||fItem.content_ar||'',updatedAt:serverTimestamp()});total++}
                  for(const svItem of uniPreview.svc){const sid=svItem.id||('svc_'+Date.now()+'_'+total);await setDoc(doc(db,'services',sid),{...svItem,id:sid,verifiedAt:today()},{merge:true});total++}
                  setUniJson('');setUniPreview(null);setMsg(`تم استيراد وتوزيع ${total} عنصر بنجاح ✓`);await loadStatic()
                })} className={btn+' bg-brand text-white'}>اعتماد واستيراد الكل للسحابة</button>
              </div>}
            </div>

            <div className={card+' space-y-2.5'}>
              <button type="button" onClick={()=>setOpenSet(o=>({...o,patcher:!o.patcher}))} className="flex w-full items-center justify-between font-bold text-sm">
                <span>تحديث البيانات المباشر (JSON Patcher — بدون APK جديد)</span>
                <span className="text-xs text-brand">{openSet.patcher?'إخفاء ▲':'فتح ▼'}</span>
              </button>
              {openSet.patcher&&<div className="space-y-2.5 pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">الصق كود JSON لتحديث الخدمات أو الأسعار أو المدارس فوراً على موبايلات كل المستخدمين.</p>
              <textarea rows={4} className={inp} dir="ltr" value={patchJson} onChange={e=>setPatchJson(e.target.value)} placeholder='{"collection":"services","items":[{"id":"id-card","note":"تحديث فوري"}]}'/>
              <button className={btn+' bg-nile text-white dark:bg-brand'} onClick={applyJsonPatch}>تطبيق التحديث فوراً</button></div>}
            </div>
          </div>}
        </ErrorBoundary>
      </main>
    </div>
  </div>)
}
