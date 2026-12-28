import MobileDraft from './MobileDraft'
import { arDateTime as arDate } from '../utils/dateFormat'
import {resolveStudioSnapshot} from './studioSnapshot'
import {readSettingsVersionPage} from './settingsVersionPages'
import { useEffect, useRef, useState } from 'react'
import { doc, getDocFromServer } from 'firebase/firestore'
import { db } from '../firebase'
import { versionName, versionWhen } from '../utils/versionHistory'
import { CARD_KINDS, CARD_PALETTES, cardsStudio, STARTER_CARDS } from '../utils/cardsStudio'
import { failureText } from '../utils/failureText'
import { CardPreview } from '../components/CardsGallery'
import { adminApi } from './api'
import { normalizeDailyCards } from '../utils/dailyCards'
import ConfirmModal from '../components/ui/ConfirmModal'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { Button, Card, PageHeader, inputCls } from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import { adminDir, adminText } from './adminI18n'

const empty = {id:'',title:'',body:'',source:'',kind:'information',palette:'nile',published:false}


// معاينة كارت الصلاة بنفس أرقام التصميم الحالي في التطبيق: ارتفاع 150، أركان 24،
// اسم 28، مؤقت رقمي 32 بأرقام غربية، كبسولة دهبية بنص غامق، شريط 4 دهبي،
// سطر حي مناسبة دهبي ووصف أبيض، ومن غير «الصلاة القادمة».
function PrayerCardPreview({lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  return <div dir={adminDir(lang)} className="relative h-[150px] max-w-[390px] overflow-hidden rounded-[24px] text-white" style={{background:'linear-gradient(180deg,rgba(18,63,70,.20),rgba(18,63,70,.55)),#123F46'}}>
    <span className="absolute end-3 top-2 z-10 rounded-full bg-black/45 px-2 py-0.5 text-xs font-bold">{at('مثال')}</span>
    <div className="flex h-full flex-col px-5 pb-4 pt-5">
      <div className="flex h-[52px] min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[28px] font-extrabold leading-none">{at('المغرب')}</span>
        <span dir="ltr" className="shrink-0 whitespace-nowrap text-[32px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">01:23:45</span>
        <span className="flex h-8 shrink-0 items-center rounded-2xl bg-[#F4B942] px-3 text-[15px] font-bold text-nile"><span dir="ltr" className="tabular-nums">5:12</span></span>
      </div>
      <div className="mt-[14px] h-1 overflow-hidden rounded-full bg-white/25"><div className="h-full w-2/3 rounded-full bg-[#F4B942]"/></div>
      <p className="mt-3 flex h-8 items-center text-sm"><span className="font-bold text-[#F4B942]">{at('صيام غدًا الاثنين')}</span><span className="text-white">{at(' · سُنة مستحبة')}</span></p>
    </div>
  </div>
}

export default function AdminCardsStudio({lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [draft,setDraft]=useState(empty)
  const [templates,setTemplates]=useState([])
  const [daily,setDaily]=useState(()=>normalizeDailyCards(null,[]))
  const [version,setVersion]=useState(null)
  const [history,setHistory]=useState([])
  const [editing,setEditing]=useState('')
  const [preview,setPreview]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [loading,setLoading]=useState(true),[review,setReview]=useState(null),[reviewError,setReviewError]=useState(''),[dailyBase,setDailyBase]=useState(()=>normalizeDailyCards(null,[]))
  const lock=useRef(false),historyLock=useRef(false),historyEpoch=useRef(0)
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false),[historyState,setHistoryState]=useState('idle')
  const cardDirty=JSON.stringify(draft)!==JSON.stringify(templates.find(row=>row.id===editing)||empty)
  const dirty=cardDirty||JSON.stringify(daily)!==JSON.stringify(dailyBase)
  useAdminDraftProtection(dirty,busy)
  const abandon=(all=false)=>!busy&&!loading&&(!(all?dirty:cardDirty)||window.confirm(at('فيه مسودة غير محفوظة. تسيب التغييرات دي؟')))
  const choose=row=>{if(abandon()){setDraft(row||empty);setEditing(row?.id||'');setPreview(null)}}
  const refresh=async()=>{
    historyEpoch.current++
    setLoading(true)
    setVersion(null)
    try{
      const [head,versions]=await Promise.all([
        getDocFromServer(doc(db,'settings','cardTemplates')),
        readSettingsVersionPage('cardTemplates')
      ])
      const id=head.data()?.version||''
      const saved=versions.rows
      // A stored snapshot the validator refuses must not take the studio down with it: the head row still names a
      // version, and with the version kept the save path stays open instead of locking for the rest of the session.
      let config=null
      try{config=await resolveStudioSnapshot(head.exists()?head.data():null,saved,async version=>(await getDocFromServer(doc(db,'settings','cardTemplates','versions',version))).data()?.value,cardsStudio)}
      catch{config=cardsStudio(head.exists()?head.data():null)||null}
      setTemplates(head.exists()?(config?.templates||[]):STARTER_CARDS)
      const nextDaily=config?.daily||normalizeDailyCards(null,[])
      setDaily(nextDaily);setDailyBase(nextDaily)
      setHistory(saved);setHistoryCursor(versions.cursor);setHistoryMore(versions.more);setHistoryState('ready');setVersion(id)
    }catch{setMessage(at('إعدادات البطاقات وسجلها ما اتحمّلوش. الحفظ مقفول، ومسودتك لسه موجودة.'))}finally{setLoading(false)}
  }
  const loadHistory=async(append=false)=>{
    if(historyLock.current||busy||loading||review)return
    historyLock.current=true;const epoch=historyEpoch.current;setHistoryState('loading')
    try{const page=await readSettingsVersionPage('cardTemplates',append?historyCursor:null);if(epoch!==historyEpoch.current)return;setHistory(previous=>append?[...new Map([...previous,...page.rows].map(row=>[row.id,row])).values()]:page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    catch{if(epoch===historyEpoch.current)setHistoryState('error')}finally{historyLock.current=false}
  }
  useEffect(()=>{refresh()},[])
  const change=event=>{
    const {name,value,checked,type}=event.target
    setDraft(current=>({...current,[name]:type==='checkbox'?checked:value}))
    setPreview(null)
  }
  const propose=(restore,onlyDaily=false)=>{
    if(lock.current||busy||loading||version===null)return
    const rows=onlyDaily?templates:[...templates.filter(row=>row.id!==editing),{...draft,updatedAt:new Date().toISOString()}]
    const policy=!onlyDaily&&daily.pin===draft.id&&!draft.published?{...daily,pin:''}:daily
    const value=cardsStudio({schemaVersion:1,templates:rows,daily:policy})
    if(!restore&&!value){setMessage(at('راجع الحقول ومعرّف البطاقة وعدد البطاقات.'));return}
    const old=restore?history.find(row=>row.id===restore):null
    if(restore&&!old){setMessage(at('الإصدار مش موجود في السجل المحمّل.'));return}
    setReviewError('');setReview({restore,restoreValue:old?.value,onlyDaily,value,baseVersion:version,title:restore?at('استرجاع إصدار الاستوديو'):onlyDaily?at('حفظ إعدادات بطاقة اليوم'):at('حفظ بطاقة: {title}',{title:draft.title}),id:restore||draft.id,published:!!draft.published})
  }
  const save=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const approved=review
    try{
      const result=await adminApi('/api/account',{action:'publish_settings',kind:'cardTemplates',baseVersion:approved.baseVersion,...(approved.restore?{version:approved.restore,expectedRestoreValue:approved.restoreValue}:{value:approved.value})})
      if(result.ok){
        if(!approved.onlyDaily){setDraft(empty);setEditing('');setPreview(null)}
        setReview(null);await refresh();setMessage(result.version?at('تم حفظ نسخة جديدة. {version}.',{version:versionName({ id: result.version },lang)}):at('تم حفظ نسخة جديدة.'))
      }else setReviewError(result.error||at('تعذر الحفظ. ألغِ المراجعة وحدّث المصدر قبل المحاولة.'))
    }catch(err){setReviewError(failureText(err, lang, at('تعذر الحفظ. راجع الاتصال وحاول تاني.')))}
    finally{lock.current=false;setBusy(false)}
  }
  const inspect=()=>{
    const value=cardsStudio({schemaVersion:1,templates:[draft]})
    setPreview(value?.templates[0]||null)
    setMessage(value?'':at('راجع معرّف البطاقة والعنوان والنص ورابط المصدر.'))
  }
  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('استوديو بطاقات رفيق')} subtitle={at('البطاقات المنشورة علنية. استخدم نصوص عامة من مصدر موثوق ومن غير بيانات شخصية.')} actions={<Button onClick={()=>{if(abandon(true)){setDraft(empty);setEditing('');setPreview(null);refresh()}}} disabled={busy||loading||!!review}>{at('تحديث')}</Button>}/>
    <fieldset disabled={busy||loading||!!review} className="min-w-0 space-y-4">
    <Card title={at('البطاقات')}>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>choose(null)}>{at('بطاقة جديدة')}</Button>{templates.map(row=><Button key={row.id} onClick={()=>choose(row)}>{row.title} · {at(row.published?'منشورة':'مسودة')}{row.updatedAt?` · ${arDate(row.updatedAt,{lang})}`:''}</Button>)}</div>
    </Card>
    <Card title={at('بطاقة رفيق اليوم')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{at('بطاقة مثبّتة')}<select className={inputCls} value={daily.pin} onChange={event=>setDaily(old=>({...old,pin:event.target.value}))}><option value="">{at('دَوّر بين البطاقات المنشورة')}</option>{templates.filter(row=>row.published).map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>
        <label className="text-sm">{at('الساعة بتوقيت القاهرة')}<input type="number" min="7" max="21" className={inputCls} value={daily.hour} onChange={event=>setDaily(old=>({...old,hour:Number(event.target.value)}))}/></label>
        {daily.pin&&<><label className="text-sm">{at('من')}<DateInput lang={lang}  className={inputCls} value={daily.from} onChange={event=>setDaily(old=>({...old,from:event.target.value}))}/></label>
        <label className="text-sm">{at('لحد')}<DateInput lang={lang}  className={inputCls} value={daily.through} onChange={event=>setDaily(old=>({...old,through:event.target.value}))}/></label></>}
        <label className="text-sm">{at('تكرار التذكير')}<select className={inputCls} value={daily.interval} onChange={event=>setDaily(old=>({...old,interval:Number(event.target.value)}))}>{[1,2,3,7].map(day=><option value={day} key={day}>{at('كل {day} يوم',{day})}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm accent-brand"><input type="checkbox" checked={daily.notices} onChange={event=>setDaily(old=>({...old,notices:event.target.checked}))}/> {at('السماح بالتذكير الاختياري على Android')}</label>
      </div>
      <Button disabled={busy||version===null} onClick={()=>propose(null,true)}>{at('احفظ إعدادات بطاقة اليوم')}</Button>
    </Card>
    <Card title={at(editing?'تعديل البطاقة':'بطاقة جديدة')}>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{at('معرّف الرابط')}<input name="id" className={inputCls} maxLength={40} dir="ltr" value={draft.id} disabled={Boolean(editing)} onChange={change}/></label>
        <label className="grid gap-1 text-sm">{at('عنوان البطاقة')}<input name="title" className={inputCls} maxLength={64} value={draft.title} onChange={change}/></label>
        <label className="grid gap-1 text-sm">{at('المصدر')}<input name="source" className={inputCls} maxLength={500} dir="ltr" type="url" value={draft.source} onChange={change}/></label>
        <label className="grid gap-1 text-sm">{at('النوع')}<select name="kind" className={inputCls} value={draft.kind||''} onChange={change}><option value="">{at('حسب المحتوى')}</option>{Object.entries(CARD_KINDS).map(([key,[label,labelEn]])=><option key={key} value={key}>{lang==='en'?labelEn:label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{at('نص المصدر اللي يظهر على الصورة')}<input name="attribution" className={inputCls} maxLength={100} value={draft.attribution||''} onChange={change}/></label>
        <label className="grid gap-1 text-sm">{at('الخلفية والألوان')}<select name="palette" className={inputCls} value={draft.palette} onChange={change}>{Object.entries(CARD_PALETTES).map(([key,value])=><option key={key} value={key}>{at(value.label)}</option>)}</select></label>
      </div>
      <label className="mt-3 grid gap-1 text-sm">{at('النص العام')}<textarea name="body" className={inputCls} maxLength={700} rows={5} value={draft.body} onChange={change}/></label>
      <label className="my-3 flex items-start gap-2 text-sm accent-brand"><input name="published" type="checkbox" checked={draft.published} onChange={change}/>{at('انشر البطاقة للعامة بعد مراجعة المصدر والنص')}</label>
      <div className="flex flex-wrap gap-2"><Button onClick={inspect}>{at('معاينة')}</Button><Button variant="primary" disabled={!preview||busy||version===null} onClick={()=>propose()}>{at('حفظ النسخة')}</Button></div>
      {(!preview||version===null)&&<p role="status" className="mt-2 text-xs font-bold text-amber-700 dark:text-amber-300">{at(version===null?'الحفظ مقفول: إعدادات البطاقات ما اتحمّلتش من الخادم. اضغط «تحديث» فوق وبعدها جرّب تاني.':'الحفظ محتاج معاينة الأول: اضغط «معاينة» عشان نتحقق من البطاقة، وبعدها الزر بيفتح لوحده.')}</p>}
      {preview&&<div className="mt-3"><CardPreview template={preview}/><MobileDraft lang={lang} message={preview}/></div>}
      {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    </Card>
    <Card title={at('معاينة كارت الصلاة')} subtitle={at('نفس تصميم الكارت الحالي في التطبيق. الأرقام والوقت للمعاينة بس.')}><PrayerCardPreview lang={lang}/></Card>
    <Card title={at('إصدارات الاستوديو')}>{historyState==='ready'&&!history.length&&<p className="mb-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{at('مفيش إصدارات محفوظة لسه · الاستوديو شغال بالبطاقات الأساسية. أول حفظ هيظهر هنا.')}</p>}{(historyState==='ready'||history.length>0)&&<p className="text-xs" title={at('15 في الدفعة. ترتيب تاريخ النشر والهوية. السجل بدون تاريخ نشر مش ضمن القراءة، والدفعات مش لقطة ثابتة. تحميل التاريخ مش بيستبدل المسودة.')}>{at('محمّل {n} إصدار.',{n:history.length})}</p>}<div className="my-2 flex flex-wrap gap-2"><Button disabled={historyState==='loading'} onClick={()=>loadHistory(false)}>{at('تحديث سجل الإصدارات')}</Button>{historyMore&&<Button disabled={historyState==='loading'} onClick={()=>loadHistory(true)}>{at('تحميل 15 إصدار إضافي')}</Button>}</div>{historyState==='loading'&&<p role="status">{at('لسه ما اتقرأش: تاريخ الإصدارات.')}</p>}{historyState==='error'&&<p role="alert">{at('التاريخ ما اتحمّلش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.')}</p>}
      {history.map(row=><div key={row.id} className="flex flex-wrap items-center gap-2 py-1 text-sm"><div className="min-w-0"><bdi className="block">{versionWhen(row.publishedAt,lang)}</bdi><bdi className="block text-xs font-bold">{versionName(row,lang)}</bdi>{row.id===version&&<bdi className="block text-xs font-bold">{at('· الحالية')}</bdi>}<details className="text-xs text-slate-500 dark:text-slate-400"><summary className="cursor-pointer select-none">{at('المعرّف الخام')}</summary><bdi className="block break-all">{row.id}</bdi></details></div><Button disabled={busy||version===row.id||version===null} onClick={()=>propose(row.id)}>{at('استرجاع')}</Button></div>)}
    </Card>
    </fieldset>
    {loading&&<p role="status">{at('جاري تحميل الاستوديو من الخادم…')}</p>}
    <ConfirmModal open={!!review} title={review?.title} confirmText={at('تأكيد حفظ الإصدار')} dir={adminDir(lang)} lang={lang} confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onCancel={()=>{if(!busy)setReview(null)}} onConfirm={save} message={<span className="block max-h-[50dvh] overflow-y-auto break-words">{review?.restore?<><bdi className="block font-bold">{versionName({ id: review.restore, label: history.find(row => row.id === review.restore)?.label },lang)}</bdi><details className="text-xs text-slate-500 dark:text-slate-400"><summary className="cursor-pointer select-none">{at('المعرّف الخام')}</summary><bdi className="block break-all">{review.restore}</bdi></details></>:<bdi className="block break-all">{review?.id}</bdi>}<span className="block">{at(review?.restore?'الاسترجاع يستبدل إعدادات الاستوديو والبطاقات كإصدار جديد، ويلغي المسودة المفتوحة عند نجاحه. سجل الإصدارات مش بيتحذف.':review?.onlyDaily?'يتحفظ إعداد بطاقة اليوم فقط. مسودة البطاقة المفتوحة مش هتتحفظ ولا تتشال.':review?.published?'البطاقة متاحة للعامة بعد الحفظ.':'البطاقة تفضل مسودة غير منشورة.')}</span>{review?.restore&&<span className="mt-2 block">{at('الإصدار المختار فيه {n} بطاقة. تاريخ الإصدار:',{n:review?.restoreValue?.templates?.length??at('عدد غير مسجل')})} <bdi className="block">{history.find(row=>row.id===review.restore)?.publishedAt?versionWhen(history.find(row=>row.id===review.restore).publishedAt,lang):at('غير مسجل')}</bdi><span className="block">{at('بطاقة اليوم: {pin} · الساعة {hour} · كل {interval} يوم · التذكير {notices}',{pin:review?.restoreValue?.daily?.pin||at('تدوير'),hour:review?.restoreValue?.daily?.hour??12,interval:review?.restoreValue?.daily?.interval??1,notices:at(review?.restoreValue?.daily?.notices?'مسموح':'مقفول')})}{review?.restoreValue?.daily?.pin&&<span className="block">{at('من {from} إلى {through}',{from:review.restoreValue.daily.from,through:review.restoreValue.daily.through})}</span>}</span>{review?.restoreValue?.templates?.map(row=><span key={row.id} className="block border-t py-2"><bdi className="block">{row.id}</bdi>{row.title} · {at(row.published?'منشورة':'مسودة غير منشورة')}<span className="block">{at('التصنيف: {kind} · الألوان: {palette}',{kind:row.kind?at(CARD_KINDS[row.kind]?.[0]||row.kind):at('غير مسجل'),palette:at(CARD_PALETTES[row.palette]?.label||row.palette)})}</span><span className="block whitespace-pre-wrap">{row.body}</span>{row.attribution&&<span className="block">{at('نص المصدر: {value}',{value:row.attribution})}</span>}<bdi className="block break-all">{row.source}</bdi></span>)}</span>}{!review?.restore&&<><span className="mt-2 block">{at('بطاقة اليوم: {pin} · الساعة {hour} · كل {interval} يوم · التذكير {notices}',{pin:review?.value?.daily?.pin||at('تدوير'),hour:review?.value?.daily?.hour,interval:review?.value?.daily?.interval,notices:at(review?.value?.daily?.notices?'مسموح':'مقفول')})}{review?.value?.daily?.pin&&<span className="block">{at('من {from} إلى {through}',{from:review.value.daily.from||at('بدون حد'),through:review.value.daily.through||at('بدون حد')})}</span>}</span>{!review?.onlyDaily&&review?.value?.templates?.filter(row=>row.id===review.id).map(row=><span key={row.id} className="mt-2 block whitespace-pre-wrap"><b className="block">{row.title}</b>{row.body}{row.attribution&&<span className="block">{at('نص المصدر: {value}',{value:row.attribution})}</span>}<bdi className="block break-all">{row.source}</bdi><span className="block">{at('التصنيف: {kind} · الألوان: {palette}',{kind:row.kind?at(CARD_KINDS[row.kind]?.[0]||row.kind):at('حسب المحتوى'),palette:at(CARD_PALETTES[row.palette]?.label||row.palette)})}</span></span>)}</>}<span className="mt-2 block">{at('أي تغيير متزامن في الإصدار بيوقف الحفظ. الإلغاء يحتفظ بالمسودة.')}</span></span>}/>
  </div>
}
