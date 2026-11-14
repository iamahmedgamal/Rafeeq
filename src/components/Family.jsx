import {useEffect,useState} from 'react'
import {Plus,Trash2,Syringe,Pill,TrendingUp,FlaskConical,BookOpen,Bell,Check} from 'lucide-react'
import {FAMILY_VACCINES,WHO_GROWTH,PARENTING_QA} from '../data/family'

const ls={
  get:(k,fb)=>{try{const r=localStorage.getItem(k);return r?JSON.parse(r):fb}catch{return fb}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
}

function calcAge(birthStr){
  if(!birthStr)return {months:0,label:'غير محدد'}
  const b=new Date(birthStr),n=new Date()
  if(isNaN(b.getTime())||b>n)return {months:0,label:'حديث الولادة'}
  let y=n.getFullYear()-b.getFullYear(),m=n.getMonth()-b.getMonth(),d=n.getDate()-b.getDate()
  if(d<0){m--;d+=new Date(n.getFullYear(),n.getMonth(),0).getDate()}
  if(m<0){y--;m+=12}
  const parts=[]
  if(y>0)parts.push(`${y} سنة`)
  if(m>0)parts.push(`${m} شهر`)
  if(y<2&&(d>0||parts.length===0))parts.push(`${d} يوم`)
  return {months:y*12+m,label:parts.join(' و ')}
}

async function sendLocalNotice(title,body){
  if(!('Notification' in window))return 'التنبيهات غير مدعومة في هذا المتصفح'
  let perm=Notification.permission
  if(perm==='default')perm=await Notification.requestPermission()
  if(perm!=='granted')return 'يرجى تفعيل الإذن بالإشعارات من إعدادات الهاتف'
  try{
    const reg=await navigator.serviceWorker?.getRegistration()
    if(reg?.showNotification){await reg.showNotification(title,{body,icon:'/icon.svg',dir:'rtl',lang:'ar'})}
    else{new Notification(title,{body,dir:'rtl',lang:'ar'})}
    return 'تم إرسال التنبيه'
  }catch{return 'تم تسجيل التذكير محلياً'}
}

export default function Family(){
  const [members,setMembers]=useState(()=>ls.get('rfq_fam_members',[{id:'m1',name:'الطفل الأول',relation:'طفل',birthDate:new Date(Date.now()-86400000*125).toISOString().slice(0,10),vaccines:[],vacMeta:{}}]))
  const [selId,setSelId]=useState(()=>members[0]?.id||'m1')
  const [tab,setTab]=useState('vaccines')
  const [notice,setNotice]=useState('')

  // Add member
  const [showAddMem,setShowAddMem]=useState(false),[editId,setEditId]=useState(null)
  const [mName,setMName]=useState(''),[mRel,setMRel]=useState('طفل'),[mBirth,setMBirth]=useState('')

  // Medications (manual input only — no AI prescription reading)
  const [meds,setMeds]=useState(()=>ls.get('rfq_fam_meds',[]))
  const [medName,setMedName]=useState(''),[medDose,setMedDose]=useState(''),[medHrs,setMedHrs]=useState('8'),[medDays,setMedDays]=useState('5')

  // Growth
  const [growth,setGrowth]=useState(()=>ls.get('rfq_fam_growth',[]))
  const [gW,setGW]=useState(''),[gH,setGH]=useState(''),[gHead,setGHead]=useState(''),[gDate,setGDate]=useState(new Date().toISOString().slice(0,10))

  // Lab results (record-only, strictly NO medical advice)
  const [labs,setLabs]=useState(()=>ls.get('rfq_fam_labs',[]))
  const [labName,setLabName]=useState(''),[labVal,setLabVal]=useState(''),[labDate,setLabDate]=useState(new Date().toISOString().slice(0,10)),[labNote,setLabNote]=useState('')

  // Parenting Q&A
  const [qaAge,setQaAge]=useState('الكل'),[qaQ,setQaQ]=useState('')

  useEffect(()=>{ls.set('rfq_fam_members',members)},[members])
  useEffect(()=>{ls.set('rfq_fam_meds',meds)},[meds])
  useEffect(()=>{ls.set('rfq_fam_growth',growth)},[growth])
  useEffect(()=>{ls.set('rfq_fam_labs',labs)},[labs])

  const active=members.find(m=>m.id===selId)||members[0]
  const dueVaccines=FAMILY_VACCINES.filter(g=>g.ageMonths<= (calcAge(active?.birthDate).months||0) && g.items.some(i=>!(active?.vaccines||[]).includes(i.id))).length
  useEffect(()=>{const k='rfq_auto_fam_notified_'+new Date().toISOString().slice(0,10);if((dueVaccines>0||meds.length>0)&&!localStorage.getItem(k)&&'Notification' in window&&Notification.permission==='granted'){localStorage.setItem(k,'1');sendLocalNotice('تذكير الأسرة — رفيق',`عندك ${dueVaccines} تطعيم مستحق و ${meds.length} دواء متابع لـ ${active?.name||'الطفل'}`)}},[dueVaccines,meds.length,active?.name])
  const age=calcAge(active?.birthDate)

  const toggleVac=(vid)=>{
    setMembers(members.map(m=>{
      if(m.id!==active.id)return m
      const has=(m.vaccines||[]).includes(vid)
      const nextV=has?m.vaccines.filter(x=>x!==vid):[...(m.vaccines||[]),vid]
      return {...m,vaccines:nextV}
    }))
  }

  const tickPastVaccines=()=>{
    const ids=[]
    FAMILY_VACCINES.forEach(st=>{if(st.months<=age.months)st.mandatory.forEach(v=>ids.push(v.id))})
    setMembers(members.map(m=>m.id===active.id?{...m,vaccines:Array.from(new Set([...(m.vaccines||[]),...ids]))}:m))
    setNotice('تم تحديد التطعيمات الأساسية السابقة لعمر الطفل.')
    setTimeout(()=>setNotice(''),3000)
  }

  const startEdit=()=>{if(!active)return;setEditId(active.id);setMName(active.name);setMRel(active.relation);setMBirth(active.birthDate);setShowAddMem(true)}
  const delMember=()=>{
    if(!active||members.length<2)return
    if(!window.confirm('هتمسح '+active.name+' وكل بياناته (تطعيمات، أدوية، نمو، تحاليل). متأكد؟'))return
    const id=active.id,rest=members.filter(m=>m.id!==id)
    setMeds(meds.filter(x=>x.memberId!==id));setGrowth(growth.filter(x=>x.memberId!==id));setLabs(labs.filter(x=>x.memberId!==id))
    setMembers(rest);setSelId(rest[0].id)
  }
  const addMember=(e)=>{
    e.preventDefault();if(!mName.trim())return
    if(editId){setMembers(members.map(m=>m.id===editId?{...m,name:mName.trim(),relation:mRel,birthDate:mBirth||m.birthDate}:m));setEditId(null);setMName('');setMBirth('');setShowAddMem(false);return}
    const item={id:'m_'+Date.now(),name:mName.trim(),relation:mRel,birthDate:mBirth||new Date().toISOString().slice(0,10),vaccines:[],vacMeta:{}}
    setMembers([...members,item]);setSelId(item.id);setMName('');setMBirth('');setShowAddMem(false)
  }

  const addMed=(e)=>{
    e.preventDefault();if(!medName.trim()||!medDose.trim())return
    const hrs=Math.max(1,Number(medHrs)||8),days=Math.max(1,Number(medDays)||5)
    const total=Math.max(1,Math.round((days*24)/hrs))
    setMeds([{id:'med_'+Date.now(),memberId:active.id,name:medName.trim(),dose:medDose.trim(),hrs,days,total,taken:0},...meds])
    setMedName('');setMedDose('')
  }

  const addGrowth=(e)=>{
    e.preventDefault();if(!gW&&!gH)return
    setGrowth([{id:'gr_'+Date.now(),memberId:active.id,date:gDate,w:Number(gW)||0,h:Number(gH)||0,head:Number(gHead)||0},...growth])
    setGW('');setGH('');setGHead('')
  }

  const addLab=(e)=>{
    e.preventDefault();if(!labName.trim()||!labVal.trim())return
    setLabs([{id:'lb_'+Date.now(),memberId:active.id,name:labName.trim(),val:labVal.trim(),date:labDate,note:labNote.trim()},...labs])
    setLabName('');setLabVal('');setLabNote('')
  }

  const whoRef=WHO_GROWTH.reduce((p,c)=>Math.abs(c.m-age.months)<Math.abs(p.m-age.months)?c:p)
  const mMeds=meds.filter(x=>x.memberId===active?.id)
  const mGrowth=growth.filter(x=>x.memberId===active?.id)
  const mLabs=labs.filter(x=>x.memberId===active?.id)
  const qaAges=['الكل','0-3 شهور','3-6 شهور','6-12 شهر','1-3 سنوات','3-6 سنوات','6-12 سنة']
  const filteredQa=PARENTING_QA.filter(q=>(qaAge==='الكل'||q.age===qaAge)&&(!qaQ.trim()||q.q.includes(qaQ.trim())||q.a.includes(qaQ.trim())))

  return <div className="space-y-4">
    {notice&&<div className="rounded-2xl bg-[#168B78] p-3 text-xs font-bold text-white">{notice}</div>}

    {/* Family Switcher */}
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div><h2 className="font-bold text-base">بوابة الأسرة (على الجهاز فقط)</h2><p className="text-xs text-slate-500 dark:text-slate-400">بيانات أطفالك محفوظة محلياً بدون حساب.</p></div>
        <button onClick={()=>{setEditId(null);setMName('');setMBirth('');setShowAddMem(!showAddMem)}} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-2 text-xs font-bold text-white"><Plus size={15}/>إضافة فرد</button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {members.map(m=><button key={m.id} onClick={()=>setSelId(m.id)} className={'shrink-0 rounded-2xl px-4 py-2 text-xs font-bold border '+(m.id===active?.id?'bg-navy text-white border-navy dark:bg-emerald dark:border-emerald':'bg-[#F7F8F4] border-slate-200 dark:bg-[#0B2529] dark:border-[#1E4D54]')}>
          {m.name} · {calcAge(m.birthDate).label}
        </button>)}
      </div>

      {active&&<div className="flex gap-2 text-xs">
        <button onClick={startEdit} className="rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">تعديل بيانات {active.name}</button>
        <button onClick={delMember} disabled={members.length<2} className="rounded-xl bg-red-50 px-3 py-1.5 font-bold text-red-700 disabled:opacity-40 dark:bg-red-950/40 dark:text-red-300">حذف</button>
      </div>}

      {showAddMem&&<form onSubmit={addMember} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-[#1E4D54]">
        <input type="text" value={mName} onChange={e=>setMName(e.target.value)} placeholder="اللقب العائلي (مثال: الطفل الثاني)" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        <select value={mRel} onChange={e=>setMRel(e.target.value)} className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
          <option value="طفل">طفل</option><option value="طفلة">طفلة</option><option value="الزوجة">الزوجة</option><option value="الزوج">الزوج</option>
        </select>
        <div className="flex gap-2">
          <input type="date" value={mBirth} onChange={e=>setMBirth(e.target.value)} className="flex-1 rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
          <button type="submit" className="rounded-xl bg-[#168B78] px-4 text-xs font-bold text-white">{editId?'حفظ التعديل':'حفظ'}</button>
        </div>
      </form>}
    </div>

    {/* Sub-navigation */}
    <div className="flex gap-2 overflow-x-auto pb-1">
      {[['vaccines','التطعيمات',Syringe],['meds','الأدوية والجرعات',Pill],['growth','النمو',TrendingUp],['labs','التحاليل',FlaskConical],['qa','أسئلة تربوية',BookOpen]].map(([k,l,I])=>
        <button key={k} onClick={()=>setTab(k)} className={'inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold '+(tab===k?'bg-[#168B78] text-white':'bg-white dark:bg-[#103238]')}>
          <I size={15}/>{l}
        </button>
      )}
    </div>

    {/* 1. Vaccines */}
    {tab==='vaccines'&&<div className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs dark:bg-[#103238]">
        <span className="font-bold">العمر الحالي: {age.label}</span>
        <button onClick={tickPastVaccines} className="font-bold text-emerald underline">تحديد التطعيمات السابقة لعمره</button>
      </div>
      {FAMILY_VACCINES.map(st=><div key={st.stage} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-[#1E4D54]">
          <h3 className="font-bold text-sm">{st.label}</h3>
          <button onClick={async()=>setNotice(await sendLocalNotice(`تذكير تطعيمات ${st.label}`,`موعد تطعيمات ${active.name}`))} className="inline-flex items-center gap-1 text-xs font-bold text-emerald"><Bell size={14}/>تذكير</button>
        </div>
        <div className="space-y-2">
          <p className="rounded-xl border border-coral/30 bg-coral/10 p-2.5 text-[11px] leading-5 text-ink dark:text-softgray">تنبيه طبي: الجداول هنا استرشادية، ومواعيد الأدوية تتبع ما تسجله أنت أو يحدده الطبيب المختص. تطعيمات وزارة الصحة إجبارية ومجانية بمكاتب الصحة.</p>
          <p className="text-xs font-bold text-[#168B78]">تطعيمات وزارة الصحة (إجباري مجاني)</p>
          {st.mandatory.map(v=>{
            const ok=(active?.vaccines||[]).includes(v.id)
            return <label key={v.id} className={'flex items-start gap-2.5 rounded-2xl p-2.5 text-xs cursor-pointer border '+(ok?'bg-emerald/10 border-emerald/40':'bg-[#F7F8F4] border-slate-200 dark:bg-[#0B2529] dark:border-[#1E4D54]')}>
              <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-[#168B78]"/>
              <div><p className="font-bold">{v.name}</p><p className="text-slate-500">{v.method}</p></div>
            </label>
          })}
          {!!st.optional.length&&<>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 pt-1">تطعيمات إضافية (المصل واللقاح VACSERA)</p>
            {st.optional.map(v=>{
              const ok=(active?.vaccines||[]).includes(v.id)
              return <label key={v.id} className={'flex items-start gap-2.5 rounded-2xl p-2.5 text-xs cursor-pointer border '+(ok?'bg-emerald/10 border-emerald/40':'bg-[#F7F8F4] border-slate-200 dark:bg-[#0B2529] dark:border-[#1E4D54]')}>
                <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-[#168B78]"/>
                <div><p className="font-bold">{v.name}</p><p className="text-slate-500">{v.place}</p></div>
              </label>
            })}
          </>}
        </div>
      </div>)}
      <p className="text-xs text-slate-500 px-2">المصدر: وزارة الصحة والسكان المصرية والمصل واللقاح (VACSERA) · تُراجع المواعيد والأسعار مع مكتب الصحة.</p>
    </div>}

    {/* 2. Medications (Manual Entry Only) */}
    {tab==='meds'&&<div className="space-y-4">
      <form onSubmit={addMed} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <h3 className="font-bold text-sm">إضافة دواء يدوياً</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" value={medName} onChange={e=>setMedName(e.target.value)} placeholder="اسم الدواء كما في الروشتة" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
          <input type="text" value={medDose} onChange={e=>setMedDose(e.target.value)} placeholder="الجرعة (مثال: 5 سم)" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
          <select value={medHrs} onChange={e=>setMedHrs(e.target.value)} className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
            <option value="6">كل 6 ساعات</option><option value="8">كل 8 ساعات</option><option value="12">كل 12 ساعة</option><option value="24">كل 24 ساعة</option>
          </select>
          <input type="number" min="1" max="60" value={medDays} onChange={e=>setMedDays(e.target.value)} placeholder="المدة بالأيام" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        </div>
        <button type="submit" className="w-full rounded-2xl bg-[#168B78] py-2.5 text-xs font-bold text-white">حفظ الدواء</button>
      </form>
      <div className="space-y-2.5">
        {mMeds.map(m=>{
          const pct=Math.min(100,Math.round((m.taken/m.total)*100))
          return <div key={m.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2 text-xs">
            <div className="flex justify-between items-center"><span className="font-bold text-sm">{m.name} — {m.dose}</span>
            <button onClick={()=>setMeds(meds.filter(x=>x.id!==m.id))} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button></div>
            <p className="text-slate-500">كل {m.hrs} ساعات لمدة {m.days} أيام ({m.taken} من {m.total} جرعة)</p>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-[#168B78]" style={{width:pct+'%'}}/></div>
            <div className="flex gap-2 pt-1">
              <button onClick={()=>setMeds(meds.map(x=>x.id===m.id?{...x,taken:Math.min(x.total,x.taken+1)}:x))} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#168B78] py-2 font-bold text-white"><Check size={14}/>تسجيل جرعة</button>
              <button onClick={async()=>setNotice(await sendLocalNotice(`جرعة ${m.name}`,`حافظ على موعد جرعة ${m.dose} لـ ${active.name}`))} className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 font-bold dark:bg-slate-700"><Bell size={14}/>تنبيه</button>
            </div>
          </div>
        })}
      </div>
    </div>}

    {/* 3. Growth */}
    {tab==='growth'&&<div className="space-y-4">
      <div className="rounded-2xl bg-white p-3 text-xs dark:bg-[#103238]">
        النطاق الاسترشادي لعمر الطفل (WHO): الوزن <strong>{whoRef.w[0]} - {whoRef.w[1]} كجم</strong> · الطول <strong>{whoRef.h[0]} - {whoRef.h[1]} سم</strong>
      </div>
      <form onSubmit={addGrowth} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] grid grid-cols-2 sm:grid-cols-4 gap-2">
        <input type="date" value={gDate} onChange={e=>setGDate(e.target.value)} className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        <input type="number" step="0.1" value={gW} onChange={e=>setGW(e.target.value)} placeholder="الوزن (كجم)" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        <input type="number" step="0.5" value={gH} onChange={e=>setGH(e.target.value)} placeholder="الطول (سم)" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        <button type="submit" className="rounded-xl bg-[#168B78] p-2 text-xs font-bold text-white">تسجيل القياس</button>
      </form>
      <div className="space-y-2">{mGrowth.map(g=><div key={g.id} className="flex justify-between rounded-2xl bg-white p-3 text-xs dark:bg-[#103238]">
        <span className="font-bold">{g.date}</span><span>الوزن: {g.w} كجم · الطول: {g.h} سم</span>
      </div>)}</div>
    </div>}

    {/* 4. Labs (Record-Only, Strictly NO Medical Advice) */}
    {tab==='labs'&&<div className="space-y-4">
      <form onSubmit={addLab} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5">
        <h3 className="font-bold text-sm">تسجيل نتيجة تحليل (للحفظ فقط — استشر طبيبك لتفسير النتائج)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="text" value={labName} onChange={e=>setLabName(e.target.value)} placeholder="اسم التحليل (مثال: CBC / Hb)" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
          <input type="text" value={labVal} onChange={e=>setLabVal(e.target.value)} placeholder="النتيجة كما في التقرير" className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
          <input type="date" value={labDate} onChange={e=>setLabDate(e.target.value)} className="rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        </div>
        <input type="text" value={labNote} onChange={e=>setLabNote(e.target.value)} placeholder="ملاحظة الطبيب أو اسم المعمل (اختياري)" className="w-full rounded-xl border border-slate-300 bg-[#F7F8F4] p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]"/>
        <button type="submit" className="w-full rounded-2xl bg-[#168B78] py-2.5 text-xs font-bold text-white">حفظ النتيجة في السجل</button>
      </form>
      <div className="space-y-2">{mLabs.map(l=><div key={l.id} className="flex items-center justify-between rounded-2xl bg-white p-3.5 text-xs dark:bg-[#103238]">
        <div><p className="font-bold">{l.name}: {l.val}</p><p className="text-slate-500">{l.date}{l.note?' · '+l.note:''}</p></div>
        <button onClick={()=>setLabs(labs.filter(x=>x.id!==l.id))} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button>
      </div>)}</div>
    </div>}

    {/* 5. Parenting Q&A */}
    {tab==='qa'&&<div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">{qaAges.map(a=><button key={a} onClick={()=>setQaAge(a)} className={'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold '+(qaAge===a?'bg-navy text-white dark:bg-emerald':'bg-white dark:bg-[#103238]')}>{a}</button>)}</div>
      {filteredQa.map(item=><div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-1.5 text-xs">
        <span className="inline-block rounded-full bg-emerald/15 px-2.5 py-0.5 font-bold text-[#168B78]">{item.age}</span>
        <h3 className="font-bold text-sm">{item.q}</h3>
        <p className="leading-6 text-slate-600 dark:text-slate-300">{item.a}</p>
        <p className="text-[11px] text-slate-400">المصدر: {item.source}</p>
      </div>)}
    </div>}
  </div>
}
