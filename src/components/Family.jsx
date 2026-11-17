import { trEn } from '../utils/i18nContent'
import ConfirmModal from './ui/ConfirmModal'
import {useEffect,useState} from 'react'
import {Plus,Trash2,Syringe,Pill,TrendingUp,FlaskConical,BookOpen,Bell,Check} from 'lucide-react'
import {ensurePermission,isNative,syncGroup,takeMissed,testReminder} from '../utils/reminders'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import {FAMILY_VACCINES,WHO_GROWTH,PARENTING_QA} from '../data/family'
import FamilyHousehold from './FamilyHousehold'
import InfantTracker from './InfantTracker'
import { generateFamilyHealthCardPng } from '../utils/familyCard'
import {useSubscription} from '../utils/pro'

const ls={
  get:(k,fb)=>{try{const r=localStorage.getItem(k);return r?JSON.parse(r):fb}catch{return fb}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
}

function calcAge(birthStr){
  if(!birthStr)return {months:0,label:''}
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

const medStartOf=m=>{const t=m.startAt?new Date(m.startAt):new Date(Number(String(m.id).replace(/\D/g,''))||Date.now());return isNaN(t.getTime())?new Date():t}
const nextDoseOf=m=>{const st=medStartOf(m).getTime();for(let i=m.taken||0;i<m.total;i++){const t=st+i*m.hrs*3600000;if(t>Date.now())return new Date(t)}return null}
const hm=d=>d.toLocaleString('ar-EG-u-nu-latn',{weekday:'short',hour:'numeric',minute:'2-digit'})
function buildFamilyItems(members,meds,showNames){
  const items=[],now=Date.now()
  meds.forEach(m=>{
    const st=medStartOf(m).getTime(),who=members.find(x=>x.id===m.memberId)?.name||''
    for(let i=m.taken||0;i<m.total;i++){const at=new Date(st+i*m.hrs*3600000);if(at.getTime()<=now)continue
      items.push({key:`med:${m.id}:${i}`,at,title:showNames&&who?`ميعاد دواء ${who}`:'تذكير دواء',body:showNames?`${who?who+' — ':''}${m.name} (${m.dose})`:'حان موعد جرعة دواء مسجلة في رفيق'})}
  })
  members.forEach(mm=>{
    FAMILY_VACCINES.forEach(st=>{
      if(!st.months||!st.mandatory.some(v=>!(mm.vaccines||[]).includes(v.id)))return
      const due=new Date(mm.birthDate);if(isNaN(due.getTime()))return;due.setMonth(due.getMonth()+st.months)
      const eve=new Date(due);eve.setDate(eve.getDate()-1);eve.setHours(18,0,0,0)
      const day=new Date(due);day.setHours(9,0,0,0)
      const body=showNames?`موعد تطعيمات ${mm.name} (${st.label})`:'موعد تطعيمات الأسرة قرّب. افتح رفيق للتفاصيل.'
      items.push({key:`vac:${mm.id}:${st.stage}:e`,at:eve,title:'تذكير تطعيمات',body},{key:`vac:${mm.id}:${st.stage}:d`,at:day,title:'تذكير تطعيمات',body})
    })
  })
  return items
}

export default function Family({onOpenCommunity,lang='ar'}){
  const {isPro,hasFamilyPro}=useSubscription()
  const famPro=isPro||hasFamilyPro
  const isAdultMem=m=>['شخصي','الزوجة','الزوج','أم','أب','بالغ'].includes(m?.relation)||m?.role==='adult'
  const [members,setMembers]=useState(()=>{const def={id:'self',name:'أنا',relation:'شخصي',birthDate:'',vaccines:[],vacMeta:{}};const v=ls.get('rfq_fam_members',[def]);const arr=Array.isArray(v)&&v.length?v:[def];return arr.some(x=>x.id==='self'||x.relation==='شخصي')?arr:[def,...arr]})
  const [selId,setSelId]=useState(()=>members[0]?.id||'m1')
  const [tab,setTab]=useState('vaccines')
  const [delMemberId,setDelMemberId]=useState(null)
  const [notice,setNotice]=useState('')
  const [mCustomRel,setMCustomRel]=useState('')
  const [vacFilter,setVacFilter]=useState('all')
  const [selfRole,setSelfRole]=useState(()=>ls.get('rfq_fam_self_role','شخصي'))
  useEffect(()=>{ls.set('rfq_fam_self_role',selfRole)},[selfRole])
  const [labMin,setLabMin]=useState('')
  const [labMax,setLabMax]=useState('')
  const [remOn,setRemOn]=useState(()=>ls.get('rfq_rem_on',true)),[showNames,setShowNames]=useState(()=>ls.get('rfq_rem_names',true)),[remCount,setRemCount]=useState(0),[remMsg,setRemMsg]=useState('')

  // Add member
  const [showAddMem,setShowAddMem]=useState(false),[editId,setEditId]=useState(null)
  const [mName,setMName]=useState(''),[mRel,setMRel]=useState('طفل'),[mBirth,setMBirth]=useState('')

  // Medications (manual input only — no AI prescription reading)
  const [meds,setMeds]=useState(()=>ls.get('rfq_fam_meds',[]))
  const [medName,setMedName]=useState(''),[medDose,setMedDose]=useState(''),[medHrs,setMedHrs]=useState('8'),[medDays,setMedDays]=useState('5')
  const [medStart,setMedStart]=useState(()=>new Date(Date.now()+600000-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16))

  // Growth
  const [growth,setGrowth]=useState(()=>ls.get('rfq_fam_growth',[]))
  const [gW,setGW]=useState(''),[gH,setGH]=useState(''),[gHead,setGHead]=useState(''),[gDate,setGDate]=useState(new Date().toISOString().slice(0,10))

  // Lab results (record-only, strictly NO medical advice)
  const [labs,setLabs]=useState(()=>ls.get('rfq_fam_labs',[]))
  const [labName,setLabName]=useState(''),[labVal,setLabVal]=useState(''),[labDate,setLabDate]=useState(new Date().toISOString().slice(0,10)),[labNote,setLabNote]=useState('')

  // Parenting Q&A
  const [qaAge,setQaAge]=useState('الكل'),[qaQ,setQaQ]=useState('')
  const [remoteGuides,setRemoteGuides]=useState([])
  useEffect(()=>{getDocs(collection(db,'familyGuides')).then(s=>{if(!s.empty)setRemoteGuides(s.docs.map(d=>({id:d.id,...d.data()})))}).catch(()=>{})},[])

  useEffect(()=>{ls.set('rfq_fam_members',members)},[members])
  useEffect(()=>{ls.set('rfq_fam_meds',meds)},[meds])
  useEffect(()=>{ls.set('rfq_fam_growth',growth)},[growth])
  useEffect(()=>{ls.set('rfq_fam_labs',labs)},[labs])
  useEffect(()=>{ls.set('rfq_rem_on',remOn);ls.set('rfq_rem_names',showNames)},[remOn,showNames])
  useEffect(()=>{syncGroup('fam',remOn?buildFamilyItems(members,meds,showNames):[]).then(n=>{setRemCount(n);setRemMsg(remOn?`تمت جدولة ${n} تذكير على الجهاز.`:'')}).catch(e=>{setRemMsg(e.message||'تعذر جدولة التذكيرات. راجع إعدادات الإشعارات.')})},[members,meds,remOn,showNames])
  useEffect(()=>{const m=takeMissed('fam');if(m.length)setNotice(`فاتك ${m.length} تذكير والتطبيق كان مقفول. راجع الأدوية والتطعيمات.`)},[])
  const toggleRem=async()=>{if(remOn){setRemOn(false);setRemMsg('التذكيرات اتوقفت.');return}const r=await ensurePermission();setRemMsg(r.msg);if(r.ok)setRemOn(true)}

  const active=members.find(m=>m.id===selId)||members[0]
  useEffect(()=>{if(isAdultMem(active)&&tab==='vaccines')setTab('meds')},[active?.id,active?.relation])
  const dueVaccines=isAdultMem(active)?0:FAMILY_VACCINES.filter(g=>g.months<=(calcAge(active?.birthDate).months||0)&&g.mandatory.some(i=>!(active?.vaccines||[]).includes(i.id))).length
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
    // Opens the confirmation dialog; the actual removal happens in its onConfirm.
    setDelMemberId(active.id)
  }
  const addMember=(e)=>{
    e.preventDefault();if(!mName.trim())return
    if(editId){setMembers(members.map(m=>m.id===editId?{...m,name:mName.trim(),relation:(mRel==='شخص بالغ'||mRel==='أخرى')&&mCustomRel.trim()?mCustomRel.trim():mRel,birthDate:mBirth||m.birthDate}:m));setEditId(null);setMName('');setMBirth('');setShowAddMem(false);return}
    const item={id:'m_'+Date.now(),name:mName.trim(),relation:mRel,birthDate:mBirth||new Date().toISOString().slice(0,10),vaccines:[],vacMeta:{}}
    const childCount=members.filter(m=>!isAdultMem(m)).length
    if(!famPro&&!isAdultMem({relation:mRel})&&childCount>=1){setNotice('الباقة المجانية تدعم ملفك الشخصي + طفل واحد. فعّل باقة Pro لإضافة أكثر من طفل.');return}
    setMembers([...members,item]);setSelId(item.id);setMName('');setMBirth('');setShowAddMem(false)
  }

  const addMed=(e)=>{
    e.preventDefault();if(!medName.trim()||!medDose.trim())return
    const hrs=Math.max(1,Number(medHrs)||8),days=Math.max(1,Number(medDays)||5)
    const total=Math.max(1,Math.round((days*24)/hrs))
    setMeds([{id:'med_'+Date.now(),memberId:active.id,name:medName.trim(),dose:medDose.trim(),hrs,days,total,taken:0,startAt:new Date(medStart||Date.now()).toISOString()},...meds])
    setMedName('');setMedDose('')
  }

  const addGrowth=(e)=>{
    e.preventDefault();if(!gW&&!gH)return
    setGrowth([{id:'gr_'+Date.now(),memberId:active.id,date:gDate,w:Number(gW)||0,h:Number(gH)||0,head:Number(gHead)||0},...growth])
    setGW('');setGH('');setGHead('')
  }

  const addLab=(e)=>{
    e.preventDefault();if(!labName.trim()||!labVal.trim())return
    setLabs([{id:'lb_'+Date.now(),memberId:active.id,name:labName.trim(),val:labVal.trim(),min:labMin.trim(),max:labMax.trim(),date:labDate,note:labNote.trim()},...labs])
    setLabName('');setLabVal('');setLabMin('');setLabMax('');setLabNote('')
  }

  const whoRef=WHO_GROWTH.reduce((p,c)=>Math.abs(c.m-age.months)<Math.abs(p.m-age.months)?c:p)
  const mMeds=meds.filter(x=>x.memberId===active?.id)
  const shareHealthCard=async()=>{
    if(!active)return
    const dueList=isAdultMem(active)?[]:FAMILY_VACCINES.filter(g=>g.mandatory.some(v=>!(active.vaccines||[]).includes(v.id))).flatMap(g=>g.mandatory.filter(v=>!(active.vaccines||[]).includes(v.id)).map(v=>({name:v.name,ageLabel:g.age})))
    const blob=await generateFamilyHealthCardPng({member:active,meds:mMeds,vaccines:dueList,calcAge})
    if(!blob)return
    const file=new File([blob],`rafeeq-health-${active.name||'family'}.png`,{type:'image/png'})
    try{
      if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:`بطاقة ${active.name} الصحية`});return}
    }catch{}
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a');a.href=url;a.download=file.name;a.click()
    setTimeout(()=>URL.revokeObjectURL(url),4000)
  }
  const mGrowth=growth.filter(x=>x.memberId===active?.id)
  const mLabs=labs.filter(x=>x.memberId===active?.id)
  const qaAges=['الكل','0-3 شهور','3-6 شهور','6-12 شهر','1-3 سنوات','3-6 سنوات','6-12 سنة']
  const allQa=[...PARENTING_QA,...remoteGuides.filter(x=>!x.type||x.type==='qa')]
  const filteredQa=allQa.filter(q=>(qaAge==='الكل'||q.age===qaAge)&&(!qaQ.trim()||q.q.includes(qaQ.trim())||q.a.includes(qaQ.trim())))

  return <div className="space-y-4"><ConfirmModal open={!!delMemberId} danger title="حذف فرد من الأسرة" message={`هل تريد حذف ${active?.name||""} وكل بياناته؟`} onCancel={()=>setDelMemberId(null)} onConfirm={()=>{const id=delMemberId;setDelMemberId(null);const rest=members.filter(x=>x.id!==id);setMembers(rest);setSelId(rest[0]?.id||"");setMeds(meds.filter(x=>x.memberId!==id));setGrowth(growth.filter(x=>x.memberId!==id));setLabs(labs.filter(x=>x.memberId!==id))}}/>
    {notice&&<div className="rounded-2xl bg-brand p-3 text-xs font-bold text-white">{notice}</div>}
    {active?.relation==='طفل'&&<InfantTracker activeChild={active}/>}
    {/* Family Switcher */}
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div><h2 className="font-bold text-base">{trEn('بيتك وأسرتك', lang)}</h2><p className="text-xs text-slate-500 dark:text-slate-400">بياناتك وبيانات أسرتك محفوظة بأمان على جهازك.</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
          <span className="font-bold text-slate-500">صفتك:</span>
          {['شخصي','الزوج','الزوجة','أب','أم'].map(r=><button key={r} type="button" onClick={()=>setSelfRole(r)} className={'rounded-full px-2 py-0.5 font-bold '+(selfRole===r?'bg-brand text-white':'bg-paper text-nile dark:bg-night dark:text-slate-300')}>{r}</button>)}
        </div></div>
        <button onClick={()=>{setEditId(null);setMName('');setMBirth('');setShowAddMem(!showAddMem)}} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"><Plus size={15}/>إضافة فرد</button>
      </div>

      <div className="space-y-1"><div className="flex items-center justify-between text-[10px] font-bold text-slate-400"><span>أفراد الأسرة</span><span>{members.length>3?'← اسحب للتبديل':''}</span></div><div className="flex gap-2 overflow-x-auto pb-1">
        {members.map(m=><button key={m.id} onClick={()=>setSelId(m.id)} className={'shrink-0 rounded-2xl px-4 py-2 text-xs font-bold border '+(m.id===active?.id?'bg-navy text-white border-navy dark:bg-emerald dark:border-emerald':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
          {m.name}{calcAge(m.birthDate).label?` · ${calcAge(m.birthDate).label}`:''}
        </button>)}
      </div></div>

      {active&&<div className="flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={shareHealthCard} className="whitespace-nowrap rounded-xl bg-brand/10 px-3 py-1.5 font-bold text-brand dark:bg-night dark:text-mint">📸 بطاقة الصحة والأدوية (صورة)</button>
        <button onClick={startEdit} className="whitespace-nowrap rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">{(active.id==='self'||active.relation==='شخصي')?'تعديل بياناتي':`تعديل بيانات ${active.name}`}</button>
        {active.id!=='self'&&active.relation!=='شخصي'&&<button onClick={delMember} className="whitespace-nowrap rounded-xl bg-red-50 px-3 py-1.5 font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">حذف</button>}
      </div>}

      {showAddMem&&<form onSubmit={addMember} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-night-line">
        <input type="text" value={mName} onChange={e=>setMName(e.target.value)} placeholder="اللقب العائلي (مثال: الطفل الثاني)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <select value={mRel} onChange={e=>setMRel(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night">
          <option value="طفل">طفل</option><option value="طفلة">طفلة</option><option value="الزوجة">الزوجة</option><option value="الزوج">الزوج</option><option value="أب">أب</option><option value="أم">أم</option><option value="شخص بالغ">شخص بالغ / قريب</option><option value="أخرى">أخرى</option>
        </select>
        {(mRel==='شخص بالغ'||mRel==='أخرى')&&<input type="text" value={mCustomRel} onChange={e=>setMCustomRel(e.target.value)} placeholder="اكتب الصفة (مثلاً: جدي، أختي)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>}
        <div className="flex flex-wrap gap-2">
          <input type="date" value={mBirth} onChange={e=>setMBirth(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <button type="submit" className="w-full sm:w-auto shrink-0 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{editId?'حفظ التعديل':'حفظ'}</button>
        </div>
      </form>}
    </div>

    {/* Sub-navigation */}
    <div className="flex gap-2 overflow-x-auto pb-1">
      {[['vaccines','التطعيمات',Syringe],['meds','الأدوية والجرعات',Pill],['growth','النمو',TrendingUp],['labs','التحاليل',FlaskConical],['qa','أسئلة تربوية',BookOpen]].filter(([k])=>!(isAdultMem(active)&&k==='vaccines')).map(([k,l,I])=>
        <button key={k} onClick={()=>setTab(k)} className={'inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold '+(tab===k?'bg-brand text-white':'bg-white dark:bg-night-2')}>
          <I size={15}/>{l}
        </button>
      )}
    </div>

    {/* 1. Vaccines */}
    {tab==='vaccines'&&<div className="space-y-3">
      {(()=>{
        const allMand=FAMILY_VACCINES.flatMap(st=>st.mandatory)
        const doneMand=allMand.filter(v=>(active?.vaccines||[]).includes(v.id)).length
        let nextStage=null,daysLeft=null
        if(active?.birthDate){
          const b=new Date(active.birthDate)
          if(!isNaN(b.getTime())){
            for(const st of FAMILY_VACCINES){
              if(st.mandatory.some(v=>!(active?.vaccines||[]).includes(v.id))){
                const due=new Date(b);due.setMonth(due.getMonth()+(st.months||0))
                const diff=Math.ceil((due.getTime()-Date.now())/86400000)
                if(diff>=-30){nextStage=st;daysLeft=Math.max(0,diff);break}
              }
            }
          }
        }
        return <div className="space-y-2.5">
          {nextStage&&<div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-[11px] font-bold opacity-90">
              <span>موعد التطعيم الجاي · {active?.name}</span>
              <span>{nextStage.label}</span>
            </div>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{daysLeft===0?'اليوم!':`باقي ${daysLeft} يوم`}</p>
          </div>}
          <div className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
            <div><span className="font-extrabold text-sm tabular-nums">{doneMand} / {allMand.length}</span> <span className="text-slate-500">تطعيمات إجبارية · {age.label}</span></div>
            <button onClick={tickPastVaccines} className="whitespace-nowrap font-bold text-emerald underline">تحديد السابقة لعمره</button>
          </div>
          <div className="flex gap-1.5">
            {[['all','الكل'],['mandatory','تطعيمات الصحة'],['optional','التطعيمات الإضافية']].map(([fk,fl])=>(
              <button type="button" key={fk} onClick={()=>setVacFilter(fk)} className={'flex-1 whitespace-nowrap rounded-full py-1.5 text-xs font-bold '+(vacFilter===fk?'bg-navy text-white dark:bg-brand':'bg-white border border-line text-slate-600 dark:bg-night-2 dark:border-night-line dark:text-slate-300')}>{fl}</button>
            ))}
          </div>
        </div>
      })()}
      {FAMILY_VACCINES.map(st=><div key={st.stage} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-night-line">
          <h3 className="font-bold text-sm">{st.label}</h3>
        </div>
        <div className="space-y-2">
          <p className="rounded-xl border border-coral/30 bg-coral/10 p-2.5 text-[11px] leading-5 text-ink dark:text-softgray">تنبيه طبي: الجداول هنا استرشادية، ومواعيد الأدوية تتبع ما تسجله أنت أو يحدده الطبيب المختص. تطعيمات وزارة الصحة إجبارية ومجانية بمكاتب الصحة.</p>
          {vacFilter!=='optional'&&<><p className="text-xs font-bold text-brand">تطعيمات وزارة الصحة (إجباري مجاني)</p>
          {st.mandatory.map(v=>{
            const ok=(active?.vaccines||[]).includes(v.id)
            return <label key={v.id} className={'flex items-start gap-2.5 rounded-2xl p-2.5 text-xs cursor-pointer border '+(ok?'bg-emerald/10 border-emerald/40':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
              <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-brand"/>
              <div><p className="font-bold">{v.name}</p><p className="text-slate-500">{v.method}</p></div>
            </label>
          })}</>}
          {vacFilter!=='mandatory'&&!!st.optional.length&&<>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 pt-1">تطعيمات إضافية (المصل واللقاح VACSERA)</p>
            {st.optional.map(v=>{
              const ok=(active?.vaccines||[]).includes(v.id)
              return <label key={v.id} className={'flex items-start gap-2.5 rounded-2xl p-2.5 text-xs cursor-pointer border '+(ok?'bg-emerald/10 border-emerald/40':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
                <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-brand"/>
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
      <form onSubmit={addMed} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <h3 className="font-bold text-sm">إضافة دواء يدوياً</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" value={medName} onChange={e=>setMedName(e.target.value)} placeholder="اسم الدواء كما في الروشتة" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night"/>
          <input type="text" value={medDose} onChange={e=>setMedDose(e.target.value)} placeholder="الجرعة (مثال: 5 سم)" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night"/>
          <select value={medHrs} onChange={e=>setMedHrs(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night">
            <option value="6">كل 6 ساعات</option><option value="8">كل 8 ساعات</option><option value="12">كل 12 ساعة</option><option value="24">كل 24 ساعة</option>
          </select>
          <label className="col-span-1 text-[11px] font-bold text-slate-500 sm:col-span-2">ميعاد أول جرعة<input type="datetime-local" value={medStart} onChange={e=>setMedStart(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>
          <div className="space-y-1"><label className="block text-[11px] font-bold text-slate-500">مدة كورس الدواء بالأيام (مثلاً 5 أيام مضاد حيوي)</label><input type="number" min="1" max="60" value={medDays} onChange={e=>setMedDays(e.target.value)} placeholder="عدد الأيام" className="w-full rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night"/></div>
        </div>
        <button type="submit" className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">حفظ الدواء</button>
      </form>
      <div className="space-y-2.5">
        {mMeds.map(m=>{
          const pct=Math.min(100,Math.round((m.taken/m.total)*100))
          return <div key={m.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2 text-xs">
            <div className="flex justify-between items-center"><span className="font-bold text-sm">{m.name} — {m.dose}</span>
            <button onClick={()=>setMeds(meds.filter(x=>x.id!==m.id))} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button></div>
            <p className="text-slate-500">كل {m.hrs} ساعات لمدة {m.days} أيام ({m.taken} من {m.total} جرعة)</p>
            {nextDoseOf(m)&&<p className="font-bold text-brand dark:text-emerald">الجرعة الجاية: {hm(nextDoseOf(m))}</p>}
            {!!m.doseHistory?.length&&<p className="text-[11px] text-slate-500 dark:text-slate-400">آخر جرعة اتاخدت: {new Date(m.doseHistory[m.doseHistory.length-1]).toLocaleString('ar-EG-u-nu-latn',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</p>}
            {(()=>{const perDay=Math.max(1,Math.round(24/(Number(m.hrs)||8)));const curDay=Math.min(Number(m.days)||1,Math.floor((m.taken||0)/perDay)+1);const dayTaken=(m.taken||0)%perDay;return <div className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 dark:bg-night">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">متابعة الجرعات اليومية · يوم {curDay} من {m.days}</span>
              <div className="flex items-center gap-1.5">
                {Array.from({length:perDay}).map((_,di)=>{const done=di<dayTaken||(m.taken>=m.total);return <button type="button" key={di} onClick={()=>{if(!done)setMeds(meds.map(x=>x.id===m.id?{...x,taken:Math.min(x.total,x.taken+1),doseHistory:[...(x.doseHistory||[]).slice(-14),new Date().toISOString()]}:x))}} className={'grid h-6 w-6 place-items-center rounded-lg border text-[11px] font-bold '+(done?'border-brand bg-brand text-white':'border-slate-300 bg-white dark:border-night-line dark:bg-night-2')}>{done?'✓':''}</button>})}
              </div>
            </div>})()}
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-brand" style={{width:pct+'%'}}/></div>
            <div className="flex gap-2 pt-1">
              <button onClick={()=>setMeds(meds.map(x=>x.id===m.id?{...x,taken:Math.min(x.total,x.taken+1),doseHistory:[...(x.doseHistory||[]).slice(-14),new Date().toISOString()]}:x))} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-brand py-2 font-bold text-white"><Check size={14}/>تسجيل جرعة</button>
            </div>
          </div>
        })}
      </div>
    </div>}

    {/* 3. Growth */}
    {tab==='growth'&&<div className="space-y-4">
      {mGrowth.length>=1&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold text-nile dark:text-mint">منحنى تطور الوزن ({active?.name})</p>
          <span className="text-[10px] font-bold text-brand rf-num">{mGrowth[0]?.w?`${mGrowth[0].w} كجم (${Math.round(mGrowth[0].w*1000)} جم)`:''}</span>
        </div>
        {mGrowth.length>=2?<svg viewBox="0 0 300 105" className="h-28 w-full overflow-visible">
          {(()=>{const pts=mGrowth.slice().reverse().slice(-8);const vals=pts.map(p=>Number(p.w)||0);const minW=Math.max(0,Math.min(...vals)*0.85);const maxW=Math.max(minW+0.5,...vals.map(v=>v*1.08));const span=Math.max(0.5,maxW-minW);const coords=pts.map((p,i)=>`${20+(i*(260/Math.max(1,pts.length-1)))},${78-(((Number(p.w)||0)-minW)/span)*56}`).join(' ');return <>
            <line x1="15" y1="22" x2="285" y2="22" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1"/>
            <line x1="15" y1="50" x2="285" y2="50" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1"/>
            <line x1="15" y1="78" x2="285" y2="78" stroke="#CBD5E1" strokeWidth="1"/>
            <polyline fill="none" stroke="#168B78" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={coords}/>
            {pts.map((p,i)=>{const cx=20+(i*(260/Math.max(1,pts.length-1)));const cy=78-(((Number(p.w)||0)-minW)/span)*56;const wNum=Number(p.w)||0;const wLbl=wNum<2?`${Math.round(wNum*1000)}جم`:`${wNum}ك`;return <g key={p.id}><circle cx={cx} cy={cy} r="4.5" fill="#F4B942" stroke="#123F46" strokeWidth="1.2"/><text x={cx} y={cy-8} textAnchor="middle" fontSize="9" fill="#168B78" fontWeight="bold">{wLbl}</text><text x={cx} y="94" textAnchor="middle" fontSize="8" fill="#94A3B8">{String(p.date||'').slice(5)}</text></g>})}
          </>})()}
        </svg>:<p className="text-[11px] text-slate-500">أضف قياساً ثانياً لعرض منحنى التطور البياني.</p>}
      </div>}
      <div className="rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
        النطاق الاسترشادي لعمر الطفل (WHO): الوزن <strong>{whoRef.w[0]} - {whoRef.w[1]} كجم</strong> · الطول <strong>{whoRef.h[0]} - {whoRef.h[1]} سم</strong>
      </div>
      <form onSubmit={addGrowth} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <input type="date" value={gDate} onChange={e=>setGDate(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <input type="number" step="0.1" value={gW} onChange={e=>setGW(e.target.value)} placeholder="الوزن (كجم)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <input type="number" step="0.5" value={gH} onChange={e=>setGH(e.target.value)} placeholder="الطول (سم)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <button type="submit" className="rounded-xl bg-brand p-2 text-xs font-bold text-white">تسجيل القياس</button>
      </form>
      <div className="space-y-2">{mGrowth.map(g=><div key={g.id} className="flex justify-between rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
        <span className="font-bold">{g.date}</span><span>الوزن: {g.w} كجم · الطول: {g.h} سم</span>
      </div>)}</div>
    </div>}

    {/* 4. Labs (Record-Only, Strictly NO Medical Advice) */}
    {tab==='labs'&&<div className="space-y-4">
      <form onSubmit={addLab} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
        <h3 className="font-bold text-sm">تسجيل نتيجة تحليل (للحفظ فقط — استشر طبيبك لتفسير النتائج)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="text" value={labName} onChange={e=>setLabName(e.target.value)} placeholder="اسم التحليل (مثال: CBC / Hb)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <input type="text" value={labVal} onChange={e=>setLabVal(e.target.value)} placeholder="النتيجة كما في التقرير" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <input type="date" value={labDate} onChange={e=>setLabDate(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" step="any" value={labMin} onChange={e=>setLabMin(e.target.value)} placeholder="أقل معدل طبيعي (اختياري)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <input type="number" step="any" value={labMax} onChange={e=>setLabMax(e.target.value)} placeholder="أعلى معدل طبيعي (اختياري)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        </div>
        <input type="text" value={labNote} onChange={e=>setLabNote(e.target.value)} placeholder="ملاحظة الطبيب أو اسم المعمل (اختياري)" className="w-full rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <button type="submit" className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">حفظ النتيجة في السجل</button>
      </form>
      <div className="space-y-2">{mLabs.map(l=><div key={l.id} className="flex items-center justify-between rounded-2xl bg-white p-3.5 text-xs dark:bg-night-2">
        {(()=>{const n=parseFloat(l.val),mn=parseFloat(l.min),mx=parseFloat(l.max);const flag=!isNaN(n)&&((!isNaN(mn)&&n<mn)?'منخفض':(!isNaN(mx)&&n>mx)?'مرتفع':'');return <div><div className="flex items-center gap-1.5"><p className="font-bold">{l.name}: {l.val}</p>{flag&&<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-800">{flag}</span>}</div><p className="text-slate-500">{l.date}{(l.min||l.max)?` · الطبيعي: ${l.min||'—'}–${l.max||'—'}`:''}{l.note?' · '+l.note:''}</p></div>})()}
        <button onClick={()=>setLabs(labs.filter(x=>x.id!==l.id))} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button>
      </div>)}</div>
    </div>}

    {/* 5. Parenting Q&A */}
    {tab==='qa'&&<div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">{qaAges.map(a=><button key={a} onClick={()=>setQaAge(a)} className={'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold '+(qaAge===a?'bg-navy text-white dark:bg-emerald':'bg-white dark:bg-night-2')}>{a}</button>)}</div>
      {filteredQa.map(item=><div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-1.5 text-xs">
        <span className="inline-block rounded-full bg-emerald/15 px-2.5 py-0.5 font-bold text-brand">{item.age}</span>
        <h3 className="font-bold text-sm">{item.q}</h3>
        <p className="leading-6 text-slate-600 dark:text-slate-300">{item.a}</p>
        <p className="text-[11px] text-slate-400">المصدر: {item.source}</p>
      </div>)}
    </div>}
      {/* Reminders and Family Pro sharing come after the family's own data */}
    <FamilyHousehold activeChild={active} meds={meds} isPro={isPro} onNotice={setNotice}/>

    <div className="space-y-2 rounded-3xl bg-white p-4 text-xs shadow-sm dark:bg-night-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold"><Bell size={16} className="text-emerald"/>تذكيرات الأدوية والتطعيمات</h3>
        <button type="button" onClick={async()=>{const r=await ensurePermission();if(!r.ok){setRemMsg(r.msg);return}await syncGroup('fam_test',[{key:'test5s',title:'تذكير دواء (تجربة)',body:'هذا تنبيه تجريبي لموعد دواء الأسرة من رفيق ✓',at:new Date(Date.now()+5000)}]);setRemMsg('تمت جدولة إشعار تجريبي — هيوصلك بعد 5 ثواني ✓')}} className="rounded-xl bg-paper px-2.5 py-1.5 text-[11px] font-bold text-nile dark:bg-night dark:text-mint">جرّب إشعار 5 ث</button>
        <button onClick={toggleRem} className={'rounded-xl px-3 py-1.5 font-bold '+(remOn?'bg-slate-100 dark:bg-slate-700':'bg-brand text-white')}>{remOn?'إيقاف':'تفعيل'}</button>
      </div>
      <p className="leading-6 text-slate-500 dark:text-slate-400">{isNative()?'التذكيرات بتتجدول على جهازك وبتشتغل حتى لو التطبيق مقفول والنت مقفول.':'التذكيرات هنا بتشتغل طول ما التطبيق مفتوح. عشان توصلك والموبايل مقفول، استخدم نسخة التطبيق (APK).'}</p>
      {remOn&&<div className="space-y-2">
        <p className="font-bold">تذكيرات مجدولة: {remCount} (أدوية وتطعيمات){dueVaccines>0?` · تطعيمات مستحقة: ${dueVaccines}`:''}</p>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={showNames} onChange={e=>setShowNames(e.target.checked)}/>اظهر اسم الدواء والطفل في الإشعار (مش مفضّل لو الموبايل بيشوفه غيرك)</label>
        <button onClick={async()=>setRemMsg(await testReminder())} className="rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-slate-700">جرّب إشعار بعد 5 ثواني</button>
      </div>}
      {remMsg&&<p className="font-semibold text-emerald">{remMsg}</p>}
      <p className="text-[11px] text-slate-500">التذكيرات بتتبع المواعيد اللي بتسجلها إنت أو الطبيب، ورفيق مش بيحدد جرعات.</p>
    </div>

</div>
}
