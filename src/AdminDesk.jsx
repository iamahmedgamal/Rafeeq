import { apiUrl } from './utils/apiBase'
import {useEffect,useState} from 'react'
import {addDoc,collection,doc,getDoc,limit,onSnapshot,orderBy,query,serverTimestamp,updateDoc} from 'firebase/firestore'
import {auth,db} from './firebase'

const slaBadge=t=>{const hrs=t?.ts?.seconds?(Date.now()/1000-t.ts.seconds)/3600:0;return hrs>48?'تأخير +48س':hrs>24?'تنبيه +24س':'SLA ممتاز'}
const when=t=>{const s=t?.seconds;if(!s)return '';const d=Date.now()/1000-s;if(d<60)return 'دلوقتي';if(d<3600)return Math.floor(d/60)+' د';if(d<86400)return Math.floor(d/3600)+' س';return new Date(s*1000).toLocaleDateString('ar-EG-u-nu-latn')}
const ST={open:['تحتاج رد','bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'],answered:['تم الرد','bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'],closed:['مغلقة','bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200']}
const CANNED=['شكراً لتواصلك معانا! هنراجع المعلومة ونحدّثها في أقرب وقت.','تم تحديث المعلومة في التطبيق، شكراً على ملاحظتك.','ممكن توضّح أكتر أو تبعتلنا لقطة شاشة عشان نفهم المشكلة؟','اقتراحك وصلنا وضفناه لقائمة التطوير، شكراً لمشاركتك.']
const inp='w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const subj=x=>x.serviceName&&x.serviceId!=='suggestion'?'بلاغ: '+x.serviceName:(x.kind||x.serviceName||'رسالة')

