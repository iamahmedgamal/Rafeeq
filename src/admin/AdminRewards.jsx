import { arDateTime as arDate } from '../utils/dateFormat'
import BestAnswerPolicySettings from './BestAnswerPolicySettings'
import { useEffect, useRef, useState } from 'react'
import ConfirmModal from '../components/ui/ConfirmModal'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { cosmeticTargets, COSMETIC_KINDS } from '../utils/cosmetics'
import { adminApi } from './api'
import { Button, Card, inputCls, PageHeader } from './ui'
import LastRead, { useReadState } from './LastReadLine'
import DateInput from '../components/ui/DateInput.jsx'
import { rewardTitleFor, redemptionCost, redemptionAt } from './rewardRowText'
import { failureText } from '../utils/failureText'
import { adminDir, adminText } from './adminI18n'

const empty={title:'',titleEn:'',kind:'theme',target:'royal_gold',cost:20,days:7,stock:0,perUser:1,minXp:0,enabled:false}
const fields={cost:'تكلفة النقاط',days:'مدة التفعيل بالأيام',stock:'الكمية الكلية (صفر بدون حد)',perUser:'حد مرات الاستبدال لكل حساب',minXp:'الحد الأدنى للسمعة'}
export default function AdminRewards({lang='ar'}={}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [draft,setDraft]=useState(empty)
  const [grant,setGrant]=useState({uid:'',kind:'avatar',target:'av_vip_1',days:30})
  const [id,setId]=useState('')
  const [rows,setRows]=useState([])
  const [redemptions,setRedemptions]=useState([])
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false),[source,setSource,lastRead]=useReadState('loading'),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  const lock=useRef(false),mounted=useRef(true),baseline=useRef(empty)
  const dirty=JSON.stringify(draft)!==JSON.stringify(baseline.current)||!!grant.uid
  useAdminDraftProtection(dirty,busy)
  const load=async()=>{
    if(lock.current)return
    lock.current=true;setSource('loading');setStatus('')
    try{const data=await adminApi('/api/community',{action:'points_catalog_list'})
      if(!mounted.current)return
      if(!data.ok||!Array.isArray(data.rows)||!Array.isArray(data.redemptions))throw Error(data.error||at('تعذر تحميل المكافآت.'))
      setRows(data.rows);setRedemptions(data.redemptions);setSource('ready')
    }catch(error){if(mounted.current){setSource('error');setStatus(failureText(error, lang))}}finally{lock.current=false}
  }
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false}},[])
  const choose=row=>{if(busy||review||source!=='ready')return;if(dirty&&!window.confirm(at('تسيب المسودة غير المحفوظة؟')))return;const next=row||empty;baseline.current=next;setId(row?.id||'');setDraft(next);setStatus('')}
  const save=event=>{event.preventDefault();if(busy||source!=='ready'||review)return;const value={...structuredClone(draft)};for(const key of Object.keys(fields)){value[key]=Number(value[key]);if(!Number.isFinite(value[key])||value[key]<(['stock','minXp'].includes(key)?0:1)){setStatus(at('قيم الأيام غير صالحة.'));return}}if(value.seasonStart&&value.seasonEnd&&value.seasonStart>value.seasonEnd){setStatus(at('قيم الأيام غير صالحة.'));return}setStatus('');setReviewError('');setReview({kind:'save',payload:{action:'points_catalog_save',id:id||crypto.randomUUID(),expectedRevision:id?(baseline.current.revision||null):null,value}})}
  const targets=cosmeticTargets(draft.kind)
  const give=event=>{event.preventDefault();if(busy||source!=='ready'||review)return;const days=Number(grant.days);if(!Number.isFinite(days)||days<1||days>365){setStatus(at('قيم الأيام غير صالحة.'));return}setStatus('');setReviewError('');setReview({kind:'grant',payload:{action:'points_catalog_grant',...structuredClone(grant),days}})}
  const cancel=()=>{if(!busy){setReview(null);setReviewError('')}}
  const confirm=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const captured=review
    try{
      const result=await adminApi('/api/community',captured.payload)
      if(!mounted.current)return
      if(!result.ok){setReviewError(at('{error} لو الاتصال انقطع، راجع النتيجة قبل ما تعيد العملية.',{error:result.error||at('تعذر الحفظ.')}));return}
      setReview(null)
      if(captured.kind==='save'){baseline.current=empty;setId('');setDraft(empty);setStatus(at('تم حفظ المكافأة. حدّث القائمة لقراءة أحدث نسخة.'));setSource('stale')}
      else{setGrant(value=>({...value,uid:''}));setStatus(at('اتسجلت المنحة لحد {when}',{when:arDate(result.expiresAt,{lang})}))}
    }finally{lock.current=false;if(mounted.current)setBusy(false)}
  }
  const locked=busy||!!review||source!=='ready'
  const message=review&&(review.kind==='save'?<span className="block space-y-2 break-words"><b className="block">{review.payload.value.title}</b><span className="block">{review.payload.value.titleEn}</span><span className="block">{at(COSMETIC_KINDS[review.payload.value.kind]||review.payload.value.kind)} · {review.payload.value.target}</span>{Object.entries(fields).map(([key,label])=><span className="block" key={key}>{at('{label}: {value}',{label:at(label),value:review.payload.value[key]})}</span>)}<span className="block">{at('الحالة: {state}',{state:at(review.payload.value.enabled?'متاحة للاستبدال':'مخفية')})}</span><span className="block">{at('الموسم: {from} إلى {to}',{from:review.payload.value.seasonStart||at('بدون بداية'),to:review.payload.value.seasonEnd||at('بدون نهاية')})}</span><span className="block">{at('الحفظ بنفس الهوية، من غير تغيير عمليات الاستبدال السابقة.')}</span></span>:<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{at('معرّف الحساب: {uid}',{uid:review.payload.uid})}</b><span className="block">{review.payload.kind} · {review.payload.target}</span><span className="block">{at('المدة: {days} يوم من وقت الحفظ. نفس المنحة السابقة لنفس الحساب/التخصيص هيتحدد انتهاؤها بالمدة دي، مش إضافة تلقائية.',{days:review.payload.days})}</span><span className="block">{at('طابق المعرّف من ملف المستخدم قبل التأكيد. مفيش تحقق بصري من اسم صاحب الحساب هنا.')}</span></span>)
  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('متجر المكافآت')} subtitle={at('مكافآت رقمية بالنقاط. التفعيل داخل التطبيق بيحترم مدة الاستبدال.')}/>
    <LastRead at={lastRead} state={source} lang={lang} />
    {source==='loading'&&<p role="status" className="text-sm text-slate-500 dark:text-slate-400">{at('لسه ما اتقرأش: مكافآت المتجر. الفورمين مقفولين لحد ما توصل.')}</p>}
    {source==='error'&&<p role="status" className="text-sm text-slate-500 dark:text-slate-400">{at('المكافآت مش مقروءة من الخادم، فالفورمين مقفولين. جرّب «تحديث المكافآت» تحت.')}</p>}
    <BestAnswerPolicySettings lang={lang}/>
    <Card title={at(id?'تعديل المكافأة':'مكافأة جديدة')}>
      <form onSubmit={save}><fieldset disabled={locked} className="grid gap-2 sm:grid-cols-2">
        {['title','titleEn'].map((key,index)=><label key={key} className="grid gap-1 text-sm">{at(index?'الاسم بالإنجليزي':'الاسم بالعربي')}<input maxLength={80} dir={index?'ltr':undefined} className={inputCls} required={!index} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}
        <label className="grid gap-1 text-sm">{at('النوع')}<select className={inputCls} value={draft.kind} onChange={e=>setDraft(d=>({...d,kind:e.target.value,target:cosmeticTargets(e.target.value)[0].id}))}>{Object.entries(COSMETIC_KINDS).map(([kind,label])=><option key={kind} value={kind}>{at(label)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{at('التخصيص')}<select className={inputCls} value={draft.target} onChange={e=>setDraft(d=>({...d,target:e.target.value}))}>{targets.map(row=><option key={row.id} value={row.id}>{at(row.label)}</option>)}</select></label>
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{at(label)}<input type="number" min={['stock','minXp'].includes(key)?0:1} required className={inputCls} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}
        {[['seasonStart','بداية الموسم'],['seasonEnd','نهاية الموسم']].map(([key,label])=><label key={key} className="grid gap-1 text-sm">{at(label)}<DateInput lang={lang}  className={inputCls} value={draft[key]||''} onChange={event=>setDraft(value=>({...value,[key]:event.target.value}))}/></label>)}
        <label className="flex min-h-11 items-center gap-2 text-sm sm:min-h-9"><input type="checkbox" className="h-5 w-5 shrink-0 accent-brand" checked={draft.enabled} onChange={e=>setDraft(d=>({...d,enabled:e.target.checked}))}/>{at('ظاهرة ومتاحة للاستبدال')}</label>
        <div className="flex gap-2"><Button type="submit" variant="primary" disabled={busy}>{at('مراجعة المكافأة')}</Button><Button onClick={()=>choose(null)}>{at('مسودة جديدة')}</Button></div>
      </fieldset></form>
      {status&&<p role="status" className="mt-3 text-sm">{status}</p>}
    </Card>
    <Card title={at('منحة حصرية')}>
      <form onSubmit={give}><fieldset disabled={locked} className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{at('معرّف حساب المستخدم')}<input className={inputCls} required value={grant.uid} onChange={event=>setGrant(value=>({...value,uid:event.target.value.trim()}))} dir="ltr"/></label>
        <label className="grid gap-1 text-sm">{at('نوع المنحة')}<select className={inputCls} value={grant.kind} onChange={event=>setGrant(value=>({...value,kind:event.target.value,target:cosmeticTargets(event.target.value,true)[0].id}))}><option value="avatar">{at('أفاتار')}</option><option value="frame">{at('إطار')}</option></select></label>
        <label className="grid gap-1 text-sm">{at('التخصيص')}<select className={inputCls} value={grant.target} onChange={event=>setGrant(value=>({...value,target:event.target.value}))}>{cosmeticTargets(grant.kind,true).map(item=><option key={item.id} value={item.id}>{at(item.label)}</option>)}</select></label>
        <label className="grid gap-1 text-sm">{at('المدة بالأيام')}<input className={inputCls} type="number" min="1" max="365" required value={grant.days} onChange={event=>setGrant(value=>({...value,days:event.target.value}))}/></label>
        <Button type="submit" variant="primary" disabled={busy}>{at('مراجعة المنحة')}</Button>
      </fieldset></form>
    </Card>
    <Card title={at('المكافآت')} subtitle={at('حد صفحة: أحدث 100 مكافأة و 25 عملية استبدال، مش كل التاريخ.')} actions={<Button disabled={busy||!!review||source==='loading'} onClick={load}>{at('تحديث المكافآت')}</Button>}>{source==='loading'&&<p role="status">{at('جاري القراءة من الخادم…')}</p>}{source==='error'&&<p role="alert">{at('القراءة فشلت. الحفظ مقفول، حدّث القائمة للمحاولة.')}</p>}{source==='stale'&&<p>{at('اتحفظت العملية. حدّث القائمة قبل تعديل تاني.')}</p>}{source==='ready'&&!rows.length&&<p className="py-1 text-sm text-slate-500">{at('مفيش مكافآت متسجلة لحد الآن.')}</p>}
    {rows.map(row=><div className="flex items-center justify-between gap-2 py-1 text-sm" key={row.id}><span>{row.title} · {at(row.enabled?'متاحة':'مخفية')} · {Number.isFinite(row.redeemed)?at('{n} استبدال',{n:row.redeemed}):at('عدد الاستبدال مش مسجّل')}</span><Button disabled={locked} title={locked?at(source==='loading'?'جاري القراءة من الخادم…':source==='error'?'القراءة فشلت. الحفظ مقفول، حدّث القائمة للمحاولة.':source==='stale'?'اتحفظت العملية. حدّث القائمة قبل تعديل تاني.':'جاري التنفيذ...'):undefined} onClick={()=>choose(row)}>{at('تعديل')}</Button></div>)}</Card>
    <ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at(review?.kind==='save'?'مراجعة حفظ المكافأة':'مراجعة المنحة الحصرية')} message={message} confirmText={at('تأكيد العملية')} cancelText={at('إلغاء المراجعة')} confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onConfirm={confirm} onCancel={cancel}/>
    <Card title={at('آخر عمليات الاستبدال')}>{source==='loading'&&<p role="status" className="py-1 text-sm text-slate-500">{at('جاري القراءة من الخادم…')}</p>}{source==='error'&&<p role="alert" className="py-1 text-sm text-slate-500">{at('القراءة فشلت. الحفظ مقفول، حدّث القائمة للمحاولة.')}</p>}{source==='stale'&&<p className="py-1 text-sm text-slate-500">{at('اتحفظت العملية. حدّث القائمة قبل تعديل تاني.')}</p>}{source==='ready'&&!redemptions.length&&<p className="py-1 text-sm text-slate-500">{at('مفيش عمليات استبدال مسجلة لحد الآن.')}</p>}{redemptions.map(row=><p className="break-all py-1 text-sm" key={row.id}>{rewardTitleFor(row.rewardId,rows,lang)} · {redemptionCost(row.cost,lang)} · <bdi>{redemptionAt(row.at,lang)}</bdi></p>)}</Card>
  </div>
}
