import { useEffect, useRef, useState } from 'react'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { entitlementPolicy, ENTITLEMENT_BOUNDS } from '../utils/entitlements'
import { liveConfiguration, LIVE_CARD_IDS, LIVE_SECTION_IDS, LIVE_STATES } from '../utils/liveControl'
import { adminApi } from './api'
import { Button, Card, PageHeader, inputCls } from './ui'

const labels={services:'الخدمات',transit:'المواصلات',family:'الأسرة',worship:'العبادات',community:'المجتمع',vault:'الخزنة',schools:'المدارس',bills:'الفواتير',abroad:'السفر',emergency:'الطوارئ',goals:'الأهداف',products:'دليل المنتجات والبدائل',cards:'بطاقات رفيق',inbox:'الإشعارات',profile:'الحساب',suggest:'الدعم الفني',ask:'اسأل رفيق'}
const stateLabels={active:'نشط',maintenance:'صيانة',hidden:'مخفي من الأقسام'}
const fields={freeChildren:'الأطفال في Free',proMembers:'أفراد الأسرة في Pro',freeDocuments:'مستندات Free',proDocuments:'مستندات Pro',documentMiB:'حجم المستند بالميجابايت',vaultMiB:'إجمالي مساحة الخزنة بالميجابايت',freeMedication:'الأدوية النشطة في Free',proMedication:'الأدوية النشطة في Pro',medicationGraceDays:'الفترة الانتقالية للأدوية بالأيام',renewalGraceHours:'مهلة التجديد الموثق بالساعات (٠ لإيقافها)',proNoticeLeadDays:'التنبيه الأول قبل الانتهاء بالأيام (٠ لإيقافه)',proNoticeFinalDays:'التنبيه الأخير قبل الانتهاء بالأيام (٠ لإيقافه)',proNoticeAtExpiry:'تنبيه لحظة الانتهاء (١ تشغيل أو ٠ إيقاف)',proNoticeFollowUpDays:'التنبيه بعد الانتهاء بالأيام (٠ لإيقافه)'}
const draftOf=(kind,raw)=>{
  if(kind==='entitlements')return entitlementPolicy(raw)
  const value=liveConfiguration(raw)||{schemaVersion:1,cards:[],banner:{}}
  return {...value,cards:[...value.cards,...LIVE_SECTION_IDS.filter(id=>!value.cards.some(row=>row.id===id)).map(id=>({id}))]}
}

