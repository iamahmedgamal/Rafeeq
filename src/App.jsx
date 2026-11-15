import {lazy,Suspense,useEffect,useMemo,useState} from 'react'
import {addDoc,collection,doc,getDoc,getDocs,onSnapshot,orderBy,query,serverTimestamp,setDoc,updateDoc,where} from 'firebase/firestore'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {CheckSquare,Square,ShoppingBag,Landmark,Siren,User,Sun,Moon,ChevronDown,ExternalLink,Phone,Download,MapPin,Lock,Baby,Train,BookOpen,GraduationCap,Globe,Search,MessageSquare,HelpCircle,Bell,Home,ArrowUpDown,ArrowUp,ArrowDown,ShieldCheck,X,Target} from 'lucide-react'
import {auth,db,enablePush,ensureAuth,log,onForegroundPush,syncUser} from './firebase'
import {BUILTIN,EMERGENCY} from './data/services'
import {PLACES_BY_SERVICE} from './data/places'
import {VARIANTS,VARIANTS_NOTE} from './data/variants'
import {SCHOOLS,SCHOOL_PORTALS} from './data/schools'
import {EMBASSIES} from './data/abroad'
import {SURAHS} from './data/worship'
import {METRO_STATIONS} from './data/transit'
import {DEV_NAME,INSTAPAY,PAYPAL,APK_URL,VAPID_KEY} from './config'
import Admin,{useAuthRole} from './Admin'
import LifeTimeline from './components/LifeTimeline'
import {fetchCairoWeather} from './utils/freeApis'
import {isNative} from './utils/reminders'
import {getServiceGovernance} from './data/governance'
import {canReplyToTicket,getTicketStatusMeta} from './utils/tickets'
import {LoadingState,StatusBadge} from './components/ui/StateViews'
import ProGate from './components/ProGate'
import SubscriptionCard from './components/SubscriptionCard'
const Vault=lazy(()=>import('./components/Vault'))
const Family=lazy(()=>import('./components/Family'))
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
  useEffect(()=>{document.documentElement.classList.toggle('dark',theme==='dark');ls.set('theme',theme)},[theme])
  return {theme,setTheme}
}

function Logo({s=56}){return <img src="/icon.svg" width={s} height={s} alt="شعار رفيق" className="shrink-0 rounded-[28%]"/>}

