import { afterRefChange } from './admin/packAutoPublish'
import { errorText } from './admin/serverErrorText'
import { Button, PageHeader } from './admin/ui'
import {useEffect,useRef,useState} from 'react'
import {collection,doc,documentId,getDocsFromServer,limit,orderBy,query,runTransaction,serverTimestamp,startAfter} from 'firebase/firestore'
import {auth,db} from './firebase'
import {BUILTIN} from './data/services'
import {priceSourceError,servicePricePatch} from './admin/servicePricePatch'
import ConfirmModal from './components/ui/ConfirmModal'
import CardState from './admin/CardState'
import { withDeadline } from './admin/queueState'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import {sameService} from './admin/serviceEditor'
import {serviceReviewStatus} from './admin/serviceReviewStatus'
import { arDateTime } from './utils/dateFormat.js'
import { adminDir, adminText } from './admin/adminI18n'

const inp='min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

// «محمّل 2 تغيير» is wrong Arabic: two changes are «تغييرين».
const logDate=(value,lang='ar')=>{try{const d=typeof value?.toDate==='function'?value.toDate():typeof value==='object'&&Number.isFinite(value?.seconds)?new Date(value.seconds*1000):new Date(value);return value&&Number.isFinite(d.getTime())?arDateTime(d,{lang}):''}catch{return ''}}
const changeWord=(n,lang='ar')=>lang==='en'?(n===0?'no changes':n===1?'1 change':`${n} changes`):n===0?'مفيش تغييرات':n===1?'تغيير واحد':n===2?'تغييرين':n>=3&&n<=10?`${n} تغييرات`:`${n} تغيير`
export default function AdminPrices({lang='ar'}={}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [over,setOver]=useState({}),[id,setId]=useState(BUILTIN[0].id),[vals,setVals]=useState({}),[src,setSrc]=useState(''),[log,setLog]=useState([]),[st,setSt]=useState('')
  const [onlyUnconfirmed,setOnlyUnconfirmed]=useState(false),[loadState,setLoadState]=useState('loading'),[historyState,setHistoryState]=useState('loading'),[saving,setSaving]=useState(false),[review,setReview]=useState(null),[reviewError,setReviewError]=useState('')
  // A refusal and a saved change are different answers, so they do not share one look.
  const say=(text,tone='error')=>setSt({text,tone})
  const lock=useRef(false),historyLock=useRef(false),historyScopeRef=useRef('dated'),historyRevision=useRef(0),historyRetry=useRef({append:false,scope:'dated'})
  const [historyScope,setHistoryScope]=useState('dated')
  const [historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false)
  const dirty=Object.keys(vals).length>0||!!src
  useAdminDraftProtection(dirty,saving)
  const abandon=()=>!saving&&(!dirty||window.confirm(at('عندك أسعار أو مصدر في مسودة غير محفوظة. تسيب المسودة؟')))
  const load=async()=>{
    setLoadState('loading')
    try{const o={};const snap=await withDeadline(getDocsFromServer(collection(db,'services')));if(snap?.timedOut)throw new Error('timeout');snap.docs.forEach(d=>{o[d.id]=d.data()});setOver(o);setLoadState('ready')}catch{setLoadState('error')}
    await loadHistory(false)
  }
  const loadHistory=async(append=false,scope=historyScopeRef.current)=>{
    if(historyLock.current)return
    historyLock.current=true;historyRetry.current={append,scope};const revision=++historyRevision.current;setHistoryState('loading')
    try{
      const snap=await withDeadline(getDocsFromServer(query(collection(db,'priceLog'),...(scope==='all'?[orderBy(documentId())]:[orderBy('ts','desc'),orderBy(documentId(),'desc')]),...(append&&historyCursor?[startAfter(historyCursor)]:[]),limit(31))))
      // A read that never settles has to reach a state the reader can act on, not sit on «جاري التحميل».
      if(snap?.timedOut)throw new Error('timeout')
      const page=snap.docs.slice(0,30),rows=page.map(d=>({...d.data(),id:d.id}))
      if(revision!==historyRevision.current)return
      historyScopeRef.current=scope;setHistoryScope(scope)
      setLog(previous=>append?[...new Map([...previous,...rows].map(row=>[row.id,row])).values()]:rows)
      setHistoryCursor(page.at(-1)||null);setHistoryMore(snap.docs.length>30);setHistoryState('ready')
    }
    catch{if(revision===historyRevision.current)setHistoryState('error')}finally{historyLock.current=false}
  }
  useEffect(()=>{load();return()=>{historyRevision.current++}},[])
  const base=BUILTIN.find(x=>x.id===id),svc={...base,...(over[id]||{})},fees=svc.fees||[]
  const propose=()=>{
    if(lock.current||loadState!=='ready')return
    const next=fees.map((f,i)=>({...f,price:String(vals[i]??f.price).trim()}))
    const changed=next.map((entry,i)=>({...entry,old:fees[i].price})).filter(entry=>entry.price!==String(entry.old))
    if(!changed.length){say(at('مفيش تغيير في الأسعار.'));return}
    if(changed.some(entry=>!entry.price)){say(at('اكتب السعر الجديد قبل الحفظ.'));return}
    const sourceError=priceSourceError(src)
    if(sourceError){say(at(sourceError));return}
    setReviewError('');setSt(null);setReview({id,name:svc.name,expected:over[id]||null,base,fees:structuredClone(fees),next,changed,source:src.trim()})
  }
  const save=async()=>{
    if(lock.current||!review||loadState!=='ready'||reviewError)return
    lock.current=true;setSaving(true);setReviewError('')
    const approved=review
    try{
      const ref=doc(db,'services',approved.id),auditRef=doc(collection(db,'auditLog')),logs=approved.changed.map(()=>doc(collection(db,'priceLog')))
      await runTransaction(db,async tx=>{
        const current=await tx.get(ref),fresh=current.exists()?current.data():null
        if(!sameService(fresh,approved.expected))throw new Error(at('السجل اتغيّر أثناء المراجعة، حتى لو السعر نفسه. ألغِ المراجعة وحدّث البيانات وراجع الهدف من جديد. مسودتك لسه موجودة.'))
        const effective={...approved.base,...(fresh||{}),fees:approved.fees}
        const patch=servicePricePatch(effective,approved.next,approved.source,new Date().toISOString())
        if(!patch)throw new Error(at('مفيش تغيير في الأسعار.'))
        tx.set(ref,{...(!current.exists()?approved.base:{}),...patch},{merge:true})
        approved.changed.forEach((entry,i)=>tx.set(logs[i],{svc:approved.id,svcName:approved.name,label:entry.label,old:String(entry.old),new:entry.price,source:approved.source,by:auth.currentUser.email,ts:serverTimestamp()}))
        tx.set(auditRef,{action:'تحديث سعر',target:approved.id,detail:approved.name,by:auth.currentUser.email,ts:serverTimestamp()})
      })
      afterRefChange('services');setReview(null);setVals({});setSrc('');setSt({text:at('تم تحديث السعر وتسجيله كغير مؤكد. دليل مراجعة الرسوم القديم ما انتقلش للمبلغ الجديد.'),tone:'ok'});await load()
    }catch(e){setReviewError(errorText(lang, e, at('تعذر حفظ الأسعار. ألغِ المراجعة وحدّث المصدر قبل المحاولة.'), at))}
    finally{lock.current=false;setSaving(false)}
  }

  const reviewList = BUILTIN.map(x => {
    const merged={...x,...(over[x.id]||{})}
    const review=serviceReviewStatus(merged)
    return {id:x.id,name:x.name,...review,feesReviewed:review.checkedFields.includes('fees')||review.checkedFields.includes('current-tariff')}
  })
  const unconfirmedFees=reviewList.filter(r=>!r.feesReviewed||r.state==='stale').length

  return <div className="space-y-3" dir={adminDir(lang)}>
    <PageHeader title={at('أسعار الخدمات')} actions={<Button disabled={saving||loadState==='loading'||!!review} onClick={()=>{if(abandon()){setVals({});setSrc('');load()}}}>{at('تحديث البيانات')}</Button>}/>
    <div className={card+' space-y-2'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{at('حوكمة المحتوى وحالة المراجعة')}</h2>
        {loadState==='ready'&&<button type="button" aria-pressed={onlyUnconfirmed} data-testid="prices-unconfirmed-filter" onClick={()=>setOnlyUnconfirmed(v=>!v)} className="min-h-11 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 underline-offset-2 hover:underline dark:text-amber-200">{at('{n} خدمة من {total} رسومها محتاجة تحقق أو مراجعة حديثة · {action}',{n:unconfirmedFees,total:reviewList.length,action:at(onlyUnconfirmed?'عرض الكل':'عرضها')})}</button>}
      </div>
      {loadState!=='ready'?<p className="text-xs text-slate-500 dark:text-slate-400">{at('حالة مراجعة الرسوم مش مقروءة، فمفيش خدمات معروضة هنا. جرّب «تحديث البيانات» فوق.')}</p>
      :onlyUnconfirmed&&!reviewList.some(r=>!r.feesReviewed||r.state==='stale')?<p className="text-xs text-slate-500 dark:text-slate-400">{at('مفيش خدمات رسومها محتاجة تحقق أو مراجعة حديثة دلوقتي.')}</p>
      :<div className="grid max-h-96 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
        {(onlyUnconfirmed?reviewList.filter(r=>!r.feesReviewed||r.state==='stale'):reviewList.slice(0, 6)).map(r => (
          <div key={r.id} className="flex min-w-0 flex-col items-start gap-1 rounded-xl border border-softgray px-2.5 py-1.5 text-xs">
            <span className="w-full min-w-0 break-words font-semibold">{r.name}</span>
            <span className="text-slate-500 dark:text-slate-400">{at(r.feesReviewed&&r.state!=='stale'?'فحص حقول يشمل الرسوم، مش ضمان سعر حالي':'الرسوم غير مؤكدة')} · <bdi>{r.date||at('بدون تاريخ فحص')}</bdi></span>
          </div>
        ))}
      </div>}
      {loadState==='ready'&&!onlyUnconfirmed&&reviewList.length>6&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('بيظهر أول 6 خدمات من {total} هنا. الزرار فوق بيعرض الخدمات اللي رسومها محتاجة تحقق بس.',{total:reviewList.length})}</p>}
    </div>
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">{at('تحديث سعر')}</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">{at('لما تلاقي تغيير سعر حقيقي (من مصدر رسمي أو خبر موثوق)، اختار الخدمة وعدّل الرقم واكتب المصدر. التغيير بيتسجل بالسعر القديم والجديد كإدخال غير مؤكد. الحفظ مش مراجعة رسمية للرسوم، ومش بيغيّر مصدر أو تاريخ فحص باقي الحقول.')}</p>
      <select aria-label={at('الخدمة')} disabled={saving||!!review||loadState!=='ready'} className={inp} value={id} onChange={e=>{if(abandon()){setId(e.target.value);setVals({});setSrc('');setSt(null)}}}>{BUILTIN.map(x=>{const fs=({...x,...(over[x.id]||{})}.fees)||[];return <option key={x.id} value={x.id}>{loadState!=='ready'?at('{name} · الرسوم مش مقروءة',{name:x.name}):fs.length?at('{name} · الرسوم المخزّنة {fees} ج',{name:x.name,fees:fs.map(f=>f.price).join(' / ')}):at('{name} · بدون رسوم مخزّنة',{name:x.name})}</option>})}</select>
      {loadState==='ready'?<p className="text-xs text-slate-500 dark:text-slate-400">{at('الرسوم جنب كل خدمة هي المخزّنة دلوقتي في قاعدة البيانات، وهي نفس الحقل اللي التطبيق بيقرأ منه.')}</p>
      :<p className="text-xs text-slate-500 dark:text-slate-400">{at('الرسوم المخزّنة مش مقروءة، فمفيش أرقام معروضة هنا تتعدّل. جرّب «تحديث البيانات» فوق، والحفظ مقفول لحد ما القراءة تنجح.')}</p>}
      {loadState==='ready'&&fees.map((f,i)=><div key={i} className="flex flex-wrap items-center gap-2 text-sm"><span className="min-w-0 flex-1 break-words">{f.label}</span><span className="text-slate-500 dark:text-slate-400"><bdi>{f.price}</bdi></span><span aria-hidden="true">←</span><input className="min-h-11 w-28 rounded-lg border border-softgray bg-cream px-2 py-1 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line" dir="ltr" inputMode="decimal" aria-label={at('سعر {label}',{label:f.label})} disabled={saving||!!review||loadState!=='ready'} placeholder={at('الحالي: {price}',{price:f.price})} value={vals[i]??''} onChange={e=>setVals({...vals,[i]:e.target.value})}/></div>)}
      {loadState==='ready'&&!fees.length&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('الخدمة دي مفيهاش رسوم.')}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">{at('المصدر لازم رابط HTTPS يفتح، مش اسم جهة. الاسم لوحده مش مصدر يتأكد منه بعدين.')}</p>
      <input aria-label={at('مصدر السعر')} disabled={saving||!!review||loadState!=='ready'} className={inp} dir="ltr" placeholder={at('رابط HTTPS للمصدر (https://…)')} value={src} onChange={e=>setSrc(e.target.value)}/>
      <Button variant="primary" disabled={saving||!!review||loadState!=='ready'} onClick={propose}>{at(saving?'جاري الحفظ…':'مراجعة تغيير الأسعار')}</Button>
      {loadState==='error'&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{at('الأسعار الحالية ما اتحمّلتش. حدّث البيانات قبل التعديل.')}</p>}
      {st&&<p role={st.tone==='error'?'alert':'status'} className={`text-xs font-semibold ${st.tone==='error'?'text-rose-700 dark:text-rose-300':''}`}>{st.text}</p>}
    </div>
    <ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at('مراجعة أسعار: {name}',{name:review?.name||''})} confirmText={at(saving?'جاري الحفظ…':'تأكيد حفظ الأسعار')} confirmDisabled={saving||!!reviewError} cancelDisabled={saving} error={reviewError} onCancel={()=>{if(!saving)setReview(null)}} onConfirm={save} message={<span className="block max-h-[55dvh] overflow-y-auto"><span className="block break-all" dir="ltr">{review?.id}</span>{review?.changed.map((entry,i)=><span key={i} className="my-2 block rounded-lg border p-2 break-words">{entry.label}<span className="block">{at('قبل:')} <bdi>{String(entry.old)}</bdi></span><span className="block">{at('بعد:')} <bdi>{entry.price}</bdi></span></span>)}<span className="block break-words">{at('مصدر الإدخال: {source}',{source:''})}<span dir="ltr" className="break-all">{review?.source}</span></span><span className="mt-2 block">{at('الحفظ إدخال غير مؤكد، مش اعتماد رسمي. السجل اتغيّر بعد تحميله؟ الحفظ هيتوقف، والمسودة هتفضل موجودة عند الإلغاء.')}</span></span>}/>
    <h3 className="text-sm font-bold">{at('سجل تغييرات الأسعار')}</h3>
    <label className="block text-xs font-bold">{at('نطاق سجل الأسعار')}<select aria-label={at('نطاق سجل الأسعار')} className={inp} disabled={historyState==='loading'||saving} value={historyScope} onChange={e=>loadHistory(false,e.target.value)}><option value="dated">{at('المؤرخ بالأحدث')}</option><option value="all">{at('كل التغييرات بالهوية، يشمل بدون تاريخ')}</option></select></label>
    {historyState==='ready'&&<p className="text-xs" title={at('30 في الدفعة. {detail} الدفعات مش لقطة ثابتة لكل التاريخ.',{detail:at(historyScope==='all'?'ترتيب الهوية، يشمل اللي بدون تاريخ، مش ترتيب زمني.':'ترتيب حقل التاريخ ثم الهوية، والسجلات بدون تاريخ مش ضمن القراءة.')})}>{at('محمّل {word}',{word:changeWord(log.length,lang)})}</p>}
    <div className="flex flex-wrap gap-2"><Button disabled={historyState==='loading'||saving} onClick={()=>loadHistory(false)}>{at('تحديث سجل الأسعار')}</Button>{historyMore&&<Button disabled={historyState==='loading'||saving} onClick={()=>loadHistory(true)}>{at('تحميل 30 تغيير إضافي')}</Button>}</div>
    {log.map(x=>{const when=logDate(x.ts,lang);const isLink=/^https:\/\/[^\s]+$/.test(String(x.source||'').trim());return <div key={x.id} className={card+' text-sm'}><p className="font-bold">{x.svcName} · {x.label}</p><p><bdi>{x.old}</bdi> {at('ج')} <span aria-hidden="true">←</span> <bdi>{x.new}</bdi> {at('ج')}</p><p className="text-xs text-slate-500 dark:text-slate-400">{when?<time>{when}</time>:at('التاريخ مش مسجّل')}{x.by?<span> · <bdi>{x.by}</bdi></span>:''}</p>{x.source&&(isLink?<a href={String(x.source).trim()} target="_blank" rel="noreferrer" className="block break-all text-xs font-bold text-brand underline" dir="ltr">{x.source}</a>:<p className="break-all text-xs text-slate-500 dark:text-slate-400" dir="ltr">{x.source}</p>)}</div>})}
    <CardState
      state={historyState}
      empty={!log.length}
      text={historyState==='error'?at('سجل الأسعار ما اتحمّلش. النتائج السابقة والمؤشر محفوظين.'):historyState==='ready'?at('لسه مفيش تغييرات متسجلة.')+(historyScope==='dated'?' '+at('ترتيب حقل التاريخ ثم الهوية، والسجلات بدون تاريخ مش ضمن القراءة.'):''):''}
      next={at(historyState==='ready'?'عدّل سعر من فوق واحفظه، والتغيير هيظهر هنا باسم اللي عمله.':historyState==='error'?'دوس «إعادة محاولة سجل الأسعار» وجرّب تاني.':'دوس «تحديث سجل الأسعار».')}
      action={historyState==='error'?<button type="button" onClick={()=>loadHistory(historyRetry.current.append,historyRetry.current.scope)} className="inline-flex min-h-11 items-center px-2 underline">{at('إعادة محاولة سجل الأسعار')}</button>:null}
        lang={lang}/>
  </div>
}
