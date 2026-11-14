import {lazy,Suspense,useEffect,useMemo,useState} from 'react'
import {addDoc,collection,doc,getDoc,getDocs,onSnapshot,query,serverTimestamp,setDoc,where} from 'firebase/firestore'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup} from 'firebase/auth'
import {CheckSquare,Square,ShoppingBag,Landmark,Siren,User,Sun,Moon,ChevronDown,ExternalLink,Phone,Download,MapPin,Lock,Baby,Train,BookOpen,GraduationCap,Globe,Search,MessageSquare,HelpCircle,Bell,Home,ArrowUpDown,ArrowUp,ArrowDown,ShieldCheck,X} from 'lucide-react'
import {auth,db,enablePush,ensureAuth,log,onForegroundPush} from './firebase'
import {BUILTIN,EMERGENCY} from './data/services'
import {PLACES_BY_SERVICE} from './data/places'
import {VARIANTS,VARIANTS_NOTE} from './data/variants'
import {SCHOOLS,SCHOOL_PORTALS} from './data/schools'
import {EMBASSIES} from './data/abroad'
import {SURAHS} from './data/worship'
import {METRO_STATIONS} from './data/transit'
import {DEV_NAME,INSTAPAY,PAYPAL,APK_URL,VAPID_KEY} from './config'
import Admin,{useAuthRole} from './Admin'
const Vault=lazy(()=>import('./components/Vault'))
const Family=lazy(()=>import('./components/Family'))
const Transit=lazy(()=>import('./components/Transit'))
const Worship=lazy(()=>import('./components/Worship'))
const Schools=lazy(()=>import('./components/Schools'))
const Abroad=lazy(()=>import('./components/Abroad'))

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

function Logo({s=56}){return <img src="/icon.svg" width={s} height={s} alt="رفيق" className="rounded-[28%]"/>}

