import {readSettingsVersionPage} from './settingsVersionPages'
import { versionPublishedAt, versionIdText, versionStamp } from './versionRowText'
import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { entitlementPolicy, entitlementIssues, ENTITLEMENT_BOUNDS } from '../utils/entitlements'
import { liveConfiguration, liveNeedsSource, liveSourceIssues, LIVE_SECTION_IDS, LIVE_STATES, stampLiveReview } from '../utils/liveControl'
import { adminApi } from './api'
import LiveLimitRow from './LiveLimitRow'
import { liveReadText } from './liveReadState'
import { livePublishStateText } from './livePublishState'
import ConfirmModal from '../components/ui/ConfirmModal'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'

const labels={services:'الخدمات',transit:'المواصلات',worship:'العبادات',community:'المجتمع',vault:'الخزنة',schools:'المدارس',bills:'الفواتير',expenses:'المصروفات',abroad:'السفر',emergency:'الطوارئ',goals:'الأهداف',products:'دليل المنتجات والبدائل',cards:'بطاقات رفيق',inbox:'الإشعارات',profile:'الحساب',suggest:'الدعم الفني',ask:'اسأل رفيق'}
const stateLabels={active:'نشط',maintenance:'صيانة',hidden:'مخفي من الأقسام'}
const fields={freeChildren:'الأطفال في Free',proMembers:'أفراد الأسرة في Pro',freeDocuments:'مستندات Free',proDocuments:'مستندات Pro',documentMiB:'حجم المستند بالميجابايت',vaultMiB:'إجمالي مساحة الخزنة بالميجابايت',freeReminders:'الأدوية النشطة في Free',proReminders:'الأدوية النشطة في Pro',reminderGraceDays:'الفترة الانتقالية للأدوية بالأيام',renewalGraceHours:'مهلة التجديد الموثق بالساعات (0 لإيقافها)',proNoticeLeadDays:'التنبيه الأول قبل الانتهاء بالأيام (0 لإيقافه)',proNoticeFinalDays:'التنبيه الأخير قبل الانتهاء بالأيام (0 لإيقافه)',proNoticeAtExpiry:'تنبيه لحظة الانتهاء (1 تشغيل أو 0 إيقاف)',proNoticeFollowUpDays:'التنبيه بعد الانتهاء بالأيام (0 لإيقافه)'}
// A stored policy can be missing a key. A missing limit is not a zero: zero is a limit that stops everyone, and unset
// means no limit was ever set. So a missing limit renders no row at all, in the preview and in the confirmation, and
// the value is never coerced to a number on its way to the screen.
const shownLimit=v=>v===''||v===null||v===undefined||!Number.isFinite(Number(v))?null:String(v)
const draftOf=(kind,raw)=>{
  if(kind==='entitlements')return entitlementPolicy(raw)
  const value=liveConfiguration(raw)||{schemaVersion:1,cards:[],banner:{}}
  return liveConfiguration({...value,cards:[...value.cards,...LIVE_SECTION_IDS.filter(id=>!value.cards.some(row=>row.id===id)).map(id=>({id}))]})
}

// One remote-control screen, not two pages stacked: the entitlements half renders embedded under the
// live-control half, with one page header and one refresh button for both. Embedded, it draws section
// headings instead of its own header and cards, so no title or refresh control prints twice.
function Panel({ embedded, title, children }) {
  return embedded
    ? <section className="space-y-3"><h3 className="text-sm font-extrabold text-nile dark:text-white">{title}</h3>{children}</section>
    : <Card title={title}>{children}</Card>
}

