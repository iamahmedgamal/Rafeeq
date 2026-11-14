import {useEffect,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {addDoc,collection,deleteDoc,doc,getCountFromServer,getDoc,getDocs,limit,onSnapshot,orderBy,query,serverTimestamp,setDoc,updateDoc,where} from 'firebase/firestore'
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
const [d,setD]=useState({services:[],tickets:[],msgs:[],staff:[],st:{},apk:'',notice:'',onlineCount:0,tokensCount:0})
const [f,setF]=useState(empty),[eid,setEid]=useState(null)
const [m,setM]=useState({to:'',title:'',body:'',push:true}),[a,setA]=useState({email:'',role:'admin',perms:{}}),[apk,setApk]=useState(''),[notice,setNotice]=useState('')
const [lang,setLang]=useState('ar')
const [tFilter,setTFilter]=useState('all'),[tSearch,setTSearch]=useState(''),[replyDraft,setReplyDraft]=useState({})
const [cSearch,setCSearch]=useState('')
const [radar,setRadar]=useState({loading:false,items:[],checkedAt:''})

const loadStatic=async()=>{try{
const st={
  events:await cnt(col('events')),
  installs:await cnt(query(col('events'),where('p','==','install'))),
  services:await cnt(query(col('events'),where('p','==','services'))),
  transit:await cnt(query(col('events'),where('p','==','transit'))),
  family:await cnt(query(col('events'),where('p','==','family'))),
  worship:await cnt(query(col('events'),where('p','==','worship'))),
  vault:await cnt(query(col('events'),where('p','==','vault'))),
  schools:await cnt(query(col('events'),where('p','==','schools'))),
  abroad:await cnt(query(col('events'),where('p','==','abroad'))),
  emergency:await cnt(query(col('events'),where('p','==','emergency')))
}
const ap=await getDoc(doc(db,'settings','app'))
const apkUrl=ap.exists()?ap.data().apkUrl||'':'',appNotice=ap.exists()?ap.data().notice||'':''
setApk(apkUrl);setNotice(appNotice)
let staff=[]
if(role==='owner'||role==='superadmin')staff=(await getDocs(col('admins'))).docs.map(x=>({...x.data(),email:x.id}))
let tokensCount=0
if(can(s,'outbound'))tokensCount=await cnt(col('fcmTokens'))
setD(prev=>({...prev,st,staff,apk:apkUrl,notice:appNotice,tokensCount}))
}catch(e){setMsg('تعذر التحميل: '+e.message)}}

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
  },()=>{}))
  return()=>unsubs.forEach(u=>u())
},[role])

const run=async fn=>{setMsg('');try{await fn();setMsg('تم الحفظ')}catch(e){setMsg('فشل: '+e.message)}}
const shell=c=><div className="min-h-screen bg-cream p-4 text-navy" dir="rtl"><div className="mx-auto max-w-4xl">{c}</div></div>
const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>setMsg(e.message))
if(loading)return shell(<p>جاري التحميل...</p>)
if(!user||!user.email)return shell(<div className="mt-24 text-center"><h1 className="mb-2 text-2xl font-bold">لوحة إدارة رفيق</h1><p className="mb-6 text-sm">للمصرّح لهم فقط</p>
<button className={btn+' bg-navy text-white'} onClick={login}>تسجيل الدخول بحساب Google</button>{msg&&<p className="mt-3 text-sm text-red-600">{msg}</p>}</div>)
if(!role)return shell(<div className="mt-24 text-center"><p className="mb-4">هذا الحساب ({user.email}) غير مصرّح له بالدخول.</p><button className={btn+' bg-slate-200'} onClick={()=>signOut(auth)}>تسجيل الخروج</button></div>)
const top=role==='owner'||role==='superadmin'
const openCount=d.tickets.filter(x=>x.status==='open').length
const answeredCount=d.tickets.filter(x=>x.status==='answered').length
const tabs=[['home','نظرة عامة'],['services','الخدمات'],...(can(s,'services')?[['radar','رادار التحديثات']]:[]),...(can(s,'tickets')?[['tickets',`التذاكر والدعم (${openCount})`]]:[]),...(can(s,'outbound')?[['msgs','العملاء والإشعارات']]:[]),...(top?[['staff','المشرفون']]:[]),...(can(s,'settings')?[['set','الإعدادات']]:[])]
const fld=(k,p,rows)=>rows?<textarea className={inp} rows={rows} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>:<input className={inp} placeholder={p} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/>
const saveSvc=()=>run(async()=>{if(!f.name.trim())throw new Error('اكتب اسم الخدمة')
await setDoc(doc(db,'services',eid||'s'+Date.now()),{name:f.name,online:f.online,docs:lines(f.docs),steps:lines(f.steps),
fees:lines(f.fees).map(l=>{const [x,...y]=l.split(':');return{label:x.trim(),price:y.join(':').trim()}}),link:f.link,note:f.note,source:f.source,verifiedAt:today()})
setF(empty);setEid(null)})
const editSvc=x=>{setEid(x.id);setF({name:x.name||'',online:x.online||'',docs:(x.docs||[]).join('\n'),steps:(x.steps||[]).join('\n'),fees:(x.fees||[]).map(z=>z.label+':'+z.price).join('\n'),link:x.link||'',note:x.note||'',source:x.source||''});scrollTo(0,0)}
const stat=(n,l)=><div className={card}><p className="text-2xl font-bold text-emerald">{n??0}</p><p className="text-xs text-slate-600">{l}</p></div>

