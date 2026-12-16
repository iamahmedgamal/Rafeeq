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

const empty={title:'',titleEn:'',kind:'theme',target:'royal_gold',cost:20,days:7,stock:0,perUser:1,minXp:0,enabled:false}
const fields={cost:'تكلفة النقاط',days:'مدة التفعيل بالأيام',stock:'الكمية الكلية (صفر بدون حد)',perUser:'حد مرات الاستبدال لكل حساب',minXp:'الحد الأدنى للسمعة'}
export default function AdminRewards(){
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
      if(!data.ok||!Array.isArray(data.rows)||!Array.isArray(data.redemptions))throw Error(data.error||'تعذر تحميل المكافآت.')
      setRows(data.rows);setRedemptions(data.redemptions);setSource('ready')
    }catch(error){if(mounted.current){setSource('error');setStatus(failureText(error, 'ar'))}}finally{lock.current=false}
  }
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false}},[])
  const choose=row=>{if(busy||review||source!=='ready')return;if(dirty&&!window.confirm('تسيب المسودة غير المحفوظة؟'))return;const next=row||empty;baseline.current=next;setId(row?.id||'');setDraft(next);setStatus('')}
  const save=event=>{event.preventDefault();if(busy||source!=='ready'||review)return;setReviewError('');setReview({kind:'save',payload:{action:'points_catalog_save',id:id||crypto.randomUUID(),expectedRevision:id?(baseline.current.revision||null):null,value:structuredClone(draft)}})}
  const targets=cosmeticTargets(draft.kind)
  const give=event=>{event.preventDefault();if(busy||source!=='ready'||review)return;setReviewError('');setReview({kind:'grant',payload:{action:'points_catalog_grant',...structuredClone(grant)}})}
  const cancel=()=>{if(!busy){setReview(null);setReviewError('')}}
  const confirm=async()=>{
    if(lock.current||!review||reviewError)return
    lock.current=true;setBusy(true)
    const captured=review
    try{
      const result=await adminApi('/api/community',captured.payload)
      if(!mounted.current)return
      if(!result.ok){setReviewError((result.error||'تعذر الحفظ.')+' لو الاتصال انقطع، راجع النتيجة قبل ما تعيد العملية.');return}
      setReview(null)
      if(captured.kind==='save'){baseline.current=empty;setId('');setDraft(empty);setStatus('تم حفظ المكافأة. حدّث القائمة لقراءة أحدث نسخة.');setSource('stale')}
      else{setGrant(value=>({...value,uid:''}));setStatus('اتسجلت المنحة لحد '+arDate(result.expiresAt))}
    }finally{lock.current=false;if(mounted.current)setBusy(false)}
  }
  const locked=busy||!!review||source!=='ready'
  const message=review&&(review.kind==='save'?<span className="block space-y-2 break-words"><b className="block">{review.payload.value.title}</b><span className="block">{review.payload.value.titleEn}</span><span className="block">{COSMETIC_KINDS[review.payload.value.kind]} · {review.payload.value.target}</span>{Object.entries(fields).map(([key,label])=><span className="block" key={key}>{label}: {review.payload.value[key]}</span>)}<span className="block">الحالة: {review.payload.value.enabled?'متاحة للاستبدال':'مخفية'}</span><span className="block">الموسم: {review.payload.value.seasonStart||'بدون بداية'} إلى {review.payload.value.seasonEnd||'بدون نهاية'}</span><span className="block">الحفظ بنفس الهوية، من غير تغيير عمليات الاستبدال السابقة.</span></span>:<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">معرّف الحساب: {review.payload.uid}</b><span className="block">{review.payload.kind} · {review.payload.target}</span><span className="block">المدة: {review.payload.days} يوم من وقت الحفظ. نفس المنحة السابقة لنفس الحساب/التخصيص هيتحدد انتهاؤها بالمدة دي، مش إضافة تلقائية.</span><span className="block">طابق المعرّف من ملف المستخدم قبل التأكيد. مفيش تحقق بصري من اسم صاحب الحساب هنا.</span></span>)
  return <div className="space-y-4">
    <PageHeader title="متجر المكافآت" subtitle="مكافآت رقمية بالنقاط. التفعيل داخل التطبيق بيحترم مدة الاستبدال."/>
    <LastRead at={lastRead} state={source} />
    {source==='loading'&&<p role="status" className="text-sm text-slate-500 dark:text-slate-400">لسه ما اتقرأش: مكافآت المتجر. الفورمين مقفولين لحد ما توصل.</p>}
    {source==='error'&&<p role="status" className="text-sm text-slate-500 dark:text-slate-400">المكافآت مش مقروءة من الخادم، فالفورمين مقفولين. جرّب «تحديث المكافآت» تحت.</p>}
    <BestAnswerPolicySettings/>
    <Card title={id?'تعديل المكافأة':'مكافأة جديدة'}>
      <form onSubmit={save}><fieldset disabled={locked} className="grid gap-2 sm:grid-cols-2">
        {['title','titleEn'].map((key,index)=><label key={key} className="grid gap-1 text-sm">{index?'الاسم بالإنجليزي':'الاسم بالعربي'}<input maxLength={80} className={inputCls} required={!index} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}
        <label className="grid gap-1 text-sm">النوع<select className={inputCls} value={draft.kind} onChange={e=>setDraft(d=>({...d,kind:e.target.value,target:cosmeticTargets(e.target.value)[0].id}))}>{Object.entries(COSMETIC_KINDS).map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">التخصيص<select className={inputCls} value={draft.target} onChange={e=>setDraft(d=>({...d,target:e.target.value}))}>{targets.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input type="number" min={['stock','minXp'].includes(key)?0:1} required className={inputCls} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:Number(e.target.value)}))}/></label>)}
        {[['seasonStart','بداية الموسم'],['seasonEnd','نهاية الموسم']].map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<DateInput  className={inputCls} value={draft[key]||''} onChange={event=>setDraft(value=>({...value,[key]:event.target.value}))}/></label>)}
        <label><input type="checkbox" className="accent-brand" checked={draft.enabled} onChange={e=>setDraft(d=>({...d,enabled:e.target.checked}))}/> ظاهرة ومتاحة للاستبدال</label>
        <div className="flex gap-2"><Button type="submit" variant="primary" disabled={busy}>مراجعة المكافأة</Button><Button onClick={()=>choose(null)}>مسودة جديدة</Button></div>
      </fieldset></form>
      {status&&<p role="status" className="mt-3 text-sm">{status}</p>}
    </Card>
    <Card title="منحة حصرية">
      <form onSubmit={give}><fieldset disabled={locked} className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">معرّف حساب المستخدم<input className={inputCls} required value={grant.uid} onChange={event=>setGrant(value=>({...value,uid:event.target.value.trim()}))} dir="ltr"/></label>
        <label className="grid gap-1 text-sm">نوع المنحة<select className={inputCls} value={grant.kind} onChange={event=>setGrant(value=>({...value,kind:event.target.value,target:cosmeticTargets(event.target.value,true)[0].id}))}><option value="avatar">أفاتار</option><option value="frame">إطار</option></select></label>
        <label className="grid gap-1 text-sm">التخصيص<select className={inputCls} value={grant.target} onChange={event=>setGrant(value=>({...value,target:event.target.value}))}>{cosmeticTargets(grant.kind,true).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">المدة بالأيام<input className={inputCls} type="number" min="1" max="365" required value={grant.days} onChange={event=>setGrant(value=>({...value,days:Number(event.target.value)}))}/></label>
        <Button type="submit" variant="primary" disabled={busy}>مراجعة المنحة</Button>
      </fieldset></form>
    </Card>
    <Card title="المكافآت" subtitle="حد صفحة: أحدث 100 مكافأة و25 عملية استبدال، مش كل التاريخ." actions={<Button disabled={busy||!!review||source==='loading'} onClick={load}>تحديث المكافآت</Button>}>{source==='loading'&&<p role="status">جاري القراءة من الخادم…</p>}{source==='error'&&<p role="alert">القراءة فشلت. الحفظ مقفول، حدّث القائمة للمحاولة.</p>}{source==='stale'&&<p>اتحفظت العملية. حدّث القائمة قبل تعديل تاني.</p>}{source==='ready'&&!rows.length&&<p className="py-1 text-sm text-slate-500">مفيش مكافآت متسجلة لحد الآن.</p>}
    {rows.map(row=><div className="flex items-center justify-between gap-2 py-1 text-sm" key={row.id}><span>{row.title} · {row.enabled?'متاحة':'مخفية'} · {Number.isFinite(row.redeemed)?row.redeemed+' استبدال':'عدد الاستبدال مش مسجّل'}</span><Button disabled={locked} onClick={()=>choose(row)}>تعديل</Button></div>)}</Card>
    <ConfirmModal open={!!review} title={review?.kind==='save'?'مراجعة حفظ المكافأة':'مراجعة المنحة الحصرية'} message={message} confirmText="تأكيد العملية" cancelText="إلغاء المراجعة" confirmDisabled={busy||!!reviewError} cancelDisabled={busy} error={reviewError} onConfirm={confirm} onCancel={cancel}/>
    <Card title="آخر عمليات الاستبدال">{source==='ready'&&!redemptions.length&&<p className="py-1 text-sm text-slate-500">مفيش عمليات استبدال مسجلة لحد الآن.</p>}{redemptions.map(row=><p className="break-all py-1 text-sm" key={row.id}>{rewardTitleFor(row.rewardId,rows)} · {redemptionCost(row.cost)} · <bdi>{redemptionAt(row.at)}</bdi></p>)}</Card>
  </div>
}
