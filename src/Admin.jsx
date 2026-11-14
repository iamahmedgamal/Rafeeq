import {useEffect,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteDoc,doc,getCountFromServer,getDoc,getDocs,limit,orderBy,query,serverTimestamp,setDoc,updateDoc,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL} from './config'
import {BUILTIN} from './data/services'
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
  editor:{services:true,catalog:true,analytics:true},
  full:{services:true,catalog:true,tickets:true,outbound:true,analytics:true,settings:true}
}
export const can=(s,p)=>s.role==='owner'||s.role==='superadmin'||!!s.perms?.[p]
export function useAuthRole(){
const [s,set]=useState({user:null,role:null,perms:{},loading:true})
useEffect(()=>onAuthStateChanged(auth,async u=>{
if(!u||!u.email){set({user:u,role:null,perms:{},loading:false});return}
const em=u.email.toLowerCase();let role=null,perms={}
if(em===OWNER_EMAIL&&u.emailVerified)role='owner'
else if(u.emailVerified){try{const d=await getDoc(doc(db,'admins',em));if(d.exists()){role=d.data().role;perms=d.data().perms||{}}}catch{}}
set({user:u,role,perms,loading:false})}),[])
return s}
const col=n=>collection(db,n)
const cnt=async q=>{try{return (await getCountFromServer(q)).data().count}catch{return 0}}
const inp='w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm'
const btn='rounded-xl px-4 py-2 text-sm font-semibold'
const card='rounded-2xl bg-white p-4 shadow-sm'
const empty={name:'',online:'',docs:'',steps:'',fees:'',link:'',note:'',source:''}
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
const today=()=>new Date().toISOString().slice(0,10)
export default function Admin(){
const s=useAuthRole(),{user,role,loading}=s
const [tab,setTab]=useState('home'),[msg,setMsg]=useState('')
const [d,setD]=useState({services:[],tickets:[],msgs:[],staff:[],st:{},apk:'',notice:''})
const [f,setF]=useState(empty),[eid,setEid]=useState(null)
const [m,setM]=useState({to:'',title:'',body:'',push:true}),[a,setA]=useState({email:'',role:'admin',perms:{}}),[apk,setApk]=useState(''),[notice,setNotice]=useState('')
const [tFilter,setTFilter]=useState('all'),[tSearch,setTSearch]=useState(''),[replyDraft,setReplyDraft]=useState({})
const [uSearch,setUSearch]=useState('')
const load=async()=>{try{
const n={...d,st:{}}
n.services=(await getDocs(col('services'))).docs.map(x=>({...x.data(),id:x.id}))
if(can(s,'tickets'))n.tickets=(await getDocs(query(col('tickets'),orderBy('ts','desc'),limit(100)))).docs.map(x=>({...x.data(),id:x.id}))
if(can(s,'outbound'))n.msgs=(await getDocs(query(col('messages'),orderBy('ts','desc'),limit(40)))).docs.map(x=>({...x.data(),id:x.id}))
if(role==='owner'||role==='superadmin')n.staff=(await getDocs(col('admins'))).docs.map(x=>({...x.data(),email:x.id}))
const ap=await getDoc(doc(db,'settings','app'));n.apk=ap.exists()?ap.data().apkUrl||'':'';n.notice=ap.exists()?ap.data().notice||'':'';setApk(n.apk);setNotice(n.notice)
n.st={
  events:await cnt(col('events')),
  open:can(s,'tickets')?await cnt(query(col('tickets'),where('status','==','open'))):0,
  answered:can(s,'tickets')?await cnt(query(col('tickets'),where('status','==','answered'))):0,
  services:await cnt(query(col('events'),where('p','==','services'))),
  transit:await cnt(query(col('events'),where('p','==','transit'))),
  family:await cnt(query(col('events'),where('p','==','family'))),
  worship:await cnt(query(col('events'),where('p','==','worship'))),
  vault:await cnt(query(col('events'),where('p','==','vault'))),
  schools:await cnt(query(col('events'),where('p','==','schools'))),
  contracts:await cnt(query(col('events'),where('p','==','contracts'))),
  abroad:await cnt(query(col('events'),where('p','==','abroad'))),
  emergency:await cnt(query(col('events'),where('p','==','emergency')))
}
setD(n)}catch(e){setMsg('تعذر التحميل: '+e.message)}}
useEffect(()=>{if(role)load()},[role])
const run=async fn=>{setMsg('');try{await fn();await load();setMsg('تم الحفظ')}catch(e){setMsg('فشل: '+e.message)}}
const shell=c=><div className="min-h-screen bg-cream p-4 text-navy" dir="rtl"><div className="mx-auto max-w-3xl">{c}</div></div>
const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setMsg(e.message))
if(loading)return shell(<p>جاري التحميل...</p>)
if(!user||!user.email)return shell(<div className="mt-24 text-center"><h1 className="mb-2 text-2xl font-bold">لوحة إدارة رفيق</h1><p className="mb-6 text-sm">للمصرّح لهم فقط</p>
<button className={btn+' bg-navy text-white'} onClick={login}>تسجيل الدخول بحساب Google</button>{msg&&<p className="mt-3 text-sm text-red-600">{msg}</p>}</div>)
if(!role)return shell(<div className="mt-24 text-center"><p className="mb-4">هذا الحساب ({user.email}) غير مصرّح له بالدخول.</p><button className={btn+' bg-slate-200'} onClick={()=>signOut(auth)}>تسجيل الخروج</button></div>)
const top=role==='owner'||role==='superadmin'
const tabs=[['home','نظرة عامة'],['services','الخدمات'],...(can(s,'tickets')?[['tickets','التذاكر وخدمة العملاء']]:[]),...(can(s,'outbound')?[['msgs','الرسائل والإشعارات']]:[]),...(top?[['staff','المشرفون']]:[]),...(can(s,'settings')?[['set','الإعدادات']]:[])]
const fld=(k,p,rows)=>rows?<textarea className={inp} rows={rows} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>:<input className={inp} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>
const saveSvc=()=>run(async()=>{if(!f.name.trim())throw new Error('اكتب اسم الخدمة')
await setDoc(doc(db,'services',eid||'s'+Date.now()),{name:f.name,online:f.online,docs:lines(f.docs),steps:lines(f.steps),
fees:lines(f.fees).map(l=>{const [x,...y]=l.split(':');return{label:x.trim(),price:y.join(':').trim()}}),link:f.link,note:f.note,source:f.source,verifiedAt:today()})
setF(empty);setEid(null)})
const editSvc=x=>{setEid(x.id);setF({name:x.name||'',online:x.online||'',docs:(x.docs||[]).join('\n'),steps:(x.steps||[]).join('\n'),fees:(x.fees||[]).map(z=>z.label+':'+z.price).join('\n'),link:x.link||'',note:x.note||'',source:x.source||''});scrollTo(0,0)}
const stat=(n,l)=><div className={card}><p className="text-2xl font-bold text-emerald">{n??0}</p><p className="text-xs text-slate-600">{l}</p></div>
const knownUsers=[...new Set([...d.tickets.map(x=>x.email).filter(Boolean),...d.msgs.map(x=>x.to).filter(x=>x&&x!=='all')])].filter(e=>!uSearch.trim()||e.toLowerCase().includes(uSearch.trim().toLowerCase()))
const filteredTickets=d.tickets.filter(x=>{
  if(tFilter==='open'&&x.status!=='open')return false
  if(tFilter==='answered'&&x.status!=='answered')return false
  if(tFilter==='closed'&&x.status!=='closed')return false
  if(tFilter==='suggestion'&&x.serviceId!=='suggestion')return false
  if(tFilter==='bug'&&x.serviceId==='suggestion')return false
  if(tSearch.trim()){const q=tSearch.trim().toLowerCase();return (x.text||'').toLowerCase().includes(q)||(x.email||'').toLowerCase().includes(q)||(x.serviceName||'').toLowerCase().includes(q)}
  return true
})
const sendMessage=async()=>{
  const target=m.to.trim().toLowerCase()
  if(!((target==='all'||target.includes('@'))&&m.body.trim()))return
  setMsg('')
  try{
    await addDoc(col('messages'),{to:target,title:m.title.trim()||'رفيق',body:m.body.trim(),from:user.email,ts:serverTimestamp()})
    let pushNote=''
    if(m.push){
      try{
        const tSnap=target==='all'?await getDocs(col('fcmTokens')):await getDocs(query(col('fcmTokens'),where('email','==',target)))
        const tokens=tSnap.docs.map(x=>x.data().token).filter(Boolean)
        if(tokens.length){
          const r=await fetch('/api/notify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tokens,title:m.title.trim()||'رفيق',body:m.body.trim()})})
          const j=await r.json().catch(()=>({}))
          pushNote=j.sent?` · تم إرسال إشعار Push (${j.sent})`:' · حُفظت داخل التطبيق (مفتاح Vercel Push غير مضبوط)'
        }
      }catch{}
    }
    setM({to:'',title:'',body:'',push:true})
    await load()
    setMsg('تم الإرسال'+pushNote)
  }catch(e){setMsg('فشل: '+e.message)}
}
return shell(<div>
<div className="mb-4 flex items-center justify-between"><div><h1 className="text-xl font-bold">لوحة الإدارة</h1><p className="text-xs" dir="ltr">{user.email} · {role}</p></div><button className={btn+' bg-slate-200'} onClick={()=>signOut(auth)}>خروج</button></div>
<div className="mb-4 flex flex-wrap gap-2">{tabs.map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={btn+(tab===k?' bg-navy text-white':' bg-white')}>{l}</button>)}</div>
{msg&&<p className="mb-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold">{msg}</p>}
{tab==='home'&&<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
{stat(d.services.length,'خدمة منشورة')}{stat(d.st.open,'تذكرة مفتوحة')}{stat(d.st.answered,'تذكرة مُجاب عليها')}
{stat(d.st.events,'إجمالي الاستخدام')}{stat(d.st.services,'الخدمات الحكومية')}{stat(d.st.transit,'المواصلات')}
{stat(d.st.family,'الأسرة')}{stat(d.st.worship,'العبادات')}{stat(d.st.vault,'الخزنة المحلية')}
{stat(d.st.schools,'المدارس')}{stat(d.st.contracts,'العقود')}{stat(d.st.abroad,'المصريين بالخارج')}
</div>}
{tab==='services'&&<div className="space-y-3">
{can(s,'services')&&<div className={card+' space-y-2'}><h2 className="font-bold">{eid?'تعديل خدمة':'إضافة خدمة'}</h2>
{fld('name','اسم الخدمة')}{fld('online','هل تتم أونلاين؟')}{fld('docs','الأوراق (سطر لكل ورقة)',3)}{fld('steps','الخطوات (سطر لكل خطوة)',3)}{fld('fees','الرسوم (البند:السعر في كل سطر)',3)}{fld('link','الرابط الرسمي')}{fld('source','المصدر')}{fld('note','ملاحظة')}
<div className="flex flex-wrap gap-2"><button className={btn+' bg-[#047857] text-white'} onClick={saveSvc}>حفظ</button>
{eid&&<button className={btn+' bg-slate-200'} onClick={()=>{setEid(null);setF(empty)}}>إلغاء التعديل</button>}
<button className={btn+' bg-slate-200'} onClick={()=>run(async()=>{for(const x of BUILTIN)await setDoc(doc(db,'services',x.id),x)})}>رفع الخدمات الأساسية</button></div></div>}
{d.services.map(x=><div key={x.id} className={card+' flex items-center justify-between'}><div><p className="font-semibold">{x.name}</p><p className="text-xs text-slate-500">آخر مراجعة: {x.verifiedAt||'—'}</p></div>
{can(s,'services')&&<div className="flex gap-3 text-sm"><button className="text-emerald" onClick={()=>editSvc(x)}>تعديل</button><button className="text-red-600" onClick={()=>confirm('حذف الخدمة؟')&&run(()=>deleteDoc(doc(db,'services',x.id)))}>حذف</button></div>}</div>)}
{!d.services.length&&<p className="text-sm">لا توجد خدمات بعد. اضغط "رفع الخدمات الأساسية".</p>}</div>}
{tab==='tickets'&&<div className="space-y-3">
<div className={card+' space-y-2'}>
<input className={inp} placeholder="بحث في التذاكر (النص، البريد، القسم)..." value={tSearch} onChange={e=>setTSearch(e.target.value)}/>
<div className="flex flex-wrap gap-2">{[['all','الكل'],['open','مفتوحة'],['answered','مُجاب عليها'],['closed','مُغلقة'],['bug','بلاغات أخطاء'],['suggestion','اقتراحات وتواصل']].map(([k,l])=><button key={k} onClick={()=>setTFilter(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold '+(tFilter===k?'bg-navy text-white':'bg-slate-100')}>{l}</button>)}</div>
</div>
{filteredTickets.map(x=><div key={x.id} className={card+' space-y-2'}>
<div className="flex items-center justify-between text-xs text-slate-500"><span>{x.serviceName||'عام'} · {x.email||'بدون بريد'}</span><span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold">{x.status}</span></div>
<p className="text-sm">{x.text}</p>
{x.reply&&<p className="rounded-xl bg-emerald/10 p-2.5 text-sm">الرد: {x.reply}</p>}
<div className="flex flex-wrap gap-2 pt-1">
<input className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-sm" placeholder="اكتب الرد (يظهر للمستخدم داخل التطبيق)..." value={replyDraft[x.id]??''} onChange={e=>setReplyDraft({...replyDraft,[x.id]:e.target.value})}/>
<button className="rounded-xl bg-[#047857] px-3 py-1.5 text-xs font-bold text-white" onClick={()=>{const r=(replyDraft[x.id]||'').trim();r&&run(async()=>{await updateDoc(doc(db,'tickets',x.id),{reply:r,status:'answered'});setReplyDraft(p=>({...p,[x.id]:''}))})}}>حفظ الرد</button>
{x.status!=='closed'&&<button className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold" onClick={()=>run(()=>updateDoc(doc(db,'tickets',x.id),{status:'closed'}))}>إغلاق</button>}
{x.email&&can(s,'outbound')&&<button className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold" onClick={()=>{setM({to:x.email,title:'رد بخصوص: '+(x.serviceName||'رفيق'),body:'',push:true});setTab('msgs')}}>رسالة مباشرة</button>}
</div></div>)}
{!filteredTickets.length&&<p className="text-sm">لا توجد تذاكر مطابقة.</p>}</div>}
{tab==='msgs'&&<div className="space-y-3">
<div className={card+' space-y-2'}>
<h2 className="font-bold">البحث في المستخدمين (من التذاكر والرسائل)</h2>
<input className={inp} placeholder="ابحث ببريد المستخدم..." value={uSearch} onChange={e=>setUSearch(e.target.value)}/>
{!!knownUsers.length&&<div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pt-1">{knownUsers.map(em=><button key={em} onClick={()=>setM({...m,to:em})} className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold" dir="ltr">{em}</button>)}</div>}
</div>
<div className={card+' space-y-2'}>
<div className="flex items-center justify-between gap-2"><h2 className="font-bold">إرسال رسالة أو إشعار عام</h2><button className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900" onClick={()=>setM({...m,to:'all'})}>تحديد كل المستخدمين</button></div>
<input className={inp} dir="ltr" placeholder="بريد المستخدم أو all للجميع" value={m.to} onChange={e=>setM({...m,to:e.target.value})}/>
<input className={inp} placeholder="العنوان" value={m.title} onChange={e=>setM({...m,title:e.target.value})}/>
<textarea className={inp} rows={3} placeholder="نص الرسالة أو الإشعار" value={m.body} onChange={e=>setM({...m,body:e.target.value})}/>
<label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={m.push} onChange={e=>setM({...m,push:e.target.checked})}/>إرسال إشعار Push للأجهزة المفعلة (عبر Vercel)</label>
<button className={btn+' bg-[#047857] text-white'} onClick={sendMessage}>إرسال</button>
</div>
{d.msgs.map(x=><div key={x.id} className={card}><p className="text-xs text-slate-500" dir="ltr">{x.to==='all'?'إشعار عام للجميع':x.to}</p><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>)}</div>}
{tab==='staff'&&top&&<div className="space-y-3"><div className={card+' space-y-2'}><input className={inp} dir="ltr" placeholder="البريد الإلكتروني للمشرف" value={a.email} onChange={e=>setA({...a,email:e.target.value})}/>
<select className={inp} value={a.role} onChange={e=>setA({...a,role:e.target.value})}>{role==='owner'&&<option value="superadmin">Super Admin</option>}<option value="admin">Admin</option><option value="moderator">Moderator</option></select>
{a.role!=='superadmin'&&<div className="space-y-2"><div className="flex flex-wrap gap-2"><span className="text-xs font-bold text-slate-500">قوالب جاهزة:</span>
{[['support','دعم فني فقط'],['editor','محرر محتوى'],['full','صلاحيات كاملة']].map(([pk,pl])=><button key={pk} onClick={()=>setA({...a,perms:{...ROLE_PRESETS[pk]}})} className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold">{pl}</button>)}</div>
<div className="grid grid-cols-2 gap-1 text-sm">{Object.entries(PERMS).map(([k,l])=><label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!a.perms[k]} onChange={e=>setA({...a,perms:{...a.perms,[k]:e.target.checked}})}/>{l}</label>)}</div></div>}
<button className={btn+' bg-[#047857] text-white'} onClick={()=>a.email.includes('@')&&run(()=>setDoc(doc(db,'admins',a.email.trim().toLowerCase()),{role:a.role,perms:a.role==='superadmin'?{}:a.perms}))}>حفظ المشرف</button></div>
{d.staff.map(x=><div key={x.email} className={card+' flex items-center justify-between'}><span dir="ltr" className="text-sm">{x.email} · {x.role}</span>
<button className="text-sm text-red-600" onClick={()=>run(()=>deleteDoc(doc(db,'admins',x.email)))}>حذف</button></div>)}</div>}
{tab==='set'&&can(s,'settings')&&<div className={card+' space-y-3'}>
<div><h2 className="mb-1 font-bold">رابط تحميل الـ APK</h2><input className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://..."/></div>
<div><h2 className="mb-1 font-bold">رسالة تنبيه عامة أعلى التطبيق (اختياري)</h2><input className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder="اتركه فارغاً لإخفاء التنبيه"/></div>
<button className={btn+' bg-[#047857] text-white'} onClick={()=>run(()=>setDoc(doc(db,'settings','app'),{apkUrl:apk.trim(),notice:notice.trim()},{merge:true}))}>حفظ الإعدادات</button></div>}
</div>)}