const customerMap={}
d.tickets.forEach(t=>{
  const key=(t.email||t.uid||'unknown').toLowerCase()
  if(!customerMap[key])customerMap[key]={key,name:t.name||'',email:t.email||'',uid:t.uid||'',device:t.device||'',ip:t.ip||'',tickets:[],msgs:[]}
  if(!customerMap[key].name&&t.name)customerMap[key].name=t.name
  if(!customerMap[key].device&&t.device)customerMap[key].device=t.device
  if(!customerMap[key].ip&&t.ip)customerMap[key].ip=t.ip
  customerMap[key].tickets.push(t)
})
d.msgs.forEach(x=>{
  if(x.to&&x.to!=='all'){
    const key=x.to.toLowerCase()
    if(!customerMap[key])customerMap[key]={key,name:'',email:key,uid:'',device:'',ip:'',tickets:[],msgs:[]}
    customerMap[key].msgs.push(x)
  }
})
const customers=Object.values(customerMap).filter(c=>{
  const q=cSearch.trim().toLowerCase()
  return !q||c.name.toLowerCase().includes(q)||c.email.toLowerCase().includes(q)||c.uid.toLowerCase().includes(q)||(c.ip||'').includes(q)
})

const filteredTickets=d.tickets.filter(x=>{
  if(tFilter==='open'&&x.status!=='open')return false
  if(tFilter==='answered'&&x.status!=='answered')return false
  if(tFilter==='closed'&&x.status!=='closed')return false
  if(tFilter==='suggestion'&&x.serviceId!=='suggestion')return false
  if(tFilter==='bug'&&x.serviceId==='suggestion')return false
  if(tSearch.trim()){const q=tSearch.trim().toLowerCase();return (x.text||'').toLowerCase().includes(q)||(x.email||'').toLowerCase().includes(q)||(x.name||'').toLowerCase().includes(q)||(x.serviceName||'').toLowerCase().includes(q)||(x.ip||'').includes(q)}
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
          const r=await fetch('/api/notify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await auth.currentUser.getIdToken()},body:JSON.stringify({tokens,title:m.title.trim()||'رفيق',body:m.body.trim()})})
          const j=await r.json().catch(()=>({}))
          pushNote=j.sent?` · تم إرسال إشعار Push (${j.sent} جهاز)`:' · حُفظت داخل التطبيق'
        }else{pushNote=' · حُفظت داخل التطبيق (لا توجد أجهزة مفعلة للـ Push لهذا الهدف)'}
      }catch{}
    }
    setM({to:'',title:'',body:'',push:true})
    setMsg('تم الإرسال'+pushNote)
  }catch(e){setMsg('فشل: '+e.message)}
}

