import { apiUrl } from './utils/apiBase'
import {useEffect,useState} from 'react'
import {addDoc,collection,getDocs,limit,orderBy,query,serverTimestamp} from 'firebase/firestore'
import {auth,db} from './firebase'
import {audit} from './audit'

const inp='w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const days=t=>t?.seconds?(Date.now()/1000-t.seconds)/86400:9999
const ago=t=>{const d=days(t);return d<1?'اليوم':d<2?'امبارح':d<999?Math.floor(d)+' يوم':'—'}
const Sel=({v,set,opts})=><select className={inp} value={v} onChange={e=>set(e.target.value)}>{opts.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>

export default function AdminAudience(){
  const [users,setUsers]=useState([]),[tickets,setTickets]=useState([]),[tokens,setTokens]=useState({}),[hist,setHist]=useState([])
  const [q,setQ]=useState(''),[authFlt,setAuthFlt]=useState('all'),[open,setOpen]=useState(null),[mode,setMode]=useState('all'),[picked,setPicked]=useState([])
  const [flt,setFlt]=useState({auth:'any',push:'any',platform:'any',active:'any',installed:'any'})
  const [m,setM]=useState({kind:'inbox',category:'general',targetTab:'home',scheduledFor:'',title:'',body:'',push:true}),[st,setSt]=useState('')
  const load=async()=>{
    try{setUsers((await getDocs(query(collection(db,'users'),orderBy('lastSeen','desc'),limit(1000)))).docs.map(d=>({...d.data(),uid:d.id})))}catch{}
    try{setTickets((await getDocs(query(collection(db,'tickets'),orderBy('ts','desc'),limit(500)))).docs.map(d=>({...d.data(),id:d.id})))}catch{}
    try{const t={};(await getDocs(collection(db,'fcmTokens'))).docs.forEach(d=>{if(d.data().token)t[d.id]=d.data().token});setTokens(t)}catch{}
    try{setHist((await getDocs(query(collection(db,'messages'),orderBy('ts','desc'),limit(15)))).docs.map(d=>({...d.data(),id:d.id})))}catch{}
  }
  useEffect(()=>{load()},[])
  const nq=q.trim().toLowerCase()
  const shown=users.filter(u=>(authFlt==='all'||(authFlt==='google'?!!u.email:!u.email))&&(!nq||[u.name,u.email,u.uid,u.device].some(v=>(v||'').toLowerCase().includes(nq)))).slice(0,60)
  const match=u=>(flt.auth==='any'||(flt.auth==='yes')===!!u.email)&&(flt.push==='any'||!!tokens[u.uid])&&(flt.platform==='any'||u.platform===flt.platform)&&(flt.active==='any'||days(u.lastSeen)<=+flt.active)&&(flt.installed==='any'||!!u.standalone)
  const targets=mode==='all'?users:mode==='filter'?users.filter(match):users.filter(u=>picked.includes(u.uid))
  const pushCount=mode==='all'?Object.keys(tokens).length:targets.filter(u=>tokens[u.uid]).length
  const send=async()=>{
    if(!m.title.trim()&&!m.body.trim()){setSt('اكتب عنوان أو نص الرسالة');return}
    if(mode!=='all'&&!targets.length){setSt('مفيش مستخدمين مطابقين');return}
    if(!window.confirm(`هتبعت لـ ${mode==='all'?'كل المستخدمين':targets.length+' مستخدم'}. متأكد؟`))return
    try{
      const schedMs=m.scheduledFor?new Date(m.scheduledFor).getTime():0
      const isFuture=Number.isFinite(schedMs)&&schedMs>Date.now()+30000
      const d={title:m.title.trim()||'رفيق',body:m.body.trim(),kind:m.kind,category:m.category||'general',targetTab:m.targetTab||'home',scheduledFor:m.scheduledFor||'',scheduledForMs:isFuture?schedMs:0,from:auth.currentUser.email,ts:serverTimestamp()}
      if(mode==='all')d.to='all';else{d.to='group';d.toUids=targets.slice(0,500).map(x=>x.uid)}
      await addDoc(collection(db,'messages'),d)
      let sent=0
      if(m.push&&!isFuture){
        const targetUids=targets.map(x=>x.uid).filter(Boolean)
        const hasPushTargets=mode==='all'?Object.keys(tokens).length>0:targetUids.some(uid=>!!tokens[uid])
        if(hasPushTargets){
          const auth_='Bearer '+await auth.currentUser.getIdToken()
          const batches=mode==='all'?[null]:Array.from({length:Math.ceil(targetUids.length/100)},(_,i)=>targetUids.slice(i*100,(i+1)*100))
          for(const batch of batches){
            try{
              const r=await fetch(apiUrl('/api/notify'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:auth_},body:JSON.stringify({all:mode==='all',uids:batch||[],title:d.title,body:d.body})})
              const result=await r.json().catch(()=>({}))
              sent+=Number(result.sent)||0
            }catch{}
          }
        }
      }
      audit('إرسال رسالة',(mode==='all'?'للجميع':targets.length+' مستخدم')+' · '+m.kind+' · '+d.title);setSt(`تم الإرسال${m.push?` · Push وصل لـ ${sent} جهاز`:''}`);setM({...m,title:'',body:''});load()
    }catch(e){setSt('فشل: '+e.message)}}
  const o=open?users.find(u=>u.uid===open):null
  const oT=o?tickets.filter(t=>t.uid===o.uid):[]
  return <div className="space-y-3">
    <div className={card+' space-y-2'}>
      <div className="flex items-center justify-between"><h2 className="font-bold">العملاء ({users.length})</h2><button className="text-xs underline" onClick={load}>تحديث</button></div>
      <p className="text-xs text-slate-500 dark:text-slate-400">البيانات هنا بيانات الحساب والجهاز وتاريخ الدعم فقط. مستندات الخزنة والأسرة على جهاز العميل ومبتوصلش لنا.</p>
      <div className="flex flex-wrap gap-1.5">{[['all','الكل'],['google','مسجلين بجوجل'],['guest','زوار']].map(([k,l])=><button type="button" key={k} onClick={()=>setAuthFlt(k)} className={'rounded-xl px-2.5 py-1 text-[11px] font-bold '+(authFlt===k?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{l}</button>)}</div>
      <input className={inp} placeholder="ابحث بالاسم أو البريد أو الجهاز..." value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="max-h-64 space-y-1.5 overflow-y-auto">{shown.map(u=><button key={u.uid} onClick={()=>setOpen(u.uid===open?null:u.uid)} className={'w-full rounded-xl border p-2.5 text-right text-xs '+(open===u.uid?'border-brand bg-emerald/10':'border-slate-200 dark:border-night-line')}>
        <div className="flex justify-between gap-2"><span className="font-bold">{u.name||'زائر'} <span className="font-normal text-slate-500 dark:text-slate-400" dir="ltr">{u.email}</span></span><span className="text-slate-500 dark:text-slate-400">{ago(u.lastSeen)}</span></div>
        <p className="text-slate-500 dark:text-slate-400">{u.platform||'—'}{u.standalone?' · مثبّت':''}{tokens[u.uid]?' · Push مفعّل':''} · رسائل: {tickets.filter(t=>t.uid===u.uid).length}</p></button>)}
        {!shown.length&&<p className="text-xs text-slate-500 dark:text-slate-400">مفيش عملاء مسجلين لسه (بيظهروا بعد ما يفتحوا النسخة الجديدة).</p>}</div>
      {o&&<div className="space-y-1.5 rounded-xl bg-slate-50 dark:bg-night p-3 text-xs">
        <p className="text-sm font-bold">{o.name||'زائر'}</p>
        <p dir="ltr" className="text-slate-600">{o.email||'غير مسجل'} · {o.platform} · أول زيارة {o.firstSeen?.slice(0,10)||'—'} · آخر ظهور {ago(o.lastSeen)}</p>
        <p className="font-bold">تاريخ الدعم ({oT.length})</p>
        {oT.map(t=><p key={t.id} className="rounded-lg bg-white p-2">{(t.status||'open')==='open'?'[مفتوحة] ':(t.status==='answered'?'[تم الرد] ':'[مغلقة] ')}{(t.text||'').slice(0,120)}</p>)}
        <button className="rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-brand" onClick={()=>{setMode('selected');setPicked(p=>p.includes(o.uid)?p:[...p,o.uid])}}>ضيفه لمجموعة الإرسال</button></div>}
    </div>
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">إرسال رسالة أو إشعار</h2>
      <div className="flex flex-wrap gap-1.5">{[['all','كل المستخدمين'],['filter','بفلاتر'],['selected',`مختارين (${picked.length})`]].map(([k,l])=><button key={k} onClick={()=>setMode(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold '+(mode===k?'bg-navy text-white':'bg-slate-100 dark:bg-night dark:text-line')}>{l}</button>)}</div>
      {mode==='filter'&&<div className="grid grid-cols-2 gap-2">
        <Sel v={flt.auth} set={v=>setFlt({...flt,auth:v})} opts={[['any','الحساب: الكل'],['yes','مسجل بجوجل'],['no','زائر']]}/>
        <Sel v={flt.push} set={v=>setFlt({...flt,push:v})} opts={[['any','Push: الكل'],['on','Push مفعّل فقط']]}/>
        <Sel v={flt.platform} set={v=>setFlt({...flt,platform:v})} opts={[['any','الجهاز: الكل'],['android','أندرويد'],['ios','آيفون'],['desktop','كمبيوتر']]}/>
        <Sel v={flt.active} set={v=>setFlt({...flt,active:v})} opts={[['any','النشاط: أي وقت'],['1','آخر يوم'],['7','آخر 7 أيام'],['30','آخر 30 يوم']]}/>
        <Sel v={flt.installed} set={v=>setFlt({...flt,installed:v})} opts={[['any','التثبيت: الكل'],['yes','مثبّت كتطبيق']]}/></div>}
      {mode==='selected'&&<p className="text-xs text-slate-500 dark:text-slate-400">اختار عملاء من القائمة فوق بزرار "ضيفه لمجموعة الإرسال". {picked.length>0&&<button className="underline" onClick={()=>setPicked([])}>مسح الكل</button>}</p>}
      <p className="rounded-xl bg-emerald/10 px-3 py-2 text-xs font-semibold">هيوصل لـ {mode==='all'?'كل المستخدمين':targets.length+' مستخدم'} · Push لـ {pushCount} جهاز</p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {[['push','Push عبر FCM للمتصفحات المدعومة','inbox',true],['popup','تنبيه شاشة داخل التطبيق','popup',false],['silent','صامت في صندوق الوارد','inbox',false]].map(([id,lbl,kd,ps])=>{
          const active=(m.kind===kd&&m.push===ps)
          return <button type="button" key={id} onClick={()=>setM({...m,kind:kd,push:ps})} className={'rounded-xl border px-3 py-2 text-xs font-bold '+(active?'border-brand bg-brand text-white':'border-softgray bg-slate-50 dark:border-night-line dark:bg-night')}>{lbl}</button>
        })}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Sel v={m.category} set={v=>setM({...m,category:v})} opts={[['general','التصنيف: إشعار عام'],['religious','ديني / أذكار / صيام'],['parenting','تربوي وصحة الأسرة'],['services','خدمات حكومية وفواتير'],['update','تحديث ومميزات التطبيق']]}/>
        <Sel v={m.targetTab} set={v=>setM({...m,targetTab:v})} opts={[['home','عند الضغط يفتح: الرئيسية'],['worship','صلاتك والأذكار'],['family','بيتك وولادك'],['services','ورقك والمصالح'],['transit','المواصلات'],['bills','فواتيرك'],['vault','الخزنة'],['community','المجتمع']]}/>
        <div>
          <input type="datetime-local" className={inp} dir="ltr" value={m.scheduledFor} onChange={e=>setM({...m,scheduledFor:e.target.value})} title="موعد الجدولة (اتركه فارغاً للإرسال الفوري)"/>
        </div>
      </div>
      <input className={inp} placeholder="العنوان" value={m.title} onChange={e=>setM({...m,title:e.target.value})}/>
      <textarea className={inp} rows={3} placeholder="نص الرسالة" value={m.body} onChange={e=>setM({...m,body:e.target.value})}/>
      <button className="rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white" onClick={send}>{m.scheduledFor?'جدولة الإشعار ⏰':'إرسال فوري 🚀'}</button>
      {st&&<p className="text-xs font-semibold">{st}</p>}
    </div>
    {hist.map(x=><div key={x.id} className={card}><p className="text-xs text-slate-500 dark:text-slate-400">{x.to==='all'?'للجميع':x.to==='group'?`مجموعة (${x.toUids?.length||0})`:x.to} · {x.kind==='popup'?'منبثقة':'صندوق'} · {ago(x.ts)}</p><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>)}
  </div>
}
