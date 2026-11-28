import {readVersionPage,mergeVersionEntries} from './versionPages'
import { dmyTime } from '../utils/dateFormat.js'
import {invalidateRefCache} from '../utils/refCache'
import {useEffect,useRef,useState} from 'react'
import {collection,doc,getDocFromServer,runTransaction,serverTimestamp} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {commitTransportChange,transportRestoreSnapshot} from './transportHistory.js'
import {Button,Card,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
export default function TransportHistory({canEdit,collectionName,disabled,onChanged,onBusyChange,onReviewChange}){
 const[id,setId]=useState(''),[history,setHistory]=useState(null),[state,setState]=useState('idle'),[review,setReview]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const epoch=useRef(0),lock=useRef(false)
 useEffect(()=>{onReviewChange?.(!!review);return()=>onReviewChange?.(false)},[review,onReviewChange])
 useEffect(()=>()=>{epoch.current++},[])
 const load=async(append=false)=>{
  if(disabled||lock.current||review)return
  const guideId=append?history?.id:id.trim()
  if(!guideId||guideId.includes('/')){setError('اكتب هوية سجل واحدة بدون شرطة مائلة.');return}
  lock.current=true;const request=++epoch.current;setState('loading');setError('')
  try{
   const current=append?null:await getDocFromServer(doc(db,collectionName,guideId)),page=await readVersionPage({collectionName:'transportVersions',field:'targetKey',target:collectionName+':'+guideId,after:append?history?.cursor:null})
   if(request!==epoch.current)return
   setHistory(previous=>({id:guideId,current:append?previous.current:current.exists()?current.data():null,entries:append?mergeVersionEntries(previous.entries,page.entries):page.entries,cursor:page.cursor,more:page.more}));setState('ready')
  }catch{if(request===epoch.current){setState('error');setError('تعذر تحميل دفعة التاريخ من الخادم. السجلات السابقة والمؤشر محفوظين، أعد المحاولة.')}}finally{lock.current=false}
 }
 const propose=entry=>{try{setReview({entry,after:transportRestoreSnapshot(entry.data)});setError('')}catch(e){setError(e.message)}}
 const restore=async()=>{if(lock.current||!review||!history||disabled||!canEdit||error)return;lock.current=true;setBusy(true);onBusyChange?.(true);try{const approved=review;await runTransaction(db,transaction=>commitTransportChange({transaction,collectionName,ref:doc(db,collectionName,history.id),versionRef:doc(collection(db,'transportVersions')),auditRef:doc(collection(db,'auditLog')),expected:history.current,after:approved.after,action:'restore',actor:auth.currentUser?.email||'',timestamp:serverTimestamp(),restoreRef:doc(db,'transportVersions',approved.entry.id),restoreSource:approved.entry.data}));invalidateRefCache(collectionName);setReview(null);setHistory(null);setState('idle');onChanged?.('اترجعت الحالة السابقة للسجل واتحفظ تاريخ جديد. ده مش تحقق جديد أو مسح لتاريخ السجل.')}catch(e){setError(e.message||'تعذر الاستعادة. مفيش تغيير مؤكد.')}finally{lock.current=false;setBusy(false);onBusyChange?.(false)}}
 return <Card title="تاريخ سجل واستعادة نسخة"><p className="text-xs leading-6">النسخ الفردية الجديدة تشمل الحفظ والإزالة والاستعادة. اكتب الهوية لفتح سجل محذوفة كمان. التاريخ القديم قبل دعم النسخ مش بيتكون بأثر رجعي. الاستعادة ترجع الحالة كاملة، بما فيها الحقول الإضافية، ومش اعتماد جديد للمعلومة.</p><label className="grid gap-1 text-sm">هوية السجل للتاريخ<input aria-label="هوية السجل للتاريخ" className={inputCls} value={id} disabled={busy||!!review||disabled||state==='loading'} onChange={e=>setId(e.target.value)}/></label><Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>load(false)}>تحميل تاريخ السجل</Button>{state==='loading'&&<p role="status">جاري تحميل التاريخ…</p>}{error&&!review&&<p role="alert">{error}</p>}{history&&<div className="space-y-3"><p className="text-xs">الحالة الحالية: {history.current?.route||'لا يوجد سجل سحابي، السجلات المدمجة قد يظل ظاهرًا.'}</p>{!history.entries.length&&<p>مفيش نسخ فردية محفوظة للهوية دي.</p>}<p>محمّل {history.entries.length} نسخة. ترتيب ثابت بالهوية، مش الأحدث. كل دفعة50 نسخة والقراءة مش لقطة ثابتة لكل التاريخ.</p>{history.entries.map(entry=><div key={entry.id} className="rounded-xl border p-3 text-xs space-y-2"><p>{entry.data.action} · {dmyTime(entry.data.archivedAt?.toDate?.())||'تاريخ غير متاح'}</p><p>{entry.data.by}</p><details><summary>تفاصيل الحالة قبل وبعد</summary><pre dir="ltr" className="whitespace-pre-wrap break-all text-left">{JSON.stringify({before:entry.data.before,after:entry.data.after},null,2)}</pre></details>{canEdit&&entry.data.schemaVersion===1&&<Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>propose(entry)}>مراجعة استعادة السجل قبل هذا التعديل</Button>}</div>)}{history.more&&<Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>load(true)}>تحميل 50 نسخة أخرى</Button>}</div>}<ConfirmModal open={!!review} title="مراجعة استعادة السجل" confirmText="تأكيد استعادة السجل" confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy){setReview(null);setError('')}}} onConfirm={restore} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-all"><bdi className="block">{history?.id}</bdi><span className="block">الحالي: {history?.current?.route||'لا يوجد سجل سحابي'}</span><span className="block">الاستعادة: {review?.after?.route||'إزالة السجل السحابي والرجوع للدليل الأساسي لو موجود'}</span><span className="block">الاستعادة كاملة وليست تحققًا جديدًا. أي تغيير متزامن يوقفها. النسخة الحالية والتدقيق يتحفظوا مع الاستعادة أو مفيش تغيير.</span><span dir="ltr" className="block whitespace-pre-wrap text-left">{JSON.stringify(review?.after,null,2)}</span></span>}/></Card>
}
