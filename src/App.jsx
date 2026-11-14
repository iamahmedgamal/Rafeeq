import {useEffect,useState} from 'react'
import {addDoc,collection,doc,getDoc,getDocs,query,serverTimestamp,where} from 'firebase/firestore'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup} from 'firebase/auth'
import {Landmark,Siren,User,Sun,Moon,ChevronDown,ExternalLink,Phone,Download,MapPin,Lock,Baby} from 'lucide-react'
import {auth,db,ensureAuth,log} from './firebase'
import {BUILTIN,EMERGENCY} from './data/services'
import {PLACES_BY_SERVICE} from './data/places'
import {DEV_NAME,INSTAPAY,PAYPAL,APK_URL} from './config'
import Admin,{useAuthRole} from './Admin'
import Vault from './components/Vault'
import Family from './components/Family'
const ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}}
function useTheme(){
const [theme,setTheme]=useState(ls.get('theme')||'light')
useEffect(()=>{document.documentElement.classList.toggle('dark',theme==='dark');ls.set('theme',theme)},[theme])
return {theme,setTheme}}
function Logo({s=56}){return <img src="/icon.svg" width={s} height={s} alt="رفيق" className="rounded-[28%]"/>}
function Landing(){const [apk,setApk]=useState(APK_URL);useEffect(()=>{getDoc(doc(db,'settings','app')).then(d=>d.exists()&&d.data().apkUrl&&setApk(d.data().apkUrl)).catch(()=>{})},[]);return <div className="mx-auto max-w-xl px-5 py-12 text-center">
<div className="mb-5 flex justify-center"><Logo s={88}/></div>
<h1 className="mb-3 text-3xl font-bold">رفيق</h1>
<p className="mb-8 leading-8">دليلك للمصالح الحكومية في القاهرة والجيزة: الأوراق المطلوبة، الخطوات، الرسوم، وهل تقدر تخلصها أونلاين. مبادرة فردية مجانية.</p>
{apk?<a href={apk} className="inline-flex items-center gap-2 rounded-2xl bg-emerald px-6 py-3 font-bold text-white"><Download size={18}/>تحميل التطبيق للأندرويد</a>:<p className="rounded-2xl bg-white p-3 text-sm dark:bg-slate-800">رابط التحميل سيُضاف قريباً</p>}
<div className="mt-10 rounded-3xl bg-white p-5 text-right dark:bg-slate-800"><h2 className="mb-3 font-bold">طريقة التثبيت على أندرويد</h2>
<ol className="list-decimal space-y-2 pr-5 text-sm leading-7"><li>حمّل ملف التطبيق من الزر أعلاه.</li><li>افتح الملف واسمح بالتثبيت من هذا المصدر.</li><li>افتح رفيق من شاشة الهاتف.</li></ol></div>
<div className="mt-8 space-y-1 text-sm"><p>Designed &amp; Developed by {DEV_NAME}</p><div className="flex flex-wrap justify-center gap-2 pt-2"><a className="rounded-2xl bg-[#047857] px-4 py-2 font-bold text-white" href={INSTAPAY} target="_blank" rel="noreferrer">ادعم عبر إنستا باي</a><a className="rounded-2xl bg-slate-100 px-4 py-2 font-bold text-navy" href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a></div></div></div>}
function Places({id}){const list=PLACES_BY_SERVICE[id];if(!list?.length)return null
return <div><h3 className="font-bold">الأماكن (القاهرة والجيزة)</h3>{list.map((p,i)=><div key={i} className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 dark:border-slate-700"><div><p>{p.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{p.hours}</p></div>
<a className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#047857] px-3 py-2 text-xs font-bold text-white" href={'https://www.google.com/maps/dir/?api=1&destination='+p.lat+','+p.lng} target="_blank" rel="noreferrer"><MapPin size={14}/>الموقع</a></div>)}
<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">الدبابيس والمواعيد من خرائط جوجل وقد تتغير، تأكد قبل الذهاب.</p></div>}
function Services(){
const [items,setItems]=useState(BUILTIN),[open,setOpen]=useState(null)
useEffect(()=>{getDocs(collection(db,'services')).then(s=>{if(!s.empty)setItems(s.docs.map(d=>({...d.data(),id:d.id})))}).catch(()=>{})},[])
return <div className="space-y-3">{items.map(s=><div key={s.id} className="rounded-3xl bg-white shadow-sm dark:bg-slate-800">
<button className="flex w-full items-center justify-between p-4 text-right font-bold" onClick={()=>setOpen(open===s.id?null:s.id)}>{s.name}
<ChevronDown size={18} className={'transition-transform '+(open===s.id?'rotate-180':'')}/></button>
{open===s.id&&<div className="space-y-4 px-4 pb-4 text-sm leading-7">
<p className="rounded-xl bg-emerald/10 p-3">{s.online}</p>
{!!s.docs?.length&&<div><h3 className="font-bold">الأوراق</h3><ul className="list-disc pr-5">{s.docs.map((d,i)=><li key={i}>{d}</li>)}</ul></div>}
{!!s.steps?.length&&<div><h3 className="font-bold">الخطوات</h3><ol className="list-decimal pr-5">{s.steps.map((d,i)=><li key={i}>{d}</li>)}</ol></div>}
{!!s.fees?.length&&<div><h3 className="font-bold">الرسوم (جنيه)</h3>{s.fees.map((x,i)=><div key={i} className="flex justify-between border-b border-slate-200 py-1 dark:border-slate-700"><span>{x.label}</span><span>{x.price}</span></div>)}</div>}
<Places id={s.id}/>
{s.note&&<p className="text-xs text-slate-500 dark:text-slate-400">{s.note}</p>}<p className="text-xs text-slate-500 dark:text-slate-400">المصدر: {s.source||'—'} · آخر مراجعة: {s.verifiedAt||'—'}</p><Report s={s}/>
{s.link&&<a className="inline-flex items-center gap-1 text-emerald underline" href={s.link} target="_blank" rel="noreferrer">الرابط الرسمي<ExternalLink size={14}/></a>}</div>}</div>)}</div>}
function Emergency(){return <div className="grid grid-cols-2 gap-3">{EMERGENCY.map(([n,p])=><a key={p} href={'tel:'+p} className="flex items-center justify-between rounded-3xl bg-white p-4 shadow-sm dark:bg-slate-800"><span className="font-semibold">{n}</span><span className="flex items-center gap-1 font-bold text-emerald" dir="ltr"><Phone size={16}/>{p}</span></a>)}</div>}
function Profile({theme,setTheme}){return <div className="rounded-3xl bg-white p-5 dark:bg-slate-800"><h2 className="mb-3 font-bold">المظهر</h2>
<div className="flex gap-2">{[['light','نهاري',Sun],['dark','ليلي',Moon]].map(([k,l,I])=><button key={k} onClick={()=>setTheme(k)} className={'flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 font-semibold '+(theme===k?'bg-emerald text-white':'bg-slate-100 dark:bg-slate-700')}><I size={16}/>{l}</button>)}</div>
<h2 className="mb-2 mt-5 font-bold">ادعم المشروع</h2><p className="mb-2 text-sm text-slate-500 dark:text-slate-400">رفيق مجاني وغير رسمي. دعمك يساعد على تطويره.</p><div className="flex gap-2"><a className="flex-1 rounded-2xl bg-[#047857] py-3 text-center font-semibold text-white" href={INSTAPAY} target="_blank" rel="noreferrer">إنستا باي</a><a className="flex-1 rounded-2xl bg-slate-100 py-3 text-center font-semibold dark:bg-slate-700" href={PAYPAL} target="_blank" rel="noreferrer">PayPal</a></div></div>}
function Report({s}){
const [open,setO]=useState(false),[t,setT]=useState(''),[st,setSt]=useState('')
const send=async()=>{if(!t.trim())return;try{const u=await ensureAuth();await addDoc(collection(db,'tickets'),{text:t.trim(),serviceId:s.id,serviceName:s.name,uid:u.uid,email:u.email||'',status:'open',ts:serverTimestamp()});setSt('تم الإرسال، شكراً');setT('');setO(false)}catch{setSt('تعذر الإرسال، تأكد من الإنترنت')}}
return <div>{!open&&<button className="text-xs underline" onClick={()=>{setO(true);setSt('')}}>بلّغ عن خطأ في المعلومة</button>}
{open&&<div className="space-y-2"><textarea className="w-full rounded-xl border border-slate-300 bg-white p-2 text-sm dark:bg-slate-700" rows={3} maxLength={900} placeholder="ما الخطأ؟" value={t} onChange={e=>setT(e.target.value)}/><button className="rounded-xl bg-emerald px-4 py-2 text-sm font-bold text-white" onClick={send}>إرسال</button></div>}
{st&&<p className="text-xs">{st}</p>}</div>}
function Inbox(){
const [u,setU]=useState(auth.currentUser),[m,setM]=useState([]),[err,setErr]=useState('')
useEffect(()=>onAuthStateChanged(auth,setU),[])
useEffect(()=>{if(!u?.email){setM([]);return}getDocs(query(collection(db,'messages'),where('to','==',u.email.toLowerCase()))).then(x=>setM(x.docs.map(d=>d.data()))).catch(()=>{})},[u])
return <div className="mt-4 rounded-3xl bg-white p-5 dark:bg-slate-800"><h2 className="mb-3 font-bold">الرسائل</h2>
{!u?.email?<button className="rounded-2xl bg-navy px-5 py-3 font-semibold text-white dark:bg-emerald" onClick={()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setErr(e.message))}>سجّل الدخول بـ Google لعرض رسائلك</button>
:m.length?m.map((x,i)=><div key={i} className="border-b border-slate-200 py-2 dark:border-slate-700"><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>):<p className="text-sm">لا توجد رسائل.</p>}
{err&&<p className="mt-2 text-xs text-red-600">{err}</p>}</div>}
function SuperApp({theme,setTheme}){
const [tab,setTab]=useState('services'),[ok,setOk]=useState(ls.get('disclaimer')==='1')
useEffect(()=>{log(tab)},[tab]);const tabs=[['services','الخدمات',Landmark],['family','الأسرة',Baby],['vault','الخزنة',Lock],['emergency','الطوارئ',Siren],['profile','حسابي',User]]
if(!ok)return <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6 text-center"><div className="mb-4 flex justify-center"><Logo s={72}/></div>
<p className="mb-6 leading-8">رفيق مبادرة ومجهود فردي مجاني لتسهيل الوصول للمعلومات، ولا يمثل أي جهة حكومية أو رسمية. راجع الجهة المختصة قبل أي إجراء.</p>
<Profile theme={theme} setTheme={setTheme}/>
<button className="mt-5 rounded-2xl bg-navy px-6 py-3 font-bold text-white dark:bg-emerald" onClick={()=>{ls.set('disclaimer','1');setOk(true)}}>موافق، ابدأ</button></div>
return <div className="mx-auto max-w-xl px-4 pb-28 pt-6"><header className="mb-5 flex items-center gap-3"><Logo/><h1 className="text-xl font-bold">رفيق</h1></header>
<div key={tab}>{tab==='services'&&<Services/>}{tab==='family'&&<Family/>}{tab==='vault'&&<Vault/>}{tab==='emergency'&&<Emergency/>}{tab==='profile'&&<><Profile theme={theme} setTheme={setTheme}/><Inbox/></>}</div>
<nav className="fixed inset-x-4 bottom-4 mx-auto flex max-w-sm justify-around rounded-[28px] bg-white/80 p-2 shadow-lg backdrop-blur dark:bg-slate-800/80">
{tabs.map(([k,l,I])=><button key={k} onClick={()=>setTab(k)} className={'flex flex-col items-center gap-1 rounded-2xl px-4 py-2 text-xs font-semibold '+(tab===k?'bg-emerald text-white':'')}><I size={20}/>{l}</button>)}</nav></div>}
function Preview({theme,setTheme}){const {role,loading}=useAuthRole()
if(loading)return <p className="p-8 text-center">...</p>
return role?<SuperApp theme={theme} setTheme={setTheme}/>:<Landing/>}
export default function App(){
const [hash,setHash]=useState(location.hash),{theme,setTheme}=useTheme()
useEffect(()=>{const f=()=>setHash(location.hash);addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
const preview=new URLSearchParams(location.search).get('admin_preview')==='1'
if(hash==='#admin')return <Admin/>
if(standalone)return <SuperApp theme={theme} setTheme={setTheme}/>
if(preview)return <Preview theme={theme} setTheme={setTheme}/>
return <Landing/>}
