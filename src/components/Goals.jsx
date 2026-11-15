import {useEffect,useMemo,useState} from 'react'
import {Award,Bell,CheckCircle2,Circle,Download,Plus,Sparkles,Target,Trash2,Trophy,Upload} from 'lucide-react'
import {addAchievement,dayKey,fmtDay,loadAch,loadGoals,parseDay,saveAch,saveGoals,syncLife,todaysAnniversaries} from '../utils/lifeStore'
import {ensurePermission,isNative} from '../utils/reminders'

const CATS=['شخصي','الأسرة','المستندات','التعليم','الشغل','الصحة','عبادة']
const card='rounded-3xl border border-[#E9EEE9] bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]'
const inp='w-full rounded-xl border border-[#DDE5E0] bg-[#F7F8F4] px-3 py-2.5 text-sm outline-none focus:border-[#168B78] dark:border-[#1E4D54] dark:bg-[#0B2529]'
const lsB=(k,f)=>{try{const v=localStorage.getItem(k);return v==null?f:v==='1'}catch{return f}}
const daysLeft=k=>Math.round((parseDay(k)-parseDay(dayKey()))/86400000)

export default function Goals(){
  const [goals,setGoals]=useState(loadGoals),[ach,setAch]=useState(loadAch)
  const [f,setF]=useState({title:'',why:'',cat:'شخصي',due:''}),[filter,setFilter]=useState('active')
  const [an,setAn]=useState({text:'',date:dayKey(),cat:'شخصي'}),[open,setOpen]=useState(null),[stepTxt,setStepTxt]=useState('')
  const [remOn,setRemOn]=useState(()=>lsB('rfq_life_rem',false)),[names,setNames]=useState(()=>lsB('rfq_life_names',false)),[msg,setMsg]=useState('')
  const today=dayKey(),anniv=useMemo(()=>todaysAnniversaries(),[ach])
  useEffect(()=>saveGoals(goals),[goals]);useEffect(()=>saveAch(ach),[ach])
  useEffect(()=>{try{localStorage.setItem('rfq_life_rem',remOn?'1':'0');localStorage.setItem('rfq_life_names',names?'1':'0')}catch{}},[remOn,names])
  useEffect(()=>{syncLife(goals,ach,remOn,names).catch(e=>setMsg('مقدرتش أجدول التذكيرات: '+(e?.message||'')))},[goals,ach,remOn,names])

  const due=goals.filter(g=>g.due&&g.due<=today)
  const thisYear=ach.filter(a=>a.date.slice(0,4)===today.slice(0,4)).length
  const years=[...new Set(ach.map(a=>a.date.slice(0,4)))].sort().reverse()
  const visible=goals.filter(g=>filter==='all'||(filter==='due'?g.due&&g.due<=today:true))

  const add=e=>{e.preventDefault();if(!f.title.trim())return;setGoals(p=>[{id:'g_'+Date.now(),title:f.title.trim(),why:f.why.trim(),cat:f.cat,due:f.due,steps:[],createdAt:Date.now()},...p]);setF({...f,title:'',why:'',due:''})}
  const achieve=g=>{setAch(addAchievement(g.title,g.cat,dayKey(),true));setGoals(p=>p.filter(x=>x.id!==g.id))}
  const postpone=(g,days)=>{const d=parseDay(dayKey());d.setDate(d.getDate()+days);setGoals(p=>p.map(x=>x.id===g.id?{...x,due:dayKey(d)}:x))}
  const addStep=g=>{const t=stepTxt.trim();if(!t)return;setGoals(p=>p.map(x=>x.id===g.id?{...x,steps:[...(x.steps||[]),{t,done:false}]}:x));setStepTxt('')}
  const toggleStep=(g,i)=>setGoals(p=>p.map(x=>x.id===g.id?{...x,steps:x.steps.map((s,j)=>j===i?{...s,done:!s.done}:s)}:x))
  const addAn=e=>{e.preventDefault();if(!an.text.trim())return;setAch(addAchievement(an.text.trim(),an.cat,an.date||today));setAn({...an,text:''})}
  const toggleRem=async()=>{if(remOn){setRemOn(false);setMsg('التذكيرات اتوقفت.');return}const r=await ensurePermission();setMsg(r.msg);if(r.ok)setRemOn(true)}
  const exportData=()=>{const b=new Blob([JSON.stringify({v:1,goals,ach},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='rafeeq-goals-backup.json';a.click()}
  const importData=e=>{const file=e.target.files?.[0];if(!file)return;file.text().then(t=>{try{const d=JSON.parse(t);if(Array.isArray(d.goals))setGoals(d.goals);if(Array.isArray(d.ach))setAch(d.ach);setMsg('تم استرجاع النسخة الاحتياطية.')}catch{setMsg('الملف مش نسخة احتياطية صالحة.')}})}

  return <section className="space-y-4" dir="rtl">
    <header className="rounded-[28px] bg-[#123F46] p-5 text-white shadow-sm">
      <div className="flex items-center gap-2 text-[#BDE5D9]"><Target size={19}/><span className="text-xs font-bold">رحلتك خطوة بخطوة</span></div>
      <h2 className="mt-2 text-xl font-bold">أهدافك وإنجازاتك</h2>
      <p className="mt-1 text-xs leading-6 text-white/75">حط هدف وسببه وميعاده، وسجّل اللي حققته بتاريخه. من غير ضغط ولا حساب.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/10 p-2.5"><p className="text-2xl font-bold tabular-nums">{goals.length}</p><p className="text-[10px] text-white/70">أهداف شغالة</p></div>
        <div className="rounded-2xl bg-white/10 p-2.5"><p className="text-2xl font-bold tabular-nums">{thisYear}</p><p className="text-[10px] text-white/70">إنجازات السنة دي</p></div>
        <div className="rounded-2xl bg-white/10 p-2.5"><p className="text-2xl font-bold tabular-nums">{ach.length}</p><p className="text-[10px] text-white/70">كل إنجازاتك</p></div>
      </div>
    </header>

    {anniv.map(a=><div key={a.id} className="flex items-start gap-3 rounded-3xl bg-[#F4B942]/20 p-4"><Sparkles size={20} className="mt-0.5 shrink-0 text-[#B18A43]"/><div><p className="text-xs font-bold">زي النهاردة من {a.years===1?'سنة':a.years===2?'سنتين':a.years+' سنين'}</p><p className="mt-1 text-sm">{a.text}</p></div></div>)}

    {due.map(g=><div key={g.id} className={card+' space-y-2 border-[#F4B942]'}>
      <p className="text-xs font-bold text-[#B18A43]">ميعاد هدفك جه</p>
      <p className="text-sm font-bold">{g.title}</p>
      {g.why&&<p className="rounded-xl bg-[#F7F8F4] p-2.5 text-xs leading-6 dark:bg-[#0B2529]">سببك: {g.why}</p>}
      <p className="text-xs text-slate-500">حققته؟</p>
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <button onClick={()=>achieve(g)} className="rounded-xl bg-[#0F7A68] px-4 py-2 text-white">أيوه، حققته</button>
        <button onClick={()=>postpone(g,7)} className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-700">لسه، أسبوع كمان</button>
        <button onClick={()=>postpone(g,30)} className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-700">شهر كمان</button>
        <button onClick={()=>setGoals(p=>p.filter(x=>x.id!==g.id))} className="rounded-xl px-3 py-2 text-slate-500">شيل الهدف</button>
      </div></div>)}

    <form onSubmit={add} className={card+' space-y-2.5'}>
      <h3 className="flex items-center gap-2 text-sm font-bold"><Plus size={17} className="text-[#168B78]"/>هدف جديد</h3>
      <input value={f.title} onChange={e=>setF({...f,title:e.target.value})} placeholder="مثلاً: أجدد رخصة العربية" maxLength={100} className={inp}/>
      <textarea value={f.why} onChange={e=>setF({...f,why:e.target.value})} rows={2} maxLength={200} placeholder="ليه ده مهم عندك؟ (هنفكرك بيه)" className={inp}/>
      <div className="grid grid-cols-2 gap-2">
        <select value={f.cat} onChange={e=>setF({...f,cat:e.target.value})} className={inp}>{CATS.map(c=><option key={c}>{c}</option>)}</select>
        <input type="date" value={f.due} onChange={e=>setF({...f,due:e.target.value})} className={inp} aria-label="الميعاد"/>
      </div>
      <button type="submit" disabled={!f.title.trim()} className="w-full rounded-xl bg-[#0F7A68] px-4 py-3 text-sm font-bold text-white disabled:opacity-40">إضافة الهدف</button>
    </form>

    <div className={card+' space-y-2'}>
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold">أهدافك</h3>
        <div className="flex rounded-xl bg-[#F7F8F4] p-1 text-[11px] dark:bg-[#0B2529]">{[['active','الكل'],['due','ميعادها جه']].map(([k,l])=><button key={k} onClick={()=>setFilter(k)} className={'rounded-lg px-2.5 py-1.5 font-semibold '+(filter===k?'bg-white shadow-sm dark:bg-[#103238]':'text-slate-500')}>{l}</button>)}</div></div>
      {visible.map(g=>{const sd=(g.steps||[]).filter(s=>s.done).length,st=(g.steps||[]).length,dl=g.due?daysLeft(g.due):null
        return <div key={g.id} className="rounded-2xl border border-[#E9EEE9] p-3 dark:border-[#1E4D54]">
          <div className="flex items-start gap-2">
            <button onClick={()=>achieve(g)} aria-label="حققته" className="mt-0.5 shrink-0 text-[#168B78]"><Circle size={21}/></button>
            <button onClick={()=>setOpen(open===g.id?null:g.id)} className="min-w-0 flex-1 text-right"><p className="text-xs font-bold">{g.title}</p><p className="mt-1 text-[10px] text-slate-500">{g.cat}{dl!==null?` · ${dl<0?'عدّى ميعاده':dl===0?'النهاردة':'فاضل '+dl+' يوم'}`:''}{st?` · خطوات ${sd}/${st}`:''}</p></button>
            <button onClick={()=>setGoals(p=>p.filter(x=>x.id!==g.id))} aria-label="حذف" className="shrink-0 rounded-lg p-2 text-slate-400 hover:text-red-600"><Trash2 size={15}/></button>
          </div>
          {st>0&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"><div className="h-full rounded-full bg-[#168B78]" style={{width:`${sd/st*100}%`}}/></div>}
          {open===g.id&&<div className="mt-3 space-y-2 border-t border-[#E9EEE9] pt-3 text-xs dark:border-[#1E4D54]">
            {g.why&&<p className="leading-6 text-slate-600 dark:text-slate-300">سببك: {g.why}</p>}
            {(g.steps||[]).map((s,i)=><button key={i} onClick={()=>toggleStep(g,i)} className="flex w-full items-center gap-2 text-right">{s.done?<CheckCircle2 size={16} className="text-[#168B78]"/>:<Circle size={16}/>}<span className={s.done?'line-through opacity-60':''}>{s.t}</span></button>)}
            <div className="flex gap-2"><input value={stepTxt} onChange={e=>setStepTxt(e.target.value)} placeholder="ضيف خطوة صغيرة" className={inp}/><button onClick={()=>addStep(g)} className="shrink-0 rounded-xl bg-slate-100 px-3 font-bold dark:bg-slate-700">ضيف</button></div>
          </div>}
        </div>})}
      {!visible.length&&<p className="rounded-2xl bg-[#F7F8F4] px-4 py-6 text-center text-xs text-slate-500 dark:bg-[#0B2529]">{goals.length?'مفيش أهداف ميعادها جه.':'لسه مفيش أهداف. ابدأ بواحد صغير.'}</p>}
    </div>

    <div className={card+' space-y-3'}>
      <h3 className="flex items-center gap-2 text-sm font-bold"><Trophy size={17} className="text-[#B18A43]"/>إنجازاتك</h3>
      <form onSubmit={addAn} className="space-y-2">
        <input value={an.text} onChange={e=>setAn({...an,text:e.target.value})} placeholder="حققت إيه؟ مثلاً: خلصت ورق الجواز" maxLength={140} className={inp}/>
        <div className="grid grid-cols-2 gap-2"><input type="date" max={today} value={an.date} onChange={e=>setAn({...an,date:e.target.value})} className={inp}/><select value={an.cat} onChange={e=>setAn({...an,cat:e.target.value})} className={inp}>{CATS.map(c=><option key={c}>{c}</option>)}</select></div>
        <button type="submit" disabled={!an.text.trim()} className="w-full rounded-xl bg-[#B18A43] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">سجّل الإنجاز</button>
      </form>
      {years.map(y=><div key={y}><p className="mb-1.5 text-xs font-bold text-slate-500">{y}</p><div className="space-y-1.5">
        {ach.filter(a=>a.date.slice(0,4)===y).sort((a,b)=>b.date.localeCompare(a.date)).map(a=><div key={a.id} className="flex items-start gap-2 rounded-2xl border border-[#E9EEE9] p-2.5 dark:border-[#1E4D54]"><Award size={17} className="mt-0.5 shrink-0 text-[#B18A43]"/><div className="min-w-0 flex-1"><p className="text-xs font-bold">{a.text}</p><p className="mt-0.5 text-[10px] text-slate-500">{fmtDay(a.date)} · {a.cat}</p></div><button onClick={()=>setAch(p=>p.filter(x=>x.id!==a.id))} aria-label="حذف" className="shrink-0 p-1.5 text-slate-400 hover:text-red-600"><Trash2 size={14}/></button></div>)}
      </div></div>)}
      {!ach.length&&<p className="rounded-2xl bg-[#F7F8F4] px-4 py-6 text-center text-xs text-slate-500 dark:bg-[#0B2529]">سجّل أول إنجاز. وبعد سنة هنفكرك بيه في نفس اليوم.</p>}
    </div>

    <div className={card+' space-y-2 text-xs'}>
      <div className="flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-bold"><Bell size={16} className="text-[#168B78]"/>التذكيرات والنسخة الاحتياطية</h3><button onClick={toggleRem} className={'rounded-xl px-3 py-1.5 font-bold '+(remOn?'bg-slate-100 dark:bg-slate-700':'bg-[#0F7A68] text-white')}>{remOn?'إيقاف':'تفعيل'}</button></div>
      <p className="leading-6 text-slate-500">{isNative()?'تذكير بميعاد الهدف، وبذكرى إنجازك بعد سنة، حتى والتطبيق مقفول.':'التذكيرات بتشتغل والتطبيق مفتوح. لو التطبيق مقفول استخدم نسخة الأندرويد.'}</p>
      {remOn&&<label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={names} onChange={e=>setNames(e.target.checked)}/>اظهر اسم الهدف في الإشعار</label>}
      <div className="flex flex-wrap gap-2 pt-1"><button onClick={exportData} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 font-bold dark:bg-slate-700"><Download size={14}/>تصدير نسخة</button><label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 font-bold dark:bg-slate-700"><Upload size={14}/>استرجاع<input type="file" accept="application/json" onChange={importData} className="hidden"/></label></div>
      {msg&&<p className="font-semibold text-[#0F7A68]">{msg}</p>}
      <p className="text-[10px] text-slate-500">بياناتك على جهازك فقط ومش بتظهر في لوحة الإدارة. لو مسحت بيانات المتصفح هتضيع، فخد نسخة احتياطية.</p>
    </div>
  </section>
}