export default function AdminDesk({onOpenUser}){
  const [rows,setRows]=useState([]),[f,setF]=useState('open'),[q,setQ]=useState(''),[sel,setSel]=useState(null),[thread,setThread]=useState([]),[draft,setDraft]=useState(''),[msg,setMsg]=useState('')
  useEffect(()=>onSnapshot(query(collection(db,'tickets'),orderBy('ts','desc'),limit(300)),s=>setRows(s.docs.map(d=>({...d.data(),id:d.id}))),()=>{}),[])
  useEffect(()=>{if(!sel){setThread([]);return}return onSnapshot(query(collection(db,'tickets',sel,'thread'),orderBy('ts','asc')),s=>setThread(s.docs.map(d=>({...d.data(),id:d.id}))),()=>{})},[sel])
  const cnt=k=>rows.filter(x=>(x.status||'open')===k).length
  const nq=q.trim().toLowerCase()
  const list=rows.filter(x=>(f==='all'||(x.status||'open')===f)&&(!nq||[x.text,x.email,x.name,x.serviceName].some(v=>(v||'').toLowerCase().includes(nq)))).sort((a,b)=>((b.updatedAt||b.ts)?.seconds||0)-((a.updatedAt||a.ts)?.seconds||0))
  const cur=rows.find(x=>x.id===sel)
  const toggleEscalate=async()=>{if(!cur)return;await updateDoc(doc(db,'tickets',cur.id),{escalated:!cur.escalated})}
  const history=cur?rows.filter(x=>x.uid===cur.uid):[]
  const send=async()=>{const t=draft.trim();if(!t||!cur)return;setMsg('')
    try{
      await addDoc(collection(db,'tickets',cur.id,'thread'),{by:'staff',text:t,staff:auth.currentUser?.email||'',ts:serverTimestamp()})
      await updateDoc(doc(db,'tickets',cur.id),{status:'answered',lastBy:'staff',lastReply:t,updatedAt:serverTimestamp(),unreadUser:true})
      setDraft('')
      try{const tk=await getDoc(doc(db,'fcmTokens',cur.uid));const token=tk.exists()&&tk.data().token
        if(token)await fetch(apiUrl('/api/notify'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await auth.currentUser.getIdToken()},body:JSON.stringify({tokens:[token],title:'رد جديد من فريق رفيق',body:t.slice(0,100)})})}catch{}
    }catch(e){setMsg('فشل الإرسال: '+e.message)}}
  const setStatus=s=>updateDoc(doc(db,'tickets',cur.id),{status:s,updatedAt:serverTimestamp()}).catch(e=>setMsg('فشل: '+e.message))
  const Bubble=({by,text,ts,staff})=><div className={'flex max-w-[85%] flex-col gap-0.5 '+(by==='staff'?'self-end':'self-start')}>
    <div className={'rounded-2xl px-3 py-2 text-sm leading-6 '+(by==='staff'?'bg-brand text-white':'bg-slate-100 text-navy dark:bg-night-2 dark:text-line')}>{text}</div>
    <span className="px-1 text-[10px] text-slate-500 dark:text-slate-400">{by==='staff'?(staff||'الفريق'):'العميل'} · {when(ts)}</span></div>

  return <div className="grid gap-3 md:grid-cols-[320px_1fr]">
    <div className={'space-y-2 '+(sel?'hidden md:block':'')}>
      <div className="flex flex-wrap gap-1.5">{[['open','تحتاج رد'],['answered','تم الرد'],['closed','مغلقة'],['all','الكل']].map(([k,l])=><button key={k} onClick={()=>setF(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold '+(f===k?'bg-nile text-white dark:bg-brand':'bg-white shadow-sm dark:bg-night-2 dark:text-line')}>{l}{k!=='all'?` (${cnt(k)})`:''}</button>)}</div>
      <input className={inp} placeholder="بحث بالاسم أو البريد أو النص..." value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="max-h-[70vh] space-y-1.5 overflow-y-auto">
        {list.map(x=>{const st=ST[x.status||'open']||ST.open;return <button key={x.id} onClick={()=>setSel(x.id)} className={'w-full rounded-2xl p-3 text-right shadow-sm '+(sel===x.id?'bg-emerald/10 ring-1 ring-brand dark:bg-brand/20':'bg-white dark:bg-night-2')}>
          <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-bold">{x.name||x.email||'زائر'}</span><span className="shrink-0 text-[10px] text-slate-500 dark:text-slate-400">{when(x.updatedAt||x.ts)}</span></div>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subj(x)}</p>
          <p className="truncate text-xs">{x.lastBy==='staff'?'أنت: ':''}{x.lastReply&&x.lastBy==='staff'?x.lastReply:x.text}</p>
          <span className={'mt-1 inline-block rounded-lg px-2 py-0.5 text-[10px] font-bold '+st[1]}>{st[0]}</span></button>})}
        {!list.length&&<p className="p-3 text-sm text-slate-500 dark:text-slate-400">مفيش رسائل هنا.</p>}
      </div>
    </div>
    <div className={sel?'':'hidden md:block'}>
      {!cur?<p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm dark:bg-night-2 dark:text-slate-400">اختار محادثة من القائمة.</p>:
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div className="flex items-start justify-between gap-2">
          <div><button className="mb-1 text-xs underline md:hidden" onClick={()=>setSel(null)}>رجوع للقائمة</button>
            <h2 className="font-bold flex flex-wrap items-center gap-2"><span>{cur.name||'زائر'}</span><span className="text-xs font-normal text-slate-500 dark:text-slate-400" dir="ltr">{cur.email}</span>{onOpenUser&&cur.uid&&<button type="button" onClick={()=>onOpenUser(cur.uid)} className="rounded-lg bg-brand/15 px-2 py-0.5 text-[11px] font-bold text-brand hover:bg-brand/25">ملف المستخدم ↗</button>}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span className="rounded-lg bg-paper px-2 py-0.5 dark:bg-night">{cur.appType || (/Capacitor|wv/i.test(cur.device||'') ? '📱 تطبيق أندرويد (APK)' : '🌐 نسخة الويب')}</span>
              {cur.appVersion && <span className="rounded-lg bg-brand/10 px-2 py-0.5 text-brand" dir="ltr">{cur.appVersion}</span>}
              <span className="rounded-lg bg-paper px-2 py-0.5 dark:bg-night">{cur.deviceModel || (cur.device ? (/Android/i.test(cur.device) ? '📱 أندرويد' : /iPhone|iPad/i.test(cur.device) ? '🍎 آيفون' : /Windows/i.test(cur.device) ? '💻 كمبيوتر (Windows)' : '🌐 متصفح') : 'جهاز غير محدد')}</span>
              {(cur.countryName || cur.country || cur.city) && <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{cur.countryName || cur.country}{cur.city ? ` · ${cur.city}` : ''}</span>}
              {cur.ip && <span className="rounded-lg bg-paper px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-night" dir="ltr">IP: {cur.ip}</span>}
              {cur.screenRes && <span className="rounded-lg bg-paper px-2 py-0.5 text-[10px] text-slate-500 dark:bg-night" dir="ltr">{cur.screenRes}</span>}
            </div>
            {cur.device && <p className="mt-0.5 truncate text-[10px] text-slate-400" dir="ltr" title={cur.device}>{cur.device}</p>}
            <p className="text-xs text-slate-500 dark:text-slate-400">{subj(cur)} · إجمالي رسائل العميل: {history.length}</p></div>
          <div className="flex gap-1.5">{cur.status==='closed'?<button className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-night dark:text-line" onClick={()=>setStatus('open')}>إعادة فتح</button>:<button className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-night dark:text-line" onClick={()=>setStatus('closed')}>إغلاق</button>}</div>
        </div>
        <div className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto rounded-xl bg-slate-50 p-3 dark:bg-night">
          <Bubble by="user" text={cur.text} ts={cur.ts}/>
          {cur.reply&&<Bubble by="staff" text={cur.reply}/>}
          {thread.map(t=><Bubble key={t.id} by={t.by} text={t.text} ts={t.ts} staff={t.staff}/>)}
        </div>
        <div className="flex flex-wrap gap-1.5">{CANNED.map((c,i)=><button key={i} onClick={()=>setDraft(c)} className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] dark:bg-night dark:text-line">{c.slice(0,26)}...</button>)}</div>
        <textarea className={inp} rows={3} placeholder="اكتب ردك (بيوصل للعميل جوه التطبيق لحظياً)..." value={draft} onChange={e=>setDraft(e.target.value)}/>
        <div className="flex items-center gap-3"><button className="rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white" onClick={send}>إرسال الرد</button>{msg&&<span className="text-xs text-red-600 dark:text-red-400">{msg}</span>}</div>
      </div>}
    </div>
  </div>
}