return shell(<div>
<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
  <div><h1 className="text-xl font-bold">{lang==='ar'?'لوحة إدارة رفيق (مباشر)':'Rafeeq Admin Console (Live)'}</h1><p className="text-xs" dir="ltr">{user.email} · {role}</p></div>
  <div className="flex gap-2">
    <button className={btn+' bg-white shadow-sm'} onClick={()=>setLang(l=>l==='ar'?'en':'ar')}>{lang==='ar'?'EN':'عربي'}</button>
    <button className={btn+' bg-white shadow-sm'} onClick={loadStatic}>{lang==='ar'?'تحديث الإحصائيات':'Refresh'}</button>
    <button className={btn+' bg-slate-200'} onClick={()=>signOut(auth)}>خروج</button>
  </div>
</div>
<div className="mb-4 flex flex-wrap gap-2">{tabs.map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={btn+(tab===k?' bg-navy text-white':' bg-white shadow-sm')}>{l}</button>)}</div>
{msg&&<p className="mb-3 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-sm">{msg}</p>}

{tab==='home'&&<div className="space-y-4">
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {stat(d.onlineCount,'متصلين الآن (آخر 3 دقائق)')}
    {stat(openCount,'تذكرة غير مقروءة / مفتوحة')}
    {stat(d.tokensCount,'جهاز مفعّل للإشعارات')}
    {stat(d.st.installs,'تثبيت للتطبيق (PWA)')}
    {stat(d.services.length,'خدمة منشورة')}
    {stat(answeredCount,'تذكرة مُجاب عليها')}
    {stat(d.st.events,'إجمالي التفاعلات')}
    {stat(d.st.services,'الخدمات الحكومية')}
    {stat(d.st.transit,'المواصلات')}
    {stat(d.st.family,'الأسرة')}
    {stat(d.st.worship,'العبادات')}
    {stat(d.st.vault,'الخزنة المحلية')}
  </div>
  <div className={card+' flex flex-wrap gap-2'}>
    <button className={btn+' bg-[#047857] text-white'} onClick={()=>exportCsv(`rafeeq-tickets-${today()}.csv`,['ID','الاسم','البريد','القسم','الحالة','الرسالة','الرد','IP','الجهاز'],d.tickets.map(x=>[x.id,x.name,x.email,x.serviceName,x.status,x.text,x.reply,x.ip,x.device]))}>تصدير التذاكر (CSV)</button>
    <button className={btn+' bg-slate-100'} onClick={()=>exportCsv(`rafeeq-customers-${today()}.csv`,['الاسم','البريد','UID','IP','الجهاز','عدد التذاكر'],customers.map(c=>[c.name,c.email,c.uid,c.ip,c.device,c.tickets.length]))}>تصدير العملاء (CSV)</button>
  </div>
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

{tab==='radar'&&can(s,'services')&&<div className="space-y-3">
  <div className={card+' flex flex-wrap items-center justify-between gap-2'}>
    <div><h2 className="font-bold">رادار التحديثات (مراجعة قبل النشر)</h2><p className="text-xs text-slate-500">يجلب أحدث أخبار الرسوم والمواصلات والمدارس لتراجعها وتحدّث الخدمات بضغطة واحدة.</p></div>
    <button className={btn+' bg-[#047857] text-white'} disabled={radar.loading} onClick={async()=>{setRadar(r=>({...r,loading:true}));try{const r=await fetch('/api/radar',{headers:{Authorization:'Bearer '+await auth.currentUser.getIdToken()}});const j=await r.json();setRadar({loading:false,items:j.items||[],checkedAt:j.checkedAt||''})}catch{setRadar(r=>({...r,loading:false}))}}}>{radar.loading?'جاري الفحص...':'فحص التحديثات الآن'}</button>
  </div>
  {radar.checkedAt&&<p className="text-xs text-slate-500">آخر فحص: {radar.checkedAt.slice(0,16).replace('T',' ')}</p>}
  {radar.items.map((it,i)=><div key={i} className={card+' space-y-1.5'}>
    <div className="flex items-center justify-between text-xs text-slate-500"><span className="rounded-lg bg-emerald/15 px-2 py-0.5 font-bold text-[#047857]">{it.cat}</span><span>{it.source}</span></div>
    <p className="text-sm font-semibold">{it.title}</p>
    <div className="flex flex-wrap gap-3 pt-1 text-xs">
      {it.link&&<a href={it.link} target="_blank" rel="noreferrer" className="font-bold text-emerald underline">اقرأ المصدر</a>}
      <button onClick={()=>setTab('services')} className="font-bold text-navy underline">تعديل خدمة بناءً على الخبر</button>
    </div>
  </div>)}
  {!radar.items.length&&!radar.loading&&<p className="text-sm text-slate-500">اضغط "فحص التحديثات الآن" لجلب آخر الأخبار والتعديلات.</p>}
</div>}
{tab==='tickets'&&<div className="space-y-3">
<div className={card+' space-y-2'}>
<input className={inp} placeholder="بحث فوري (الاسم، البريد، النص، IP)..." value={tSearch} onChange={e=>setTSearch(e.target.value)}/>
<div className="flex flex-wrap gap-2">{[['all','الكل'],['open',`مفتوحة (${openCount})`],['answered','مُجاب عليها'],['closed','مُغلقة'],['bug','بلاغات أخطاء'],['suggestion','اقتراحات وتواصل']].map(([k,l])=><button key={k} onClick={()=>setTFilter(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold '+(tFilter===k?'bg-navy text-white':'bg-slate-100')}>{l}</button>)}</div>
</div>
{filteredTickets.map(x=><div key={x.id} className={card+' space-y-2 border-r-4 '+(x.status==='open'?'border-emerald':'border-slate-200')}>
<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
  <span><strong>{x.name||'زائر'}</strong> · {x.email||'بدون بريد'} · {x.serviceName||'عام'}</span>
  <span className={'rounded-lg px-2 py-0.5 font-bold '+(x.status==='open'?'bg-emerald/15 text-[#047857]':'bg-slate-100')}>{x.status==='open'?'جديد':x.status==='answered'?'تم الرد':'مغلق'}</span>
</div>
{(x.ip||x.device)&&<p className="text-[11px] text-slate-400" dir="ltr">{x.ip?`IP: ${x.ip} · `:''}{x.device||''}</p>}
<p className="text-sm">{x.text}</p>
{x.reply&&<p className="rounded-xl bg-emerald/10 p-2.5 text-sm">الرد: {x.reply}</p>}
<div className="flex flex-wrap gap-2 pt-1">
<input className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-sm" placeholder="اكتب الرد (يظهر للعميل لحظياً)..." value={replyDraft[x.id]??''} onChange={e=>setReplyDraft({...replyDraft,[x.id]:e.target.value})}/>
<button className="rounded-xl bg-[#047857] px-3 py-1.5 text-xs font-bold text-white" onClick={()=>{const r=(replyDraft[x.id]||'').trim();r&&run(async()=>{await updateDoc(doc(db,'tickets',x.id),{reply:r,status:'answered'});setReplyDraft(p=>({...p,[x.id]:''}))})}}>إرسال الرد</button>
{x.status!=='closed'&&<button className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold" onClick={()=>run(()=>updateDoc(doc(db,'tickets',x.id),{status:'closed'}))}>إغلاق</button>}
{x.email&&can(s,'outbound')&&<button className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold" onClick={()=>{setM({to:x.email,title:'رد بخصوص: '+(x.serviceName||'رفيق'),body:'',push:true});setTab('msgs')}}>رسالة/Push</button>}
</div></div>)}
{!filteredTickets.length&&<p className="text-sm">لا توجد تذاكر مطابقة.</p>}</div>}

{tab==='msgs'&&<div className="space-y-3">
<div className={card+' space-y-2'}>
<h2 className="font-bold">البحث في العملاء (بيانات، جهاز، IP، تذاكر)</h2>
<input className={inp} placeholder="ابحث بالاسم أو البريد أو UID أو IP..." value={cSearch} onChange={e=>setCSearch(e.target.value)}/>
<div className="max-h-56 space-y-2 overflow-y-auto pt-1">
  {customers.map(c=><div key={c.key} className="rounded-xl border border-slate-200 p-2.5 text-xs">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-bold">{c.name||'زائر'} · <span dir="ltr">{c.email||c.uid}</span></span>
      {c.email&&<button onClick={()=>setM({...m,to:c.email})} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-[#047857]">اختيار للإرسال</button>}
    </div>
    <p className="mt-1 text-slate-500" dir="ltr">{c.ip?`IP: ${c.ip} · `:''}تذاكر: {c.tickets.length} · رسائل: {c.msgs.length} · {c.device||''}</p>
  </div>)}
  {!customers.length&&<p className="text-xs text-slate-500">لا يوجد عملاء مطابقين.</p>}
</div>
</div>
<div className={card+' space-y-2'}>
<div className="flex items-center justify-between gap-2"><h2 className="font-bold">إرسال رسالة أو إشعار Push فوري</h2><button className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900" onClick={()=>setM({...m,to:'all'})}>تحديد كل المستخدمين</button></div>
<input className={inp} dir="ltr" placeholder="بريد العميل أو all للجميع" value={m.to} onChange={e=>setM({...m,to:e.target.value})}/>
<input className={inp} placeholder="العنوان" value={m.title} onChange={e=>setM({...m,title:e.target.value})}/>
<textarea className={inp} rows={3} placeholder="نص الرسالة أو الإشعار" value={m.body} onChange={e=>setM({...m,body:e.target.value})}/>
<label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={m.push} onChange={e=>setM({...m,push:e.target.checked})}/>إرسال إشعار Push لحظي للأجهزة المفعلة (عبر Vercel)</label>
<button className={btn+' bg-[#047857] text-white'} onClick={sendMessage}>إرسال الآن</button>
</div>
{d.msgs.map(x=><div key={x.id} className={card}><p className="text-xs text-slate-500" dir="ltr">{x.to==='all'?'إشعار عام للجميع':x.to}</p><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>)}</div>}

{tab==='staff'&&top&&<div className="space-y-3"><div className={card+' space-y-2'}><input className={inp} dir="ltr" placeholder="البريد الإلكتروني للمشرف" value={a.email} onChange={e=>setA({...a,email:e.target.value})}/>
<select className={inp} value={a.role} onChange={e=>setA({...a,role:e.target.value})}>{role==='owner'&&<option value="superadmin">Super Admin</option>}<option value="admin">Admin</option><option value="moderator">Moderator</option></select>
{a.role!=='superadmin'&&<div className="space-y-2"><div className="flex flex-wrap gap-2"><span className="text-xs font-bold text-slate-500">قوالب جاهزة:</span>
{[['support','دعم فني فقط'],['editor','محرر محتوى'],['full','صلاحيات كاملة']].map(([pk,pl])=><button key={pk} onClick={()=>setA({...a,perms:{...ROLE_PRESETS[pk]}})} className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold">{pl}</button>)}</div>
<div className="grid grid-cols-2 gap-1 text-sm">{Object.entries(PERMS).map(([k,l])=><label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!a.perms[k]} onChange={e=>setA({...a,perms:{...a.perms,[k]:e.target.checked}})}/>{l}</label>)}</div></div>}
<button className={btn+' bg-[#047857] text-white'} onClick={()=>a.email.includes('@')&&run(async()=>{await setDoc(doc(db,'admins',a.email.trim().toLowerCase()),{role:a.role,perms:a.role==='superadmin'?{}:a.perms});await loadStatic()})}>حفظ المشرف</button></div>
{d.staff.map(x=><div key={x.email} className={card+' flex items-center justify-between'}><span dir="ltr" className="text-sm">{x.email} · {x.role}</span>
<button className="text-sm text-red-600" onClick={()=>run(async()=>{await deleteDoc(doc(db,'admins',x.email));await loadStatic()})}>حذف</button></div>)}</div>}

{tab==='set'&&can(s,'settings')&&<div className={card+' space-y-3'}>
<div><h2 className="mb-1 font-bold">رابط تحميل الـ APK</h2><input className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://..."/></div>
<div><h2 className="mb-1 font-bold">رسالة تنبيه عامة أعلى التطبيق (اختياري)</h2><input className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder="اتركه فارغاً لإخفاء التنبيه"/></div>
<button className={btn+' bg-[#047857] text-white'} onClick={()=>run(()=>setDoc(doc(db,'settings','app'),{apkUrl:apk.trim(),notice:notice.trim()},{merge:true}))}>حفظ الإعدادات</button></div>}
</div>)}
