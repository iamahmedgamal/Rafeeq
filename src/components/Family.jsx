import {manualMedicationSchedule} from '../utils/manualMedication.js'
import {refreshedOverrides} from '../utils/referenceRefresh'
import VaccineEvidence from './VaccineEvidence'
import EmergencyCard from './EmergencyCard'
import { arCount, MEMBERS_FORMS } from '../utils/arPlural'
import { arabicCount, REMINDER_COUNT, DOSE_COUNT, DAY_COUNT, HOUR_COUNT, CHILD_COUNT } from '../utils/arabicCount'
import VitalsLog from './VitalsLog'
import { usePublishedConfig } from '../utils/publishedConfig'
import { mergeById } from '../utils/refMerge'
import { rowPasses } from '../utils/packValidation'
import { normalizeAppContent, mergeFamilyVaccineOverrides } from '../utils/appContent'
import { familyHealthWorkbook, medicationsWorkbook } from '../utils/xlsx'
import { buildFamilyItems } from '../utils/familyReminders'
import { nextVaccineStage, isVerifiedVaccine } from '../utils/familyDates'
import { readBudgetSummary, EXPENSES_CHANGED_EVENT } from '../utils/expensesStore'
import { openProLocked } from './ProUpsell'
import { ENTITLEMENT_DEFAULTS, isChildMember, isPersonalMember, reminderEntitlements, selectionWithinLimit } from '../utils/entitlements'
import { SectionSwitch } from './ui/StateViews'
import { syncAllWidgets } from '../utils/widgets'
import { trEn } from '../utils/i18nContent'
import { uiTextMap } from '../utils/uiText'
import ConfirmModal from './ui/ConfirmModal'
import {useEffect,useState} from 'react'
import {Plus,Trash2,Syringe,Pill,TrendingUp,FlaskConical,BookOpen,Bell,Check,Thermometer,Camera,ShieldCheck, Stethoscope, ClipboardList, AlertTriangle, Phone, Clock, Activity, Download, Lock, ChevronDown } from 'lucide-react'
import {ensurePermission,isNative,reminderSyncMessage,syncBlocked,syncGroup,takeMissed} from '../utils/reminders'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { loadRefCollection } from '../utils/refCache'
import RefStatus from './RefStatus'
import {FAMILY_VACCINES,LEGACY_VACCINE_RECORDS,WHO_GROWTH,PARENTING_QA,FIRST_AID_GUIDES} from '../data/family'
import FamilyHousehold from './FamilyHousehold'
import InfantTracker from './InfantTracker'
import { shareOrDownloadPngBlob } from '../utils/familyCard'
import { generateFamilyHealthCardPng } from '../utils/familyHealthCard'
import {useSubscription} from '../utils/pro'
import {proLimitMessage} from '../utils/proCopy'
import ProLimitCard from './ProLimitCard'
import {familyReportHtml} from '../utils/familyReport'
import {mergedTemps,mergedGrowth,newFever,newGrowth} from '../utils/healthMerge'
import {initialFamilyTab} from '../utils/familyTab'
import { haptic } from '../utils/haptics'
import DateInput from './ui/DateInput.jsx'
import DateTimeInput from './ui/DateTimeInput.jsx'
import { arDate, arDateTime } from '../utils/dateFormat.js'

const ls={
  get:(k,fb)=>{try{const r=localStorage.getItem(k);return r?JSON.parse(r):fb}catch{return fb}},
  set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
}

function calcAge(birthStr){
  if(!birthStr)return {months:0,label:''}
  const b=new Date(birthStr),n=new Date()
  if(isNaN(b.getTime())||b>n)return {months:0,label:'',invalid:true}
  let y=n.getFullYear()-b.getFullYear(),m=n.getMonth()-b.getMonth(),d=n.getDate()-b.getDate()
  if(d<0){m--;d+=new Date(n.getFullYear(),n.getMonth(),0).getDate()}
  if(m<0){y--;m+=12}
  const parts=[]
  if(y>0)parts.push(`${y} سنة`)
  if(m>0)parts.push(`${m} شهر`)
  if(y<2&&(d>0||parts.length===0))parts.push(arabicCount(d, DAY_COUNT, { dropDigitForOneTwo: true }))
  return {months:y*12+m,label:parts.join(' و ')}
}

const budgetMoney = v => Number(v).toLocaleString('en-US', {maximumFractionDigits:2})
// Read-only: the expenses section owns the ledger and the arithmetic. This screen only prints the month's remainder.
const familyBudgetLine = () => {
  try {
    const s = readBudgetSummary()
    if (!s || s.remaining == null) return null
    const [y,mo] = s.month.split('-').map(Number)
    const monthLabel = new Date(y, mo-1, 1).toLocaleDateString('ar-EG',{month:'long'})
    return s.remaining < 0
      ? {label:`زيادة على ميزانية ${monthLabel}`, amountText:budgetMoney(Math.abs(s.remaining))}
      : {label:`فاضل من ميزانية ${monthLabel}`, amountText:budgetMoney(s.remaining)}
  } catch { return null }
}

const medStartOf=m=>{const t=m.startAt?new Date(m.startAt):new Date(Number(String(m.id).replace(/\D/g,''))||Date.now());return isNaN(t.getTime())?new Date():t}
const nextDoseOf=m=>{
  if(m.stopped)return null
  const st=medStartOf(m).getTime()
  const maxDoses=m.ongoing?Math.max(m.total||365,(m.taken||0)+30):m.total
  for(let i=m.taken||0;i<maxDoses;i++){const t=st+i*m.hrs*3600000;if(t>Date.now())return new Date(t)}
  return null
}
const hm=d=>d.toLocaleString('ar-EG-u-nu-latn',{weekday:'short',hour:'numeric',minute:'2-digit'})

