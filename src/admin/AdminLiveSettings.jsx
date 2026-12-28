import MobileDraft from './MobileDraft'
import {readSettingsVersionPage} from './settingsVersionPages'
import { versionPublishedAt, versionIdText, versionStamp } from './versionRowText'
import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { entitlementPolicy, entitlementIssues, ENTITLEMENT_BOUNDS, UNWIRED_ENTITLEMENT_KEYS } from '../utils/entitlements'
import { liveConfiguration, liveCardsWithoutDisabled, liveNeedsSource, liveSourceIssues, LIVE_SECTION_IDS, LIVE_STATES, stampLiveReview } from '../utils/liveControl'
import { adminApi } from './api'
import LiveLimitRow from './LiveLimitRow'
import { liveReadText } from './liveReadState'
import ConfirmModal from '../components/ui/ConfirmModal'
import { confirmAction } from './confirmAction'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'
import { adminText, adminDir } from './adminI18n'

const labels={services:'الخدمات',transit:'المواصلات',worship:'العبادات',community:'المجتمع',vault:'الخزنة',schools:'المدارس',bills:'الفواتير',expenses:'المصروفات',abroad:'السفر',emergency:'الطوارئ',goals:'الأهداف',products:'دليل المنتجات',cards:'بطاقات رفيق',inbox:'الإشعارات',profile:'الحساب',suggest:'الدعم الفني',ask:'اسأل رفيق'}
const stateLabels={active:'نشط',maintenance:'صيانة',hidden:'مخفي من الأقسام'}
const fields={proMembers:'أفراد الأسرة في Pro',freeDocuments:'مستندات Free',proDocuments:'مستندات Pro',documentMiB:'حجم المستند بالميجابايت',vaultMiB:'إجمالي مساحة الخزنة بالميجابايت',freeReminders:'الأدوية النشطة في Free',proReminders:'الأدوية النشطة في Pro',reminderGraceDays:'الفترة الانتقالية للأدوية بالأيام',renewalGraceHours:'مهلة التجديد الموثق بالساعات (0 لإيقافها)',proNoticeLeadDays:'التنبيه الأول قبل الانتهاء بالأيام (0 لإيقافه)',proNoticeFinalDays:'التنبيه الأخير قبل الانتهاء بالأيام (0 لإيقافه)',proNoticeAtExpiry:'تنبيه لحظة الانتهاء (1 تشغيل أو 0 إيقاف)',proNoticeFollowUpDays:'التنبيه بعد الانتهاء بالأيام (0 لإيقافه)'}
// A stored policy can be missing a key. A missing limit is not a zero: zero is a limit that stops everyone, and unset
// means no limit was ever set. So a missing limit renders no row at all, in the preview and in the confirmation, and
// the value is never coerced to a number on its way to the screen.
const shownLimit=v=>v===''||v===null||v===undefined||!Number.isFinite(Number(v))?null:String(v)
// Medical scope is cancelled, so the medication transition row is a remnant: it leaves every display surface
// (table, preview, publish confirmation) while its stored value stays untouched in the draft and the publish.
const HIDDEN_LIMIT_KEYS=['reminderGraceDays']
// What each number stops, and what a person meets when they reach it. Written from the code that enforces the limit,
// not from the field name: a bare «12» is a value, and a limit the operator cannot explain is a limit he cannot set.
//   proMembers        api/family.js:144 and :256 answer 409 «الأسرة وصلت للحد الأقصى لعدد الأعضاء»
//   freeDocuments     Vault.jsx:53 refuses a new document at the limit; Vault.jsx:900 keeps the over-limit documents
//   proDocuments      same path, Pro ceiling
//   documentMiB       Vault.jsx:58 refuses a document over the size; vaultRestore.js:19 refuses it on restore
//   vaultMiB          Vault.jsx:58 refuses a save that would pass the total; :275 refuses a backup bigger than it
//   renewalGraceHours server/_renewalGrace.js:31 — one verified grace, and 0 closes it
//   proNoticeFinalDays proNotices.js:14 — the final notice, and 0 leaves only the seven-day one
const LIMIT_EFFECTS={
  proMembers:'أعضاء الأسرة في حساب Pro. عند الحد، إضافة عضو جديد بترجع برسالة «الأسرة وصلت للحد الأقصى لعدد الأعضاء».',
  freeDocuments:'المستندات النشطة في الخزنة للحساب المجاني. عند الحد، إضافة مستند جديد بتترفض؛ والمستندات الزيادة مش بتتمسح، بتختار اللي يفضل نشط.',
  proDocuments:'المستندات النشطة في الخزنة لحساب Pro. عند الحد، إضافة مستند جديد بتترفض؛ والمستندات الزيادة مش بتتمسح.',
  documentMiB:'أقصى حجم للمستند الواحد. المستند الأكبر من كده بيترفض وقت الحفظ، ونسخة احتياطية فيها مستند أكبر بتترفض عند الاسترجاع.',
  vaultMiB:'إجمالي مساحة الخزنة. الحفظ اللي هيعدّي المساحة بيترفض، وملف نسخة احتياطية أكبر من المساحة بيترفض.',
  renewalGraceHours:'مهلة التجديد الموثّق: ساعات بتتضاف مرة واحدة بعد انتهاء Pro لما يتحقق تحويل. صفر بيقفل المهلة خالص.',
  proNoticeFinalDays:'التنبيه الأخير قبل انتهاء Pro، بالأيام. صفر بيشيل التنبيه الأخير ويسيب تنبيه السبعة أيام.'
}
// A section the owner cancelled is not offered here either: the screen and the published document must agree, or the
// dashboard shows a control whose effect never reaches a phone (owner, 21 Dec 2026).
const draftOf=(kind,raw,disabledTabs=[])=>{
  if(kind==='entitlements')return entitlementPolicy(raw)
  const value=liveConfiguration(raw)||{schemaVersion:1,cards:[],banner:{}}
  return liveConfiguration({...value,cards:liveCardsWithoutDisabled([...value.cards,...LIVE_SECTION_IDS.filter(id=>!value.cards.some(row=>row.id===id)).map(id=>({id}))],disabledTabs)})
}