export default function AdminLiveSettings({ kind, embedded = false, refreshSignal = 0 }) {
  const [childRefresh, setChildRefresh] = useState(0)
  const draftKey='rfq_admin_draft_'+kind
  const [draft,setDraft]=useState(()=>draftOf(kind,null))
  const [history,setHistory]=useState([])
  const [version,setVersion]=useState(null)
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState(false)
  const [busy,setBusy]=useState(false)
  const lock=useRef(false),epoch=useRef(0),historyLock=useRef(false)
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false)
  const [loading,setLoading]=useState(true),[historyState,setHistoryState]=useState('loading'),[baseline,setBaseline]=useState(()=>draftOf(kind,null)),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  // A read has three outcomes and the fields need all three: still reading, failed, or read. A boolean loading flag
  // cannot say which, so a failed read left the defaults on screen looking like the live values.
  const [readState,setReadState]=useState('loading')
  const signature=JSON.stringify(draft),dirty=signature!==JSON.stringify(baseline),previewCurrent=preview===signature
  // A limit the server would clamp away must not be published as if it were chosen.
  const limitIssues=kind==='entitlements'?entitlementIssues(draft):[]
  useAdminDraftProtection(dirty,busy)
  const abandon=()=>!busy&&!loading&&(!dirty||window.confirm('فيه مسودة إعدادات غير منشورة. تستبدلها بالنسخة من الخادم؟'))
  const refresh=async()=>{
    const request=++epoch.current
    setLoading(true);setVersion(null);setPreview(false);setHistoryState('loading');setMessage('');setReadState('loading')
    try {
      const result=await getDocFromServer(doc(db,'settings',kind))
      const head=result.data()?.version||''
      let saved
      try{saved=JSON.parse(localStorage.getItem(draftKey))}catch{}
      if(request!==epoch.current)return
      const published=draftOf(kind,result.data())
      setBaseline(published);setDraft(saved?.version===head?draftOf(kind,saved.value):published);setVersion(head);setReadState('ready')
    }catch{if(request===epoch.current){setMessage('تعذر تحميل الإعدادات المنشورة. الحفظ مقفول والمسودة لسه موجودة.');setReadState('failed')}}finally{if(request===epoch.current)setLoading(false)}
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
      const missing=liveSourceIssues(draft,baseline)
      if(missing.length){setMessage(`مش هينشر: ${missing.length} قسم فيه رقم أو تاريخ أو ادعاء وبدون مصدر (${missing.map(id=>labels[id]).join('، ')}). حط رابط HTTPS في خانة المصدر.`);return}
    }
    setReviewError('');setReview({restore,kind,baseVersion:version,value:structuredClone(restore?previous.value:(kind==='entitlements'?draft:stampLiveReview(draft,{email:auth.currentUser?.email||''}))),publishedAt:previous?.publishedAt})
  }
  const publish=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const approved=review
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:approved.kind,baseVersion:approved.baseVersion,...(approved.restore?{version:approved.restore,expectedRestoreValue:approved.value}:{value:approved.value})})
      if(result.ok){try{localStorage.removeItem(draftKey)}catch{};setReview(null);setPreview(false);await refresh();setMessage(result.version?`تم نشر نسخة جديدة. معرّف النسخة: ${result.version}.`:'تم نشر نسخة جديدة.')}
      else setReviewError(result.error||'تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.')
    }finally{lock.current=false;setBusy(false)}
  }
  const move=(index,delta)=>setDraft(old=>{
    const cards=[...old.cards]
    ;[cards[index],cards[index+delta]]=[cards[index+delta],cards[index]]
    return {...old,cards}
  })
  const edit=(index,patch)=>setDraft(old=>({...old,cards:old.cards.map((row,i)=>i===index?{...row,...patch}:row)}))
  return <div className="space-y-4">
    {!embedded&&<PageHeader title={kind==='entitlements'?'الباقات والحدود':'تحكم عن بُعد'} subtitle={kind==='entitlements'?undefined:'مفاتيح التشغيل والباقات والحدود في شاشة واحدة.'} actions={<Button disabled={busy||loading||!!review} onClick={()=>{if(abandon()){try{localStorage.removeItem(draftKey)}catch{};setChildRefresh(n=>n+1);refresh()}}}>تحديث من السيرفر</Button>}/>}
    {kind==='liveControl'&&<h2 className="text-base font-extrabold text-nile dark:text-white">مفاتيح التشغيل</h2>}
    {embedded&&<h2 className="border-t border-line pt-4 text-base font-extrabold text-nile dark:border-night-line dark:text-white">الباقات والحدود</h2>}
    <p role="status" className="text-xs font-bold text-slate-600 dark:text-slate-300">{livePublishStateText({ kind, historyState, count: history.length, lastPublishedAt: history[0]?versionPublishedAt(history[0].publishedAt):'' })}</p>
    {!loading&&version===null&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">الإعدادات المنشورة ما اتقرتش، فمفيش قيمة معروضة تحت: الخانات مقفولة ومفيش خانة بتتعرض على إنها الحالية. اضغط «تحديث من السيرفر».</p>}
    <fieldset disabled={busy||loading||version===null||!!review} className="min-w-0 space-y-4">
    <Panel embedded={embedded} title="مسودة على الجهاز">
      {kind==='entitlements'?<div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">مسودة</span><p className="text-xs text-slate-500 dark:text-slate-400">التغييرات هنا مش واصلة للمستخدمين لحد النشر. العمود «الحيّ» هو اللي شغال دلوقتي، ومقفول للقراءة.</p></div>
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-slate-500 dark:text-slate-400"><th className="p-1 text-start">الحد</th><th className="p-1 text-start">الحيّ (شغال للمستخدمين)</th><th className="p-1 text-start">المسودة</th></tr></thead>
          <tbody>{Object.entries(ENTITLEMENT_BOUNDS).map(([key,[min,max]])=><LiveLimitRow key={key} label={fields[key]} live={shownLimit(baseline[key])} draftValue={draft[key]} min={min} max={max} readState={readState} onChange={value=>setDraft(old=>({...old,[key]:value}))}/>)}</tbody>
        </table>
        <p className="text-xs text-slate-500 dark:text-slate-400">{`آخر نشر: ${history[0]?versionPublishedAt(history[0].publishedAt):'مفيش نسخة منشورة مقروءة لسه'}`}</p>
      </div>:<div className="space-y-3">
        {readState!=='ready'&&<p role="status" className="rounded-xl bg-paper p-3 text-sm font-bold dark:bg-night">{liveReadText(readState)}: البنر والأقسام مش معروضة، لأن الإعدادات المنشورة لسه ما اتقرأتش. مفيش قيمة بتتعرض على إنها الحالية.</p>}
        {readState==='ready'&&<><div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">البنر بالعربي<input className={inputCls} value={draft.banner.text||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,text:e.target.value}}))}/></label>
          <label className="grid gap-1 text-sm">البنر بالإنجليزي<input className={inputCls} value={draft.banner.textEn||''} maxLength={180} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,textEn:e.target.value}}))}/></label>
          <label className="flex items-center gap-2 text-sm accent-brand"><input type="checkbox" checked={!!draft.banner.showOnSite} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,showOnSite:e.target.checked}}))}/> اعرض البنر في الموقع كمان</label>
          <label className="grid gap-1 text-sm">يفتح قسم<select className={inputCls} value={draft.banner.target||''} onChange={e=>setDraft(old=>({...old,banner:{...old.banner,target:e.target.value}}))}><option value="">بدون إجراء</option>{draft.cards.map(row=><option key={row.id} value={row.id}>{labels[row.id]}</option>)}</select></label>
        </div>
        {(()=>{
          // The banner is the owner's own words and nothing here rewrites them. One thing is worth flagging on the same
          // screen: a count written into that text that disagrees with the sections actually listed below it, because
          // the reader sees «4» over six cards and has no way to tell which is true.
          const words=String(draft.banner.text||'')+' '+String(draft.banner.textEn||'')
          const written=[...words.matchAll(/(\d+)\s*(?:باقة|باقات|قسم|أقسام|sections?|cards?|plans?)/gi)].map(m=>Number(m[1]))
          const shown=draft.cards.filter(row=>row.state?row.state!=='hidden':!row.hidden).length
          const wrong=[...new Set(written.filter(n=>Number.isFinite(n)&&n!==shown))]
          if(!wrong.length)return null
          return <p role="status" data-testid="banner-count-mismatch" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">البنر مكتوب فيه {wrong.join(' / ')}، واللي معروض فعلاً {shown} قسم. النص زي ما هو — إما تعدّله أو تشيل الرقم من البنر.</p>
        })()}
        <p className="text-xs font-extrabold text-nile dark:text-mint">أقسام التطبيق بالترتيب {version===null?<span className="font-normal">الترتيب ده مش مقروء من السيرفر، فمفيش عدد</span>:`(${draft.cards.length} قسم)`}</p>
        {draft.cards.map((row,index)=><details key={row.id} className="rounded-xl border border-line p-3 dark:border-night-line">
          <summary className="cursor-pointer font-bold">{index+1}. {labels[row.id]} {row.state ? '· '+stateLabels[row.state] : row.hidden?'· البطاقة مخفية':''}</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button disabled={!index} onClick={()=>move(index,-1)}>حرّك لفوق</Button>
            <Button disabled={index===draft.cards.length-1} onClick={()=>move(index,1)}>حرّك لتحت</Button>
            <label className="grid gap-1 text-sm">حالة القسم<select className={inputCls} value={row.state||''} onChange={e=>edit(index,{state:e.target.value})}><option value="">السلوك الحالي</option>{LIVE_STATES.map(state=><option key={state} value={state}>{stateLabels[state]}</option>)}</select></label>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{(row.state==='maintenance'?[['maintenance','رسالة الصيانة بالعربي',180],['maintenanceEn','رسالة الصيانة بالإنجليزي',180]]:[]).map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{label}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}{[['title','عنوان عربي',65],['titleEn','عنوان إنجليزي',65],['description','وصف عربي',140],['descriptionEn','وصف إنجليزي',140]].map(([key,label,len])=><label key={key} className="grid gap-1 text-sm">{label}<input maxLength={len} className={inputCls} value={row[key]||''} onChange={e=>edit(index,{[key]:e.target.value})}/></label>)}<label className="grid gap-1 text-sm sm:col-span-2">المصدر (رابط HTTPS){liveNeedsSource(row)&&!row.source?<span className="text-xs font-bold text-amber-700 dark:text-amber-400">مطلوب: النص ده فيه رقم أو تاريخ أو ادعاء</span>:null}<input dir="ltr" maxLength={300} className={inputCls} value={row.source||''} onChange={e=>edit(index,{source:e.target.value})}/></label></div>
        </details>)}
        </>}
      </div>}
      {limitIssues.length>0&&<p role="alert" className="mt-3 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{limitIssues.length} حد خارج المسموح: {limitIssues.map(({key,min,max,reason})=>`${fields[key]} ${reason==='empty'?'فاضي':'('+draft[key]+')'} والمسموح من ${min} إلى ${max}`).join('، ')}. النشر مقفول لحد ما تظبطها.</p>}
      <div className="mt-4 flex gap-2"><Button onClick={()=>setPreview(previewCurrent?false:signature)}>معاينة</Button><Button variant="primary" disabled={busy||version===null||!previewCurrent||limitIssues.length>0} onClick={()=>propose()}>نشر المسودة</Button></div>
      {version===null&&<p role="status" className="mt-2 text-xs text-slate-600 dark:text-slate-300">بتحديث نسخة السيرفر… النشر هيتفتح بعد ما النسخة توصل.</p>}
      {kind==='entitlements'&&version!==null&&<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">الحدود اللي فوق مسودة على الجهاز. اللي شغال للمستخدمين دلوقتي هو المنشور على الخادم، وده بيتغيّر لما تنشر بس.</p>}
      {previewCurrent&&<div className="mt-3 rounded-xl bg-paper p-3 text-sm dark:bg-night" aria-label="معاينة المسودة">
        {kind==='entitlements'?(Object.keys(fields).some(key=>shownLimit(draft[key])!==null)?<ul>{Object.keys(fields).filter(key=>shownLimit(draft[key])!==null).map(key=><li key={key}>{fields[key]} · {shownLimit(draft[key])}</li>)}</ul>:<p>الإصدار ده مش مسجل فيه أي حد من حدود الاشتراك.</p>):<><p>{draft.banner.text||draft.banner.textEn}</p><ol className="mt-2 grid gap-2 sm:grid-cols-2">{draft.cards.filter(row=>row.state ? row.state!=='hidden' : !row.hidden).map(row=><li key={row.id} className="rounded-lg border border-line p-2"><b>{row.title||labels[row.id]}</b><p>{row.state==='maintenance' ? row.maintenance||'القسم تحت الصيانة' : row.description}</p></li>)}</ol></>}
      </div>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Panel>
    <Panel embedded={embedded} title="سجل النسخ المنشورة">{historyState==='ready'&&!history.length&&<p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">مفيش إصدارات منشورة لسه · التطبيق شغال بالحدود الافتراضية. أول حفظ أو نشر هيظهر هنا.</p>}{(historyState==='ready'||history.length>0)&&<p className="text-xs" title="15 في الدفعة. ترتيب تاريخ النشر والهوية، والسجلات بدون تاريخ نشر مش ضمن القراءة. الدفعات مش لقطة ثابتة، وتحميل السجل مش بيستبدل المسودة.">محمّل {history.length} إصدار.</p>}<div className="my-2 flex flex-wrap gap-2"><Button disabled={historyState==='loading'} onClick={()=>loadHistory(false)}>تحديث سجل الإعدادات</Button>{historyMore&&<Button disabled={historyState==='loading'} onClick={()=>loadHistory(true)}>تحميل 15 إصدار إضافي</Button>}</div>
      {historyState==='loading'&&<p role="status">لسه ما اتقرأش: سجل الإصدارات.</p>}{historyState==='error'&&<p role="alert">سجل الإصدارات ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.</p>}
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span className="min-w-0"><bdi className="block">{versionPublishedAt(row.publishedAt)}</bdi><span className="block text-xs text-slate-600 dark:text-slate-300">معرّف النسخة <bdi className="break-all">{versionIdText(row.id)}</bdi></span></span><Button disabled={busy||historyState!=='ready'||row.id===version||version===null} onClick={()=>propose(row.id)}>استرجاع</Button></div>)}
    </Panel>
    </fieldset>
    {loading&&<p role="status">جاري تحميل الإعدادات من الخادم…</p>}
    <ConfirmModal open={!!review} title={review?.restore?'استرجاع إصدار إعدادات':'مراجعة نشر الإعدادات'} confirmText="تأكيد نشر الإصدار" confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy)setReview(null)}} onConfirm={publish} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><span className="block">{review?.kind==='entitlements'?'حدود Free و Pro':'التحكم المباشر'}</span>{review?.restore&&<span className="block">استرجاع إصدار منشور بتاريخ <bdi>{versionPublishedAt(history.find(row=>row.id===review.restore)?.publishedAt||review.publishedAt)}</bdi> · معرّف النسخة <bdi className="break-all">{versionIdText(review.restore)}</bdi>. هيستبدل المسودة المفتوحة بإصدار جديد، والسجل يفضل محفوظ.</span>}{review?.kind==='entitlements'?<span className="block">{Object.entries(fields).filter(([key])=>shownLimit(review?.value?.[key])!==null).map(([key,label])=><span className="block" key={key}>{label}: {shownLimit(review?.value?.[key])}</span>)}</span>:<><span className="block">البنر: {review?.value?.banner?.text||'بدون نص عربي'}<span className="block" dir="ltr">{review?.value?.banner?.textEn||'No English banner'}</span></span><span className="block">الظهور في الموقع: {review?.value?.banner?.showOnSite?'نعم':'لا'} · الهدف: {review?.value?.banner?.target||'بدون إجراء'}</span>{review?.value?.cards?.map((row,i)=><span className="block border-t pt-1" key={row.id}>{i+1}. {row.title||labels[row.id]} · {stateLabels[row.state]||(row.hidden?'البطاقة مخفية':'السلوك الحالي')}{row.state==='maintenance'?' · '+(row.maintenance||'القسم تحت الصيانة'):row.description?' · '+row.description:''}<span className="block" dir="ltr">{[row.titleEn,row.descriptionEn,row.maintenanceEn].filter(Boolean).join(' · ')}</span></span>)}</>}{review?.value?.reviewedAt&&<span className="block">المراجعة: <bdi dir="ltr">{review.value.reviewedBy}</bdi> · <bdi>{versionStamp(review.value.reviewedAt, 'وقت المراجعة مش مسجّل')}</bdi></span>}<span className="block">النشر يغيّر إعدادات التطبيق. تغيير متزامن في الإصدار يوقف الحفظ. الإلغاء يحتفظ بالمسودة.</span></span>}/>
  {kind==='liveControl'&&<AdminLiveSettings kind="entitlements" embedded refreshSignal={childRefresh}/>}
  </div>
}