export default function AdminLiveSettings({ kind }) {
  const draftKey='rfq_admin_draft_'+kind
  const [draft,setDraft]=useState(()=>draftOf(kind,null))
  const [history,setHistory]=useState([])
  const [version,setVersion]=useState(null)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState(false)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const refresh=async()=>{
    setVersion(null)
    try {
      const result=await getDocFromServer(doc(db,'settings',kind))
      const head=result.data()?.version||''
      let saved
      try{saved=JSON.parse(localStorage.getItem(draftKey))}catch{}
      setDraft(saved?.version===head?draftOf(kind,saved.value):draftOf(kind,result.data()));setVersion(head)
    }catch{setMessage('تعذر تحميل الإعدادات المنشورة.')}
    try {
      const list=await getDocsFromServer(query(collection(db,'settings',kind,'versions'),orderBy('publishedAt','desc'),limit(15)))
      setHistory(list.docs.map(row=>({...row.data(),id:row.id})))
    }catch{setHistory([])}
  }
  useEffect(()=>{refresh()},[kind])
  useEffect(()=>{
    if(version!==null)try{localStorage.setItem(draftKey,JSON.stringify({version,value:draft}))}catch{}
  },[draftKey,version,draft])
  const publish=async restore=>{
    if(lock.current||version===null)return
    lock.current=true;setBusy(true)
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind,baseVersion:version,...(restore?{version:restore}:{value:draft})})
      setMessage(result.ok?'تم نشر نسخة جديدة.':result.error)
      if(result.ok){try{localStorage.removeItem(draftKey)}catch{};setPreview(false);await refresh()}
    }finally{lock.current=false;setBusy(false)}
  }
  const move=(index,delta)=>setDraft(old=>{
    const cards=[...old.cards]
    ;[cards[index],cards[index+delta]]=[cards[index+delta],cards[index]]
    return {...old,cards}
  })
  const edit=(index,patch)=>setDraft(old=>({...old,cards:old.cards.map((row,i)=>i===index?{...row,...patch}:row)}))
  return <div className="space-y-4">
    <PageHeader title={kind==='entitlements'?'حدود Free وPro':'Live Control'} actions={<Button disabled={busy} onClick={refresh}>تحديث من السيرفر</Button>}/>
    <Card title="مسودة على الجهاز">
      {kind==='entitlements'?<div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(ENTITLEMENT_BOUNDS).map(([key,[min,max]])=><label key={key} className="grid gap-1 text-sm">{fields[key]}<input className={inputCls} type="number" min={min} max={max} value={draft[key]} onChange={e=>setDraft(old=>({...old,[key]:Number(e.target.value)}))}/></label>)}
      </div>:<div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">البنر بالعربي<input className={inputCls} value={draft.banner.text||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,text:e.target.value}}))}/></label>
          <label className="grid gap-1 text-sm">البنر بالإنجليزي<input className={inputCls} value={draft.banner.textEn||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,textEn:e.target.value}}))}/></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!draft.banner.showOnSite} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,showOnSite:e.target.checked}}))}/> اعرض البنر في الموقع كمان</label>
          <label className="grid gap-1 text-sm">يفتح قسم<select className={inputCls} value={draft.banner.target||''} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,target:e.target.value}}))}><option value="">بدون إجراء</option>{LIVE_CARD_IDS.map(id=><option key={id} value={id}>{labels[id]}</option>)}</select></label>
        </div>
        {draft.cards.map((row,index)=><details key={row.id} className="rounded-xl border border-line p-3 dark:border-night-line">
          <summary className="cursor-pointer font-bold">{index+1}. {labels[row.id]} {row.state ? '· '+stateLabels[row.state] : row.hidden?'· البطاقة مخفية':''}</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button disabled={!index} onClick={()=>move(index,-1)}>حرّك لفوق</Button>
            <Button disabled={index===draft.cards.length-1} onClick={()=>move(index,1)}>حرّك لتحت</Button>
            <label className="grid gap-1 text-sm">حالة القسم<select className={inputCls} value={row.state||''} onChange={e=>edit(index,{state:e.target.value})}><option value="">السلوك الحالي</option>{LIVE_STATES.map(state=><option key={state} value={state}>{stateLabels[state]}</option>)}</select></label>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{(row.state==='maintenance'?[['maintenance','رسالة الصيانة بالعربي',180],['maintenanceEn','رسالة الصيانة بالإنجليزي',180]]:[]).map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{label}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}{[['title','عنوان عربي',65],['titleEn','عنوان إنجليزي',65],['description','وصف عربي',140],['descriptionEn','وصف إنجليزي',140]].map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{label}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}</div>
        </details>)}
      </div>}
      <div className="mt-4 flex gap-2"><Button onClick={()=>setPreview(!preview)}>معاينة</Button><Button variant="primary" disabled={busy||version===null||!preview} onClick={()=>publish()}>نشر المسودة</Button></div>
      {preview&&<div className="mt-3 rounded-xl bg-paper p-3 text-sm dark:bg-night" aria-label="معاينة المسودة">
        {kind==='entitlements'?<ul>{Object.keys(fields).map(key=><li key={key}>{fields[key]} · {draft[key]}</li>)}</ul>:<><p>{draft.banner.text||draft.banner.textEn}</p><ol className="mt-2 grid gap-2 sm:grid-cols-2">{draft.cards.filter(row=>row.state ? row.state!=='hidden' : !row.hidden).map(row=><li key={row.id} className="rounded-lg border border-line p-2"><b>{row.title||labels[row.id]}</b><p>{row.state==='maintenance' ? row.maintenance||'القسم تحت الصيانة' : row.description}</p></li>)}</ol></>}
      </div>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    <Card title="النسخ المنشورة">
      {!history.length&&<p className="text-sm">مفيش نسخ معروضة.</p>}
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><bdi>{row.publishedAt}</bdi><Button disabled={busy||row.id===version||version===null} onClick={()=>{if(window.confirm('تنشر نسخة جديدة من الإعدادات السابقة؟'))publish(row.id)}}>استرجاع</Button></div>)}
    </Card>
  </div>
}