function Landing(){
  const [apk,setApk]=useState(APK_URL)
  const [showPrivacy,setShowPrivacy]=useState(false)
  useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>d.exists()&&d.data().apkUrl&&setApk(d.data().apkUrl)).catch(()=>{})},[])
  return <div className="mx-auto max-w-2xl px-5 py-10 text-right" dir="rtl">
    <div className="text-center">
      <div className="mb-4 flex justify-center"><Logo s={88}/></div>
      <h1 className="mb-2 text-3xl font-bold">رفيق</h1>
      <p className="mx-auto mb-6 max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300">
        دليلك المصري للمصالح الحكومية وحياتك اليومية: الأوراق المطلوبة، الرسوم، أقرب مكتب بالخرائط، المترو والقطارات، ملف الأسرة، المصحف، وخزنة مستنداتك. مبادرة فردية مجانية 100%.
      </p>
      {apk
        ?<a href={apk} className="inline-flex items-center gap-2 rounded-2xl bg-[#047857] px-6 py-3 font-bold text-white"><Download size={18}/>تحميل التطبيق للأندرويد (APK)</a>
        :<p className="inline-block rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold shadow-sm dark:bg-slate-800">رابط تحميل الـ APK هيُضاف قريباً (تقدر تثبته الآن من متصفح Chrome)</p>}
    </div>

    <div className="mt-10 space-y-3">
      <h2 className="text-lg font-bold">إيه اللي جوه تطبيق رفيق؟ (أمثلة عملية)</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <div className="mb-2 flex items-center gap-2 font-bold text-[#047857] dark:text-emerald"><Landmark size={18}/>المصالح الحكومية (18 خدمة)</div>
          <p className="mb-2 text-xs leading-6 text-slate-600 dark:text-slate-300">مثال: عايز تطلع بطاقة أو فيش أو جواز سفر؟ هتلاقي الأوراق المطلوبة، الرسوم بالجنيه، وهل تقدر تخلصها أونلاين، مع زرار الخرائط لأقرب مكتب.</p>
          <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-700/60">مثال رسوم البطاقة: عادية 50 ج · مستعجلة 120 ج · VIP 305 ج</div>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <div className="mb-2 flex items-center gap-2 font-bold text-[#047857] dark:text-emerald"><Train size={18}/>المواصلات والمترو والقطارات</div>
          <p className="mb-2 text-xs leading-6 text-slate-600 dark:text-slate-300">اختار محطة البداية والنهاية أو خلي الـ GPS يحدد أقرب محطة ليك، وهيطلعلك عدد المحطات، محطة التبديل، وسعر التذكرة.</p>
          <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-700/60">89 محطة مترو عاملة + الخط الرابع + LRT + المونوريل + السكة الحديد</div>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <div className="mb-2 flex items-center gap-2 font-bold text-[#047857] dark:text-emerald"><Baby size={18}/>بوابة الأسرة والأطفال</div>
          <p className="mb-2 text-xs leading-6 text-slate-600 dark:text-slate-300">سجل أولادك على جهازك من غير حساب: جدول تطعيمات وزارة الصحة وVACSERA، الأدوية والجرعات، متابعة النمو، وأسئلة تربوية حسب السن.</p>
          <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-700/60">بيانات الأسرة محفوظة على جهازك فقط لخصوصيتك</div>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <div className="mb-2 flex items-center gap-2 font-bold text-[#047857] dark:text-emerald"><Lock size={18}/>الخزنة المحلية + العبادات + العقود</div>
          <p className="mb-2 text-xs leading-6 text-slate-600 dark:text-slate-300">احفظ صور بطاقتك وجوازك برقم سري على جهازك وشاركها بعلامة مائية، واقرأ المصحف، وجهز عقود إيجار أو بيع سيارة استرشادية.</p>
          <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] dark:bg-slate-700/60">وكمان: دليل المدارس + سفارات المصريين بالخارج + أرقام الطوارئ</div>
        </div>
      </div>
    </div>

    <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <h2 className="mb-3 font-bold">إزاي تثبت رفيق على موبايلك الأندرويد دلوقتي؟</h2>
      <ol className="list-decimal space-y-2 pr-5 text-sm leading-7 text-slate-700 dark:text-slate-300">
        <li>لو متوفر ملف APK من الزر فوق: حمّله وافتحه واسمح بالتثبيت.</li>
        <li>أو افتح الرابط ده من متصفح <strong>Google Chrome</strong> على الموبايل &gt; اضغط الثلاث نقط فوق &gt; اختار <strong>Add to Home screen (الإضافة للشاشة الرئيسية)</strong> &gt; <strong>Install</strong>.</li>
        <li>افتح أيقونة <strong>رفيق</strong> من شاشة الموبايل وهيفتح معاك التطبيق كامل.</li>
      </ol>
    </div>

    <div className="mt-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <button onClick={()=>setShowPrivacy(v=>!v)} className="flex w-full items-center justify-between text-sm font-bold">
        <span className="flex items-center gap-2"><ShieldCheck size={17} className="text-emerald"/>سياسة الخصوصية وإخلاء المسؤولية</span>
        <ChevronDown size={16} className={'transition-transform '+(showPrivacy?'rotate-180':'')}/>
      </button>
      {showPrivacy&&<div className="mt-3 space-y-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
        <p><strong>إخلاء مسؤولية:</strong> رفيق مبادرة شخصية مجانية ولا يمثل أي جهة حكومية أو رسمية في مصر. راجع الجهة المختصة دائماً قبل أي إجراء.</p>
        <p><strong>الخصوصية:</strong> مستندات الخزنة وبيانات الأسرة تُحفظ محلياً على جهازك فقط ولا تُرفع لخوادمنا. عند إرسال رسالة دعم فني أو اقتراح، يُحفظ الاسم والبريد ونص الرسالة ونوع الجهاز للرد عليك وحل المشكلات فقط.</p>
      </div>}
    </div>

    <div className="mt-8 space-y-2 text-center text-sm">
      <p className="text-slate-600 dark:text-slate-400">Designed &amp; Developed by {DEV_NAME}</p>
      <div className="flex flex-wrap justify-center gap-2 pt-1">
        <a className="rounded-2xl bg-[#047857] px-5 py-2.5 font-bold text-white" href={INSTAPAY} target="_blank" rel="noreferrer">ادعم المشروع عبر إنستا باي</a>
        <a className="rounded-2xl bg-slate-100 px-5 py-2.5 font-bold text-navy dark:bg-slate-800 dark:text-white" href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a>
      </div>
    </div>
  </div>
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
  return <div className="space-y-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-900/50">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">أقرب مكتب ليك</h3>
      <button onClick={locate} disabled={locBusy} className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white">
        <MapPin size={14}/>{locBusy?'بنحدد موقعك...':'وجّهني لأقرب مكتب لموقعي الآن'}
      </button>
    </div>
    {nearest&&<div className="flex items-center justify-between gap-2 rounded-xl border border-emerald/40 bg-emerald/10 p-2.5 text-xs">
      <div><p className="font-bold">{nearest.p.name} ({nearest.km} كم)</p><p className="text-slate-600 dark:text-slate-300">{nearest.p.hours}{nearest.fb?' · (تم التقدير من وسط البلد لتعذر الـ GPS)':''}</p></div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 font-bold text-white" href={`https://www.google.com/maps/dir/?api=1&destination=${nearest.p.lat},${nearest.p.lng}`} target="_blank" rel="noreferrer"><MapPin size={13}/>ابدأ المسار</a>
    </div>}
    <button onClick={()=>setShowAll(v=>!v)} className="text-xs font-bold text-[#047857] underline dark:text-emerald">{showAll?'إخفاء باقي الفروع':`عرض كل المكاتب المسجلة (${list.length})`}</button>
    {showAll&&<div className="space-y-1">{list.map((p,i)=><div key={i} className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 dark:border-slate-700">
      <div><p className="text-xs font-semibold">{p.name}</p><p className="text-[11px] text-slate-500 dark:text-slate-400">{p.hours}</p></div>
      <a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold shadow-sm dark:bg-slate-800" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noreferrer"><MapPin size={12}/>الموقع</a>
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
const cardCls='rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800'

function Services({initialId,onClearInitial}){
  const [items,setItems]=useState(BUILTIN),[openId,setOpenId]=useState(initialId||null),[stack,setStack]=useState([]),[view,setView]=useState('list')
  const [q,setQ]=useState(''),[cat,setCat]=useState('الكل'),[feePick,setFeePick]=useState({})
  const [varPick,setVarPick]=useState(()=>lsJ('rfq_svc_var',{})),[docHave,setDocHave]=useState(()=>lsJ('rfq_svc_have',{})),[trips,setTrips]=useState(()=>lsJ('rfq_trips',[]))
  useEffect(()=>{if(initialId){setOpenId(initialId);setStack([]);setView('list');onClearInitial?.()}},[initialId])
  useEffect(()=>{getDocs(collection(db,'services')).then(s=>{if(!s.empty)setItems(s.docs.map(d=>({...d.data(),id:d.id})))}).catch(()=>{})},[])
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
    return <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
      <button onClick={()=>setDocHave(p=>({...p,[key]:!p[key]}))} className="flex items-center gap-2 text-right">{docHave[key]?<CheckSquare size={18} className="text-emerald"/>:<Square size={18}/>}<span className={docHave[key]?'line-through opacity-60':''}>{t}</span></button>
      {dep&&!docHave[key]&&<button onClick={()=>goSvc(dep.id)} className="rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-[#047857] dark:text-emerald">إزاي أطلعها؟</button>}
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
          <div className="flex gap-2 pt-1 text-xs"><button onClick={()=>{if(v)setVarPick(p=>({...p,[s.id]:v.id}));goSvc(s.id)}} className="rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-[#047857] dark:text-emerald">افتح</button><button onClick={()=>setTrips(x=>x.filter(y=>y.k!==t.k))} className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">شيل</button></div>
        </div>})}
      {!!rows.length&&<div className={cardCls+' space-y-2 text-xs'}>
        <p className="text-sm font-bold">إجمالي الرسوم المتوقعة: {total} ج{unknown?` + ${unknown} رسوم غير محددة`:''}</p>
        <p className="text-slate-500">الرقم تقديري حسب الفئة اللي اخترتها، والأسعار بتتغير فراجعها قبل الدفع.</p>
        <div><p className="mb-1 text-sm font-bold">الأوراق الناقصة ({Object.keys(missing).length})</p>
          {Object.keys(missing).length?<ul className="space-y-1.5">{Object.entries(missing).map(([d,ss])=>{const dep=findDep(d,'')
            return <li key={d} className="flex items-center justify-between gap-2"><span>{d}{ss.length>1?` (مطلوبة في ${ss.length} مشاوير)`:''}</span>{dep&&<button onClick={()=>goSvc(dep.id)} className="shrink-0 rounded-lg bg-emerald/15 px-2 py-1 text-[11px] font-bold text-[#047857] dark:text-emerald">إزاي أطلعها؟</button>}</li>})}</ul>:<p className="font-bold text-emerald">كل الأوراق جاهزة معاك.</p>}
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
        <button onClick={()=>{setView('trips')}} className="inline-flex items-center gap-1 rounded-xl bg-emerald/15 px-3 py-1.5 text-xs font-bold text-[#047857] dark:text-emerald"><ShoppingBag size={14}/>مشاويري ({trips.length})</button>
      </div>
      <div className={cardCls+' space-y-4 text-sm leading-7'}>
        <p className="rounded-xl bg-emerald/10 p-3">{cur.online}</p>
        {!!vs.length&&<div><h3 className="mb-1.5 font-bold">{v?'نوع الطلب':'عايز تعمل إيه بالظبط؟'}</h3>
          <div className="space-y-1.5">{vs.map(x=><button key={x.id} onClick={()=>x.goto?goSvc(x.goto):setVarPick(p=>({...p,[cur.id]:x.id}))} className={'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-right '+(v&&v.id===x.id?'border-[#047857] bg-emerald/10 font-bold':'border-slate-200 dark:border-slate-700')}><span>{x.name}</span>{x.goto&&<span className="text-[11px] font-bold text-[#047857] dark:text-emerald">صفحة مستقلة</span>}</button>)}</div></div>}
        {(!vs.length||v)&&<>
          {!!fs.length&&<div><h3 className="mb-1.5 font-bold">سرعة الاستخراج والرسوم (جنيه)</h3>{fs.map((x,i)=>{const on=(feePick[cur.id]||0)===i;return <button key={i} onClick={()=>setFeePick(p=>({...p,[cur.id]:i}))} className={'mb-1.5 flex w-full justify-between rounded-xl border px-3 py-2.5 '+(on?'border-[#047857] bg-emerald/10 font-bold':'border-slate-200 dark:border-slate-700')}><span>{x.label}</span><span>{x.price}</span></button>})}</div>}
          {!!ds.length&&<div><h3 className="mb-1.5 font-bold">الأوراق المطلوبة (علّم على اللي معاك)</h3><div className="space-y-1.5">{ds.map((d,i)=>doc(d,i,false,cur,v))}</div></div>}
          {!!st.length&&<div><h3 className="font-bold">الخطوات</h3><ol className="list-decimal pr-5">{st.map((d,i)=><li key={i}>{d}</li>)}</ol></div>}
          <button onClick={()=>toggleTrip(cur,v)} className={'w-full rounded-2xl px-4 py-3 text-sm font-bold '+(inTrip(cur,v)?'bg-slate-100 dark:bg-slate-700':'bg-[#047857] text-white')}>{inTrip(cur,v)?'شيل من مشاويري':'ضيف لمشاويري'}</button>
          <Places id={cur.id}/>
          {v&&v.note&&<p className="text-xs text-amber-700 dark:text-amber-300">{v.note}</p>}
          {vs.length>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{VARIANTS_NOTE}</p>}
          {cur.note&&<p className="text-xs text-slate-500 dark:text-slate-400">{cur.note}</p>}
          <p className="text-xs text-slate-500 dark:text-slate-400">المصدر: {cur.source||'—'} · آخر مراجعة: {cur.verifiedAt||'—'}</p>
          <Report s={cur}/>
          {cur.link&&<a className="inline-flex items-center gap-1 text-emerald underline" href={cur.link} target="_blank" rel="noreferrer">الرابط الرسمي<ExternalLink size={14}/></a>}
        </>}
      </div>
    </div>}

  return <div className="space-y-3">
    <div className={cardCls+' space-y-2.5'}>
      <div className="flex gap-2"><input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" placeholder="دور على المصلحة أو نوع الطلب..." value={q} onChange={e=>setQ(e.target.value)}/>
        <button onClick={()=>setView('trips')} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald/15 px-3 text-xs font-bold text-[#047857] dark:text-emerald"><ShoppingBag size={14}/>مشاويري ({trips.length})</button></div>
      <div className="flex flex-wrap gap-1.5">{['الكل',...Object.keys(SVC_CATS)].map(c=><button key={c} onClick={()=>setCat(c)} className={'rounded-2xl px-3 py-1.5 text-xs font-bold '+(cat===c?'bg-[#047857] text-white':'bg-slate-100 dark:bg-slate-700')}>{c}</button>)}</div>
    </div>
    {filtered.map(s=><button key={s.id} onClick={()=>{setStack([]);setOpenId(s.id)}} className={cardCls+' flex w-full items-center justify-between text-right font-bold'}>
      <span>{s.name}{varsOf(s).length>0&&<span className="block text-[11px] font-normal text-slate-500">{varsOf(s).length} أنواع طلب</span>}</span>
      <span className="rounded-xl bg-emerald/15 px-3 py-1 text-xs text-[#047857] dark:text-emerald">افتح</span>
    </button>)}
  </div>
}

function Emergency(){
  return <div className="grid grid-cols-2 gap-3">{EMERGENCY.map(([n,p])=><a key={p} href={'tel:'+p} className="flex items-center justify-between rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800"><span className="font-semibold">{n}</span><span className="flex items-center gap-1 font-bold text-emerald" dir="ltr"><Phone size={16}/>{p}</span></a>)}</div>
}

function Profile({theme,setTheme,showPush}){
  const [pushSt,setPushSt]=useState('')
  const perm='Notification' in window?Notification.permission:'unsupported'
  return <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
    <h2 className="mb-3 font-bold">شكل التطبيق</h2>
    <div className="flex gap-2">{[['light','نهاري',Sun],['dark','ليلي',Moon]].map(([k,l,I])=><button key={k} onClick={()=>setTheme(k)} className={'flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 font-semibold '+(theme===k?'bg-[#047857] text-white':'bg-slate-100 dark:bg-slate-700')}><I size={16}/>{l}</button>)}</div>
    {showPush&&<div className="mt-5">
      <h2 className="mb-2 font-bold">الإشعارات والتذكيرات</h2>
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
        الحالة الحالية: {perm==='granted'?'مفعّلة':perm==='denied'?'مقفولة من إعدادات الموبايل/المتصفح':'لسه مش مفعّلة'}
      </p>
      {perm!=='granted'&&<button onClick={async()=>{const r=await enablePush(VAPID_KEY);setPushSt(r.msg)}} className="inline-flex items-center gap-2 rounded-2xl bg-[#047857] px-4 py-2.5 text-sm font-bold text-white"><Bell size={16}/>تفعيل الإشعارات</button>}
      {perm==='granted'&&<button onClick={async()=>{const r=await enablePush(VAPID_KEY);setPushSt(r.msg)}} className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2 text-xs font-semibold dark:bg-slate-700"><Bell size={15} className="text-emerald"/>تحديث ربط الإشعارات</button>}
      {pushSt&&<p className="mt-2 text-xs font-semibold text-emerald">{pushSt}</p>}
    </div>}
    <h2 className="mb-2 mt-5 font-bold">ادعم المشروع</h2>
    <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">رفيق مجاني وغير رسمي. دعمك بيساعدنا نكمله ونطوره.</p>
    <div className="flex gap-2">
      <a className="flex-1 rounded-2xl bg-[#047857] py-3 text-center font-semibold text-white" href={INSTAPAY} target="_blank" rel="noreferrer">إنستا باي</a>
      <a className="flex-1 rounded-2xl bg-slate-100 py-3 text-center font-semibold dark:bg-slate-700" href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a>
    </div>
  </div>
}

function Report({s}){
  const [open,setO]=useState(false),[t,setT]=useState(''),[st,setSt]=useState('')
  const send=async()=>{if(!t.trim())return;try{const u=await ensureAuth();let ip='';try{const r=await fetch('/api/ip');ip=(await r.json()).ip||''}catch{}await addDoc(collection(db,'tickets'),{text:t.trim(),serviceId:s.id,serviceName:s.name,uid:u.uid,email:u.email||'',name:u.displayName||'',ip,device:navigator.userAgent.slice(0,120),status:'open',ts:serverTimestamp()});setSt('تم الإرسال، شكراً ليك');setT('');setO(false)}catch{setSt('مقدرتش أبعت، اتأكد من النت')}}
  return <div>{!open&&<button className="text-xs underline" onClick={()=>{setO(true);setSt('')}}>بلّغ عن غلطة في المعلومة</button>}
    {open&&<div className="space-y-2"><textarea className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-700" rows={3} maxLength={900} placeholder="إيه الغلطة اللي لاحظتها؟" value={t} onChange={e=>setT(e.target.value)}/><button className="rounded-xl bg-[#047857] px-4 py-2 text-sm font-bold text-white" onClick={send}>إرسال</button></div>}
    {st&&<p className="text-xs">{st}</p>}</div>
}

function Suggest(){
  const u=auth.currentUser
  const [name,setName]=useState(u?.displayName||'')
  const [email,setEmail]=useState(u?.email||'')
  const [t,setT]=useState(''),[st,setSt]=useState('')
  useEffect(()=>{if(u?.displayName&&!name)setName(u.displayName);if(u?.email&&!email)setEmail(u.email)},[u])
  const send=async()=>{
    if(!name.trim()||!email.trim().includes('@')||!t.trim()){setSt('من فضلك اكتب الاسم والإيميل والرسالة عشان نقدر نرد عليك');return}
    try{
      const cur=await ensureAuth()
      let ip='';try{const r=await fetch('/api/ip');ip=(await r.json()).ip||''}catch{}
      await addDoc(collection(db,'tickets'),{
        text:t.trim(),
        serviceId:'suggestion',
        serviceName:'اقتراح أو تواصل',
        uid:cur.uid,
        name:name.trim(),
        email:email.trim().toLowerCase(),
        ip,
        device:navigator.userAgent.slice(0,140),
        status:'open',
        ts:serverTimestamp()
      })
      setSt('رسالتك وصلت، شكراً لمشاركتك! الرد هيوصلك هنا في حسابي.')
      setT('')
    }catch{setSt('مقدرتش أبعت الرسالة، اتأكد من النت')}
  }
  return <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
    <h3 className="mb-1 flex items-center gap-2 font-bold"><MessageSquare size={18} className="text-emerald"/>اقترح أو تواصل معانا</h3>
    <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">عندك اقتراح لخدمة جديدة أو مشكلة واجهتك؟ اكتب بياناتك ورسالتك وهنرد عليك جوه التطبيق.</p>
    <div className="space-y-2.5">
      <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" placeholder="اسمك (إجباري)" value={name} onChange={e=>setName(e.target.value)}/>
      <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-700" dir="ltr" placeholder="البريد الإلكتروني (إجباري)" value={email} onChange={e=>setEmail(e.target.value)}/>
      <textarea className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-600 dark:bg-slate-700" rows={3} maxLength={900} placeholder="اكتب رسالتك أو اقتراحك..." value={t} onChange={e=>setT(e.target.value)}/>
      <button className="rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-bold text-white" onClick={send}>إرسال الرسالة</button>
    </div>
    {st&&<p className="mt-2 text-xs font-semibold text-emerald">{st}</p>}
  </div>
}

function Inbox(){
  const [u,setU]=useState(auth.currentUser),[m,setM]=useState([]),[tk,setTk]=useState([]),[err,setErr]=useState('')
  useEffect(()=>onAuthStateChanged(auth,setU),[])
  useEffect(()=>{
    let pub=[],priv=[]
    const sync=()=>setM([...priv,...pub])
    const u1=onSnapshot(query(collection(db,'messages'),where('to','==','all')),s=>{pub=s.docs.map(d=>({...d.data(),id:d.id}));sync()},()=>{})
    const u2=u?.email?onSnapshot(query(collection(db,'messages'),where('to','==',u.email.toLowerCase())),s=>{priv=s.docs.map(d=>({...d.data(),id:d.id}));sync()},()=>{}):()=>{}
    const u3=u?.uid?onSnapshot(query(collection(db,'tickets'),where('uid','==',u.uid)),s=>setTk(s.docs.map(d=>({...d.data(),id:d.id}))),()=>{}):()=>{setTk([]);return()=>{}}
    return()=>{u1();u2();u3()}
  },[u])
  return <div className="mt-4 space-y-4">
    <div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <h2 className="mb-3 font-bold">الرسائل والإشعارات</h2>
      {!u?.email&&<button className="mb-3 rounded-2xl bg-navy px-5 py-3 text-sm font-semibold text-white dark:bg-emerald" onClick={()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setErr(e.message))}>سجّل دخولك بـ Google عشان تشوف رسائلك الخاصة</button>}
      {m.length?m.map((x,i)=><div key={x.id||i} className="border-b border-slate-200 py-2 dark:border-slate-700"><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>):<p className="text-sm text-slate-500">مفيش رسائل دلوقتي.</p>}
      {err&&<p className="mt-2 text-xs text-red-600">{err}</p>}
    </div>
    {!!tk.length&&<div className="rounded-3xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <h2 className="mb-3 font-bold">ردود خدمة العملاء على رسائلك</h2>
      {tk.map((x,i)=><div key={x.id||i} className="border-b border-slate-200 py-2.5 text-sm dark:border-slate-700">
        <p className="text-xs text-slate-500">{x.serviceName||'عام'} · {x.status==='answered'?'تم الرد':x.status==='closed'?'مُغلقة':'تحت المراجعة'}</p>
        <p className="mt-1">{x.text}</p>
        {x.reply&&<p className="mt-1.5 rounded-xl bg-emerald/10 p-2 font-semibold text-[#047857] dark:text-emerald">رد الإدارة: {x.reply}</p>}
      </div>)}
    </div>}
  </div>
}

const TOUR_STEPS=[
  {t:'أهلاً بيك في رفيق',d:'من الشاشة الرئيسية تقدر تدخل على أي خدمة بضغطة واحدة، وكمان تقدر ترتب الكروت حسب أولوياتك.'},
  {t:'المصالح الحكومية والمواصلات',d:'الأوراق والرسوم وأقرب مكتب بالخرائط لـ 18 مصلحة، وخطة رحلتك بالمترو والقطارات والمونوريل.'},
  {t:'ملف الأسرة والعبادات',d:'تطعيمات وأدوية أولادك على جهازك، والمصحف، ومواقيت الصلاة، وجدول صلوات الأطفال.'},
  {t:'الخزنة والمدارس والعقود',d:'خزنة مستنداتك بقفل محلي وعلامة مائية، وبوابات المدارس، و3 عقود جاهزة، وسفارات المصريين بالخارج.'},
  {t:'تواصل معانا والإشعارات',d:'لو لقيت أي معلومة محتاجة تحديث أو عندك اقتراح، ابعتلنا من "تواصل معانا" والرد هيوصلك جوه التطبيق.'}
]

function Tour({onClose}){
  const [step,setStep]=useState(0),cur=TOUR_STEPS[step]
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-5">
    <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-right shadow-xl dark:bg-slate-800">
      <p className="mb-1 text-xs font-bold text-emerald">جولة سريعة ({step+1} / {TOUR_STEPS.length})</p>
      <h3 className="mb-2 text-lg font-bold">{cur.t}</h3>
      <p className="mb-5 text-sm leading-7 text-slate-600 dark:text-slate-300">{cur.d}</p>
      <div className="flex items-center justify-between gap-2">
        <button onClick={onClose} className="text-xs font-semibold text-slate-500">تخطي</button>
        <div className="flex gap-2">
          {step>0&&<button onClick={()=>setStep(s=>s-1)} className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold dark:bg-slate-700">اللي فات</button>}
          {step<TOUR_STEPS.length-1
            ?<button onClick={()=>setStep(s=>s+1)} className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white">التالي</button>
            :<button onClick={onClose} className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white">يلا نبدأ</button>}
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
  {id:'suggest',t:'تواصل معانا',d:'اقترح خدمة أو ابعت استفسارك',I:MessageSquare}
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
    <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 shadow-sm dark:bg-slate-800">
      <Search size={17} className="text-slate-400"/>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="دوّر على خدمة أو مدرسة أو محطة أو سورة..." className="w-full bg-transparent text-sm outline-none"/>
      {q&&<button onClick={()=>setQ('')} aria-label="مسح"><X size={15}/></button>}
    </div>
    {n.length>=2&&<div className="mt-2 space-y-1 rounded-2xl bg-white p-2 shadow-sm dark:bg-slate-800">
      {res.map((r,i)=><button key={i} onClick={()=>{r.go();setQ('')}} className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-sm hover:bg-slate-50 dark:hover:bg-slate-700"><span className="font-semibold">{r.t}</span><span className="shrink-0 rounded-lg bg-emerald/15 px-2 py-0.5 text-[10px] font-bold text-[#047857] dark:text-emerald">{r.k}</span></button>)}
      {!res.length&&<p className="px-3 py-2 text-xs text-slate-500">مفيش نتيجة. جرّب كلمة تانية أو ابعت لنا اقتراح من "تواصل معانا".</p>}
    </div>}
  </div>
}

function HomeHub({openPortal,openService,visited,openTour}){
  const [order,setOrder]=useState(()=>ls.getJson('rafeeq_home_order',DEFAULT_ORDER))
  const [editMode,setEditMode]=useState(false)
  const [dragId,setDragId]=useState(null)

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
    <GlobalSearch openPortal={openPortal} openService={openService}/>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-base font-bold">عايز تخلص إيه النهارده؟</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">اختار القسم المناسب، وتقدر ترتب الكروت براحتك</p>
      </div>
      <div className="flex gap-1.5">
        <button onClick={openTour} className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold shadow-sm dark:bg-slate-800"><HelpCircle size={14} className="text-emerald"/>الجولة</button>
        <button onClick={()=>setEditMode(v=>!v)} className={'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm '+(editMode?'bg-[#047857] text-white':'bg-white dark:bg-slate-800')}>
          <ArrowUpDown size={14}/>{editMode?'خلصت ترتيب':'رتّب الكروت'}
        </button>
      </div>
    </div>

    {editMode&&<div className="flex items-center justify-between rounded-2xl bg-emerald/10 px-3 py-2 text-xs font-semibold text-[#047857] dark:text-emerald">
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
          className={'relative flex flex-col justify-between rounded-3xl bg-white p-4 text-right shadow-sm transition '+(editMode?'cursor-move border-2 border-dashed border-emerald':'cursor-pointer active:scale-[0.98]')+' dark:bg-slate-800'}
        >
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="rounded-2xl bg-emerald/15 p-2.5 text-[#047857] dark:text-emerald"><Icon size={22}/></div>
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
    if('Notification' in window){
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
      <div className="flex items-center gap-3"><Logo/><h1 className="text-xl font-bold">رفيق</h1></div>
      <div className="flex items-center gap-1.5">
        <button onClick={()=>openPortal('profile')} className="rounded-xl bg-white p-2 shadow-sm dark:bg-slate-800" aria-label="الإشعارات"><Bell size={17} className="text-emerald"/></button>
        <button onClick={()=>openPortal('suggest')} className="rounded-xl bg-white p-2 shadow-sm dark:bg-slate-800" aria-label="الرسائل والدعم"><MessageSquare size={17} className="text-[#047857] dark:text-emerald"/></button>
        {!isHome&&<button onClick={()=>setTab('home')} className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold shadow-sm dark:bg-slate-800">الرئيسية</button>}
      </div>
    </header>

    {pushBanner&&<div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-[#047857] p-3.5 text-xs text-white shadow-sm">
      <div><p className="font-bold">{pushBanner.title}</p><p className="mt-0.5">{pushBanner.body}</p></div>
      <button onClick={()=>setPushBanner(null)} aria-label="إغلاق"><X size={16}/></button>
    </div>}

    {notice&&<div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">{notice}</div>}

    {pushPrompt&&<div className="mb-4 rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <h3 className="mb-1 flex items-center gap-2 font-bold"><Bell size={17} className="text-emerald"/>تفعيل إشعارات رفيق</h3>
      <p className="mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">عشان تستفيد بكل الخدمات وتوصلك تذكيرات الأدوية والتطعيمات وتجديد مستنداتك في ميعادها، اسمح للتطبيق بالإشعارات.</p>
      <div className="flex gap-2">
        <button onClick={askSystemPush} className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white">سماح بالإشعارات</button>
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

    {tour&&<Tour onClose={()=>{ls.set('tour_done','1');setTour(false)}}/>}

    <div key={tab}><Suspense fallback={<p className="py-10 text-center text-sm text-slate-500">جاري التحميل...</p>}>
      {tab==='home'&&<HomeHub openPortal={openPortal} openService={id=>{setTargetSvc(id);setTab('services')}} visited={visited} openTour={()=>setTour(true)}/>}
      {tab==='services'&&<Services initialId={targetSvc} onClearInitial={()=>setTargetSvc(null)}/>}
      {tab==='transit'&&<Transit/>}
      {tab==='family'&&<Family/>}
      {tab==='worship'&&<Worship/>}
      {tab==='vault'&&<Vault/>}
      {tab==='schools'&&<Schools onOpenService={id=>{setTargetSvc(id);setTab('services')}}/>}
      
      {tab==='abroad'&&<Abroad/>}
      {tab==='emergency'&&<Emergency/>}
      {tab==='suggest'&&<Suggest/>}
      {tab==='profile'&&<><Profile theme={theme} setTheme={setTheme} showPush={true}/><Inbox/></>}
    </Suspense></div>

    <nav className="fixed inset-x-4 bottom-4 mx-auto flex max-w-md justify-around rounded-[28px] bg-white/80 p-2 shadow-lg backdrop-blur dark:bg-slate-800/80">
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
