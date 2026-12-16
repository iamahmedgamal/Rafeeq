import {useState} from 'react'
import {collection,doc,runTransaction,serverTimestamp} from 'firebase/firestore'
import {db,auth} from '../firebase'
import {PUBLIC_BUSES} from '../data/transit'
import {correctionArrival,correctionDraftProblem} from '../utils/busCatalog'
import {apiUrl} from '../utils/apiBase'
import {commitTransportChange} from './transportHistory.js'
import {afterRefChange} from './packAutoPublish'
import {Button,Card,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import DateInput from '../components/ui/DateInput.jsx'

// A bundled row has no cloud record, so until now there was nothing in the dashboard to click to correct one: the editor
// could only edit a cloud row that already existed, and transitData is empty. This panel starts from the bundled row
// itself. It asks for the document date and the source link because the correction has to bring its own evidence - 196
// bundled rows carry no date and 128 carry an http source - and it fills them in only when the row already has them.
const norm = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
const searchKey = (value) => norm(value).toLowerCase()

export default function AdminBundledBusCorrection({disabled}){
 const [q,setQ]=useState(''),[picked,setPicked]=useState(null),[form,setForm]=useState(null),[review,setReview]=useState(false),[saved,setSaved]=useState(null),[publish,setPublish]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const needle=searchKey(q)
 const results=needle?PUBLIC_BUSES.filter(row=>[row.no,row.type,row.route].some(value=>searchKey(value).includes(needle))).slice(0,20):[]
 const sameNumber=(row)=>PUBLIC_BUSES.filter(other=>other.no===row.no)
 const start=(row)=>{setPicked(row);setSaved(null);setError('');setForm({route:row.route||'',sourceDocumentDate:/^\d{4}-\d{2}-\d{2}$/.test(String(row.sourceDocumentDate||''))?row.sourceDocumentDate:'',sourceUrl:/^https:\/\//.test(String(row.source||''))?row.source:'',note:row.note||''})}
 const problem=form?correctionDraftProblem(form):{}
 const blocked=Object.keys(problem).length>0
 const after=()=>({type:'bus',id:picked.id,no:picked.no,targetNo:picked.no,route:String(form.route).trim(),source:String(form.sourceUrl).trim(),sourceDocumentDate:String(form.sourceDocumentDate).trim(),note:String(form.note||'').trim(),currentOperationConfirmed:false,contentEdit:{sourceUrl:String(form.sourceUrl).trim(),sourceDate:String(form.sourceDocumentDate).trim(),fields:['route'],verification:'unconfirmed'}})
 // Saving publishes: afterRefChange asks the server to republish the class, so the honest sentence is «خلال دقايق», and
 // the panel then watches the manifest it just asked to change instead of promising a result it has not read.
 const manifestAt=async()=>{try{const r=await fetch(apiUrl('/api/account?action=pack_manifest'),{cache:'no-store'});const j=await r.json();return typeof j?.publishedAt==='string'?j.publishedAt:null}catch{return null}}
 const save=async()=>{if(busy||!review||blocked)return;setBusy(true);setError('');try{const value=after();const before=await manifestAt();await runTransaction(db,transaction=>commitTransportChange({transaction,collectionName:'transitData',versionRef:doc(collection(db,'transportVersions')),ref:doc(collection(db,'transitData'),picked.id),auditRef:doc(collection(db,'auditLog')),expected:null,after:value,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));afterRefChange('transitData');setSaved({row:value,arrival:correctionArrival(PUBLIC_BUSES,value,[value])});setReview(false);setPublish({state:'waiting'});for(let n=0;n<12;n++){await new Promise(r=>setTimeout(r,10000));const now=await manifestAt();if(now&&now!==before){setPublish({state:'live',at:now});break}if(n===11)setPublish({state:'pending',at:now})}}catch(e){setError(e.message||'تعذر الحفظ. المسودة موجودة.')}finally{setBusy(false)}}
 return <Card title="صحّح صف مدمج" subtitle="تصحيح صف من الحزمة المدمجة من غير بناء نسخة. الحفظ بيسجّل إدخال يدوي غير مؤكد، والتطبيق بياخده بعد النشر.">
  <label className="grid gap-1 text-sm">ابحث برقم الخط أو المشغّل أو المسار<input aria-label="ابحث في الصفوف المدمجة" className={inputCls} type="search" value={q} onChange={e=>{setQ(e.target.value);setPicked(null);setForm(null);setSaved(null)}}/></label>
  {needle&&!results.length&&<p role="status" className="text-xs">مفيش صف مدمج بالرقم أو الاسم ده.</p>}
  {!!results.length&&<ul className="space-y-2">{results.map(row=>{const hidden=row.hidden===true,dupes=sameNumber(row)
    return <li key={row.id} data-testid="bundled-row" className="space-y-1 rounded-xl border border-line p-2 text-xs dark:border-night-line">
     <p className="font-bold">{row.no} · {row.type}</p>
     <p className="text-slate-600 dark:text-slate-300">{norm(row.route).slice(0,160)}</p>
     <p dir="ltr" className="break-all text-[11px] text-slate-500">{row.id}</p>
     {hidden?<p data-testid="bundled-row-hidden" className="font-bold text-amber-800 dark:text-amber-200">صف مخفي، مالوش مصدر. مفيش تصحيح لحد ما يبقى ليه مصدر.</p>
      :dupes.length>1?<div className="space-y-1"><p data-testid="bundled-row-duplicate" className="font-bold text-amber-800 dark:text-amber-200">الرقم ده مطبوع في {dupes.length} صفوف. اختار الصف اللي هتصحّحه:</p><div className="flex flex-wrap gap-1">{dupes.map(other=><Button key={other.id} size="sm" disabled={disabled||busy} onClick={()=>start(other)}>{other.id}</Button>)}</div></div>
      :<Button size="sm" disabled={disabled||busy} onClick={()=>start(row)}>صحّح الصف المدمج</Button>}
    </li>})}</ul>}
  {picked&&form&&<fieldset disabled={disabled||busy} className="my-3 min-w-0 space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
   <legend className="text-sm font-bold">تصحيح: {picked.no} · {picked.type}</legend>
   <label className="grid gap-1 text-sm">المسار<textarea aria-label="المسار" rows={3} className={inputCls} value={form.route} onChange={e=>setForm(old=>({...old,route:e.target.value}))}/>{problem.route&&<span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{problem.route}</span>}</label>
   <label className="grid gap-1 text-sm">تاريخ المستند<DateInput aria-label="تاريخ المستند" className={inputCls} value={form.sourceDocumentDate} onChange={e=>setForm(old=>({...old,sourceDocumentDate:e.target.value}))}/>{problem.sourceDocumentDate&&<span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{problem.sourceDocumentDate}</span>}</label>
   <label className="grid gap-1 text-sm">رابط المصدر HTTPS<input aria-label="رابط المصدر" dir="ltr" className={inputCls} value={form.sourceUrl} onChange={e=>setForm(old=>({...old,sourceUrl:e.target.value}))}/>{problem.sourceUrl&&<span role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{problem.sourceUrl}</span>}</label>
   <label className="grid gap-1 text-sm">ملاحظة<input aria-label="ملاحظة" className={inputCls} value={form.note} onChange={e=>setForm(old=>({...old,note:e.target.value}))}/></label>
   <p className="text-xs">الرقم المستهدف ثابت: {picked.no}. التصحيح مش مراجعة جديدة للوثيقة القديمة، ومش تأكيد للأجرة أو المواعيد أو التشغيل.</p>
   <Button disabled={blocked||disabled||busy} onClick={()=>setReview(true)}>مراجعة التصحيح</Button>
   {blocked&&<p role="status" className="text-xs">لسه فيه حقل ناقص أو غلط. الزرار مش هيتفعّل غير لما يتظبط.</p>}
  </fieldset>}
  {error&&!review&&<p role="alert">{error}</p>}
  {saved&&<div role="status" data-testid="correction-saved" className="my-3 space-y-1 rounded-xl border border-line p-3 text-sm dark:border-night-line">
   <p className="font-bold">اتحفظ. هيظهر للمستخدمين خلال دقايق.</p>
   <p data-testid="correction-publish">{publish?.state==='live'?'ظهر للمستخدمين · آخر نشر '+publish.at:publish?.state==='pending'?'لسه. المنيفست ما اتغيّرش لحد دلوقتي — التحديث هيكمّل لوحده.':'بيقرأ المنيفست…'}</p>
   <p data-testid="correction-arrival">وضع الوصول للتطبيق: {saved.arrival.message}</p>
   <p className="text-xs text-slate-500">الهوية: <bdi dir="ltr">{saved.row.id}</bdi> · المسار الجديد: {saved.row.route}</p>
  </div>}
  <ConfirmModal open={!!review} title="مراجعة تصحيح صف مدمج" confirmText="تأكيد حفظ التصحيح" confirmDisabled={busy||blocked} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy){setReview(false);setError('')}}} onConfirm={save} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words">
   <bdi className="block">{picked?.id}</bdi>
   <span className="block">الصف: {picked?.no} · {picked?.type}</span>
   <span className="block">المسار قبل: {picked?.route||'غير مذكور'} · بعد: {form?.route}</span>
   <span className="block">تاريخ المستند: {form?.sourceDocumentDate}</span>
   <bdi className="block">{form?.sourceUrl}</bdi>
   <span className="block">الحفظ بيسجّل إدخال يدوي غير مؤكد. الحفظ مش معناه إن التغيير وصل للمستخدمين.</span>
  </span>}/>
 </Card>
}