// One remote-control screen, not two pages stacked: the entitlements half renders embedded under the
// live-control half, with one page header and one refresh button for both. Embedded, it draws section
// headings instead of its own header and cards, so no title or refresh control prints twice.
function Panel({ embedded, title, children }) {
  return embedded
    ? <section className="space-y-3"><h3 className="text-sm font-extrabold text-nile dark:text-white">{title}</h3>{children}</section>
    : <Card title={title}>{children}</Card>
}

export default function AdminLiveSettings({ kind, embedded = false, refreshSignal = 0, lang = 'ar', disabledTabs = [] }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [childRefresh, setChildRefresh] = useState(0)
  const draftKey='rfq_admin_draft_'+kind
  const [draft,setDraft]=useState(()=>draftOf(kind,null,disabledTabs))
  const [history,setHistory]=useState([])
  const [version,setVersion]=useState(null)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState(false)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false),epoch=useRef(0),historyLock=useRef(false)
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false)
  const [loading,setLoading]=useState(true),[historyState,setHistoryState]=useState('loading'),[baseline,setBaseline]=useState(()=>draftOf(kind,null,disabledTabs)),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  // A read has three outcomes and the fields need all three: still reading, failed, or read. A boolean loading flag
  // cannot say which, so a failed read left the defaults on screen looking like the live values.
  const [readState,setReadState]=useState('loading')
  const signature=JSON.stringify(draft),dirty=signature!==JSON.stringify(baseline),previewCurrent=preview===signature
  // A limit the server would clamp away must not be published as if it were chosen.
  const limitIssues=kind==='entitlements'?entitlementIssues(draft):[]
  useAdminDraftProtection(dirty,busy)
  // Async and returning a real boolean (25 Dec 2026): the dashboard's dialog replaces window.confirm, whose buttons
  // come from the browser's language. busy/loading still answer no without asking.
  const abandon=async()=>{if(busy||loading)return false;if(!dirty)return true;return await confirmAction({message: at('فيه مسودة إعدادات غير منشورة. تستبدلها بالنسخة من الخادم؟')})}
  const refresh=async()=>{
    const request=++epoch.current
    setLoading(true);setVersion(null);setPreview(false);setHistoryState('loading');setMessage('');setReadState('loading')
    try {
      const result=await getDocFromServer(doc(db,'settings',kind))
      const head=result.data()?.version||''
      let saved
      try{saved=JSON.parse(localStorage.getItem(draftKey))}catch{}
      if(request!==epoch.current)return
      const published=draftOf(kind,result.data(),disabledTabs)
      setBaseline(published);setDraft(saved?.version===head?draftOf(kind,saved.value,disabledTabs):published);setVersion(head);setReadState('ready')
    }catch{if(request===epoch.current){setMessage(at('تعذر تحميل الإعدادات المنشورة. الحفظ مقفول والمسودة لسه موجودة.'));setReadState('failed')}}finally{if(request===epoch.current)setLoading(false)}
    try {
      const page=await readSettingsVersionPage(kind)
      if(request===epoch.current){setHistory(page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    }catch{if(request===epoch.current)setHistoryState('error')}
  }
  const loadHistory=async(append=false)=>{
    if(historyLock.current||busy||loading||review)return
    historyLock.current=true;setHistoryState('loading');const request=epoch.current
    try{const page=await readSettingsVersionPage(kind,append?historyCursor:null);if(request!==epoch.current)return;setHistory(previous=>append?[...new Map([...previous,...page.rows].map(row=>[row.id,row])).values()]:page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    catch{if(request===epoch.current)setHistoryState('error')}finally{historyLock.current=false}
  }
  useEffect(()=>{refresh();return()=>{epoch.current++}},[kind])
  useEffect(()=>{if(refreshSignal>0)refresh()},[refreshSignal])
  useEffect(()=>{
    if(version!==null)try{localStorage.setItem(draftKey,JSON.stringify({version,value:draft}))}catch{}
  },[draftKey,version,draft])
  const propose=restore=>{
    if(lock.current||busy||loading||version===null||(!restore&&!previewCurrent))return
    const previous=restore?history.find(row=>row.id===restore):null
    if(restore&&!previous)return
    // A label that carries a figure, a date or a claim about the world needs a source, unless it is exactly what is
    // already published. The reviewer's name comes from the session, never typed.
    if(!restore&&kind!=='entitlements'){
      const arabicInEnglish=[draft.banner?.textEn,...draft.cards.flatMap(r=>[r.titleEn,r.descriptionEn,r.maintenanceEn])].some(v=>/[\u0600-\u06FF]/.test(String(v||'')))
      if(arabicInEnglish){setMessage(at('مش هينشر: فيه نص عربي مكتوب في خانة إنجليزية. الخانة الإنجليزية للإنجليزي بس، والعربي له خانته.'));return}
      const missing=liveSourceIssues(draft,baseline)
      if(missing.length){setMessage(at('مش هينشر: {count} قسم فيه رقم أو تاريخ أو ادعاء وبدون مصدر ({sections}). حط رابط HTTPS في خانة المصدر.',{count:missing.length,sections:missing.map(id=>at(labels[id])).join(at('، '))}));return}
    }
    setReviewError('');setReview({restore,kind,baseVersion:version,value:structuredClone(restore?previous.value:(kind==='entitlements'?draft:stampLiveReview(draft,{email:auth.currentUser?.email||''}))),publishedAt:previous?.publishedAt})
  }
  const publish=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const approved=review
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:approved.kind,baseVersion:approved.baseVersion,...(approved.restore?{version:approved.restore,expectedRestoreValue:approved.value}:{value:approved.value})})
      if(result.ok){try{localStorage.removeItem(draftKey)}catch{};setReview(null);setPreview(false);await refresh();setMessage(result.version?at('تم نشر نسخة جديدة. معرّف النسخة: {version}.',{version:result.version}):at('تم نشر نسخة جديدة.'))}
      else setReviewError(result.error||at('تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.'))
    }finally{lock.current=false;setBusy(false)}
  }
  const move=(index,delta)=>setDraft(old=>{
    const cards=[...old.cards]
    ;[cards[index],cards[index+delta]]=[cards[index+delta],cards[index]]
    return {...old,cards}
  })
  const edit=(index,patch)=>setDraft(old=>({...old,cards:old.cards.map((row,i)=>i===index?{...row,...patch}:row)}))
  // livePublishStateText() composes its sentence around the kind name and the last-publish date, so it cannot
  // be a dictionary key. The same branches are worded here through at() from the same inputs, and the Arabic
  // sentences are identical to the helper's. When livePublishState.js takes a lang, this block goes away.
  const publishName=at(kind==='entitlements'?'حدود Free و Pro':'التحكم المباشر')
  // The name is never the sentence subject: «Free and Pro limits» as subject gave «limits is published» in English.
  const publishStateText=historyState==='loading'?at('بنجيب نسخ {name} المنشورة…',{name:publishName}):historyState==='error'?at('مش قادرين نقرا نسخ {name}، فمش عارفين إذا كانت اتنشرت قبل كده ولا لأ.',{name:publishName}):history.length>0?at('اللي شغال دلوقتي: {name}.',{name:publishName}):at('مفيش نسخة منشورة من {name} لسه، والتطبيق شغال على الافتراضي المدمج في الكود.',{name:publishName})
  return <div dir={adminDir(lang)} className="space-y-4">
    {!embedded&&<PageHeader title={at(kind==='entitlements'?'الباقات والحدود':'تحكم عن بُعد')} subtitle={kind==='entitlements'?undefined:at('مفاتيح التشغيل والباقات والحدود في شاشة واحدة.')} actions={<Button disabled={busy||loading||!!review} onClick={async()=>{if(await abandon()){try{localStorage.removeItem(draftKey)}catch{};setChildRefresh(n=>n+1);refresh()}}}>{at('تحديث من السيرفر')}</Button>}/>}
    {kind==='liveControl'&&<h2 className="text-base font-extrabold text-nile dark:text-white">{at('مفاتيح التشغيل')}</h2>}
    {embedded&&<h2 className="border-t border-line pt-4 text-base font-extrabold text-nile dark:border-night-line dark:text-white">{at('الباقات والحدود')}</h2>}
    <p role="status" className="text-xs font-bold text-slate-600 dark:text-slate-300">{publishStateText}</p>
    {!loading&&version===null&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{at('الإعدادات المنشورة ما اتقرتش، فمفيش قيمة معروضة تحت: الخانات مقفولة ومفيش خانة بتتعرض على إنها الحالية. اضغط «تحديث من السيرفر».')}</p>}
    <fieldset disabled={busy||loading||version===null||!!review} className="min-w-0 max-w-4xl space-y-4">
    <Panel embedded={embedded} title={at('مسودة على الجهاز')}>
      {kind==='entitlements'?<div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{at('مسودة')}</span><p className="text-xs text-slate-500 dark:text-slate-400">{at('التغييرات هنا مش واصلة للمستخدمين لحد النشر. العمود «الحيّ» هو اللي شغال دلوقتي، ومقفول للقراءة.')}</p></div>
        {/* A changed row already carries its own badge; the count is here because the answer to "did I publish this?"
            has to be readable without scanning seven rows for an amber tint. */}
        {(()=>{const changed=Object.keys(LIMIT_EFFECTS).filter(key=>readState==='ready'&&shownLimit(baseline[key])!==null&&String(shownLimit(baseline[key]))!==String(draft[key])).length
          if(!changed)return null
          return <p data-testid="draft-not-live" role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-bold leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{at('{n} حد متعدّل في المسودة. المستخدمين لسه على القيم الحيّة — التغيير بيوصلهم بالنشر بس.',{n:changed})}</p>})()}
        {/* Measured on 17 Dec 2026 at 390px: this table laid the screen out 605px wide, so half of it sat off-screen.
            The rows scroll inside their own box now, the way DataTable already does it. */}
        <div className="overflow-x-auto">
        {/* The width cap is on the card (19 Dec): it used to sit on the table, so the space the table gave up came back
            as empty card beside it. The draft column is 128px - wide enough for its input and no wider. `w-px` was
            measured at 1px with the input clipped and a scrollbar inside the box, so it is a width, not a shrink. */}
        <table className="w-full min-w-[420px] max-w-4xl table-fixed text-sm">
          <colgroup><col/><col className="w-48 sm:w-64"/><col className="w-32"/></colgroup>
          <thead><tr className="border-b border-line bg-paper text-xs font-bold text-slate-700 dark:border-night-line dark:bg-night dark:text-slate-200"><th scope="col" className="px-2 py-1 text-start">{at('الحد')}</th><th scope="col" className="whitespace-normal break-words px-2 py-1 text-start">{at('الحيّ')}</th><th scope="col" className="whitespace-normal break-words px-2 py-1 text-start">{at('المسودة (مش حيّة)')}</th></tr></thead>
          <tbody>{Object.entries(ENTITLEMENT_BOUNDS).filter(([key])=>!UNWIRED_ENTITLEMENT_KEYS.includes(key)&&!HIDDEN_LIMIT_KEYS.includes(key)).map(([key,[min,max]])=><LiveLimitRow lang={lang} key={key} label={at(fields[key])} hint={LIMIT_EFFECTS[key]} live={shownLimit(baseline[key])} draftValue={draft[key]} min={min} max={max} readState={readState} onChange={value=>setDraft(old=>({...old,[key]:value}))}/>)}</tbody>
        </table>
        </div>
      </div>:<div className="space-y-3">
        {readState!=='ready'&&<p role="status" className="rounded-xl bg-paper p-3 text-sm font-bold dark:bg-night">{at('{state}: البنر والأقسام مش معروضة، لأن الإعدادات المنشورة لسه ما اتقرأتش. مفيش قيمة بتتعرض على إنها الحالية.',{state:at(liveReadText(readState))})}</p>}
        {readState==='ready'&&<><div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">{at('البنر بالعربي')}<input className={inputCls} value={draft.banner.text||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,text:e.target.value}}))}/></label>
          <label className="grid gap-1 text-sm">{at('البنر بالإنجليزي')}<input dir="ltr" className={inputCls} value={draft.banner.textEn||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,textEn:e.target.value}}))}/></label>
          {/* The checkbox that stood here offered «show the banner on the site too», and nothing in src read the flag:
              no site screen renders live.banner, and the only banner on screen is HomeHub.jsx:361, which shows it in
              the app. A switch with no reader reads as control the operator does not have, so it is gone; the banner
              is the app's, and the site stays without one (the site carries no Pro and no prices by decision). The
              published config keeps banner.showOnSite so older published versions still validate. */}
          <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{at('البنر بيظهر في التطبيق بس.')}</p>
          <label className="grid gap-1 text-sm">{at('يفتح قسم')}<select className={inputCls} value={draft.banner.target||''} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,target:e.target.value}}))}><option value="">{at('بدون إجراء')}</option>{draft.cards.map(row=><option key={row.id} value={row.id}>{at(labels[row.id])}</option>)}</select></label>
        </div>
        {(()=>{
          // The banner is the owner's own words and nothing here rewrites them. One thing is worth flagging on the same
          // screen: a count written into that text that disagrees with the sections actually listed below it, because
          // the reader sees «4» over six cards and has no way to tell which is true.
          const words=String(draft.banner.text||'')+' '+String(draft.banner.textEn||'')
          // The Arabic words in this pattern match the owner's banner text itself, not UI copy, so they stay as written.
          const written=[...words.matchAll(/(\d+)\s*(?:باقة|باقات|قسم|أقسام|sections?|cards?|plans?)/gi)].map(m=>Number(m[1]))
          const shown=draft.cards.filter(row=>row.state?row.state!=='hidden':!row.hidden).length
          const wrong=[...new Set(written.filter(n=>Number.isFinite(n)&&n!==shown))]
          if(!wrong.length)return null
          return <p role="status" data-testid="banner-count-mismatch" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{at('البنر مكتوب فيه {wrong}، واللي معروض فعلاً {shown} قسم. النص زي ما هو — إما تعدّله أو تشيل الرقم من البنر.',{wrong:wrong.join(' / '),shown})}</p>
        })()}
        <p className="text-xs font-extrabold text-nile dark:text-mint">{at('أقسام التطبيق بالترتيب')} {version===null?<span className="font-normal">{at('الترتيب ده مش مقروء من السيرفر، فمفيش عدد')}</span>:at('({count} قسم)',{count:draft.cards.length})}</p>
        {draft.cards.map((row,index)=><details key={row.id} className="rounded-xl border border-line p-3 dark:border-night-line">
          <summary className="cursor-pointer font-bold">{index+1}. {at(labels[row.id])} {row.state ? '· '+at(stateLabels[row.state]) : row.hidden?at('· البطاقة مخفية'):''}</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button disabled={!index} onClick={()=>move(index,-1)}>{at('حرّك لفوق')}</Button>
            <Button disabled={index===draft.cards.length-1} onClick={()=>move(index,1)}>{at('حرّك لتحت')}</Button>
            <label className="grid gap-1 text-sm">{at('حالة القسم')}<select className={inputCls} value={row.state||''} onChange={e=>edit(index,{state:e.target.value})}><option value="">{at('السلوك الحالي')}</option>{LIVE_STATES.map(state=><option key={state} value={state}>{at(stateLabels[state])}</option>)}</select></label>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{(row.state==='maintenance'?[['maintenance','رسالة الصيانة بالعربي',180],['maintenanceEn','رسالة الصيانة بالإنجليزي',180]]:[]).map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{at(label)}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}{[['title','عنوان عربي',65],['titleEn','عنوان إنجليزي',65],['description','وصف عربي',140],['descriptionEn','وصف إنجليزي',140]].map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{at(label)}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}<label className="grid gap-1 text-sm sm:col-span-2">{at('المصدر (رابط HTTPS)')}{liveNeedsSource(row)&&!row.source?<span className="text-xs font-bold text-amber-700 dark:text-amber-400">{at('مطلوب: النص ده فيه رقم أو تاريخ أو ادعاء')}</span>:null}<input dir="ltr" maxLength={300} className={inputCls} value={row.source||''} onChange={e=>edit(index,{source:e.target.value})}/></label></div>
        </details>)}
        </>}
      </div>}
      {limitIssues.length>0&&<p role="alert" className="mt-3 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{at('{count} حد خارج المسموح: {issues}. النشر مقفول لحد ما تظبطها.',{count:limitIssues.length,issues:limitIssues.map(({key,min,max,reason})=>at('{field} {value} والمسموح من {min} إلى {max}',{field:at(fields[key]),value:reason==='empty'?at('فاضي'):'('+draft[key]+')',min,max})).join(at('، '))})}</p>}
      <div className="mt-4 flex gap-2"><Button onClick={()=>setPreview(previewCurrent?false:signature)}>{at('معاينة')}</Button><Button variant="primary" disabled={busy||version===null||!previewCurrent||limitIssues.length>0} onClick={()=>propose()}>{at('نشر المسودة')}</Button></div>
      {version!==null&&!previewCurrent&&!limitIssues.length&&<p role="status" data-testid="publish-locked" className="mt-2 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-extrabold text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><span aria-hidden="true">🔒</span>{at('النشر مقفول: اعمل معاينة للمسودة الأول.')}</p>}
      {version===null&&<p role="status" className="mt-2 text-xs text-slate-600 dark:text-slate-300">{at('بتحديث نسخة السيرفر… النشر هيتفتح بعد ما النسخة توصل.')}</p>}
      {kind==='entitlements'&&version!==null&&<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{at('الحدود اللي فوق مسودة على الجهاز. اللي شغال للمستخدمين دلوقتي هو المنشور على الخادم، وده بيتغيّر لما تنشر بس.')}</p>}
      {previewCurrent&&<div className="mt-3 rounded-xl bg-paper p-3 text-sm dark:bg-night" aria-label={at('معاينة المسودة')}>
        {kind==='liveControl' && readState==='ready' && <MobileDraft lang={lang} banner={draft.banner} cards={draft.cards} labelFor={(id,locale)=>adminText(locale, labels[id])}/>}
        {kind==='entitlements'?(Object.keys(fields).some(key=>!HIDDEN_LIMIT_KEYS.includes(key)&&shownLimit(draft[key])!==null)?<ul>{Object.keys(fields).filter(key=>!HIDDEN_LIMIT_KEYS.includes(key)&&shownLimit(draft[key])!==null).map(key=><li key={key}>{at(fields[key])} · {shownLimit(draft[key])}</li>)}</ul>:<p>{at('الإصدار ده مش مسجل فيه أي حد من حدود الاشتراك.')}</p>):<><p>{lang==='en'?(draft.banner.textEn||draft.banner.text):(draft.banner.text||draft.banner.textEn)}</p><ol className="mt-2 grid gap-2 sm:grid-cols-2">{draft.cards.filter(row=>row.state ? row.state!=='hidden' : !row.hidden).map(row=><li key={row.id} className="rounded-lg border border-line p-2"><b>{(lang==='en'?(row.titleEn||row.title):row.title)||at(labels[row.id])}</b><p>{row.state==='maintenance' ? (lang==='en'?(row.maintenanceEn||row.maintenance):row.maintenance)||at('القسم تحت الصيانة') : (lang==='en'?(row.descriptionEn||row.description):row.description)}</p></li>)}</ol></>}
      </div>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Panel>
    <Panel embedded={embedded} title={at('سجل النسخ المنشورة')}>{historyState==='ready'&&!history.length&&<p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{at('مفيش إصدارات منشورة لسه · التطبيق شغال بالحدود الافتراضية. أول حفظ أو نشر هيظهر هنا.')}</p>}{(historyState==='ready'||history.length>0)&&<p className="text-xs" title={at('15 في الدفعة. ترتيب تاريخ النشر والهوية، والسجلات بدون تاريخ نشر مش ضمن القراءة. الدفعات مش لقطة ثابتة، وتحميل السجل مش بيستبدل المسودة.')}>{at('محمّل {count} إصدار.',{count:history.length})}</p>}<div className="my-2 flex flex-wrap gap-2"><Button disabled={historyState==='loading'} onClick={()=>loadHistory(false)}>{at('تحديث سجل الإعدادات')}</Button>{historyMore&&<Button disabled={historyState==='loading'} onClick={()=>loadHistory(true)}>{at('تحميل 15 إصدار إضافي')}</Button>}</div>
      {historyState==='loading'&&<p role="status">{at('لسه ما اتقرأش: سجل الإصدارات.')}</p>}{historyState==='error'&&<p role="alert">{at('سجل الإصدارات ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.')}</p>}
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span className="min-w-0"><bdi className="block">{versionPublishedAt(row.publishedAt, lang)}</bdi><span className="block text-xs text-slate-600 dark:text-slate-300">{at('معرّف النسخة')} <bdi className="break-all">{at(versionIdText(row.id))}</bdi></span></span><Button disabled={busy||historyState!=='ready'||row.id===version||version===null} onClick={()=>propose(row.id)}>{at('استرجاع')}</Button></div>)}
    </Panel>
    </fieldset>
    {loading&&<p role="status">{at('جاري تحميل الإعدادات من الخادم…')}</p>}
    <ConfirmModal open={!!review} title={at(review?.restore?'استرجاع إصدار إعدادات':'مراجعة نشر الإعدادات')} confirmText={at('تأكيد نشر الإصدار')} confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy)setReview(null)}} onConfirm={publish} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><span className="block">{at(review?.kind==='entitlements'?'حدود Free و Pro':'التحكم المباشر')}</span>{review?.restore&&<span className="block">{at('استرجاع إصدار منشور بتاريخ')} <bdi>{versionPublishedAt(history.find(row=>row.id===review.restore)?.publishedAt||review.publishedAt, lang)}</bdi> · {at('معرّف النسخة')} <bdi className="break-all">{at(versionIdText(review.restore))}</bdi>{at('. هيستبدل المسودة المفتوحة بإصدار جديد، والسجل يفضل محفوظ.')}</span>}{review?.kind==='entitlements'?<span className="block">{Object.entries(fields).filter(([key])=>!HIDDEN_LIMIT_KEYS.includes(key)&&shownLimit(review?.value?.[key])!==null).map(([key,label])=><span className="block" key={key}>{at(label)}: {shownLimit(review?.value?.[key])}</span>)}</span>:<><span className="block">{at('البنر:')} {review?.value?.banner?.text||at('بدون نص عربي')}<span className="block" dir="ltr">{review?.value?.banner?.textEn||'No English banner'}</span></span><span className="block">{at('البنر بيظهر في التطبيق بس.')} · {at('الهدف:')} {review?.value?.banner?.target?(lang==='en'?(at(labels[review.value.banner.target])||review.value.banner.target):review.value.banner.target):at('بدون إجراء')}</span>{review?.value?.cards?.map((row,i)=><span className="block border-t pt-1" key={row.id}>{i+1}. {row.title||at(labels[row.id])} · {at(stateLabels[row.state])||(row.hidden?at('البطاقة مخفية'):at('السلوك الحالي'))}{row.state==='maintenance'?' · '+(row.maintenance||at('القسم تحت الصيانة')):row.description?' · '+row.description:''}<span className="block" dir="ltr">{[row.titleEn,row.descriptionEn,row.maintenanceEn].filter(Boolean).join(' · ')}</span></span>)}</>}{review?.value?.reviewedAt&&<span className="block">{at('المراجعة:')} <bdi dir="ltr">{review.value.reviewedBy}</bdi> · <bdi>{versionStamp(review.value.reviewedAt, at('وقت المراجعة مش مسجّل'))}</bdi></span>}<span className="block">{at('النشر يغيّر إعدادات التطبيق. تغيير متزامن في الإصدار يوقف الحفظ. الإلغاء يحتفظ بالمسودة.')}</span></span>}/>
  {kind==='liveControl'&&<AdminLiveSettings kind="entitlements" embedded refreshSignal={childRefresh} lang={lang}/>}
  </div>
}