function Landing(){
  const [apk,setApk]=useState(APK_URL)
  const [showPrivacy,setShowPrivacy]=useState(false)
  useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>d.exists()&&d.data().apkUrl&&setApk(d.data().apkUrl)).catch(()=>{})},[])
  const features=[
    {I:Landmark,t:'الخدمات الحكومية',d:'اختار نوع المعاملة، وشوف الأوراق والخطوات والرسوم التقديرية وروابط الجهات الرسمية وأقرب المكاتب.'},
    {I:Train,t:'المواصلات',d:'خطط مشوار المترو مع محطات التبديل وعدد المحطات والتكلفة، واستكشف LRT والمونوريل والقطارات.'},
    {I:Baby,t:'الأسرة والأطفال',d:'تابع التطعيمات والأدوية والنمو والأسئلة التربوية. بيانات الأسرة بتفضل على جهازك.'},
    {I:BookOpen,t:'المصحف والعبادات',d:'مصحف المدينة صفحة بصفحة، مع حفظ آخر موضع وصلت له، ومواقيت الصلاة والأذكار.'},
    {I:Lock,t:'الخزنة',d:'احتفظ بنسخ مستنداتك على جهازك، مع قفل محلي وتنبيهات تواريخ الانتهاء.'},
    {I:GraduationCap,t:'المدارس والتعليم',d:'ابدأ من نوع التقديم، واعرف البوابات الرسمية وخطوات المدارس المتاحة.'},
    {I:Globe,t:'المصريون بالخارج',d:'دليل السفارات وخدمات قنصلية وأوراق وخطوات تساعدك تجهّز معاملتك.'},
    {I:Target,t:'الأهداف والإنجازات',d:'حوّل خططك لخطوات صغيرة، وتابع تقدمك وإنجازاتك على جهازك.'}
  ]
  return <main className="rf-landing" dir="rtl">
    <nav className="rf-site-nav">
      <a href="#top" className="rf-site-brand"><img src="/icon.svg" alt=""/><span>رفيق</span></a>
      <div className="hidden sm:flex items-center gap-6 text-xs font-semibold"><a href="#features">المميزات</a><a href="#how">إزاي تبدأ؟</a><a href="#privacy">الخصوصية</a></div>
      <a href={apk||'#install'} className="rf-nav-cta">{apk?'حمّل التطبيق':'ثبّت رفيق'}</a>
    </nav>

    <section id="top" className="rf-hero">
      <div className="rf-hero-copy">
        <span className="rf-eyebrow"><span className="rf-dot"/> رفيق — معاك في كل خطوة</span>
        <h1>كل اللي يسهّل<br/><em>حياتك في مكان واحد.</em></h1>
        <p>من مشوار المصلحة الحكومية، لمواعيد الأسرة، للمواصلات والمدارس والعبادات — رفيق بيجمعلك المعلومات والأدوات اللي تساعدك ترتّب يومك وتاخد خطوتك الجاية.</p>
        <div className="rf-hero-actions"><a className="rf-primary" href={apk||'#install'}><Download size={17}/>{apk?'تحميل التطبيق للأندرويد':'طريقة تثبيت رفيق'}</a><a className="rf-secondary" href="#features">اكتشف المميزات <ChevronDown size={16}/></a></div>
        <div className="rf-proof"><span><ShieldCheck size={15}/> بيانات الأسرة والخزنة محلية</span><span><CheckSquare size={15}/> خدمات ومعلومات منظمة</span></div>
      </div>
      <div className="rf-hero-art"><img src="/brand-lockup.svg" alt="رفيق — معاك في كل خطوة"/><div className="rf-art-note"><span className="rf-note-mark"><MapPin size={17}/></span><span><b>كل خطوة أوضح</b><small>اعرف، جهّز، واتحرك</small></span></div></div>
    </section>

    <section className="rf-intro-strip"><div><b>رفيق مش جهة حكومية</b><span>مبادرة مستقلة بتسهّل الوصول للمعلومات، وبتوجّهك للمصادر الرسمية وقت الحاجة.</span></div><span className="rf-strip-mark">R</span></section>

    <section id="features" className="rf-section"><div className="rf-section-heading"><span className="rf-eyebrow">كل احتياجاتك اليومية</span><h2>مساحة واحدة لحاجات كتير</h2><p>اختار القسم اللي محتاجه، وخد المعلومات بشكل واضح ومنظم.</p></div>
      <div className="rf-feature-grid">{features.map(({I,t,d},i)=><article className="rf-feature" key={t}><span className={'rf-feature-icon rf-tone-'+(i%6)}><I size={22}/></span><h3>{t}</h3><p>{d}</p><span className="rf-feature-index">0{i+1}</span></article>)}</div>
    </section>

    <section id="how" className="rf-how"><div><span className="rf-eyebrow">ابدأ ببساطة</span><h2>من أول سؤال لحد الخطوة الجاية</h2><p>رفيق بيرتبلك التفاصيل عشان تعرف تبدأ منين، وإيه اللي تجهّزه، وتوصل للمصدر المناسب.</p></div><div className="rf-steps"><div><b>01</b><span><strong>دوّر</strong><small>استخدم البحث الشامل أو افتح القسم المناسب.</small></span></div><div><b>02</b><span><strong>جهّز</strong><small>راجع الخطوات والأوراق وخطط مشاويرك.</small></span></div><div><b>03</b><span><strong>تابع</strong><small>احتفظ بأولوياتك وأهدافك وتذكيراتك.</small></span></div></div></section>

    <section id="install" className="rf-install"><div><span className="rf-eyebrow">رفيق معاك على موبايلك</span><h2>ثبّت رفيق وارجعله وقت ما تحتاجه</h2><p>افتح الموقع من Chrome على أندرويد، ومن قائمة المتصفح اختار «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية». هتلاقي رفيق جنب تطبيقاتك.</p><a className="rf-primary" href={apk||'#install'}><Download size={17}/>{apk?'تحميل APK':'تعليمات التثبيت فوق'}</a></div><div className="rf-install-card"><img src="/icon.svg" alt="أيقونة رفيق"/><strong>رفيق</strong><span>معاك في كل خطوة</span><small>تجربة عربية — مصممة للموبايل</small></div></section>

    <section id="privacy" className="rf-privacy"><div><ShieldCheck size={22}/><div><h2>خصوصيتك جزء من التصميم</h2><p>بيانات الأسرة ومستندات الخزنة بتتخزن محلياً على جهازك في النسخة الحالية، ومش بتظهر تفاصيلها في لوحة الإدارة. رسائل الدعم بتستخدم البيانات اللازمة للرد عليك فقط.</p></div></div><button onClick={()=>setShowPrivacy(v=>!v)}>{showPrivacy?'إخفاء التفاصيل':'تفاصيل الخصوصية'} <ChevronDown size={15}/></button>{showPrivacy&&<div className="rf-privacy-detail"><p><b>مهم تعرف:</b> النسخة الحالية لا توفر مزامنة سحابية مشفرة للخزنة أو بيانات الأسرة. لو مسحت بيانات المتصفح أو غيرت الجهاز، ممكن تفقد البيانات المحلية؛ احتفظ بنسخ آمنة من مستنداتك.</p><p>رفيق مبادرة مستقلة غير رسمية ولا تمثل أي جهة حكومية. الرسوم والخطوات قابلة للتغيير، ولازم تراجع الجهة المختصة قبل تنفيذ المعاملة.</p></div>}</section>

    <footer className="rf-footer"><div className="rf-footer-brand"><img src="/icon.svg" alt=""/><span><b>رفيق</b><small>معاك في كل خطوة</small></span></div><div className="rf-footer-links"><a href={INSTAPAY} target="_blank" rel="noreferrer">ادعم رفيق عبر إنستا باي</a><a href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a></div><p>مبادرة مستقلة مجانية · Designed &amp; Developed by {DEV_NAME}</p></footer>
  </main>
}
function distKm(a,b,c,d){const r=x=>(x*Math.PI)/180,dl=r(c-a),dn=r(d-b),k=Math.sin(dl/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(dn/2)**2;return 6371*2*Math.atan2(Math.sqrt(k),Math.sqrt(1-k))}

function Places({id}){
  const list=PLACES_BY_SERVICE[id]
  const [nearest,setNearest]=useState(null)
  const [locBusy,setLocBusy]=useState(false)
  const [showAll,setShowAll]=useState(false)
  if(!list?.length)return null
  const locate=()=>{
    setLocBusy(true)
    const pick=(lat,lng,fb)=>{
      let best=list[0],min=Infinity
      list.forEach(p=>{const d=distKm(lat,lng,p.lat,p.lng);if(d<min){min=d;best=p}})
      setNearest({p:best,km:min.toFixed(1),fb});setLocBusy(false)
    }
    if('geolocation' in navigator){navigator.geolocation.getCurrentPosition(pos=>pick(pos.coords.latitude,pos.coords.longitude,false),()=>pick(30.0444,31.2357,true),{enableHighAccuracy:true,timeout:6000})}
    else pick(30.0444,31.2357,true)
  }
  return <div className="space-y-2 rounded-2xl bg-slate-50 p-3 dark:bg-[#0B2529]/50">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">أقرب مكتب ليك</h3>
      <button onClick={locate} disabled={locBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-[#168B78] px-3 py-2 text-xs font-bold text-white">
        <MapPin size={14}/>{locBusy?'بنحدد موقعك...':'وجّهني لأقرب مكتب لموقعي الآن'}
      </button>
    </div>
    {nearest&&<div className="flex items-center justify-between gap-2 rounded-xl border border-emerald/40 bg-emerald/10 p-2.5 text-xs">
      <div><p className="font-bold">{nearest.p.name} ({nearest.km} كم)</p><p className="text-slate-600 dark:text-slate-300">{nearest.p.hours}{nearest.fb?' · (تم التقدير من وسط البلد لتعذر الـ GPS)':''}</p></div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#168B78] px-3 py-2 font-bold text-white" href={`https://www.google.com/maps/dir/?api=1&destination=${nearest.p.lat},${nearest.p.lng}`} target="_blank" rel="noreferrer"><MapPin size={13}/>ابدأ المسار</a>
    </div>}
    <button onClick={()=>setShowAll(v=>!v)} className="text-xs font-bold text-[#168B78] underline dark:text-emerald">{showAll?'إخفاء باقي الفروع':`عرض كل المكاتب المسجلة (${list.length})`}</button>
    {showAll&&<div className="space-y-1">{list.map((p,i)=><div key={i} className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 dark:border-[#1E4D54]">
      <div><p className="text-xs font-semibold">{p.name}</p><p className="text-[11px] text-slate-500 dark:text-slate-400">{p.hours}</p></div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold shadow-sm dark:bg-[#103238]" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noreferrer"><MapPin size={12}/>الموقع</a>
    </div>)}</div>}
    <p className="text-[11px] text-slate-500 dark:text-slate-400">الدبابيس والمواعيد من خرائط جوجل وممكن تتغير، اتأكد قبل ما تتحرك.</p>
  </div>
}

const SVC_PRIORITY=['id-card','birth-cert','criminal-record','passport','driving','driving-renew','family-record','marriage-doc','military-cert','passport-renew','id-lost','address-change','death-cert','insurance','travel-permit','work-stub','ration-card','integrated-card']
const SVC_CATS={
  'أحوال مدنية':['id-card','birth-cert','family-record','marriage-doc','death-cert','id-lost','address-change','criminal-record'],
  'مرور':['driving','driving-renew'],
  'جوازات وتجنيد':['passport','passport-renew','military-cert','travel-permit'],
  'تأمينات وتموين':['insurance','work-stub','ration-card','integrated-card']
}
const DOC_DEPS=[['ميلاد','birth-cert'],['بطاقة','id-card'],['قيد عائلي','family-record'],['زواج','marriage-doc'],['وفاة','death-cert'],['فيش','criminal-record'],['تجنيد','military-cert'],['جيش','military-cert'],['تأمين','insurance'],['جواز','passport'],['رخصة','driving'],['تموين','ration-card'],['إقامة','address-change']]

const lsJ=(k,f)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
const lsS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const feeNum=p=>{const n=parseInt(String(p).replace(/[^\d]/g,''),10);return isNaN(n)?null:n}
const cardCls='rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]'

function Services({initialId,onClearInitial}){
  const [items,setItems]=useState(BUILTIN),[openId,setOpenId]=useState(initialId||null),[stack,setStack]=useState([]),[view,setView]=useState('list')
  const [q,setQ]=useState(''),[cat,setCat]=useState('الكل'),[feePick,setFeePick]=useState({})
  const [varPick,setVarPick]=useState(()=>lsJ('rfq_svc_var',{})),[docHave,setDocHave]=useState(()=>lsJ('rfq_svc_have',{})),[trips,setTrips]=useState(()=>lsJ('rfq_trips',[]))
  useEffect(()=>{if(initialId){setOpenId(initialId);setStack([]);setView('list');onClearInitial?.()}},[initialId])
  useEffect(()=>{getDocs(collection(db,'services')).then(s=>{if(!s.empty){const fs=s.docs.map(d=>({...d.data(),id:d.id}));setItems([...BUILTIN.map(b=>({...b,...(fs.find(x=>x.id===b.id)||{})})),...fs.filter(x=>!BUILTIN.some(b=>b.id===x.id))])}}).catch(()=>{})},[])
  useEffect(()=>lsS('rfq_svc_var',varPick),[varPick]);useEffect(()=>lsS('rfq_svc_have',docHave),[docHave]);useEffect(()=>lsS('rfq_trips',trips),[trips])
  const byId=id=>items.find(x=>x.id===id)
  const sorted=[...items].sort((a,b)=>{const ia=SVC_PRIORITY.indexOf(a.id),ib=SVC_PRIORITY.indexOf(b.id);return (ia===-1?99:ia)-(ib===-1?99:ib)})
  const nq=norm(q)
  const filtered=sorted.filter(s=>(cat==='الكل'||SVC_CATS[cat]?.includes(s.id))&&(!nq||norm(s.name).includes(nq)||(VARIANTS[s.id]||[]).some(v=>norm(v.name).includes(nq))))
  const findDep=(t,cur)=>{const m=DOC_DEPS.find(([kw,tid])=>tid!==cur&&t.includes(kw));return m?byId(m[1]):null}
  const goSvc=id=>{setStack(s=>[...s,openId]);setOpenId(id);setView('list')}
  const back=()=>{if(stack.length){setOpenId(stack[stack.length-1]);setStack(s=>s.slice(0,-1))}else setOpenId(null)}
  const varsOf=s=>VARIANTS[s.id]||[]
  const curVarOf=s=>varsOf(s).find(v=>v.id===varPick[s.id])
  const docsOf=(s,v)=>(v&&v.docs)||s.docs||[],stepsOf=(s,v)=>(v&&v.steps)||s.steps||[],feesOf=(s,v)=>(v&&v.fees)||s.fees||[]
  const dk=(s,v,i)=>`${s.id}.${v?v.id:'x'}.${i}`
  const tripKey=(s,v)=>`${s.id}.${v?v.id:'x'}`
  const inTrip=(s,v)=>trips.some(t=>t.k===tripKey(s,v))
  const toggleTrip=(s,v)=>setTrips(t=>inTrip(s,v)?t.filter(x=>x.k!==tripKey(s,v)):[...t,{k:tripKey(s,v),svc:s.id,v:v?v.id:null,fee:feePick[s.id]||0}])
  const doc=(t,i,have,s,v)=>{const key=dk(s,v,i),dep=findDep(t,s.id)
    return <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-[#1E4D54]">
      <button onClick={()=>setDocHave(p=>({...p,[key]:!p[key]}))} className="flex items-center gap-2 text-right">{docHave[key]?<CheckSquare size={18} className="text-emerald"/>:<Square size={18}/>}<span className={docHave[key]?'line-through opacity-60':''}>{t}</span></button>
      {dep&&!docHave[key]&&<button onClick={()=>goSvc(dep.id)} className="rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-[#168B78] dark:text-emerald">إزاي أطلعها؟</button>}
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
          <div className="flex gap-2 pt-1 text-xs"><button onClick={()=>{if(v)setVarPick(p=>({...p,[s.id]:v.id}));goSvc(s.id)}} className="rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-[#168B78] dark:text-emerald">افتح</button><button onClick={()=>setTrips(x=>x.filter(y=>y.k!==t.k))} className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">شيل</button></div>
        </div>})}
      {!!rows.length&&<div className={cardCls+' space-y-2 text-xs'}>
        <p className="text-sm font-bold">إجمالي الرسوم المتوقعة: {total} ج{unknown?` + ${unknown} رسوم غير محددة`:''}</p>
        <p className="text-slate-500">الرقم تقديري حسب الفئة اللي اخترتها، والأسعار بتتغير فراجعها قبل الدفع.</p>
        <div><p className="mb-1 text-sm font-bold">الأوراق الناقصة ({Object.keys(missing).length})</p>
          {Object.keys(missing).length?<ul className="space-y-1.5">{Object.entries(missing).map(([d,ss])=>{const dep=findDep(d,'')
            return <li key={d} className="flex items-center justify-between gap-2"><span>{d}{ss.length>1?` (مطلوبة في ${ss.length} مشاوير)`:''}</span>{dep&&<button onClick={()=>goSvc(dep.id)} className="shrink-0 rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-[#168B78] dark:text-emerald">إزاي أطلعها؟</button>}</li>})}</ul>:<p className="font-bold text-emerald">كل الأوراق جاهزة معاك.</p>}
        </div></div>}
    </div>}

  const cur=openId?byId(openId):null
  if(cur){
    const vs=varsOf(cur),v=curVarOf(cur)
    const ds=docsOf(cur,v),fs=feesOf(cur,v),st=stepsOf(cur,v),pf=fs[feePick[cur.id]||0]||fs[0]
    return <div className="space-y-4">
      <div className={cardCls+' flex items-center justify-between gap-2'}>
        <button onClick={back} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">رجوع</button>
        <h2 className="flex-1 text-sm font-bold">{cur.name}</h2>
        <button onClick={()=>{setView('trips')}} className="inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-1.5 text-xs font-bold text-[#168B78] dark:text-emerald"><ShoppingBag size={14}/>مشاويري ({trips.length})</button>
      </div>
      <div className={cardCls+' space-y-4 text-sm leading-7'}>
        <p className="rounded-xl bg-emerald/10 p-3">{cur.online}</p>
        {!!vs.length&&<div><h3 className="mb-1.5 font-bold">{v?'نوع الطلب':'عايز تعمل إيه بالظبط؟'}</h3>
          <div className="space-y-1.5">{vs.map(x=><button key={x.id} onClick={()=>x.goto?goSvc(x.goto):setVarPick(p=>({...p,[cur.id]:x.id}))} className={'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-right '+(v&&v.id===x.id?'border-[#168B78] bg-emerald/10 font-bold':'border-slate-200 dark:border-[#1E4D54]')}><span>{x.name}</span>{x.goto&&<span className="text-[11px] font-bold text-[#168B78] dark:text-emerald">صفحة مستقلة</span>}</button>)}</div></div>}
        {(!vs.length||v)&&<>
          {!!fs.length&&<div><h3 className="mb-1.5 font-bold">سرعة الاستخراج والرسوم (جنيه)</h3>{fs.map((x,i)=>{const on=(feePick[cur.id]||0)===i;return <button key={i} onClick={()=>setFeePick(p=>({...p,[cur.id]:i}))} className={'mb-1.5 flex w-full justify-between rounded-xl border px-3 py-2.5 '+(on?'border-[#168B78] bg-emerald/10 font-bold':'border-slate-200 dark:border-[#1E4D54]')}><span>{x.label}</span><span>{x.price}</span></button>})}</div>}
          {!!ds.length&&<div><h3 className="mb-1.5 font-bold">الأوراق المطلوبة (علّم على اللي معاك)</h3><div className="space-y-1.5">{ds.map((d,i)=>doc(d,i,false,cur,v))}</div></div>}
          {!!st.length&&<div><h3 className="font-bold">الخطوات</h3><ol className="list-decimal pr-5">{st.map((d,i)=><li key={i}>{d}</li>)}</ol></div>}
          <button onClick={()=>toggleTrip(cur,v)} className={'w-full rounded-2xl px-4 py-3 text-sm font-bold '+(inTrip(cur,v)?'bg-slate-100 dark:bg-slate-700':'bg-[#168B78] text-white')}>{inTrip(cur,v)?'شيل من مشاويري':'ضيف لمشاويري'}</button>
          <Places id={cur.id}/>
          {v&&v.note&&<p className="text-xs text-amber-700 dark:text-amber-300">{v.note}</p>}
          {vs.length>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{VARIANTS_NOTE}</p>}
          {cur.note&&<p className="text-xs text-slate-500 dark:text-slate-400">{cur.note}</p>}
          {(() => { const g = getServiceGovernance(cur.id); return (
            <div className="rounded-xl border border-softgray bg-cream p-3 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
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
        </>}
      </div>
    </div>}

  return <div className="space-y-3">
    <div className={cardCls+' space-y-2.5'}>
      <div className="flex gap-2"><input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" placeholder="دور على المصلحة أو نوع الطلب..." value={q} onChange={e=>setQ(e.target.value)}/>
        <button onClick={()=>setView('trips')} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald/15 px-3 text-xs font-bold text-[#168B78] dark:text-emerald"><ShoppingBag size={14}/>مشاويري ({trips.length})</button></div>
      <div className="flex flex-wrap gap-1.5">{['الكل',...Object.keys(SVC_CATS)].map(c=><button key={c} onClick={()=>setCat(c)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold '+(cat===c?'bg-[#168B78] text-white':'bg-slate-100 dark:bg-slate-700')}>{c}</button>)}</div>
    </div>
    {filtered.map(s=><button key={s.id} onClick={()=>{setStack([]);setOpenId(s.id)}} className={cardCls+' flex w-full items-center justify-between text-right font-bold'}>
      <span>{s.name}{varsOf(s).length>0&&<span className="block text-[11px] font-normal text-slate-500">{varsOf(s).length} أنواع طلب</span>}</span>
      <span className="rounded-xl bg-emerald/15 px-3 py-1 text-xs text-[#168B78] dark:text-emerald">افتح</span>
    </button>)}
  </div>
}

function Emergency(){
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{EMERGENCY.map(([n,p,d])=><a key={p} href={'tel:'+p} className="flex items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]"><div><p className="font-bold text-sm">{n}</p>{d&&<p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{d}</p>}</div><span className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald/10 px-3 py-1.5 text-xs font-bold text-[#168B78] dark:text-emerald" dir="ltr"><Phone size={14}/>{p}</span></a>)}</div>
}

function Profile({theme,setTheme,showPush}){
  const [pushSt,setPushSt]=useState('')
  const perm='Notification' in window?Notification.permission:'unsupported'
  const [au,setAu]=useState(auth.currentUser),[aerr,setAerr]=useState('')
  useEffect(()=>onAuthStateChanged(auth,setAu),[])
  return <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
    {showPush&&<div className="mb-5 border-b border-slate-200 pb-5 dark:border-[#1E4D54]">
      <h2 className="mb-1 font-bold">حسابك</h2>
      {au?.email?<><p className="text-sm">{au.displayName||'أهلاً بيك'}</p><p className="mb-3 text-xs text-slate-500" dir="ltr">{au.email}</p>
        <button onClick={()=>signOut(auth)} className="rounded-2xl bg-slate-100 px-4 py-2 text-xs font-bold dark:bg-slate-700">تسجيل خروج</button></>
      :<><p className="mb-3 text-xs leading-6 text-slate-500 dark:text-slate-400">التطبيق شغال من غير حساب. لو سجّلت بجوجل هتوصلك ردودنا ورسائلك على أي جهاز.</p>
        {isNative()?<p className="text-xs text-slate-500">تسجيل الدخول بجوجل متاح حالياً من نسخة الويب.</p>:<button onClick={()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setAerr(e.message))} className="rounded-2xl bg-navy px-5 py-2.5 text-sm font-bold text-white dark:bg-emerald">سجّل دخولك بجوجل</button>}</>}
      {aerr&&<p className="mt-2 text-xs text-red-600">{aerr}</p>}
    </div>}
    <h2 className="mb-3 font-bold">شكل التطبيق</h2>
    <div className="flex gap-2">{[['light','نهاري',Sun],['dark','ليلي',Moon]].map(([k,l,I])=><button key={k} onClick={()=>setTheme(k)} className={'flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 font-semibold '+(theme===k?'bg-[#168B78] text-white':'bg-slate-100 dark:bg-slate-700')}><I size={16}/>{l}</button>)}</div>
    {showPush&&!isNative()&&<div className="mt-5">
      <h2 className="mb-2 font-bold">الإشعارات والتذكيرات</h2>
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
        الحالة الحالية: {perm==='granted'?'مفعّلة':perm==='denied'?'مقفولة من إعدادات الموبايل/المتصفح':'لسه مش مفعّلة'}
      </p>
      {perm!=='granted'&&<button onClick={async()=>{const r=await enablePush(VAPID_KEY);setPushSt(r.msg)}} className="inline-flex items-center gap-2 rounded-2xl bg-[#168B78] px-4 py-2.5 text-sm font-bold text-white"><Bell size={16}/>تفعيل الإشعارات</button>}
      {perm==='granted'&&<button onClick={async()=>{const r=await enablePush(VAPID_KEY);setPushSt(r.msg)}} className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-700"><Bell size={15} className="text-emerald"/>تحديث ربط الإشعارات</button>}
      {pushSt&&<p className="mt-2 text-xs font-semibold text-emerald">{pushSt}</p>}
    </div>}
    <h2 className="mb-1 mt-5 font-bold">شاركنا في الرحلة</h2>
    <p className="mb-3 text-sm leading-7 text-slate-500 dark:text-slate-400">رفيق اتعمل عشان يوفّر عليك وقت ومشاوير. لو فادك وحبّيت تكون جزء من استمراره، أي دعم بسيط بيفرق معانا قوي، ولو مش قادر فدعوة حلوة ونشره لصحابك كفاية جداً.</p>
    <div className="flex gap-2">
      <a className="flex-1 rounded-2xl bg-[#168B78] py-3 text-center font-semibold text-white" href={INSTAPAY} target="_blank" rel="noreferrer">إنستا باي</a>
      <a className="flex-1 rounded-2xl bg-slate-100 py-3 text-center font-semibold dark:bg-slate-700" href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a>
    </div>
  </div>
}

function Report({s}){
  const [open,setO]=useState(false),[t,setT]=useState(''),[st,setSt]=useState('')
  const send=async()=>{if(!t.trim())return;try{const u=await ensureAuth();let ip='';try{const r=await fetch('/api/ip');ip=(await r.json()).ip||''}catch{}await addDoc(collection(db,'tickets'),{text:t.trim(),serviceId:s.id,serviceName:s.name,uid:u.uid,email:u.email||'',name:u.displayName||'',ip,device:navigator.userAgent.slice(0,120),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()});setSt('تم الإرسال، شكراً ليك. هتلاقي الرد في قسم تواصل معانا.');setT('');setO(false)}catch{setSt('مقدرتش أبعت، اتأكد من النت')}}
  return <div>{!open&&<button className="text-xs underline" onClick={()=>{setO(true);setSt('')}}>بلّغ عن غلطة في المعلومة</button>}
    {open&&<div className="space-y-2"><textarea className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-700" rows={3} maxLength={900} placeholder="إيه الغلطة اللي لاحظتها؟" value={t} onChange={e=>setT(e.target.value)}/><button className="rounded-xl bg-[#168B78] px-4 py-2 text-sm font-bold text-white" onClick={send}>إرسال</button></div>}
    {st&&<p className="text-xs">{st}</p>}</div>
}

const secs=t=>t?.seconds||0
const tAgo=t=>{const d=Date.now()/1000-secs(t);return !secs(t)?'':d<60?'دلوقتي':d<3600?Math.floor(d/60)+' د':d<86400?Math.floor(d/3600)+' س':new Date(secs(t)*1000).toLocaleDateString('ar-EG')}

function useMyTickets(){
  const [u,setU]=useState(auth.currentUser),[tk,setTk]=useState([])
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{if(!u?.uid){setTk([]);return}
    return onSnapshot(query(collection(db,'tickets'),where('uid','==',u.uid)),s=>setTk(s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>secs(b.updatedAt||b.ts)-secs(a.updatedAt||a.ts))),()=>{})},[u?.uid])
  return tk
}
function useInbox(){
  const [u,setU]=useState(auth.currentUser),[m,setM]=useState([])
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{
    const parts={a:[],b:[],c:[]};const sync=()=>setM([...parts.a,...parts.b,...parts.c].sort((x,y)=>secs(y.ts)-secs(x.ts)))
    const sub=(k,q)=>onSnapshot(q,s=>{parts[k]=s.docs.map(d=>({...d.data(),id:d.id}));sync()},()=>{})
    const subs=[sub('a',query(collection(db,'messages'),where('to','==','all')))]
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
    try{const c=await ensureAuth();let ip='';try{ip=(await (await fetch('/api/ip')).json()).ip||''}catch{}
      const r=await addDoc(collection(db,'tickets'),{text:f.text.trim(),kind:f.kind,serviceId:'suggestion',serviceName:f.kind,uid:c.uid,name:f.name.trim(),email:f.email.trim().toLowerCase(),ip,device:navigator.userAgent.slice(0,140),status:'open',lastBy:'user',updatedAt:serverTimestamp(),ts:serverTimestamp()})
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
        <div className={'rounded-2xl px-3 py-2 text-sm leading-6 '+(x.by==='staff'?'bg-slate-100 dark:bg-slate-700':'bg-[#168B78] text-white')}>{x.text}</div>
        <span className="px-1 text-[10px] text-slate-500">{x.by==='staff'?'فريق رفيق':'أنت'} {tAgo(x.ts)}</span></div>)}
      {!canReplyToTicket(cur)&&<div className="mt-2 rounded-2xl border border-softgray bg-cream p-3 text-center text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
        <p className="font-semibold text-ink dark:text-softgray">تم إغلاق هذه التذكرة مع حفظ سجل المحادثة بالكامل.</p>
        <button onClick={()=>{setSel(null);setNw(true)}} className="mt-2 rounded-xl bg-[#168B78] px-4 py-1.5 text-xs font-bold text-white">فتح تذكرة جديدة</button>
      </div>}
    </div>
    {canReplyToTicket(cur)&&<div className="flex gap-2"><input className={box} placeholder="اكتب رسالتك..." value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&reply()}/><button onClick={reply} className="shrink-0 rounded-xl bg-[#168B78] px-5 text-sm font-bold text-white">إرسال</button></div>}
  </div>
  return <div className="space-y-3">
    <div className={cardCls+' flex items-center justify-between gap-2'}>
      <div><h2 className="flex items-center gap-2 font-bold"><MessageSquare size={18} className="text-emerald"/>تواصل معانا</h2><p className="text-xs text-slate-500 dark:text-slate-400">اقتراح، مشكلة، أو سؤال؟ ابعت وهنرد عليك هنا في المحادثة.</p></div>
      <button onClick={()=>setNw(v=>!v)} className="shrink-0 rounded-xl bg-[#168B78] px-3 py-2 text-xs font-bold text-white">{nw?'إلغاء':'رسالة جديدة'}</button>
    </div>
    {nw&&<div className={cardCls+' space-y-2.5'}>
      <select className={box} value={f.kind} onChange={e=>setF({...f,kind:e.target.value})}>{['اقتراح خدمة','مشكلة في التطبيق','معلومة غلط','استفسار','أخرى'].map(k=><option key={k}>{k}</option>)}</select>
      <input className={box} placeholder="اسمك" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/>
      <input className={box} dir="ltr" placeholder="البريد الإلكتروني" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/>
      <textarea className={box} rows={4} maxLength={900} placeholder="اكتب رسالتك..." value={f.text} onChange={e=>setF({...f,text:e.target.value})}/>
      <button onClick={create} className="rounded-xl bg-[#168B78] px-5 py-2.5 text-xs font-bold text-white">إرسال</button>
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
  return <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm dark:bg-[#103238]">
    <h2 className="mb-3 font-bold">رسائل وإشعارات من رفيق</h2>
    {msgs.length?msgs.map((x,i)=><div key={x.id||i} className="border-b border-slate-200 py-2 dark:border-[#1E4D54]"><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p><p className="text-[10px] text-slate-500">{tAgo(x.ts)}</p></div>):<p className="text-sm text-slate-500">مفيش رسائل دلوقتي.</p>}
    {err&&<p className="mt-2 text-xs text-red-600">{err}</p>}
  </div>
}

const TOUR_STEPS=[
  {t:'أهلاً بيك في رفيق',d:'من الشاشة الرئيسية تقدر تدخل على أي خدمة بضغطة واحدة، وكمان تقدر ترتب الكروت حسب أولوياتك.'},
  {t:'المصالح الحكومية والمواصلات',d:'الأوراق والرسوم وأقرب مكتب بالخرائط لـ 18 مصلحة، وخطة رحلتك بالمترو والقطارات والمونوريل.'},
  {t:'ملف الأسرة والعبادات',d:'تطعيمات وأدوية أولادك على جهازك، والمصحف، ومواقيت الصلاة، ومزامنة الأسرة المشتركة في Pro.'},
  {t:'الأهداف والإنجازات',d:'خططك الشخصية وقائمة أهدافك وإنجازاتك المحفوظة على جهازك.'},
  {t:'الخزنة والمدارس والمصريين بالخارج',d:'خزنة مستنداتك على جهازك، ودليل المدارس وبوابات التقديم، والخدمات القنصلية والسفارات.'},
  {t:'تواصل معانا والإشعارات',d:'لو لقيت أي معلومة محتاجة تحديث أو عندك اقتراح، ابعتلنا من "تواصل معانا" والرد هيوصلك جوه التطبيق.'}
]

function Tour({onClose}){
  const [step,setStep]=useState(0),cur=TOUR_STEPS[step]
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-5">
    <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-right shadow-xl dark:bg-[#103238]">
      <p className="mb-1 text-xs font-bold text-emerald">جولة سريعة ({step+1} / {TOUR_STEPS.length})</p>
      <h3 className="mb-2 text-lg font-bold">{cur.t}</h3>
      <p className="mb-5 text-sm leading-7 text-slate-600 dark:text-slate-300">{cur.d}</p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={onClose} className="text-xs font-semibold text-slate-500">تخطي</button>
        <div className="flex gap-2">
          {step>0&&<button onClick={()=>setStep(s=>s-1)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold dark:bg-slate-700">اللي فات</button>}
          {step<TOUR_STEPS.length-1
            ?<button onClick={()=>setStep(s=>s+1)} className="rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">التالي</button>
            :<button onClick={onClose} className="rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">يلا نبدأ</button>}
        </div>
      </div>
    </div>
  </div>
}

const HOME_CARDS=[
  {id:'services',t:'المصالح الحكومية',d:'الأوراق والرسوم وأقرب مكتب',I:Landmark},
  {id:'transit',t:'المواصلات',d:'مترو، LRT، مونوريل، وقطارات',I:Train},
  {id:'family',t:'الأسرة والأطفال',d:'تطعيمات، أدوية، ونمو على جهازك',I:Baby},
  {id:'worship',t:'العبادات والمصحف',d:'مصحف، مواقيت صلاة، وأذكار',I:BookOpen},
  {id:'vault',t:'الخزنة المحلية',d:'مستنداتك بقفل وعلامة مائية',I:Lock},
  {id:'schools',t:'المدارس والتقديم',d:'بوابات التقديم ومواقع المدارس',I:GraduationCap},
  {id:'abroad',t:'المصريين بالخارج',d:'السفارات ومواقيت الصلاة بالخارج',I:Globe},
  {id:'emergency',t:'أرقام الطوارئ',d:'النجدة، الإسعاف، والخطوط الساخنة',I:Siren},
  {id:'goals',t:'الأهداف والإنجازات',d:'خططك وخطواتك والإنجازات اللي حققتها',I:Target},
  {id:'suggest',t:'تواصل معانا',d:'كلّم فريق رفيق وتابع ردودنا',I:MessageSquare}
]
const DEFAULT_ORDER=HOME_CARDS.map(c=>c.id)

const norm=t=>(t||'').toString().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase().trim()

function GlobalSearch({openPortal,openService}){
  const [q,setQ]=useState('')
  const index=useMemo(()=>[
    ...BUILTIN.map(x=>({t:x.name,k:'خدمة حكومية',go:()=>openService(x.id),s:norm(x.name+' '+(x.docs||[]).join(' '))})),
    ...SCHOOL_PORTALS.map(x=>({t:x.name,k:'مدارس',go:()=>openPortal('schools'),s:norm(x.name)})),
    ...SCHOOLS.map(x=>({t:x.name,k:'مدارس',go:()=>openPortal('schools'),s:norm(x.name+' '+(x.area||'')+' '+(x.type||''))})),
    ...EMBASSIES.map(x=>({t:x.country,k:'سفارة',go:()=>openPortal('abroad'),s:norm(x.country)})),
    ...SURAHS.map(x=>({t:'سورة '+x[1],k:'مصحف',go:()=>openPortal('worship'),s:norm(x[1])})),
    ...METRO_STATIONS.map(x=>({t:'محطة '+x.name,k:'مترو',go:()=>openPortal('transit'),s:norm(x.name)})),
    ...HOME_CARDS.map(x=>({t:x.t,k:'قسم',go:()=>openPortal(x.id),s:norm(x.t+' '+x.d)}))
  ],[])
  const n=norm(q)
  const res=n.length<2?[]:index.filter(r=>r.s.includes(n)).slice(0,8)
  return <div className="relative">
    <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm dark:bg-[#103238]">
      <Search size={17} className="text-slate-400"/>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="دوّر على خدمة أو مدرسة أو محطة أو سورة..." className="w-full bg-transparent text-sm outline-none"/>
      {q&&<button onClick={()=>setQ('')} aria-label="مسح"><X size={15}/></button>}
    </div>
    {n.length>=2&&<div className="mt-2 space-y-1 rounded-2xl bg-white p-2 shadow-sm dark:bg-[#103238]">
      {res.map((r,i)=><button key={i} onClick={()=>{r.go();setQ('')}} className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-sm hover:bg-slate-50 dark:hover:bg-slate-700"><span className="font-semibold">{r.t}</span><span className="shrink-0 rounded-lg bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-[#168B78] dark:text-emerald">{r.k}</span></button>)}
      {!res.length&&<p className="px-3 py-2 text-xs text-slate-500">مفيش نتيجة. جرّب كلمة تانية أو ابعت لنا اقتراح من "تواصل معانا".</p>}
    </div>}
  </div>
}

function HomeHub({openPortal,openService,visited,openTour}){
  const [order,setOrder]=useState(()=>ls.getJson('rafeeq_home_order',DEFAULT_ORDER))
  const [editMode,setEditMode]=useState(false)
  const [dragId,setDragId]=useState(null)
  const [weather,setWeather]=useState(null)
  useEffect(()=>{fetchCairoWeather().then(w=>w&&setWeather(w))},[])

  const orderedCards=[...order.map(id=>HOME_CARDS.find(c=>c.id===id)).filter(Boolean),...HOME_CARDS.filter(c=>!order.includes(c.id))]

  const saveOrder=next=>{setOrder(next);ls.set('rafeeq_home_order',JSON.stringify(next))}
  const move=(id,dir)=>{
    const ids=orderedCards.map(c=>c.id),i=ids.indexOf(id),j=i+dir
    if(j<0||j>=ids.length)return
    const copy=[...ids];[copy[i],copy[j]]=[copy[j],copy[i]];saveOrder(copy)
  }
  const onDrop=targetId=>{
    if(!dragId||dragId===targetId)return
    const ids=orderedCards.map(c=>c.id),from=ids.indexOf(dragId),to=ids.indexOf(targetId)
    if(from<0||to<0)return
    const copy=[...ids];const [item]=copy.splice(from,1);copy.splice(to,0,item)
    saveOrder(copy);setDragId(null)
  }

  return <div className="space-y-4">
    {weather&&<div className="flex items-center justify-between rounded-2xl border border-softgray bg-white px-3.5 py-2 text-xs shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <span className="font-semibold text-ink dark:text-softgray">{weather.city}: {weather.label}</span>
      <span className="font-bold text-emerald" dir="ltr">{weather.temp}°C</span>
    </div>}
    <GlobalSearch openPortal={openPortal} openService={openService}/>
    <LifeTimeline onNavigate={openPortal}/>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-base font-bold">عايز تخلص إيه النهارده؟</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">اختار القسم المناسب، وتقدر ترتب الكروت براحتك</p>
      </div>
      <div className="flex gap-1.5">
        <button onClick={openTour} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold shadow-sm dark:bg-[#103238]"><HelpCircle size={14} className="text-emerald"/>الجولة</button>
        <button onClick={()=>setEditMode(v=>!v)} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm '+(editMode?'bg-[#168B78] text-white':'bg-white dark:bg-[#103238]')}>
          <ArrowUpDown size={14}/>{editMode?'خلصت ترتيب':'رتّب الكروت'}
        </button>
      </div>
    </div>

    {editMode&&<div className="flex items-center justify-between rounded-2xl bg-emerald/10 px-3 py-2 text-xs font-semibold text-[#168B78] dark:text-emerald">
      <span>اسحب الكارت أو استخدم الأسهم لتغيير الترتيب</span>
      <button onClick={()=>saveOrder(DEFAULT_ORDER)} className="underline">رجّع الافتراضي</button>
    </div>}

    <div className="grid grid-cols-2 gap-3">
      {orderedCards.map(c=>{
        const Icon=c.I,isNew=!visited.includes(c.id)
        return <div
          key={c.id}
          draggable={editMode}
          onDragStart={()=>setDragId(c.id)}
          onDragOver={e=>editMode&&e.preventDefault()}
          onDrop={()=>editMode&&onDrop(c.id)}
          onClick={()=>!editMode&&openPortal(c.id)}
          className={'relative flex flex-col justify-between rounded-3xl bg-white p-4 text-right shadow-sm transition '+(editMode?'cursor-move border-2 border-dashed border-emerald':'cursor-pointer active:scale-[0.98]')+' dark:bg-[#103238]'}
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="rounded-2xl bg-emerald/15 p-2.5 text-[#168B78] dark:text-emerald"><Icon size={22}/></div>
            {!editMode&&isNew&&<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">جديد</span>}
            {editMode&&<div className="flex gap-1">
              <button onClick={e=>{e.stopPropagation();move(c.id,-1)}} className="rounded-lg bg-slate-100 p-1 dark:bg-slate-700" aria-label="تقديم"><ArrowUp size={13}/></button>
              <button onClick={e=>{e.stopPropagation();move(c.id,1)}} className="rounded-lg bg-slate-100 p-1 dark:bg-slate-700" aria-label="تأخير"><ArrowDown size={13}/></button>
            </div>}
          </div>
          <div>
            <p className="text-sm font-bold">{c.t}</p>
            <p className="mt-0.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">{c.d}</p>
          </div>
        </div>
      })}
    </div>
  </div>
}

function SuperApp({theme,setTheme}){
  const [tab,setTab]=useState('home')
  const [targetSvc,setTargetSvc]=useState(null)
  const [ok,setOk]=useState(ls.get('disclaimer')==='1')
  const [tour,setTour]=useState(false)
  const [notice,setNotice]=useState('')
  const [pushBanner,setPushBanner]=useState(null)
  const [pushPrompt,setPushPrompt]=useState(false)
  const [pushDeniedHelp,setPushDeniedHelp]=useState(false)
  const [visited,setVisited]=useState(()=>ls.getJson('rafeeq_visited_tabs',[]))
  const myTickets=useMyTickets(),inbox=useInbox(),[seenPop,setSeenPop]=useState(()=>ls.getJson('rfq_seen_pop',[]))
  const unread=myTickets.filter(x=>x.unreadUser).length
  const popup=ok?inbox.find(x=>x.kind==='popup'&&!seenPop.includes(x.id)):null
  useEffect(()=>onAuthStateChanged(auth,()=>{syncUser()}),[])

  useEffect(()=>{log(tab)},[tab])
  useEffect(()=>{
    const ping=async()=>{try{const u=await ensureAuth();await setDoc(doc(db,'presence',u.uid),{tab,ts:serverTimestamp()},{merge:true})}catch{}}
    ping();const iv=setInterval(ping,60000)
    const onInst=()=>log('install')
    addEventListener('appinstalled',onInst)
    return()=>{clearInterval(iv);removeEventListener('appinstalled',onInst)}
  },[tab])
  useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>d.exists()&&d.data().notice&&setNotice(d.data().notice)).catch(()=>{})},[])
  useEffect(()=>{
    let unsub=()=>{}
    onForegroundPush(p=>{
      const title=p?.notification?.title||'إشعار جديد من رفيق'
      const body=p?.notification?.body||''
      if(body||title)setPushBanner({title,body})
    }).then(fn=>{unsub=fn})
    return()=>unsub()
  },[])

  const openPortal=id=>{
    if(!visited.includes(id)){const next=[...visited,id];setVisited(next);ls.set('rafeeq_visited_tabs',JSON.stringify(next))}
    setTab(id)
  }

  const handleDisclaimerAgree=()=>{
    ls.set('disclaimer','1');setOk(true)
    if(ls.get('tour_done')!=='1')setTour(true)
    if(!isNative()&&'Notification' in window){
      if(Notification.permission==='default')setPushPrompt(true)
      else if(Notification.permission==='denied'&&ls.get('push_denied_seen')!=='1')setPushDeniedHelp(true)
    }
  }

  const askSystemPush=async()=>{
    setPushPrompt(false)
    const r=await enablePush(VAPID_KEY)
    if(r.state==='denied')setPushDeniedHelp(true)
  }

  const tabs=[['home','الرئيسية',Home],['services','الخدمات',Landmark],['transit','المواصلات',Train],['family','الأسرة',Baby],['profile','حسابي',User]]
  const isHome=tab==='home'

  if(!ok)return <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6 text-center">
    <div className="mb-4 flex justify-center"><Logo s={72}/></div>
    <p className="mb-6 leading-8">رفيق مبادرة فردية مجانية لتسهيل الوصول للمعلومات، ومش بيمثل أي جهة حكومية أو رسمية. اتأكد من الجهة المختصة قبل أي إجراء.</p>
    <Profile theme={theme} setTheme={setTheme}/>
    <button className="mt-5 rounded-2xl bg-navy px-6 py-3 font-bold text-white dark:bg-emerald" onClick={handleDisclaimerAgree}>موافق، يلا نبدأ</button>
  </div>

  return <div className="mx-auto max-w-xl px-4 pb-28 pt-6">
    <header className="mb-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3"><Logo/><div><h1 className="text-xl font-bold leading-tight">رفيق</h1><p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">معاك في كل خطوة</p></div></div>
      <div className="flex items-center gap-1.5">
        <button onClick={()=>openPortal('profile')} className="rounded-xl bg-white p-2 shadow-sm dark:bg-[#103238]" aria-label="الإشعارات"><Bell size={17} className="text-emerald"/></button>
        <button onClick={()=>openPortal('suggest')} className="relative rounded-xl bg-white p-2 shadow-sm dark:bg-[#103238]" aria-label="الرسائل والدعم"><MessageSquare size={17} className="text-[#168B78] dark:text-emerald"/>{unread>0&&<span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500"/>}</button>
        {!isHome&&<button onClick={()=>setTab('home')} className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold shadow-sm dark:bg-[#103238]">الرئيسية</button>}
      </div>
    </header>

    {pushBanner&&<div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-[#168B78] p-3.5 text-xs text-white shadow-sm">
      <div><p className="font-bold">{pushBanner.title}</p><p className="mt-0.5">{pushBanner.body}</p></div>
      <button onClick={()=>setPushBanner(null)} aria-label="إغلاق"><X size={16}/></button>
    </div>}

    {notice&&<div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">{notice}</div>}

    {pushPrompt&&<div className="mb-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
      <h3 className="mb-1 flex items-center gap-2 font-bold"><Bell size={17} className="text-emerald"/>تفعيل إشعارات رفيق</h3>
      <p className="mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">عشان تستفيد بكل الخدمات وتوصلك تذكيرات الأدوية والتطعيمات وتجديد مستنداتك في ميعادها، اسمح للتطبيق بالإشعارات.</p>
      <div className="flex gap-2">
        <button onClick={askSystemPush} className="rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white">سماح بالإشعارات</button>
        <button onClick={()=>{setPushPrompt(false);setPushDeniedHelp(true)}} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-700">مش دلوقتي</button>
      </div>
    </div>}

    {pushDeniedHelp&&<div className="mb-4 rounded-3xl border border-amber-300 bg-amber-50 p-4 text-xs leading-6 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">الإشعارات مش مفعّلة على موبايلك</p>
        <button onClick={()=>{setPushDeniedHelp(false);ls.set('push_denied_seen','1')}}><X size={15}/></button>
      </div>
      <p className="mt-1">عشان توصلك تذكيرات الأدوية ومواعيد المستندات: افتح إعدادات المتصفح أو التطبيق على الموبايل &gt; الإشعارات (Notifications) &gt; واختار Allow. وتقدر تفعلها في أي وقت من تبويب "حسابي".</p>
    </div>}

    {popup&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4"><div className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-5 text-right shadow-xl dark:bg-[#103238]"><h3 className="font-bold">{popup.title}</h3><p className="text-sm leading-7">{popup.body}</p><button onClick={()=>{const n=[...seenPop,popup.id];setSeenPop(n);ls.set('rfq_seen_pop',JSON.stringify(n))}} className="w-full rounded-2xl bg-[#168B78] py-2.5 text-sm font-bold text-white">تمام</button></div></div>}

    {tour&&<Tour onClose={()=>{ls.set('tour_done','1');setTour(false)}}/>}

    <div key={tab}><Suspense fallback={<LoadingState text="جاري تحميل القسم..."/>}>
      {tab==='home'&&<HomeHub openPortal={openPortal} openService={id=>{setTargetSvc(id);setTab('services')}} visited={visited} openTour={()=>setTour(true)}/>}
      {tab==='services'&&<Services initialId={targetSvc} onClearInitial={()=>setTargetSvc(null)}/>}
      {tab==='transit'&&<Transit/>}
      {tab==='family'&&<ProGate title="بوابة الأسرة المشتركة" description="ملف الطفل، التطعيمات، وجدول الأدوية المشترك مع منع تكرار الجرعات."><Family/></ProGate>}
      {tab==='worship'&&<Worship/>}
      {tab==='vault'&&<ProGate title="الخزنة المحلية المحمية" description="حفظ مستنداتك وصورها برقم سري أو بصمة الجهاز."><Vault/></ProGate>}
      {tab==='schools'&&<Schools onOpenService={id=>{setTargetSvc(id);setTab('services')}}/>}
      
      {tab==='abroad'&&<Abroad/>}
      {tab==='goals'&&<Goals/>}
      {tab==='emergency'&&<Emergency/>}
      {tab==='suggest'&&<Support tickets={myTickets}/>}
      {tab==='profile'&&<div className="space-y-4"><SubscriptionCard/><Profile theme={theme} setTheme={setTheme} showPush={true}/><Inbox msgs={inbox}/></div>}
    </Suspense></div>

    <nav className="fixed inset-x-4 bottom-4 mx-auto flex max-w-md justify-around rounded-[28px] bg-white/80 p-2 shadow-lg backdrop-blur dark:bg-[#103238]/80">
      {tabs.map(([k,l,I])=>{
        const active=tab===k
        return <button key={k} onClick={()=>openPortal(k)} className={'flex flex-col items-center gap-1 rounded-2xl px-2.5 py-2 text-[11px] font-semibold '+(active?'bg-emerald text-white':'')}><I size={20}/>{l}</button>
      })}
    </nav>
  </div>
}

function Preview({theme,setTheme}){
  const {role,loading}=useAuthRole()
  if(loading)return <p className="p-8 text-center">...</p>
  return role?<SuperApp theme={theme} setTheme={setTheme}/>:<Landing/>
}

export default function App(){
  const [hash,setHash]=useState(location.hash),{theme,setTheme}=useTheme()
  useEffect(()=>{const f=()=>setHash(location.hash);addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
  const preview=new URLSearchParams(location.search).get('admin_preview')==='1'
  if(hash==='#admin')return <Admin/>
  if(standalone)return <SuperApp theme={theme} setTheme={setTheme}/>
  if(preview)return <Preview theme={theme} setTheme={setTheme}/>
  return <Landing/>
}
