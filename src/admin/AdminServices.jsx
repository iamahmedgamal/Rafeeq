import {useEffect,useRef,useState} from 'react'
import {collection,doc,getDocsFromServer,runTransaction,serverTimestamp} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {BUILTIN} from '../data/services'
import {invalidateRefCache} from '../utils/refCache'
import {EMPTY_SERVICE_FORM,serviceForm,serviceDraft,sameService,validServiceEditorRow,serviceEditorCatalog,filterServiceEditorRows} from './serviceEditor'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {Button,Card,Field,inputCls,textareaCls} from './ui'
import {useModal} from '../utils/useModal'
import ConfirmModal from '../components/ui/ConfirmModal'
const labels={name:'اسم الخدمة',online:'هل تتم أونلاين؟',docs:'الأوراق (سطر لكل ورقة)',steps:'الخطوات (سطر لكل خطوة)',fees:'الرسوم (البند:السعر في كل سطر)',link:'الرابط الرسمي',source:'مصدر الإدخال',note:'ملاحظة'}
export default function AdminServices({canEdit}){
 const[rows,setRows]=useState([]),[state,setState]=useState('loading'),[form,setForm]=useState(EMPTY_SERVICE_FORM),[picked,setPicked]=useState(null),[review,setReview]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[search,setSearch]=useState(''),[scope,setScope]=useState('all')
 const catalog=serviceEditorCatalog(BUILTIN,rows),shown=filterServiceEditorRows(catalog,search,scope)
 const lock=useRef(false),baseline=picked?{...(BUILTIN.find(row=>row.id===picked.id)||{}),...picked.data}:null,dirty=!sameService(form,serviceForm(baseline))
 useAdminDraftProtection(dirty,busy)
 const abandon=()=>!busy&&(!dirty||window.confirm('عندك مسودة غير محفوظة. تسيبها؟'))
 const load=async()=>{setState('loading');try{const snap=await getDocsFromServer(collection(db,'services'));setRows(snap.docs.map(s=>({id:s.id,data:s.data()})));setState('ready')}catch{setState('error')}}
 useEffect(()=>{load()},[])
 const clear=()=>{setPicked(null);setForm(EMPTY_SERVICE_FORM)}
 const choose=row=>{if(!validServiceEditorRow(row?.data)){setMessage('السجل فيه بيانات غير مدعومة. مفيش تعديل قبل مراجعة البنية، علشان ما نفقدش بيانات.');return}if(abandon()){setPicked(row);setForm(serviceForm(row?{...(BUILTIN.find(x=>x.id===row.id)||{}),...row.data}:null));setMessage('');setError('')}}
 const propose=()=>{setError('');try{const draft=serviceDraft(form,baseline);if(!draft){setMessage('مفيش تغيير.');return}const ref=picked?doc(db,'services',picked.id):doc(collection(db,'services'));setReview({kind:'save',ref,expected:picked?.data||null,before:baseline,draft});}catch(e){setMessage(e.message)}}
 const remove=row=>{if(!abandon())return;setError('');setReview({kind:'delete',ref:doc(db,'services',row.id),expected:row.data})}
 const confirm=async()=>{
  if(lock.current||!review||!canEdit)return;lock.current=true;setBusy(true);setError('')
  try{await runTransaction(db,async tx=>{const current=await tx.get(review.ref);if(!sameService(current.exists()?current.data():null,review.expected))throw Error('السجل اتغيّر من نسخة تانية. ألغِ المراجعة وحدّث البيانات، وبعدها اختار السجل من جديد. مسودتك لسه موجودة.')
   const auditRef=doc(collection(db,'auditLog'))
   if(review.kind==='delete')tx.delete(review.ref)
   else tx.set(review.ref,{...(review.expected||{}),...review.draft.patch})
   tx.set(auditRef,{action:review.kind==='delete'?'service_override_remove':'service_edit',target:review.ref.id,detail:review.kind==='delete'?(review.expected.name||review.ref.id):review.draft.patch.name,by:auth.currentUser?.email||'',ts:serverTimestamp()})
  });invalidateRefCache('services');setReview(null);clear();setMessage(review.kind==='delete'?'اتشال السجل السحابي. ده مش مسح الدليل الأساسي أو سجل التدقيق.':'اتحفظ الإدخال كغير مؤكد، مع الاحتفاظ بالحقول غير المعروضة.');await load()
  }catch(e){setError(e.message||'تعذر الحفظ. راجع المصدر قبل إعادة المحاولة.')}finally{lock.current=false;setBusy(false)}
 }
 const seed=()=>{if(!abandon())return;setReview({kind:'seed'})}
 const confirmSeed=async()=>{if(lock.current||!canEdit)return;lock.current=true;setBusy(true);setError('');try{const count=await runTransaction(db,async tx=>{const refs=BUILTIN.map(x=>doc(db,'services',x.id)),snap=await Promise.all(refs.map(ref=>tx.get(ref)));let n=0;snap.forEach((s,i)=>{if(!s.exists()){tx.set(refs[i],BUILTIN[i]);n++}});tx.set(doc(collection(db,'auditLog')),{action:'service_seed_missing',count:n,by:auth.currentUser?.email||'',ts:serverTimestamp()});return n});setReview(null);setMessage(`اتضاف ${count} سجل ناقص. السجلات الموجودة ما اتغيّرتش.`);invalidateRefCache('services');await load()}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}}
 return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">الخدمات الحكومية</h2><Button disabled={busy||state==='loading'} onClick={()=>{if(abandon())load()}}>تحديث قائمة الخدمات</Button></div>
 <p className="text-xs leading-6">التعديل إدخال غير مؤكد، مش اعتماد رسمي. الحقول غير المعروضة بتفضل موجودة. إزالة السجل السحابي لخدمة أساسية بترجع بيانات الدليل المدمج، ومش بتخفي الخدمة من التطبيق.</p>
 {canEdit&&<Card title={picked?'تعديل خدمة':'إضافة خدمة'}><p className="mb-3 break-all text-xs" dir="ltr">{picked?.id||'هوية جديدة عند المراجعة'}</p><fieldset disabled={busy||state!=='ready'} className="grid gap-3">{Object.entries(labels).map(([key,label])=><Field key={key} label={label}>{['docs','steps','fees','note','online'].includes(key)?<textarea aria-label={label} rows={key==='note'?2:3} className={textareaCls} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/>:<input aria-label={label} dir={key==='link'?'ltr':undefined} className={inputCls} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</Field>)}<div className="flex flex-wrap gap-2"><Button variant="primary" onClick={propose}>مراجعة الخدمة قبل الحفظ</Button><Button onClick={()=>{if(abandon())clear()}}>مسودة جديدة / إلغاء التعديل</Button><Button onClick={seed}>إضافة الخدمات الأساسية الناقصة</Button></div></fieldset></Card>}
 {message&&<p role="status" className="rounded-xl border p-3 text-sm">{message}</p>}{state==='loading'&&<p role="status">جاري تحميل الخدمات من الخادم…</p>}{state==='error'&&<p role="alert">المصدر غير متاح. الحفظ مقفول، والمسودة محفوظة في الشاشة. جرّب تحديث القائمة.</p>}{state==='ready'&&!rows.length&&<p>مفيش سجلات سحابية. تقدر تختار أي خدمة أساسية وتراجع تعديلها مباشرة، من غير إضافة الدليل كله.</p>}
 {state==='ready'&&<div className="space-y-2"><div className="grid gap-2 sm:grid-cols-2"><Field label="بحث الخدمات بالاسم أو الهوية"><input aria-label="بحث الخدمات بالاسم أو الهوية" className={inputCls} value={search} onChange={e=>setSearch(e.target.value)}/></Field><Field label="نوع السجل"><select aria-label="نوع السجل" className={inputCls} value={scope} onChange={e=>setScope(e.target.value)}><option value="all">كل الخدمات</option><option value="remote">سجلات سحابية</option><option value="builtin">أساسية بدون تعديل سحابي</option></select></Field></div><p role="status" className="text-xs">ظاهر {shown.length} من {catalog.length} خدمة · السجلات السحابية {rows.length}</p>{!shown.length&&<p>مفيش خدمة مطابقة. جرّب اسم أو هوية تانية، أو غيّر نوع السجل.</p>}</div>}
 {state==='ready'&&shown.map(row=><Card key={row.id}><div className="flex min-w-0 flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="break-words font-bold">{row.effective.name||row.id}</p><p className="break-all text-xs" dir="ltr">{row.id}</p><p className="text-xs text-slate-500 dark:text-slate-400">{row.data?'سجل سحابي':'دليل أساسي، بدون سجل سحابي'}</p></div>{canEdit&&<div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={()=>choose(row)}>تعديل {row.effective.name||row.id}</Button>{row.data&&<Button disabled={busy} onClick={()=>remove(row)}>إزالة السجل السحابي: {row.effective.name||row.id}</Button>}</div>}</div></Card>)}
 <ConfirmModal open={review?.kind==='delete'||review?.kind==='seed'} title={review?.kind==='seed'?'إضافة السجلات الأساسية الناقصة':`إزالة السجل السحابي: ${review?.expected?.name||''}`} message={review?.kind==='seed'?'هنضيف السجلات الناقصة فقط. أي سجل موجود هيفضل زي ما هو.':`الهوية: ${review?.ref?.id||''}. ${BUILTIN.some(x=>x.id===review?.ref?.id)?'الخدمة الأساسية هترجع من الدليل المدمج.':'السجل المضاف هيتشال من الدليل السحابي.'} سجل التدقيق هيفضل محفوظًا.`} danger={review?.kind==='delete'} confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy)setReview(null)}} onConfirm={review?.kind==='seed'?confirmSeed:confirm}/>
 {review?.kind==='save'&&<ServiceReview review={review} busy={busy} error={error} cancel={()=>{if(!busy)setReview(null)}} confirm={confirm}/>}
 </div>
}
function ServiceReview({review,busy,error,cancel,confirm}){
 const panel=useModal(true,()=>{if(!busy)cancel()})
 return <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-3" role="presentation"><div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="مراجعة تغييرات الخدمة" className="rf-dialog-panel flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl bg-white p-4 dark:bg-night-2"><h3 className="mb-2 font-bold">مراجعة تغييرات الخدمة</h3><p className="break-all text-xs" dir="ltr">{review.ref.id}</p><div className="min-h-0 flex-1 space-y-3 overflow-y-auto py-3">{review.draft.changed.map(key=><div key={key} className="rounded-xl border p-3 text-xs"><h4 className="font-bold">{labels[key]}</h4><ServiceValue label="قبل" value={key==='source'?(review.before?.contentEdit?.source||review.before?.source||''):review.before?.[key]??''}/><ServiceValue label="بعد" value={key==='source'?review.draft.patch.contentEdit.source:review.draft.patch[key]}/></div>)}<p className="text-xs leading-6">المصدر يخص الإدخال اليدوي بس. الحفظ بيلغي نطاق المراجعة القديم للحقول، ومش بيحوّل الأرقام لرسوم رسمية. الحقول غير المعروضة والتاريخ الأصلي بيفضلوا موجودين.</p></div>{error&&<p role="alert" className="py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}<div className="flex gap-2 border-t pt-3"><Button disabled={busy||!!error} variant="primary" data-modal-initial-focus="" onClick={confirm}>{busy?'جاري الحفظ…':'تأكيد حفظ الخدمة'}</Button><Button disabled={busy} onClick={cancel}>إلغاء المراجعة</Button></div></div></div>
}

function ServiceValue({label,value}){
 const feeStates={current:'مؤرّخ حسب المصدر القديم',unconfirmed:'غير مؤكد',undated:'بدون تاريخ',conflict:'تعارض'}
 return <div className="mt-1 whitespace-pre-wrap break-words"><span className="font-bold">{label}: </span>{Array.isArray(value)?<ul className="list-inside list-disc space-y-1">{value.map((row,i)=><li key={i}>{row&&typeof row==='object'?`${row.label}: ${row.price} (${feeStates[row.state]||'غير مؤكد'})`:String(row)}</li>)}</ul>:String(value||'فارغ')}</div>
}
