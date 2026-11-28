import { FAMILY_VACCINES } from '../data/family.js'
import { HEALTH_FEATURES } from './features.js'
import { reminderEntitlements } from './entitlements.js'
import { getNotifPrefs } from './notificationPrefs.js'
import { syncGroup } from './reminders.js'

const medStartOf=m=>{const t=m.startAt?new Date(m.startAt):new Date(Number(String(m.id).replace(/\D/g,''))||Date.now());return isNaN(t.getTime())?new Date():t}

export function buildFamilyItems(members,meds,fevers,showNames){
  const items=[],now=Date.now()
  meds.forEach(m=>{
    if(m.stopped)return
    const st=medStartOf(m).getTime(),who=members.find(x=>x.id===m.memberId)?.name||''
    const limit=m.ongoing?Math.min((m.taken||0)+14,365):m.total
    for(let i=m.taken||0;i<limit;i++){
      const at=new Date(st+i*m.hrs*3600000);if(at.getTime()<=now)continue
      items.push({memberId:m.memberId,medId:m.id,key:`med:${m.id}:${i}`,at,title:showNames&&who?`ميعاد دواء ${who}`:'تذكير دواء',body:showNames?`${who?who+' — ':''}${m.name} (${m.dose})`:'حان موعد جرعة دواء مسجلة في رفيق'})
    }
  })
  ;(fevers||[]).forEach(fv=>{
    if(!fv.remindAt)return
    const at=new Date(fv.remindAt)
    if(isNaN(at.getTime())||at.getTime()<=now)return
    const who=members.find(x=>x.id===fv.memberId)?.name||''
    items.push({memberId:fv.memberId,key:`fev:${fv.id}`,at,title:showNames&&who?`تذكير قياس حرارة ${who}`:'تذكير قياس الحرارة',body:'حان موعد إعادة قياس الحرارة المسجل في سجل الأسرة.'})
  })
  members.forEach(mm=>{
    FAMILY_VACCINES.forEach(st=>{
      if(!st.months||!st.mandatory.filter(v=>!v.supplement).some(v=>!(mm.vaccines||[]).includes(v.id)))return
      const due=new Date(mm.birthDate);if(isNaN(due.getTime()))return;due.setMonth(due.getMonth()+st.months)
      const eve=new Date(due);eve.setDate(eve.getDate()-1);eve.setHours(18,0,0,0)
      const day=new Date(due);day.setHours(9,0,0,0)
      const body=showNames?`موعد تطعيمات ${mm.name} (${st.label})`:'موعد تطعيمات الأسرة قرّب. افتح رفيق للتفاصيل.'
      items.push({memberId:mm.id,key:`vac:${mm.id}:${st.stage}:e`,at:eve,title:'تذكير تطعيمات',body},{memberId:mm.id,key:`vac:${mm.id}:${st.stage}:d`,at:day,title:'تذكير تطعيمات',body})
    })
  })
  return items
}

export function loadLocalFamilySchedule(access, policy) {
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
  if(!HEALTH_FEATURES)return Promise.resolve(0)
  if(!read('rfq_rem_on',true))return syncGroup('fam',[])
  const members=read('rfq_fam_members',[])
  const meds=read('rfq_fam_meds',[])
  if(!members.length&&!meds.length)return Promise.resolve(0)
  const fevers=read('rfq_fam_fevers',[])
  let graceEndsAt=read('rfq_med_grace_end',0)
  if(!access.isPro&&!access.expiresAt&&!graceEndsAt&&meds.filter(row=>!row.stopped&&(row.ongoing||row.taken<row.total)).length>policy.freeMedication){
    graceEndsAt=Date.now()+policy.medicationGraceDays*86400000
    try{localStorage.setItem('rfq_med_grace_end',JSON.stringify(graceEndsAt))}catch{}
  }
  const items=buildFamilyItems(members,meds,fevers,read('rfq_rem_names',true))
  return syncGroup('fam',reminderEntitlements({items,members,meds,selected:read('rfq_free_children',[]),pro:access.isPro,expiresAt:access.expiresAt,graceEndsAt,policy}))
}

export function proExpiryReminders(expiresAt, graceDays, policy={}) {
  const end=Date.parse(expiresAt)
  if(!Number.isFinite(end))return []
  const day=86400000
  const first=policy.proNoticeLeadDays??7
  const final=policy.proNoticeFinalDays??1
  const follow=policy.proNoticeFollowUpDays??7
  const notices=new Map()
  if(policy.proNoticeAtExpiry!==0)notices.set(0,(HEALTH_FEATURES?'اشتراك رفيق برو انتهى. البيانات محفوظة، وراجع حالة التذكيرات في قسم الأسرة.':'اشتراك رفيق Pro انتهى. بياناتك محفوظة، وتقدر تجدد من حسابك.'))
  for(const days of [first,final]){
    if(days>0)notices.set(-days,(HEALTH_FEATURES?`اشتراك رفيق برو هينتهي بعد ${days} يوم. راجع جدول تذكيرات الأدوية والبدائل.`:`اشتراك Pro هينتهي بعد ${days} يوم. راجع خيارات التجديد من حسابك.`))
  }
  if(follow>0)notices.set(follow,(HEALTH_FEATURES?'راجع بيانات الأسرة وخيارات التجديد من حسابك لو محتاج ترجع تستخدم رفيق برو.':'راجع خيارات التجديد من حسابك لو محتاج ترجع تستخدم رفيق برو.'))
  return [...notices].sort(([a],[b])=>a-b)
    .map(([offset,body])=>({key:'pro:'+end+':'+offset,at:new Date(end+offset*day),title:'اشتراك رفيق برو',body,extra:{targetTab:'profile'}}))
    .concat(HEALTH_FEATURES?[{key:'pro:'+end+':grace',at:new Date(end+graceDays*day-3600000),title:'نهاية فترة تذكيرات رفيق برو',body:'الفترة الانتقالية للتذكيرات الإضافية هتنتهي قريب. راجع الجدول واعمل بديل مناسب.',extra:{targetTab:'family'}}]:[])
}

export const syncProExpiryNotices=(expiresAt,policy)=>syncGroup('pro',getNotifPrefs().general===false?[]:proExpiryReminders(expiresAt,policy.medicationGraceDays,policy))