export default function Family({onOpenCommunity,onOpenExpenses,lang='ar',policy=ENTITLEMENT_DEFAULTS}){
  const content = usePublishedConfig('appContent', normalizeAppContent)
  const tx = uiTextMap(content)
  const vaccines = mergeFamilyVaccineOverrides(FAMILY_VACCINES, content.items)
  const {isPro,hasFamilyPro,ownExpiresAt:expiresAt,loading}=useSubscription()
  const famPro=isPro
  const [freeChildren,setFreeChildren]=useState(()=>ls.get('rfq_free_children',[]))
  const [cardOptions,setCardOptions]=useState(false)
  // «المزيد» on the member card: one place for the actions that are not the reason you opened the card.
  const [moreOpen,setMoreOpen]=useState(false)
  const [includeVaccines,setIncludeVaccines]=useState(false)
  const [cardWorking,setCardWorking]=useState(false)
  const [legacyGrace,setLegacyGrace]=useState(()=>ls.get('rfq_med_grace_end',0))
  const isAdultMem=m=>['شخصي','الزوجة','الزوج','أم','أب','بالغ'].includes(m?.relation)||m?.role==='adult'
  // Every tile in the tools grid must open to content or to an empty state that is itself the add
  // action. A tile that does nothing on a tap reads as a broken feature, so a key that has no
  // section falls back to a message instead of rendering nothing.
  const FAMILY_TOOL_TABS=['vaccines','meds','vitals','emergency','fever','growth','labs','qa','firstaid']
  const [members,setMembers]=useState(()=>{const def={id:'self',name:'أنا',relation:'شخصي',birthDate:'',vaccines:[],vacMeta:{}};const v=ls.get('rfq_fam_members',[def]);const arr=Array.isArray(v)&&v.length?v:[def];return arr.some(x=>x.id==='self'||x.relation==='شخصي')?arr:[def,...arr]})
  // The member the section opens on. A household with a child opens on the child, not on whoever was added first:
  // the child tabs are what the first screen is for, and an adult selected there read «متأخر 10398 يومًا» on a
  // 29-year-old (9 Dec, the 0010 gate frame). An adult-only household still opens on its first member.
  const [selId,setSelId]=useState(()=>{const kid=members.find(m=>!isAdultMem(m));return (kid||members[0])?.id||'m1'})
  const [tab,setTab]=useState(()=>initialFamilyTab(members,isAdultMem))
  const [medFormOpen,setMedFormOpen]=useState(false)
  const [delMemberId,setDelMemberId]=useState(null)
  const [notice,setNotice]=useState('')
  const [storeFails,setStoreFails]=useState({})
  const storeWarn=Object.keys(storeFails).some(key=>storeFails[key])
  const keep=(key,value)=>{const ok=ls.set(key,value);setStoreFails(prev=>prev[key]===!ok?prev:{...prev,[key]:!ok});return ok}
  const [limitHit,setLimitHit]=useState(false)
  const [mCustomRel,setMCustomRel]=useState('')
  const [vacFilter,setVacFilter]=useState('all')
  const [selfRole,setSelfRole]=useState(()=>ls.get('rfq_fam_self_role','شخصي'))
  useEffect(()=>{ls.set('rfq_fam_self_role',selfRole)},[selfRole])
  const [labMin,setLabMin]=useState('')
  const [labMax,setLabMax]=useState('')
  const [labCenter,setLabCenter]=useState('')
  const [labPhoto,setLabPhoto]=useState('')
  const [budgetLine,setBudgetLine]=useState(()=>familyBudgetLine())
  useEffect(()=>{const sync=()=>setBudgetLine(familyBudgetLine());window.addEventListener(EXPENSES_CHANGED_EVENT,sync);window.addEventListener('focus',sync);return()=>{window.removeEventListener(EXPENSES_CHANGED_EVENT,sync);window.removeEventListener('focus',sync)}},[])
  const [familyDetailsOpen,setFamilyDetailsOpen]=useState(false)
  const [remOn,setRemOn]=useState(()=>ls.get('rfq_rem_on',true)),[showNames,setShowNames]=useState(()=>ls.get('rfq_rem_names',true)),[remCount,setRemCount]=useState(0),[remMsg,setRemMsg]=useState('')

  // Add member
  const [showAddMem,setShowAddMem]=useState(false),[editId,setEditId]=useState(null)
  // The relation strings below are values, not copy. They are stored on every member and compared in code
  // (mRel==='شخص بالغ', active.relation!=='شخصي'), and the same strings are the options in the self-role list
  // and in the relation select. A dashboard edit would change what the form saves and the comparisons would
  // stop matching, so they stay in code.
  const [mName,setMName]=useState(''),[mRel,setMRel]=useState('طفل'),[mBirth,setMBirth]=useState('')

  // Medications (manual input only — with Jojo-inspired Doctor, Diagnosis, Autocomplete & Ongoing Daily Supplement mode)
  const [meds,setMeds]=useState(()=>ls.get('rfq_fam_meds',[]))
  const [medName,setMedName]=useState(''),[medDose,setMedDose]=useState(''),[medHrs,setMedHrs]=useState(''),[medDays,setMedDays]=useState('')
  const [medDoctor,setMedDoctor]=useState(''),[medDiag,setMedDiag]=useState(''),[medOngoing,setMedOngoing]=useState(false)
  const [medStart,setMedStart]=useState('')

  // Fever & Temperature Log (Jojo-inspired unified timeline with medications, strictly record-only)
  const [fevers,setFevers]=useState(()=>ls.get('rfq_fam_fevers',[]))
  const [tempVal,setTempVal]=useState(''),[tempNote,setTempNote]=useState(''),[tempRemHrs,setTempRemHrs]=useState('4')

  // Growth
  const [growth,setGrowth]=useState(()=>ls.get('rfq_fam_growth',[]))
  const [gW,setGW]=useState(''),[gH,setGH]=useState(''),[gHead,setGHead]=useState(''),[gDate,setGDate]=useState(new Date().toISOString().slice(0,10))

  // Lab results (record-only, strictly NO medical advice)
  const [vitals,setVitals]=useState(()=>ls.get('rfq_fam_vitals',[]))
  const [labs,setLabs]=useState(()=>ls.get('rfq_fam_labs',[]))
  const [labName,setLabName]=useState(''),[labVal,setLabVal]=useState(''),[labDate,setLabDate]=useState(new Date().toISOString().slice(0,10)),[labNote,setLabNote]=useState('')

  // Parenting Q&A
  // «الكل» is a sentinel: the age filter starts on it and compares against it. It stays in code.
  const [qaAge,setQaAge]=useState('الكل'),[qaQ,setQaQ]=useState('')
  const [remoteGuides,setRemoteGuides]=useState([])
  useEffect(()=>{loadRefCollection('familyGuides').then(r=>{if(Array.isArray(r))setRemoteGuides(r)})},[])

  useEffect(()=>{keep('members',members)},[members])
  useEffect(()=>{keep('meds',meds);syncAllWidgets().catch(()=>{})},[meds])
  useEffect(()=>{keep('fevers',fevers)},[fevers])
  useEffect(()=>{keep('growth',growth)},[growth])
  useEffect(()=>{keep('labs',labs)},[labs])
  useEffect(()=>{keep('vitals',vitals)},[vitals])
  useEffect(()=>{ls.set('rfq_rem_on',remOn);ls.set('rfq_rem_names',showNames)},[remOn,showNames])
  useEffect(()=>{
    if(loading)return
    let end=legacyGrace
    if(!famPro&&!expiresAt&&!end&&meds.filter(m=>!m.stopped&&(m.ongoing||m.taken<m.total)).length>policy.freeReminders){
      end=Date.now()+policy.reminderGraceDays*86400000
      ls.set('rfq_med_grace_end',end);setLegacyGrace(end)
    }
    const items=reminderEntitlements({items:buildFamilyItems(members,meds,fevers,showNames,vaccines),members,meds,selected:freeChildren,pro:famPro,expiresAt,graceEndsAt:end,policy})
    syncGroup('fam',remOn?items:[]).then(n=>{setRemCount(n);setRemMsg(remOn?reminderSyncMessage({count:n,blocked:syncBlocked('fam'),native:isNative(),countText:arabicCount(n, REMINDER_COUNT, { dropDigitForOneTwo: true })}):'')}).catch(e=>{setRemMsg(e.message||'تعذر جدولة التذكيرات. راجع إعدادات الإشعارات.')})
  },[members,meds,fevers,remOn,showNames,freeChildren,famPro,expiresAt,loading,policy,legacyGrace])
  useEffect(()=>{const m=takeMissed('fam');if(m.length)setNotice(`فاتك ${arabicCount(m.length, REMINDER_COUNT, { dropDigitForOneTwo: true })} والتطبيق كان مقفول. راجع الأدوية والتطعيمات.`)},[])
  const toggleRem=async()=>{if(remOn){setRemOn(false);setRemMsg('التذكيرات اتوقفت.');return}const r=await ensurePermission();setRemMsg(r.msg);if(r.ok)setRemOn(true)}

  const active=members.find(m=>m.id===selId)||members[0]
  const children=members.filter(isChildMember)
  const activeFree=selectionWithinLimit(children,freeChildren,policy.freeChildren)
  const canEdit=member=>!!member&&(isPersonalMember(member)||(!loading&&(famPro||activeFree.includes(member.id))))
  const locked=!canEdit(active)
  const chooseFree=id=>{
    const next=policy.freeChildren===1?[id]:[...freeChildren.filter(item=>item!==id),id].slice(-policy.freeChildren)
    ls.set('rfq_free_children',next);setFreeChildren(next)
  }
  const paidDeadline=expiresAt?Date.parse(expiresAt)+policy.reminderGraceDays*86400000:legacyGrace
  // Android app: the WebView does not run blob downloads, so use the native saveFile (Downloads/Rafeeq). Web: normal download.
  const saveFileOut=async(bytes,filename,mime)=>{
    const sys=window.Capacitor?.isNativePlatform?.()?window.Capacitor?.Plugins?.RafeeqSystem:null
    if(sys?.saveFile){
      let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192))
      const r=await sys.saveFile({filename,base64:btoa(bin),mimeType:mime})
      setNotice(r?.location==='app'?'اتحفظ الملف في ملفات التطبيق.':'اتحفظ الملف في التنزيلات > Rafeeq.');setTimeout(()=>setNotice(''),5000)
      return
    }
    const url=URL.createObjectURL(new Blob([bytes],{type:mime}))
    const link=document.createElement('a');link.href=url;link.download=filename;link.click()
    setTimeout(()=>URL.revokeObjectURL(url),4000)
  }
  const printReport=()=>{
    if(!active)return
    const w=window.open('','_blank');if(!w){setNotice('المتصفح منع فتح الصفحة. اسمح بالنوافذ المنبثقة وجرّب تاني.');return}
    w.document.write(familyReportHtml({member:active,vaccineStages:vaccines,growth:mergedGrowth(growth,vitals)}));w.document.close()
  }
  const exportHealth=()=>{
    try{
      const vaccineLabels=Object.fromEntries(vaccines.flatMap(stage=>[...stage.mandatory,...stage.optional]).map(row=>[row.id,row.name]))
      const bytes=familyHealthWorkbook({members,medications:meds,temperature:mergedTemps(fevers,vitals),growth:mergedGrowth(growth,vitals),readings:vitals,labs},{vaccineLabels})
      saveFileOut(bytes,'rafeeq-family-health.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').catch(()=>setNotice('ما قدرناش نحفظ ملف Excel. جرّب تاني.'))
    }catch{setNotice('ما قدرناش نجهّز ملف Excel. جرّب تاني.')}
  }

  // CSV beside the workbook: the same records in the format every other tool opens, written with a BOM so
  // Arabic columns keep their letters in Excel on Windows.
  const exportFamilyCsv=()=>{
    try{
      const cell=v=>`"${String(v??'').replace(/"/g,'""')}"`
      const rows=[['الفرد','النوع','تاريخ الميلاد','البند','القيمة','التاريخ']]
      const nameOf=id=>(members.find(m=>m.id===id)||{}).name||''
      for(const m of members) rows.push([m.name||'',m.relation||'',m.birthDate||'','فرد','',''])
      for(const md of meds) rows.push([nameOf(md.memberId),'','','دواء',[md.name,md.dose].filter(Boolean).join(' · '),md.startDate||md.date||''])
      for(const t of mergedTemps(fevers,vitals)) rows.push([nameOf(t.memberId),'','','حرارة',String(t.temp??t.v??t.value??''),t.at||t.date||''])
      for(const g of mergedGrowth(growth,vitals)) rows.push([nameOf(g.memberId),'','','نمو',[g.w&&('وزن '+g.w),g.h&&('طول '+g.h),g.head&&('محيط رأس '+g.head)].filter(Boolean).join(' · '),g.date||g.at||''])
      const csv='\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')
      saveFileOut(new TextEncoder().encode(csv),'rafeeq-family-data.csv','text/csv;charset=utf-8').catch(()=>setNotice('ما قدرناش نحفظ ملف CSV. جرّب تاني.'))
    }catch{setNotice('ما قدرناش نجهّز ملف CSV. جرّب تاني.')}
  }

  // The opening tab is decided once, by initialFamilyTab (a household with a child opens on vaccines). This effect
  // is for a hand switch to an adult member later: with the adult still selected on mount it flipped a child
  // household straight back to meds, so the rendered first run contradicted the rule (9 Dec, 0010 gate frame).
  const [firstTabRun,setFirstTabRun]=useState(true)
  useEffect(()=>{if(firstTabRun){setFirstTabRun(false);return}if(isAdultMem(active)&&(tab==='vaccines'||tab==='growth'))setTab('meds')},[active?.id,active?.relation,firstTabRun])
  const dueVaccines=isAdultMem(active)?0:vaccines.filter(g=>g.months<=(calcAge(active?.birthDate).months||0)&&g.mandatory.filter(i=>!i.supplement&&isVerifiedVaccine(i)).some(i=>!(active?.vaccines||[]).includes(i.id))).length
  const age=calcAge(active?.birthDate)

  // Autocomplete lists from user's own history (Jojo feature)
  const knownDoctors=Array.from(new Set(meds.map(m=>m.doctor).filter(Boolean)))
  const knownLabs=Array.from(new Set(labs.map(l=>l.labCenter).filter(Boolean)))

  const toggleVac=(vid)=>{
    if(locked)return
    setMembers(members.map(m=>{
      if(m.id!==active.id)return m
      const has=(m.vaccines||[]).includes(vid)
      const nextV=has?m.vaccines.filter(x=>x!==vid):[...(m.vaccines||[]),vid]
      const nextMeta={...(m.vacMeta||{})}
      if(!has&&!nextMeta[vid]?.date)nextMeta[vid]={...(nextMeta[vid]||{}),date:new Date().toISOString().slice(0,10)}
      return {...m,vaccines:nextV,vacMeta:nextMeta}
    }))
  }

  const updateVacMeta=(vid,field,val)=>{
    if(locked)return
    setMembers(members.map(m=>{
      if(m.id!==active.id)return m
      const prevMeta=m.vacMeta||{}
      return {...m,vacMeta:{...prevMeta,[vid]:{...(prevMeta[vid]||{}),[field]:val}}}
    }))
  }

  const [confirmPast,setConfirmPast]=useState(false)
  const pastItems=()=>{const out=[];vaccines.forEach(st=>{if(st.months<=age.months)st.mandatory.forEach(v=>{if(!v.supplement&&isVerifiedVaccine(v)&&!(active?.vaccines||[]).includes(v.id))out.push({...v,label:st.label})})});return out}
  const tickPastVaccines=()=>{
    if(locked)return
    setConfirmPast(false)
    const ids=pastItems().map(v=>v.id)
    setMembers(members.map(m=>m.id===active.id?{...m,vaccines:Array.from(new Set([...(m.vaccines||[]),...ids]))}:m))
    setNotice('اتعلّمت التطعيمات المذكورة بعد تأكيدك إنها اتاخدت فعلًا.')
    setTimeout(()=>setNotice(''),3000)
  }

  const startEdit=()=>{if(!canEdit(active))return;setEditId(active.id);setMName(active.name);setMRel(active.relation);setMBirth(active.birthDate);setShowAddMem(true)}
  const delMember=()=>{
    if(!active||members.length<2)return
    setDelMemberId(active.id)
  }
  const addMember=(e)=>{
    e.preventDefault();if(!mName.trim()||loading)return
    const edited=members.find(m=>m.id===editId)
    if(editId&&(!canEdit(edited)||(!famPro&&!isPersonalMember(edited)&&!isChildMember({relation:mRel}))))return
    if(editId){setMembers(members.map(m=>m.id===editId?{...m,name:mName.trim(),relation:isPersonalMember(m)?m.relation:(mRel==='شخص بالغ'||mRel==='أخرى')&&mCustomRel.trim()?mCustomRel.trim():mRel,birthDate:mBirth||m.birthDate}:m));setEditId(null);setMName('');setMBirth('');setShowAddMem(false);return}
    const item={id:'m_'+Date.now(),name:mName.trim(),relation:mRel,birthDate:mBirth||'',vaccines:[],vacMeta:{}}
    if(famPro?members.length>=policy.proMembers:!isChildMember(item)||children.length>=policy.freeChildren){setNotice(proLimitMessage('child',policy,'ar',famPro));setLimitHit(!famPro);return}
    setMembers([...members,item]);setSelId(item.id);setMName('');setMBirth('');setShowAddMem(false)
  }

  const addMed=(e)=>{
    e.preventDefault();if(locked||!medName.trim()||!medDose.trim())return
    const activeMedication=meds.filter(m=>!m.stopped&&(m.ongoing||m.taken<m.total))
    if(activeMedication.length>=(famPro?policy.proReminders:policy.freeReminders)){setNotice(proLimitMessage('medication',policy,'ar',famPro));setLimitHit(!famPro);return}
    let schedule;try{schedule=manualMedicationSchedule({hours:medHrs,days:medDays,ongoing:medOngoing,startAt:medStart})}catch(error){setNotice(error.message);return}
    const {hrs,days,total,startAt}=schedule
    haptic(10)
    setMedFormOpen(false)
    setMeds([{
      id:'med_'+Date.now(),
      memberId:active.id,
      name:medName.trim(),
      dose:medDose.trim(),
      hrs,
      days,
      total,
      taken:0,
      ongoing:!!medOngoing,
      stopped:false,
      doctor:medDoctor.trim(),
      diagnosis:medDiag.trim(),
      startAt
    },...meds])
    setMedName('');setMedDose('');setMedDiag('');setMedHrs('');setMedDays('');setMedStart('');setMedOngoing(false)
  }

  const addFever=(e)=>{
    e.preventDefault();if(locked||!tempVal)return
    const remHrs=Number(tempRemHrs)||0
    const remindAt=remHrs>0?new Date(Date.now()+remHrs*3600000).toISOString():''
    haptic(10)
    const nf=newFever({vitals,memberId:active.id,temp:tempVal,note:tempNote.trim(),remindAt})
    setVitals(nf.vitals);setFevers([nf.fever,...fevers])
    setTempVal('');setTempNote('')
  }

  const addGrowth=(e)=>{
    e.preventDefault();if(locked||(!gW&&!gH))return
    const ng=newGrowth({vitals,memberId:active.id,date:gDate,w:gW,h:gH,head:gHead})
    setVitals(ng.vitals);setGrowth([ng.growth,...growth])
    setGW('');setGH('');setGHead('')
  }

  const addLab=(e)=>{
    e.preventDefault();if(locked||!labName.trim()||!labVal.trim())return
    setLabs([{id:'lb_'+Date.now(),memberId:active.id,name:labName.trim(),val:labVal.trim(),min:labMin.trim(),max:labMax.trim(),date:labDate,labCenter:labCenter.trim(),photo:labPhoto,note:labNote.trim()},...labs])
    setLabName('');setLabVal('');setLabMin('');setLabMax('');setLabNote('');setLabPhoto('')
  }

  const handleLabPhotoPick=e=>{
    const f=e.target.files?.[0];if(!f)return
    const r=new FileReader()
    r.onload=()=>{
      const img=new Image()
      img.onload=()=>{
        const c=document.createElement('canvas')
        const maxW=420,scale=Math.min(1,maxW/Math.max(1,img.width))
        c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale)
        c.getContext('2d').drawImage(img,0,0,c.width,c.height)
        const dataUrl=c.toDataURL('image/jpeg',0.6)
        // The photo lives inside the same local record as the family data, so it is capped:
        // one oversized report must never be able to fill the store and stop later saves.
        if(dataUrl.length>200000){setNotice('صورة التقرير كبيرة على مساحة الجهاز، فالنتيجة اتسجلت من غير الصورة. صوّرها أقرب لو محتاجها.');setLabPhoto('');return}
        setLabPhoto(dataUrl)
      }
      img.src=r.result
    }
    r.readAsDataURL(f)
  }

  const whoRef=WHO_GROWTH.reduce((p,c)=>Math.abs(c.m-age.months)<Math.abs(p.m-age.months)?c:p)
  const mMeds=meds.filter(x=>x.memberId===active?.id)
  const mFevers=mergedTemps(fevers,vitals).filter(x=>x.memberId===active?.id)

  // Unified Fever + Medication Dose Timeline (Jojo-inspired chronological view)
  const unifiedTimeline=[
    ...mFevers.map(f=>({id:f.id,kind:'fever',at:f.at,title:`قياس حرارة: ${f.temp}°C`,sub:f.note||'',remindAt:f.remindAt})),
    ...mMeds.flatMap(m=>(m.doseHistory||[]).map((iso,idx)=>({id:`${m.id}_d_${idx}`,kind:'dose',at:iso,title:`جرعة دواء: ${m.name}`,sub:`${m.dose}${m.doctor?` · د. ${m.doctor}`:''}`})))
  ].sort((a,b)=>new Date(b.at).getTime()-new Date(a.at).getTime()).slice(0,25)

  const shareHealthCard=async()=>{
    if(!active||cardWorking)return
    setCardWorking(true)
    try{
      const include=includeVaccines&&!isAdultMem(active)
      const dueList=include?vaccines.flatMap(g=>g.mandatory.filter(v=>!v.supplement&&!(active.vaccines||[]).includes(v.id)).map(v=>({name:v.name,ageLabel:g.age}))):[]
      const blob=await generateFamilyHealthCardPng({meds:mMeds,vaccines:dueList,includeVaccines:include})
      if(!blob)throw new Error('empty card')
      await shareOrDownloadPngBlob(blob,'rafeeq-medications.png','بطاقة متابعة الأدوية — رفيق',{preview:true})
    }catch{setNotice('ما قدرناش نجهّز معاينة البطاقة. جرّب تاني.')}
    finally{setCardWorking(false)}
  }
  const exportMedsXlsx=()=>{
    if(!active)return
    let bytes
    try{bytes=medicationsWorkbook(active,mMeds)}catch{setNotice('ما قدرناش نجهّز ملف Excel. جرّب تاني.');return}
    saveFileOut(bytes,'rafeeq-medications.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').catch(()=>setNotice('ما قدرناش نحفظ ملف Excel. جرّب تاني.'))
  }
  const mGrowth=mergedGrowth(growth,vitals).filter(x=>x.memberId===active?.id)
  const mLabs=labs.filter(x=>x.memberId===active?.id)
  // «على أنا» was not Arabic. A self record is the reader's own account; anyone else is named (10 Dec).
  const selfOrName=(active?.id==='self'||active?.relation==='شخصي')?'حسابك':(active?.name||'الأسرة')
  // The card's data lines (Ahmed, 8 Dec): only what exists — a dose that is due now, a vaccine that is late, a
  // temperature while a fever is still open, the last lab. No line is drawn without data, and nothing says «مفيش».
  // Same rules as the home card so the two surfaces never disagree.
  const dueDose=(Array.isArray(mMeds)?mMeds:[]).find(item=>{
    if(item.stopped||(!item.ongoing&&(item.taken||0)>=(item.total||1)))return false
    const started=new Date(item.startAt||Number(String(item.id).replace(/\D/g,''))||Date.now()).getTime()
    return Number.isFinite(started)&&started+(item.taken||0)*(Number(item.hrs)||0)*3600000<=Date.now()
  })||null
  const birthKnown=!!active?.birthDate&&!calcAge(active.birthDate).invalid
  // The whole stage result is kept, not just the stage: the opening line needs how many days late it is, and the
  // number a person acts on is the lateness, not the vaccine's name (9 Dec, app-screens pass).
  const lateVaccineNx=(active&&isChildMember(active)&&birthKnown)?nextVaccineStage(vaccines,active.birthDate,st=>st.mandatory.filter(v=>!v.supplement&&isVerifiedVaccine(v)).some(v=>!(active.vaccines||[]).includes(v.id))):null
  const lateVaccine=lateVaccineNx&&lateVaccineNx.overdue?lateVaccineNx.stage:null
  const openFever=mFevers.find(x=>Number(x.temp)>=38&&x.remindAt&&new Date(x.remindAt).getTime()>Date.now())||null
  const lastLab=mLabs.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0]||null
  // A cloud row that carries the id of a bundled row is that question edited: field by field, and only if the result
  // still passes the row rules. A row with no matching id is an addition, which is how a guide written in the
  // dashboard appears at all.
  const remoteQa=remoteGuides.filter(x=>!x.type||x.type==='qa')
  const allQa=mergeById(PARENTING_QA,remoteQa,{validate:row=>rowPasses('familyGuides',row)})
  // Chips come from the data itself: an age label that is not listed still gets its own chip,
  // so a question can never disappear just because its age wording changed.
  const qaAgeOrder=['0-3 شهور','3-6 شهور','6-12 شهر','1-3 سنوات','3-6 سنوات','6-12 سنة','0-12 شهر','0-3 سنوات','3-12 سنة']
  const qaPresent=Array.from(new Set(allQa.map(item=>item.age).filter(age=>age&&age!=='الكل')))
  const qaAges=['الكل',...qaAgeOrder.filter(a=>qaPresent.includes(a)),...qaPresent.filter(a=>!qaAgeOrder.includes(a))]
  const qaFilterOk=qaAge==='الكل'||!qaAges.includes(qaAge)
  const filteredQa=allQa.filter(q=>(qaFilterOk||q.age===qaAge)&&(!qaQ.trim()||q.q.includes(qaQ.trim())||q.a.includes(qaQ.trim())))

  return <div className="space-y-4">
    {/* Ahmed, 9 Dec (app-screens pass): the screen opened on small print, a card of buttons and nine equal tiles,
        and the one thing a parent opens it for - what is waiting today - was a grey strip inside the member card,
        drawn only when something existed. It opens on that now. The all-clear line names what it checked, because
        «كله تمام» alone is a claim the reader cannot audit. A late vaccine carries how late and the next step, not
        a colour: red on a family screen is what makes people stop opening it. */}
    {active&&<section key={active.id} data-testid="family-waiting" aria-label="اللي مستني منك" className="rf-pane-in space-y-1 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
      <p className="text-[13px] font-bold text-nile dark:text-white">اللي مستني منك عند {active.id==='self'||active.relation==='شخصي'?'الأسرة':active.name}</p>
      {dueDose&&<p className="text-xs leading-6 text-slate-700 dark:text-slate-300">دواء مستحق النهارده · <bdi className="font-extrabold text-nile dark:text-mint">{dueDose.name}</bdi>{dueDose.dose?<span className="text-slate-500"> · {dueDose.dose}</span>:null} · سجّله من «الأدوية والجرعات» لما تاخده</p>}
      {lateVaccine&&<p className="text-xs leading-6 text-slate-700 dark:text-slate-300">تطعيم <bdi className="font-extrabold text-nile dark:text-mint">{lateVaccine.label}</bdi> فات من <bdi className="rf-num font-extrabold text-nile dark:text-mint">{lateVaccineNx.days}</bdi> يوم · احجزه في الوحدة الصحية وسجّله من «التطعيمات»</p>}
      {openFever&&<p className="text-xs leading-6 text-slate-700 dark:text-slate-300">حرارة <bdi className="rf-num font-extrabold text-nile dark:text-mint">{openFever.temp}°</bdi> لسه مفتوحة · كمّل القياس من «سجل الحرارة»</p>}
      {!dueDose&&!lateVaccine&&!openFever&&<p data-testid="family-all-clear" className="text-xs leading-6 text-slate-700 dark:text-slate-300">كله تمام · مفيش جرعة دواء مستحقة النهارده، ولا تطعيم متأخر، ولا حرارة مفتوحة{lastLab?<span> · آخر تحليل <bdi className="font-extrabold text-nile dark:text-mint">{lastLab.name}</bdi>{lastLab.date?<span> من <bdi>{arDate(lastLab.date)}</bdi></span>:null}</span>:null}</p>}
    </section>}
    <div className="flex flex-wrap items-center gap-2 text-xs leading-5 text-slate-600 dark:text-slate-300"><span className="min-w-0 flex-1">{lang==='en'?"Family records stay on your device, not medical advice":"سجلات أسرتك على جهازك، مش نصيحة طبية"}</span><button type="button" aria-expanded={familyDetailsOpen} aria-controls="family-details-note" onClick={()=>setFamilyDetailsOpen(open=>!open)} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-line bg-white px-3 text-xs font-bold text-brand shadow-sm active:scale-[0.98] dark:border-night-line dark:bg-night-2 dark:text-mint">{lang==='en'?(familyDetailsOpen?'Hide details':'Details'):(familyDetailsOpen?'إخفاء':'التفاصيل')}<ChevronDown size={14} aria-hidden="true" className={'transition-transform '+(familyDetailsOpen?'rotate-180':'')}/></button></div>{familyDetailsOpen&&<p id="family-details-note" className="text-xs leading-5 text-slate-600 dark:text-slate-400">{lang==='en'?"This section is for organising your family's records and reminders. It is not medical advice. Ask your doctor about any treatment.":'القسم ده لتنظيم سجلات وتذكيرات أسرتك بس، مش نصيحة طبية. اسأل دكتورك في أي علاج. بياناتك محفوظة على جهازك.'}</p>}<ConfirmModal open={!!delMemberId} danger title="حذف فرد من الأسرة" message={`هل تريد حذف ${active?.name||""} وكل بياناته؟`} onCancel={()=>setDelMemberId(null)} onConfirm={()=>{const id=delMemberId;setDelMemberId(null);const rest=members.filter(x=>x.id!==id);const goneMember=members.find(x=>x.id===id);const dropMeds=meds.filter(x=>x.memberId===id);const dropFevers=fevers.filter(x=>x.memberId===id);const dropGrowth=growth.filter(x=>x.memberId===id);const dropLabs=labs.filter(x=>x.memberId===id);const dropVitals=vitals.filter(x=>x.memberId===id);setMembers(rest);setSelId(rest[0]?.id||"");setMeds(meds.filter(x=>x.memberId!==id));setFevers(fevers.filter(x=>x.memberId!==id));setGrowth(growth.filter(x=>x.memberId!==id));setLabs(labs.filter(x=>x.memberId!==id));setVitals(vitals.filter(x=>x.memberId!==id));import('../utils/syncDeletion.js').then(m=>{m.tombstoneNow('family',goneMember?[goneMember]:[],'rfq_fam_members');m.tombstoneNow('meds',dropMeds,'rfq_fam_meds');m.tombstoneNow('family',dropFevers,'rfq_fam_fevers');m.tombstoneNow('family',dropGrowth,'rfq_fam_growth');m.tombstoneNow('family',dropLabs,'rfq_fam_labs');m.tombstoneNow('family',dropVitals,'rfq_fam_vitals')}).catch(()=>{})}}/>
    {storeWarn&&<div role="alert" className="rounded-2xl border border-amber-400/60 bg-amber-50 p-3 text-xs leading-6 text-amber-950 dark:border-amber-500/40 dark:bg-night-2 dark:text-amber-200">
      <b>مقدرناش نحفظ آخر تغيير على الموبايل.</b> مساحة التطبيق اتملّت، والتغييرات الجديدة مش محفوظة وممكن تضيع لو قفلت التطبيق. صدّر بيانات الأسرة دلوقتي، وبعدها امسح صور تحاليل قديمة عشان الحفظ يرجع.
      <button type="button" onClick={exportHealth} className="mt-2 block rounded-xl bg-brand px-3 py-2 font-bold text-white">صدّر بيانات الأسرة دلوقتي</button>
    </div>}
    {notice&&!limitHit&&<div className="rounded-2xl bg-brand p-3 text-xs font-bold text-white">{notice}</div>}
    {!locked&&active?.relation==='طفل'&&<InfantTracker activeChild={active} vitals={vitals} setVitals={setVitals}/>}
    {/* Family Switcher */}
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-[160px] flex-1">
          <h2 className="font-bold text-base text-nile dark:text-white">{trEn(tx('family-home-title'), lang)}</h2>
        </div>
        {/* One accent per screen (Ahmed, 9 Dec): the action this screen is opened for is recording a dose or a visit, which
            lives with the records below. Adding a person is setup, done once, so it keeps the same weight as the other
            quiet controls instead of being a second solid green button competing with it. */}
        <button onClick={()=>{setEditId(null);setMName('');setMBirth('');setShowAddMem(!showAddMem)}} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-bold text-nile dark:border-night-line dark:text-mint"><Plus size={15}/>إضافة فرد</button>
      </div>
      {/* The spending line used to be its own full-width box under this card: a second card, saying one thing,
          costing a row of the screen. It belongs to the household it describes, so it lives in the card's own header
          now. Nothing is hidden and nothing left the screen: the label, the amount and the way to expenses. */}
      {budgetLine&&<p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
        <span>{budgetLine.label}</span>
        <b className="whitespace-nowrap font-extrabold tabular-nums text-nile dark:text-mint">{budgetLine.amountText} ج.م</b>
        {onOpenExpenses&&<button type="button" onClick={onOpenExpenses} className="inline-flex min-h-9 items-center whitespace-nowrap font-bold text-brand dark:text-mint">{tx('family-expenses-link')}</button>}
      </p>}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400"><span>{tx('family-members-label')}</span><span>{arCount(members.length,MEMBERS_FORMS)}</span></div>
        {members.length===1
          ? <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-extrabold text-nile dark:text-white">{members[0].name}{calcAge(members[0].birthDate).label?<span className="ms-1 text-xs font-normal text-slate-500 dark:text-slate-400">· {calcAge(members[0].birthDate).label}</span>:null}</p>
            {members[0].relation&&<span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-night-line dark:text-slate-300">{members[0].relation}</span>}
          </div>
          : <div className="flex flex-wrap gap-2">
            {members.map(m=><button key={m.id} onClick={()=>{setIncludeVaccines(false);setSelId(m.id)}} className={'shrink-0 rounded-2xl px-4 py-2 text-xs font-bold border '+(m.id===active?.id?'bg-navy text-white border-navy dark:bg-emerald dark:border-emerald':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
              {m.name}{calcAge(m.birthDate).label?` · ${calcAge(m.birthDate).label}`:''}
            </button>)}
          </div>}
      </div>
      {/* Switching member swapped the whole summary in one frame: no sense of which way the card moved. The app's
          own pane rise, keyed by the member, so it reads as the same card changing rather than a new screen. */}
      {active&&calcAge(active.birthDate).invalid&&<p role="alert" className="rounded-xl border border-amber-400/60 bg-amber-50 p-2.5 text-xs font-bold leading-6 text-amber-950 dark:border-amber-500/40 dark:bg-night dark:text-amber-200">تاريخ الميلاد المسجّل بعد النهارده، فالتطعيمات مش هتتحسب صح. عدّله من «تعديل بيانات».</p>}

      {active&&<div className="space-y-2 text-xs">
        {/* One card, two controls. Who you are looking at, and the one thing you came here to do. Sharing the
            card, the Excel file, deleting a member and the role you hold in the family used to sit in the same
            row at the same weight, which is what made the card read as a wall of buttons rather than a place
            (Ahmed, 8 Dec: «حاسس إن في حاجات محتاجة تنظيم»). They live one tap deeper now, and nothing was removed. */}
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={locked} onClick={startEdit} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-line px-3 py-2 font-bold text-slate-700 disabled:border-slate-200 disabled:text-slate-400 dark:border-night-line dark:text-slate-200">{(active.id==='self'||active.relation==='شخصي')?'تعديل بياناتي':`تعديل بيانات ${active.name}`}</button>
          <button type="button" aria-expanded={moreOpen} aria-controls="family-member-more" onClick={()=>{if(moreOpen)setCardOptions(false);setMoreOpen(value=>!value)}} className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-xl border border-line px-3 font-bold text-slate-700 dark:border-night-line dark:text-slate-200">{moreOpen?'أقل':'المزيد'}<ChevronDown size={14} aria-hidden="true" className={'transition-transform '+(moreOpen?'rotate-180':'')}/></button>
        </div>
        {moreOpen&&<div id="family-member-more" className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-expanded={cardOptions} onClick={()=>{setIncludeVaccines(false);setCardOptions(value=>!value)}} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-line bg-white px-3 font-bold text-slate-700 dark:border-night-line dark:bg-night-2 dark:text-slate-200">{tx('family-card-menu')}</button>
            {active.id!=='self'&&active.relation!=='شخصي'&&<button onClick={delMember} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl bg-red-50 px-3 font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">حذف</button>}
          </div>
          {cardOptions&&<div className="flex flex-wrap items-center gap-2">
            {!isAdultMem(active)&&<label className="flex items-center gap-1"><input type="checkbox" checked={includeVaccines} onChange={event=>setIncludeVaccines(event.target.checked)}/> {tx('family-include-vaccines')}</label>}
            <button type="button" disabled={cardWorking} onClick={shareHealthCard} className="rounded-xl border border-line px-3 py-1.5 font-bold disabled:opacity-60">{cardWorking?tx('family-card-busy'):tx('family-card-preview')}</button>
            <button type="button" disabled={!mMeds.length} onClick={exportMedsXlsx} className="rounded-xl border border-line px-3 py-1.5 font-bold text-slate-600 disabled:opacity-60 dark:text-slate-300">ملف Excel (اختياري)</button>
            <p className="basis-full text-xs leading-5 text-slate-600 dark:text-slate-400">ملف Excel فيه أدوية <bdi className="font-bold">{active.name}</bdi> بس (مش كل الأسرة) زي ما اتسجلت، وبيتحفظ على جهازك من غير مشاركة. ده بيانات صحية حساسة، فاحفظه في مكان آمن.</p>
          </div>}
          <details className="text-xs">
            <summary className="cursor-pointer select-none font-bold text-slate-500 dark:text-slate-400">صفتك في الأسرة: <span className="text-nile dark:text-white">{selfRole}</span> (تغيير)</summary>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {['شخصي','الزوج','الزوجة','أب','أم'].map(r=><button key={r} type="button" onClick={()=>setSelfRole(r)} className={'min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 py-2 font-bold transition-colors '+(selfRole===r?'bg-brand text-white shadow-sm':'bg-paper text-nile dark:bg-night dark:text-slate-300')}>{r}</button>)}
            </div>
          </details>
        </div>}
      </div>}

      {showAddMem&&<form onSubmit={addMember} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-night-line">
        <input type="text" value={mName} onChange={e=>setMName(e.target.value)} placeholder={tx('family-nickname-placeholder')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <select value={mRel} onChange={e=>setMRel(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night">
          {/* The option values are what the member record stores. They stay in code with the state above. */}
          <option value="طفل">طفل</option><option value="طفلة">طفلة</option><option value="الزوجة">الزوجة</option><option value="الزوج">الزوج</option><option value="أب">أب</option><option value="أم">أم</option><option value="شخص بالغ">شخص بالغ / قريب</option><option value="أخرى">أخرى</option>
        </select>
        {(mRel==='شخص بالغ'||mRel==='أخرى')&&<input type="text" value={mCustomRel} onChange={e=>setMCustomRel(e.target.value)} placeholder={tx('family-custom-rel-placeholder')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>}
        <div className="flex flex-wrap gap-2">
          <DateInput  value={mBirth} onChange={e=>setMBirth(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <button type="submit" className="w-full sm:w-auto shrink-0 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{editId?tx('family-save-edit'):tx('family-save')}</button>
        </div>
      </form>}
    </div>

    {/* The plan and the family records are two different conversations. What the free plan allows, the
        transition deadline and a Pro limit used to open the screen, so a person coming to look at their
        family read three blocks of plan text first (Ahmed, 8 Dec: «رغي كتير»). They sit under the family
        now. The one warning that must not be missed - this device is not saving - keeps its place at the
        top, because that one is about losing the records, not about the plan. */}
    {!famPro&&children.length>policy.freeChildren&&<div className="rounded-2xl bg-paper p-4 text-sm dark:bg-night">
      <p>اختار {policy.freeChildren===1?'الطفل النشط في الباقة المجانية':`لحد ${arabicCount(policy.freeChildren, CHILD_COUNT, { dropDigitForOneTwo: true })}`}. باقي الملفات محفوظة للقراءة والتصدير والحذف.</p>
      <div className="mt-2 flex flex-wrap gap-2">{children.map(child=><button type="button" key={child.id} aria-pressed={activeFree.includes(child.id)} onClick={()=>chooseFree(child.id)} className="rounded-lg border border-line px-3 py-2">{child.name}{activeFree.includes(child.id)?' ✓':''}</button>)}</div>
      <button type="button" data-pro-locked="family-members" onClick={()=>openProLocked('ملفات أسرة أكتر')} className="mt-2 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white">شوف رفيق برو · أفراد أكتر</button>
    </div>}
    {!famPro&&paidDeadline>0&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
      <p className="min-w-0 flex-1 basis-52 text-xs leading-6 text-slate-700 dark:text-slate-300">
        {Date.now()<paidDeadline?<>التذكيرات الإضافية هتتوقف في <bdi className="font-bold">{arDateTime(paidDeadline)}</bdi>. صدّر جدول الجرعات وراجع بديل قبل الموعد.</>:'الفترة الانتقالية خلصت. التذكيرات الإضافية متوقفة والجداول محفوظة.'}
      </p>
    </section>}
    {notice&&limitHit&&<ProLimitCard text={notice}/>}
    {/* The Pro sharing card sits above the family's own records, not under them: an upsell is not
        the last thing on a screen holding someone's medications and lab results. */}
    <FamilyHousehold activeChild={locked?null:active} meds={locked?[]:mMeds} isPro={isPro} hasFamilyPro={hasFamilyPro} onNotice={setNotice}/>

    {/* Records and emergency are two different errands, and they used to be nine equal tiles in one wall, which is
        what made this screen read as a settings drawer (Ahmed, 9 Dec: «طوارئ» sitting as a peer of «التحاليل»). The
        records keep the switch. Emergency gets its own row under a single hairline, with one sentence saying who it is
        for, and no box around it: space does the grouping. */}
    <div className="min-w-0 space-y-3">
      <SectionSwitch label={tx('family-sections-label')} value={tab} onChange={setTab} scroll
        options={ [['vaccines',tx('family-tab-vaccines'),Syringe],['meds',tx('family-tab-meds'),Pill],['vitals',tx('family-tab-vitals'),Activity],['fever',tx('family-tab-fever'),Thermometer],['growth',tx('family-tab-growth'),TrendingUp],['labs',tx('family-tab-labs'),FlaskConical],['qa',tx('family-tab-qa'),BookOpen]].filter(([key])=>!isAdultMem(active)||!['vaccines','growth'].includes(key)) }  wrap />
      <div className="border-t border-line pt-3 dark:border-night-line">
        <p className="mb-1 text-xs leading-5 text-slate-600 dark:text-slate-300">لو حد اتأذى أو محتاج إسعاف دلوقتي</p>
        <SectionSwitch bare label={tx('family-emergency-label')} value={tab} onChange={setTab}
          options={[['emergency',tx('family-tab-emergency'),ShieldCheck],['firstaid',tx('family-tab-firstaid'),ShieldCheck]]} wrap />
      </div>
    </div>

    {/* A household with no child gets one sentence, not a notice, and it sits under the section switch rather than in
        the member card: in the card it pushed the tabs 66px down and the row landed under the tab bar at 320 (9 Dec).
        It goes the moment a child is added. */}
    {members.every(m=>isAdultMem(m))&&<button type="button" data-testid="family-add-child-line" onClick={()=>setShowAddMem(true)} className="flex min-h-11 w-full items-center gap-2 rounded-2xl border border-dashed border-brand/40 bg-paper px-3 py-1.5 text-start text-xs font-bold leading-5 text-nile dark:border-mint/40 dark:bg-night dark:text-mint">
      <Plus size={15} aria-hidden="true" className="shrink-0"/>
      <span>عندك طفل؟ ضيفه هنا، وتطعيماته ونموه هيتسجلوا لوحده.</span>
    </button>}
    {!FAMILY_TOOL_TABS.includes(tab)&&<p role="status" className="rounded-xl bg-paper p-3 text-sm dark:bg-night dark:text-slate-200">القسم ده مش متاح في النسخة الحالية. اختار قسم تاني من فوق، أو ارجع لأقسام الأسرة.</p>}
    {locked&&<p role="status" className="rounded-xl bg-paper p-3 text-sm dark:bg-night">الملف محفوظ للقراءة. اختار الطفل المجاني أو جدّد Pro عشان تعدّل بياناته.</p>}
    <fieldset key={tab} disabled={locked&&!['qa','firstaid','emergency','vitals'].includes(tab)} className="rf-pane-in min-w-0 space-y-4">
    {/* 1. Vaccines */}
    {tab==='vaccines'&&<div className="space-y-3">
      {(()=>{
        const allMand=vaccines.flatMap(st=>st.mandatory).filter(v=>!v.supplement&&isVerifiedVaccine(v))
        const doneMand=allMand.filter(v=>(active?.vaccines||[]).includes(v.id)).length
        const nx=nextVaccineStage(vaccines,active?.birthDate,st=>st.mandatory.filter(v=>!v.supplement&&isVerifiedVaccine(v)).some(v=>!(active?.vaccines||[]).includes(v.id)))
        const birthInvalid=!!active?.birthDate&&!!calcAge(active.birthDate).invalid
        const nextStage=nx&&!birthInvalid?nx.stage:null,daysLeft=nx?nx.days:null
        return <div className="space-y-2.5">
          {birthInvalid&&<div role="alert" className="rounded-2xl border border-amber-400/60 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-950 dark:border-amber-500/40 dark:bg-night dark:text-amber-200">موعد التطعيم الجاي مش هيظهر لحد ما تاريخ الميلاد يتصلّح، لأن الحساب كله مبني عليه.</div>}
          {nextStage&&<div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs font-bold opacity-90">
              <span>موعد التطعيم الجاي · {active?.name}</span>
              <span>{nextStage.label}</span>
            </div>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{nx.overdue?`متأخر ${arabicCount(daysLeft, DAY_COUNT, { dropDigitForOneTwo: true })}`:daysLeft===0?'اليوم!':`باقي ${arabicCount(daysLeft, DAY_COUNT, { dropDigitForOneTwo: true })}`}</p>
            {!nx.overdue&&nx.missedStage&&<p className="mt-1 text-xs font-bold">فاتك تطعيم {nx.missedStage.label} من {nx.missed} يوم</p>}
          </div>}
          <div className="flex items-center justify-between rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
            <div><span className="font-extrabold text-sm tabular-nums">{doneMand} / {allMand.length}</span> <span className="text-slate-500">تطعيمات إجبارية · {age.label}</span></div>
            <button onClick={()=>setConfirmPast(v=>!v)} className="whitespace-nowrap font-bold text-emerald underline">تحديد السابقة لعمره</button>
          </div>
          <p className="rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-night dark:text-slate-300">الجدول المسجّل هنا هو جدول وزارة الصحة الروتيني من الولادة لحد 18 شهر، وبيخلص عند السن ده. بعد كده مفيش جرعات روتينية مسجّلة في رفيق، ولو الطفل محتاج جرعة اسأل الوحدة الصحية.</p>
          {confirmPast&&<div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-500/40 dark:bg-night-2">
            <p className="font-bold">هتتعلّم الجرعات دي على إنها اتاخدت فعلًا. علّم عليها لو متأكد إنها اتاخدت بالفعل، مش لمجرد إن السن عدّى. فيتامين أ والإضافي مش داخلين.</p>
            {pastItems().length===0?<p className="text-slate-500">{tx('family-vac-past-none')}</p>:<ul className="list-disc space-y-0.5 pr-5">{pastItems().map(v=><li key={v.id}>{v.name} <span className="text-slate-500">({v.label})</span></li>)}</ul>}
            <div className="flex gap-2"><button onClick={tickPastVaccines} disabled={!pastItems().length} className="rounded-full bg-brand px-3 py-1.5 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">أيوه، اتاخدت فعلًا</button><button onClick={()=>setConfirmPast(false)} className="rounded-full border border-slate-300 px-3 py-1.5 font-bold">إلغاء</button></div>
          </div>}
          <div className="flex gap-1.5">
            {[['all',tx('family-vac-filter-all')],['mandatory',tx('family-vac-filter-mandatory')],['optional',tx('family-vac-filter-optional')]].map(([fk,fl])=>(
              <button type="button" key={fk} onClick={()=>setVacFilter(fk)} className={'flex-1 whitespace-nowrap rounded-full py-1.5 text-xs font-bold '+(vacFilter===fk?'bg-navy text-white dark:bg-brand':'bg-white border border-line text-slate-600 dark:bg-night-2 dark:border-night-line dark:text-slate-300')}>{fl}</button>
            ))}
          </div>
        </div>
      })()}
      {Object.entries(LEGACY_VACCINE_RECORDS).filter(([id])=>(active?.vaccines||[]).includes(id)).length>0&&<details className="rounded-3xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-night-2">
        <summary className="flex min-h-11 cursor-pointer select-none items-center justify-between gap-2 text-sm font-bold">سجلات قديمة اتعدّل تصنيفها<ChevronDown size={16} className="shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true"/></summary>
        <div className="mt-2 space-y-2">
        {Object.entries(LEGACY_VACCINE_RECORDS).filter(([id])=>(active?.vaccines||[]).includes(id)).map(([id,r])=><label key={id} className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-xs dark:border-night-line dark:bg-night">
          <input type="checkbox" checked onChange={()=>toggleVac(id)} className="mt-0.5 accent-brand"/>
          <div><p className="font-bold">{r.name}</p><p className="text-slate-500">{r.age} · سجل قديم زي ما اتسجل</p><p className="text-amber-700 dark:text-amber-300">{r.note} راجع البنود المصحّحة تحت وعلّم عليها بنفسك.</p></div>
        </label>)}
        </div>
      </details>}
      {vaccines.map(st=><div key={st.stage} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-night-line">
          <h3 className="text-sm font-bold leading-6 text-nile dark:text-white">{st.label}</h3>
        </div>
        <div className="space-y-2">
          <p className="rounded-xl border border-coral/30 bg-coral/10 p-2.5 text-xs leading-5 text-ink dark:text-softgray">تنبيه طبي: الجداول هنا استرشادية، ومواعيد الأدوية تتبع ما تسجله أنت أو يحدده الطبيب المختص. تطعيمات وزارة الصحة إجبارية ومجانية بمكاتب الصحة.</p>
          {vacFilter!=='optional'&&(()=>{
            const mand=st.mandatory.filter(v=>!v.supplement&&isVerifiedVaccine(v))
            const unv=st.mandatory.filter(v=>!v.supplement&&!isVerifiedVaccine(v))
            const sup=st.mandatory.filter(v=>v.supplement)
            const row=v=>{
              const ok=(active?.vaccines||[]).includes(v.id)
              const vMeta=active?.vacMeta?.[v.id]||{}
              return <div key={v.id} className={'rounded-2xl p-2.5 text-xs border space-y-1.5 '+(ok?'bg-emerald/10 border-emerald/40':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-brand"/>
                  <div><p className="font-bold">{v.name}</p><p className="text-slate-500">{v.method}</p>{!isVerifiedVaccine(v)&&<p className="text-amber-700 dark:text-amber-300">التوقيت والجرعة بانتظار التحقق من مصدر رسمي. اسأل الجهة أو الطبيب.</p>}{v.contentSource&&<p className="text-xs"><a href={v.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر النص المعدّل</a> · <bdi dir="ltr">{v.contentSource.date}</bdi></p>}{v.supplement&&<p className="text-amber-700 dark:text-amber-300">مكمّل مش تطعيم، ومش داخل في «تحديد السابقة».</p>}</div>
                </label>
                {ok&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-6 pt-1">
                  <DateInput  value={vMeta.date||''} onChange={e=>updateVacMeta(v.id,'date',e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-night-line dark:bg-night-2" title="تاريخ أخذ التطعيم"/>
                  <input type="text" value={vMeta.note||''} onChange={e=>updateVacMeta(v.id,'note',e.target.value)} placeholder={tx('family-vac-note-placeholder')} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-night-line dark:bg-night-2"/>
                </div>}
              </div>
            }
            return <>
              <p className="inline-block rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand-ink">إجباري · جدول وزارة الصحة</p>
              {mand.map(v=>row(v))}
              {!!unv.length&&<>
                <p className="mt-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">لسه مش متحقق من مصدر رسمي</p>
                <p className="text-xs leading-5 text-slate-500">البنود دي توقيتها أو جرعتها مش متأكدة من مصدر رسمي، ومش محسوبة على إنها جدول وزارة الصحة ولا داخلة في عدد المستحق. اسأل مكتب الصحة أو الطبيب.</p>
                {unv.map(v=>row(v))}
              </>}
              {!!sup.length&&<>
                <p className="mt-1 inline-block rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-night-line dark:text-slate-200">مكمّلات — مش تطعيمات</p>
                {sup.map(v=>row(v))}
              </>}
            </>
          })()}
          {vacFilter!=='mandatory'&&!!st.optional.length&&<>
            <p className="mt-1 inline-block rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-night-line dark:text-slate-200">{tx('family-vac-optional-badge')}</p>
            <p className="text-xs leading-5 text-slate-500">راجع «المصدر الطبي والحدود» لكل بند: فيه معلومات رسمية تخص منتجات بعينها، لكن مش جدول اختياري موحّد لكل الأطفال. عنوان العمر للترتيب فقط، مش توصية. التوفر والسعر مش متحققين، والقرار حسب المنتج وسجل الطفل والطبيب.</p>
            {st.optional.map(v=>{
              const ok=(active?.vaccines||[]).includes(v.id)
              const vMeta=active?.vacMeta?.[v.id]||{}
              return <div key={v.id} className={'rounded-2xl p-2.5 text-xs border space-y-1.5 '+(ok?'bg-emerald/10 border-emerald/40':'bg-paper border-slate-200 dark:bg-night dark:border-night-line')}>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={ok} onChange={()=>toggleVac(v.id)} className="mt-0.5 accent-brand"/>
                  <div><p className="font-bold">{String(v.name).replace(/\s*-\s*الجرعة (الأولى|الثانية|الثالثة)/,'')}</p><p className="text-slate-500">{v.place}</p>{v.contentSource&&<p className="text-xs"><a href={v.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر النص المعدّل</a> · <bdi dir="ltr">{v.contentSource.date}</bdi></p>}{!isVerifiedVaccine(v)&&<p className="text-amber-700 dark:text-amber-300">التوقيت والجرعة بانتظار التحقق من مصدر رسمي. اسأل الجهة أو الطبيب.</p>}</div>
                </label>
                <VaccineEvidence itemId={v.id} hasOverride={!!v.contentSource}/>
                {ok&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-6 pt-1">
                  <DateInput  value={vMeta.date||''} onChange={e=>updateVacMeta(v.id,'date',e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-night-line dark:bg-night-2"/>
                  <input type="text" value={vMeta.note||''} onChange={e=>updateVacMeta(v.id,'note',e.target.value)} placeholder={tx('family-vac-note-faxera')} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-night-line dark:bg-night-2"/>
                </div>}
              </div>
            })}
          </>}
        </div>
      </div>)}
      <p className="text-xs text-slate-600 px-2 dark:text-slate-400">المصدر: وزارة الصحة والسكان المصرية والمصل واللقاح (VACSERA) · تُراجع المواعيد والأسعار مع مكتب الصحة.</p>
    </div>}

    {/* 2. Medications (Manual reminder entry, no clinical presets) */}
    {tab==='meds'&&<div className="space-y-4">
      {medFormOpen&&<form onSubmit={addMed} className="space-y-4 rounded-3xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-nile dark:text-white">{tx('family-med-form-title')}</h3>
          <button type="button" onClick={()=>setMedFormOpen(false)} className="rf-tap min-h-[40px] rounded-xl px-3 text-xs font-bold text-slate-600 dark:text-slate-300">{tx('family-med-hide')}</button>
        </div>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">سجّل اسم الدواء والجرعة والفاصل والمدة كما وصفهم الطبيب أو الصيدلي. رفيق بينظم التذكيرات بس، ومش بيختار علاج أو جرعة أو مدة.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="grid min-w-0 gap-1.5 text-xs font-bold">{tx('family-med-name-label')}<input type="text" value={medName} onChange={e=>setMedName(e.target.value)} placeholder="اسم الدواء كما في الروشتة" className="min-h-11 min-w-0 w-full rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>
          <label className="grid min-w-0 gap-1.5 text-xs font-bold">{tx('family-med-dose-label')}<input type="text" value={medDose} onChange={e=>setMedDose(e.target.value)} placeholder="الجرعة كما في الوصفة، من غير اقتراح من رفيق" className="min-h-11 min-w-0 w-full rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>
          <label className="grid gap-1.5 text-xs font-bold sm:col-span-2">{tx('family-med-interval-label')}<input aria-label={tx('family-med-interval-aria')} required type="number" min="1" max="24" step="1" value={medHrs} onChange={e=>setMedHrs(e.target.value)} placeholder="حسب التعليمات المسجلة عندك" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>
          {!medOngoing&&<label className="grid gap-1.5 text-xs font-bold sm:col-span-2">{tx('family-med-duration-label')}<input aria-label={tx('family-med-duration-aria')} required type="number" min="1" max="90" step="1" value={medDays} onChange={e=>setMedDays(e.target.value)} placeholder="المدة اللي حددها الطبيب أو الصيدلي" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>}
          <label className="grid gap-1.5 text-xs font-bold sm:col-span-2">{tx('family-med-start-label')}<DateTimeInput aria-label={tx('family-med-start-aria')} required value={medStart} onChange={e=>setMedStart(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-normal dark:border-night-line dark:bg-night"/></label>
          <details className="sm:col-span-2 rounded-2xl border border-softgray bg-paper p-2.5 dark:border-night-line dark:bg-night">
            <summary className="cursor-pointer text-xs font-bold text-brand dark:text-mint">{tx('family-med-more-options')}</summary>
            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" list="rfq_doctors_list" value={medDoctor} onChange={e=>setMedDoctor(e.target.value)} placeholder={tx('family-med-doctor-placeholder')} className="rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-night-line dark:bg-night-2"/>
              <datalist id="rfq_doctors_list">{knownDoctors.map(d=><option key={d} value={d}/>)}</datalist>
              <input type="text" value={medDiag} onChange={e=>setMedDiag(e.target.value)} placeholder={tx('family-med-diag-placeholder')} className="rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-night-line dark:bg-night-2"/>
              <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold cursor-pointer dark:border-night-line dark:bg-night-2 sm:col-span-2">
                <input type="checkbox" checked={medOngoing} onChange={e=>setMedOngoing(e.target.checked)} className="accent-brand h-4 w-4"/>
                <span>تذكير مستمر بدون تاريخ انتهاء، حسب التعليمات المسجلة</span>
              </label>

            </div>
          </details>
        </div>
        <button type="submit" className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">{tx('family-med-save')}</button>
      </form>}
      {/* Ahmed, 9 Dec (app-screens pass): the section used to open with the biggest green button on the screen, before
          saying anything about what is already recorded. The screen's opening block says what is due; this line says
          what the list holds and when the next dose is, with the count and the period, and the action moved to the end
          where a person is after reading. */}
      {!medFormOpen&&<p data-testid="family-meds-summary" className="text-xs leading-6 text-slate-700 dark:text-slate-300">{mMeds.length
        ? <>{arabicCount(mMeds.length, DOSE_COUNT, { dropDigitForOneTwo: true })} مسجّلة على {selfOrName} · أقرب جرعة <bdi className="font-extrabold text-nile dark:text-mint">{(()=>{const t=mMeds.map(m=>nextDoseOf(m)).filter(Boolean).sort((a,b)=>a-b)[0];return t?hm(t):'—'})()}</bdi> النهارده</>
        : <>مفيش أدوية مسجّلة على {selfOrName} · أول ما تضيف دواء هنفكّرك بمواعيده</>}</p>}
      <div className="space-y-2.5">
        {mMeds.map(m=>{
          const pct=m.ongoing?100:Math.min(100,Math.round((m.taken/m.total)*100))
          return <div key={m.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2 text-xs">
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald/10 text-brand-ink dark:text-mint">{m.name} — {m.dose}</span>
                <div className="mt-0.5 flex flex-wrap gap-1.5 text-xs">
                  {m.ongoing&&<span className="rounded-full bg-brand/15 px-2 py-0.5 font-extrabold text-brand-ink dark:text-mint">{m.stopped?tx('family-med-status-stopped'):tx('family-med-status-ongoing')}</span>}
                  {m.doctor&&<span className="rounded-full bg-paper px-2 py-0.5 font-bold text-nile dark:bg-night dark:text-slate-300"><Stethoscope size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> د. {m.doctor}</span>}
                  {m.diagnosis&&<span className="rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><ClipboardList size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {m.diagnosis}</span>}
                </div>
              </div>
              <button onClick={()=>{setMeds(meds.filter(x=>x.id!==m.id));import('../utils/syncDeletion.js').then(s=>s.tombstoneNow('meds',[m],'rfq_fam_meds')).catch(()=>{})}} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button>
            </div>
            <p className="text-slate-500">{m.ongoing?`كل ${arabicCount(m.hrs, HOUR_COUNT, { dropDigitForOneTwo: true })} · تم أخذ ${arabicCount(m.taken, DOSE_COUNT, { dropDigitForOneTwo: true })}`:`كل ${arabicCount(m.hrs, HOUR_COUNT, { dropDigitForOneTwo: true })} لمدة ${arabicCount(m.days, DAY_COUNT, { dropDigitForOneTwo: true })} (${arabicCount(m.taken, DOSE_COUNT, { dropDigitForOneTwo: true })} من ${arabicCount(m.total, DOSE_COUNT, { dropDigitForOneTwo: true })})`}</p>
            {nextDoseOf(m)&&<p className="font-bold text-brand dark:text-mint">الجرعة الجاية: {hm(nextDoseOf(m))}</p>}
            {!!m.doseHistory?.length&&<p className="text-xs text-slate-500 dark:text-slate-400">آخر جرعة اتاخدت: {arDateTime(m.doseHistory[m.doseHistory.length-1],{year:false})}</p>}
            {(()=>{const perDay=Math.max(1,Math.round(24/(Number(m.hrs)||8)));const curDay=m.ongoing?(Math.floor((m.taken||0)/perDay)+1):Math.min(Number(m.days)||1,Math.floor((m.taken||0)/perDay)+1);const dayTaken=(m.taken||0)%perDay;return <div className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 dark:bg-night">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">متابعة الجرعات اليومية · {m.ongoing?`اليوم ${curDay}`:`يوم ${curDay} من ${m.days}`}</span>
              <div className="flex items-center gap-1.5">
                {Array.from({length:perDay}).map((_,di)=>{const done=di<dayTaken||(!m.ongoing&&m.taken>=m.total);return <button type="button" key={di} onClick={()=>{if(!done&&!m.stopped){haptic(10);setMeds(meds.map(x=>x.id===m.id?{...x,taken:m.ongoing?(x.taken+1):Math.min(x.total,x.taken+1),doseHistory:[...(x.doseHistory||[]).slice(-20),new Date().toISOString()]}:x))}}} className={'grid h-6 w-6 place-items-center rounded-lg border text-xs font-bold '+(done?'border-brand bg-brand text-white':'border-slate-300 bg-white dark:border-night-line dark:bg-night-2')}>{done?'✓':''}</button>})}
              </div>
            </div>})()}
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-brand" style={{width:pct+'%'}}/></div>
            <div className="flex gap-2 pt-1">
              {!m.stopped&&<button onClick={()=>{haptic(10);setMeds(meds.map(x=>x.id===m.id?{...x,taken:m.ongoing?(x.taken+1):Math.min(x.total,x.taken+1),doseHistory:[...(x.doseHistory||[]).slice(-20),new Date().toISOString()]}:x))}} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-brand py-2 font-bold text-white"><Check size={14}/>تسجيل جرعة</button>}
              {m.ongoing&&<button type="button" onClick={()=>setMeds(meds.map(x=>x.id===m.id?{...x,stopped:!x.stopped}:x))} className="rounded-xl bg-slate-100 px-3 py-2 font-bold text-slate-700 dark:bg-night">{m.stopped?'إعادة تفعيل':'إيقاف المكمل'}</button>}
            </div>
          </div>
        })}
      </div>
      {!medFormOpen&&<button type="button" onClick={()=>setMedFormOpen(true)} className="rf-tap flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand text-sm font-extrabold text-white"><Plus size={16}/> إضافة دواء أو مكمل</button>}
    </div>}

    {/* 2b. Unified Fever & Medicine Timeline (Inspired by Jojo: Child Health Records) */}
    {tab==='fever'&&<div className="space-y-4">
      <form onSubmit={addFever} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold leading-6 text-nile dark:text-white"><Thermometer size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> تسجيل درجة الحرارة ({active?.name})</h3>
            <p className="text-xs text-slate-500">سجل قراءات الحرارة مع جرعات الأدوية في خط زمني موحد لمتابعتها مع الطبيب (للحفظ فقط دون تشخيص).</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="number" step="0.1" min="34" max="43" value={tempVal} onChange={e=>setTempVal(e.target.value)} placeholder="درجة الحرارة (°C مثلاً 38.2)" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs font-bold dark:border-night-line dark:bg-night"/>
          <input type="text" value={tempNote} onChange={e=>setTempNote(e.target.value)} placeholder="ملاحظة (مثال: كمادات فاترة / خمول)" className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night"/>
          <select value={tempRemHrs} onChange={e=>setTempRemHrs(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night">
            <option value="0">بدون تذكير لإعادة القياس</option>
            <option value="2">تذكير لإعادة القياس بعد ساعتين</option>
            <option value="4">تذكير لإعادة القياس بعد 4 ساعات</option>
            <option value="6">تذكير لإعادة القياس بعد 6 ساعات</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['37.0','37.5','38.0','38.5','39.0'].map(tv=>(
            <button key={tv} type="button" onClick={()=>setTempVal(tv)} className="rounded-xl bg-paper px-3 py-1 text-xs font-bold text-nile dark:bg-night dark:text-slate-200">{tv}°C</button>
          ))}
        </div>
        <button type="submit" className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">حفظ قراءة الحرارة في السجل</button>
      </form>

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 font-extrabold text-sm text-nile dark:text-mint"><Clock size={15} aria-hidden="true"/> الخط الزمني الموحد للحرارة والجرعات{unifiedTimeline.length?` (${unifiedTimeline.length})`:''}</h3>
          {mFevers.length>0&&<button type="button" onClick={()=>{const goneV=vitals.filter(x=>x.type==='temp'&&x.memberId===active?.id),goneF=fevers.filter(x=>x.memberId===active?.id);setVitals(vitals.filter(x=>!(x.type==='temp'&&x.memberId===active?.id)));setFevers(fevers.filter(x=>x.memberId!==active?.id));import('../utils/syncDeletion.js').then(m=>{if(goneV.length)m.tombstoneNow('family',goneV,'rfq_fam_vitals');if(goneF.length)m.tombstoneNow('family',goneF,'rfq_fam_fevers')}).catch(()=>{})}} className="shrink-0 whitespace-nowrap text-xs font-bold text-rose-600">مسح قراءات الحرارة</button>}
        </div>
        {unifiedTimeline.length? (
          <div className="space-y-2 border-r-2 border-brand/30 pr-3">
            {unifiedTimeline.map(ev=>(
              <div key={ev.id} className="flex items-center justify-between gap-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={'rounded-full px-2 py-0.5 text-xs font-extrabold '+(ev.kind==='fever'?'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200':'bg-brand/15 text-brand dark:text-mint')}>
                      {ev.kind==='fever'?'حرارة':'جرعة دواء'}
                    </span>
                    <span className="font-extrabold">{ev.title}</span>
                  </div>
                  {ev.sub&&<p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{ev.sub}</p>}
                  <p className="mt-0.5 text-xs text-slate-400">{arDateTime(ev.at,{year:false})}</p>
                </div>
                {ev.kind==='fever'&&(
                  <button type="button" onClick={()=>{const goneV=ev.fromVitals?vitals.filter(x=>x.id===ev.id):[],goneF=fevers.filter(x=>ev.fromVitals?x.vitalId===ev.id:x.id===ev.id);if(ev.fromVitals){setVitals(vitals.filter(x=>x.id!==ev.id));setFevers(fevers.filter(x=>x.vitalId!==ev.id))}else setFevers(fevers.filter(x=>x.id!==ev.id));import('../utils/syncDeletion.js').then(m=>{if(goneV.length)m.tombstoneNow('family',goneV,'rfq_fam_vitals');if(goneF.length)m.tombstoneNow('family',goneF,'rfq_fam_fevers')}).catch(()=>{})}} className="text-slate-400 hover:text-rose-600"><Trash2 size={14}/></button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="py-4 text-center text-xs leading-6 text-slate-500 dark:text-slate-400">لسه مفيش قراءات حرارة ولا جرعات مسجّلة. سجّل أول قراءة من نفس الشاشة، وهتلاقيها هنا بالتاريخ ووقت القياس.</p>
        )}
      </div>
    </div>}

    {/* 3. Growth */}
    {tab==='growth'&&<div className="space-y-4">
      {mGrowth.length>=1&&<div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold text-nile dark:text-mint">منحنى تطور الوزن ({active?.name})</p>
          <span className="text-xs font-bold text-brand rf-num">{mGrowth[0]?.w?`${mGrowth[0].w} كجم (${Math.round(mGrowth[0].w*1000)} جم)`:''}</span>
        </div>
        {mGrowth.length>=2?<svg viewBox="0 0 300 105" className="h-28 w-full overflow-visible">
          {(()=>{const pts=mGrowth.slice().reverse().slice(-8);const vals=pts.map(p=>Number(p.w)||0);const minW=Math.max(0,Math.min(...vals)*0.85);const maxW=Math.max(minW+0.5,...vals.map(v=>v*1.08));const span=Math.max(0.5,maxW-minW);const coords=pts.map((p,i)=>`${20+(i*(260/Math.max(1,pts.length-1)))},${78-(((Number(p.w)||0)-minW)/span)*56}`).join(' ');return <>
            <line x1="15" y1="22" x2="285" y2="22" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1"/>
            <line x1="15" y1="50" x2="285" y2="50" stroke="#E2E8F0" strokeDasharray="3 3" strokeWidth="1"/>
            <line x1="15" y1="78" x2="285" y2="78" stroke="#CBD5E1" strokeWidth="1"/>
            <polyline fill="none" stroke="#168B78" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={coords}/>
            {pts.map((p,i)=>{const cx=20+(i*(260/Math.max(1,pts.length-1)));const cy=78-(((Number(p.w)||0)-minW)/span)*56;const wNum=Number(p.w)||0;const wLbl=wNum<2?`${Math.round(wNum*1000)}جم`:`${wNum}ك`;return <g key={p.id}><circle cx={cx} cy={cy} r="4.5" fill="#F4B942" stroke="#123F46" strokeWidth="1.2"/><text x={cx} y={cy-8} textAnchor="middle" fontSize="9" fill="#168B78" fontWeight="bold">{wLbl}</text><text x={cx} y="94" textAnchor="middle" fontSize="8" fill="#94A3B8">{String(p.date||'').slice(5)}</text></g>})}
          </>})()}
        </svg>:<p className="text-xs text-slate-500">{tx('family-growth-add-second')}</p>}
      </div>}
      {age.months<=36
        ?<div className="rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
          النطاق الاسترشادي لعمر الطفل (WHO): الوزن <strong>{whoRef.w[0]} - {whoRef.w[1]} كجم</strong> · الطول <strong>{whoRef.h[0]} - {whoRef.h[1]} سم</strong>
        </div>
        :<p className="rounded-2xl bg-white p-3 text-xs leading-5 text-slate-600 dark:bg-night-2 dark:text-slate-300">النطاقات الاسترشادية في رفيق مسجّلة من الولادة لحد 3 سنين بس، فمش بنعرض نطاق لعمر أكبر.</p>}
      <form onSubmit={addGrowth} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <DateInput  value={gDate} onChange={e=>setGDate(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <input type="number" step="0.1" value={gW} onChange={e=>setGW(e.target.value)} placeholder={tx('family-growth-weight')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <input type="number" step="0.5" value={gH} onChange={e=>setGH(e.target.value)} placeholder={tx('family-growth-height')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        <button type="submit" className="rounded-xl bg-brand p-2 text-xs font-bold text-white">{tx('family-growth-save')}</button>
      </form>
      <div className="space-y-2">{mGrowth.map(g=><div key={g.id} className="flex justify-between rounded-2xl bg-white p-3 text-xs dark:bg-night-2">
        <span className="font-bold">{g.date}</span><span>الوزن: {g.w} كجم · الطول: {g.h} سم</span>
      </div>)}</div>
    </div>}

    {/* 4. Labs (Record-Only, Strictly NO Medical Advice + Lab Autocomplete & Local Photo) */}
    {tab==='labs'&&<div className="space-y-4">
      <form onSubmit={addLab} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
        <h3 className="text-sm font-bold leading-6 text-nile dark:text-white">تسجيل نتيجة تحليل (للحفظ فقط — استشر طبيبك لتفسير النتائج)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input type="text" value={labName} onChange={e=>setLabName(e.target.value)} placeholder="اسم التحليل (مثال: CBC / Hb / CRP)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <input type="text" value={labVal} onChange={e=>setLabVal(e.target.value)} placeholder="النتيجة كما في التقرير" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <DateInput  value={labDate} onChange={e=>setLabDate(e.target.value)} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" step="any" value={labMin} onChange={e=>setLabMin(e.target.value)} placeholder={tx('family-lab-min')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <input type="number" step="any" value={labMax} onChange={e=>setLabMax(e.target.value)} placeholder={tx('family-lab-max')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" list="rfq_labs_list" value={labCenter} onChange={e=>setLabCenter(e.target.value)} placeholder="اسم المعمل (اختياري — يُحفظ للإكمال التلقائي)" className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
          <datalist id="rfq_labs_list">{knownLabs.map(lb=><option key={lb} value={lb}/>)}</datalist>
          <input type="text" value={labNote} onChange={e=>setLabNote(e.target.value)} placeholder={tx('family-lab-note')} className="rounded-xl border border-slate-300 bg-paper p-2 text-xs dark:border-night-line dark:bg-night"/>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-paper px-3 py-2 text-xs font-bold text-brand dark:bg-night">
            <Camera size={14}/> {labPhoto?'تم إرفاق صورة التقرير ✓':tx('family-lab-photo-attach')}
            <input type="file" accept="image/*" className="hidden" onChange={handleLabPhotoPick}/>
          </label>
          {labPhoto&&<button type="button" onClick={()=>setLabPhoto('')} className="text-xs font-bold text-rose-600">إزالة الصورة</button>}
        </div>
        <button type="submit" className="w-full rounded-2xl bg-brand py-2.5 text-xs font-bold text-white">{tx('family-lab-save')}</button>
      </form>
      <div className="space-y-2">{mLabs.map(l=><div key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-xs dark:bg-night-2">
        {(()=>{const n=parseFloat(l.val),mn=parseFloat(l.min),mx=parseFloat(l.max);const flag=!isNaN(n)&&((!isNaN(mn)&&n<mn)?'أقل من المرجع':(!isNaN(mx)&&n>mx)?'أعلى من المرجع':'');return <div className="flex items-center gap-3 min-w-0">
          {l.photo&&<a href={l.photo} target="_blank" rel="noreferrer" className="shrink-0"><img src={l.photo} alt={l.name} className="h-12 w-12 rounded-xl border object-cover"/></a>}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-bold">{l.name}: {l.val}</p>
              {flag&&<span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">{flag}</span>}
              {l.labCenter&&<span className="rounded-full bg-paper px-2 py-0.5 text-xs font-bold text-nile dark:bg-night dark:text-slate-300"><FlaskConical size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {l.labCenter}</span>}
            </div>
            <p className="text-slate-500">{l.date}{(l.min||l.max)?` · المرجع المطبوع: ${l.min||'—'}–${l.max||'—'}`:''}{l.note?' · '+l.note:''}</p>
          </div>
        </div>})()}
        <button onClick={()=>{setLabs(labs.filter(x=>x.id!==l.id));import('../utils/syncDeletion.js').then(m=>m.tombstoneNow('family',[l],'rfq_fam_labs')).catch(()=>{})}} className="text-slate-400 hover:text-red-600 shrink-0"><Trash2 size={15}/></button>
      </div>)}</div>
    </div>}

    {/* 6. Offline Pediatric & Household First-Aid Guide (Non-diagnostic) */}
    {tab==='vitals'&&active&&<VitalsLog member={active} adult={isAdultMem(active)} ageMonths={active.birthDate&&!calcAge(active.birthDate).invalid?calcAge(active.birthDate).months:null} vitals={vitals} setVitals={setVitals} readOnly={locked}/>}
    {tab==='emergency'&&active&&<EmergencyCard member={active} readOnly={locked} onSave={medicalCard=>setMembers(members.map(m=>m.id===active.id?{...m,medicalCard}:m))}/>}
    {tab==='firstaid'&&<div className="space-y-3">
      <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-xs font-semibold text-amber-950 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-100">
        <AlertTriangle size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> إرشادات إسعافات أولية عامة من وزارة الصحة المصرية ومنظمة الصحة العالمية (تعمل أوفلاين) — لا تُعد تشخيصاً طبياً ولا تحدد جرعات أدوية. في الطوارئ اتصل بالإسعاف (123).
      </div>
      {(FIRST_AID_GUIDES||[]).map(fa=>(
        <div key={fa.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-nile dark:text-white">{fa.title}</h3>
            <a href={`tel:${fa.emergencyPhone||'123'}`} className="rounded-xl bg-rose-600 px-3 py-1 text-xs font-bold text-white" dir="ltr"><Phone size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> طوارئ {fa.emergencyPhone||'123'}</a>
          </div>
          <ol className="list-decimal pr-4 space-y-1 text-slate-600 dark:text-slate-300 leading-6">
            {(fa.steps||[]).map((step,idx)=><li key={idx}>{step}</li>)}
          </ol>
          <p className="text-xs text-slate-400">المصدر: {fa.source}</p>
        </div>
      ))}
    </div>}

        {/* 5. Parenting Q&A */}
    {tab==='qa'&&<div className="space-y-3">
      <RefStatus names={['familyGuides']} onRefreshed={out=>{setRemoteGuides(previous=>refreshedOverrides(previous,out[0]))}}/>
      <div className="flex flex-wrap gap-2">{qaAges.map(a=><button key={a} onClick={()=>setQaAge(a)} className={'shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold '+(qaAge===a?'bg-navy text-white dark:bg-emerald':'bg-white dark:bg-night-2')}>{a}</button>)}</div>
      <input type="search" value={qaQ} onChange={e=>setQaQ(e.target.value)} placeholder={tx('family-qa-search-placeholder')} aria-label={tx('family-qa-search-aria')} className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-xs dark:border-night-line dark:bg-night-2"/>
      {!filteredQa.length&&<p role="status" className="rounded-xl bg-paper p-3 text-xs text-slate-600 dark:bg-night dark:text-slate-300">{tx('family-qa-empty')}</p>}
      {filteredQa.map(item=><div key={item.id} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-1.5 text-xs">
        <span className="inline-block rounded-full bg-emerald/15 px-2.5 py-0.5 font-bold text-brand-ink">{item.age}</span>
        <h3 className="text-sm font-bold leading-6 text-nile dark:text-white">{item.q}</h3>
        <p className="leading-6 text-slate-600 dark:text-slate-300">{item.a}</p>
        {item.contentEdit?.verification==='unconfirmed'?<p data-testid="family-guide-manual-entry" className="text-xs leading-6 text-amber-700 dark:text-amber-300">اتعدّلت يدويًا ولسه ما اتأكدتش · <bdi>{arDate(item.contentEdit.sourceDate)}</bdi> · <a href={/^https:\/\//.test(item.contentEdit.sourceUrl||'')?item.contentEdit.sourceUrl:undefined} target="_blank" rel="noreferrer" className="underline">مصدر التعديل</a>. المراجعة تخص النص المعدّل، والمصدر الأصلي مش تأكيد للنص الجديد.</p>:<p className="text-xs text-slate-400">المصدر: {item.source}</p>}
      </div>)}
    </div>}

    </fieldset>

    <div className="space-y-2 rounded-3xl bg-white p-4 text-xs shadow-sm dark:bg-night-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-bold leading-snug"><Bell size={16} className="shrink-0 text-emerald"/><span>{tx('family-rem-heading')}</span></h3>
        <span className="sr-only">تذكيرات الأدوية والتطعيمات والحرارة</span>
        <button onClick={toggleRem} className={'shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-extrabold '+(remOn?'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-white':'bg-brand text-white')}>{remOn?tx('family-rem-off'):tx('family-rem-on')}</button>
      </div>
      <p className="leading-6 text-slate-500 dark:text-slate-400">{isNative()?'التذكيرات بتتجدول على جهازك وبتشتغل حتى لو التطبيق مقفول والنت مقفول.':'التذكيرات هنا بتشتغل طول ما التطبيق مفتوح. عشان توصلك والموبايل مقفول، استخدم نسخة التطبيق (APK).'}</p>
      {remOn&&<details className="rounded-xl border border-line px-3 py-2 dark:border-night-line"><summary className="cursor-pointer select-none font-bold">{tx('family-rem-details')}</summary><div className="mt-2 space-y-2">
        <p className="font-bold">تذكيرات مجدولة: {remCount} (أدوية وتطعيمات وحرارة){dueVaccines>0?` · تطعيمات مستحقة: ${dueVaccines}`:''}</p>
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={showNames} onChange={e=>setShowNames(e.target.checked)}/>اظهر اسم الدواء والطفل في الإشعار (مش مفضّل لو الموبايل بيشوفه غيرك)</label>

      </div></details>}
      {remMsg&&<p className="font-semibold text-emerald">{remMsg}</p>}
      <p className="text-xs text-slate-500">التذكيرات بتتبع المواعيد اللي بتسجلها وإنت أو الطبيب، ورفيق مش بيحدد جرعات.</p>
    </div>
    <section data-family-export="1" className="rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-bold leading-snug"><Download size={16} className="shrink-0 text-brand"/><span>تصدير بيانات الأسرة</span></h3>
        {!famPro&&<Lock size={14} className="shrink-0 text-brass" aria-label="رفيق برو"/>}
      </div>
      <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">{famPro?'سجل أفراد الأسرة والأدوية والجرعات والتطعيمات والحرارة والنمو والتحاليل زي ما اتسجلوا، من غير صور مرفقات التحاليل أو نصيحة طبية. بيانات صحية حساسة وغير مشفّرة، بتتحفظ على جهازك — احفظ الملف في مكان آمن.':'تصدير بيانات الأسرة (CSV وExcel وPDF) ميزة رفيق برو. كل بياناتك الحالية محفوظة زي ما هي، وتقدر تفتحها في أي وقت.'}</p>
      <div className="mt-2 grid grid-cols-3 gap-2">{[
        ['csv','CSV','ملف CSV لكل الأسرة',exportFamilyCsv],
        ['xlsx','Excel','ملف Excel لكل الأسرة',exportHealth],
        ['pdf','PDF','تقرير PDF للتطعيمات',printReport]
      ].map(([id,label,desc,run])=><button key={id} type="button" data-family-export-format={id} aria-disabled={!famPro} onClick={()=>{if(!famPro){openProLocked('تصدير بيانات الأسرة');return}run()}} className={'min-h-11 rounded-xl px-3 py-2 text-start text-xs font-bold '+(famPro?'bg-mint-wash text-brand dark:bg-brand/15 dark:text-mint':'bg-paper text-slate-500 dark:bg-night dark:text-slate-400')}>{label}<span className="mt-0.5 block text-xs font-normal opacity-80">{desc}</span></button>)}</div>
      {!famPro&&<p className="mt-2 text-xs font-bold text-brand dark:text-mint">تصدير بيانات الأسرة للبرو — دوس على أي صيغة تشوف المزايا.</p>}
    </section>
  </div>
}
