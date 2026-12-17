import {readVersionPage,mergeVersionEntries} from './versionPages'
import { errorText } from './serverErrorText'
import { arDateTime } from '../utils/dateFormat.js'
import {afterRefChange} from './packAutoPublish'
import {useEffect,useRef,useState} from 'react'
import {collection,doc,getDocFromServer,runTransaction,serverTimestamp} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {commitTransportChange,transportRestoreSnapshot} from './transportHistory.js'
import {Button,Card,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import {adminDir,adminText} from './adminI18n'
export default function TransportHistory({canEdit,collectionName,disabled,onChanged,onBusyChange,onReviewChange,scopeLabel,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const[id,setId]=useState(''),[history,setHistory]=useState(null),[state,setState]=useState('idle'),[review,setReview]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const epoch=useRef(0),lock=useRef(false)
 useEffect(()=>{onReviewChange?.(!!review);return()=>onReviewChange?.(false)},[review,onReviewChange])
 useEffect(()=>()=>{epoch.current++},[])
 const load=async(append=false)=>{
  if(disabled||lock.current||review)return
  const guideId=append?history?.id:id.trim()
  if(!guideId||guideId.includes('/')){setError(at('اكتب هوية سجل واحدة بدون شرطة مائلة.'));return}
  lock.current=true;const request=++epoch.current;setState('loading');setError('')
  try{
   const current=append?null:await getDocFromServer(doc(db,collectionName,guideId)),page=await readVersionPage({collectionName:'transportVersions',field:'targetKey',target:collectionName+':'+guideId,after:append?history?.cursor:null})
   if(request!==epoch.current)return
   setHistory(previous=>({id:guideId,current:append?previous.current:current.exists()?current.data():null,entries:append?mergeVersionEntries(previous.entries,page.entries):page.entries,cursor:page.cursor,more:page.more}));setState('ready')
  }catch{if(request===epoch.current){setState('error');setError(at('تعذر تحميل دفعة التاريخ من الخادم. السجلات السابقة والمؤشر محفوظين، أعد المحاولة.'))}}finally{lock.current=false}
 }
 const propose=entry=>{try{setReview({entry,after:transportRestoreSnapshot(entry.data,lang)});setError('')}catch(e){setError(errorText(lang, e, at('تعذر تنفيذ الطلب.'), at))}}
 const restore=async()=>{if(lock.current||!review||!history||disabled||!canEdit||error)return;lock.current=true;setBusy(true);onBusyChange?.(true);try{const approved=review;await runTransaction(db,transaction=>commitTransportChange({lang,transaction,collectionName,ref:doc(db,collectionName,history.id),versionRef:doc(collection(db,'transportVersions')),auditRef:doc(collection(db,'auditLog')),expected:history.current,after:approved.after,action:'restore',actor:auth.currentUser?.email||'',timestamp:serverTimestamp(),restoreRef:doc(db,'transportVersions',approved.entry.id),restoreSource:approved.entry.data}));afterRefChange(collectionName);setReview(null);setHistory(null);setState('idle');onChanged?.(at('اترجعت الحالة السابقة للسجل واتحفظ تاريخ جديد. ده مش تحقق جديد أو مسح لتاريخ السجل.'))}catch(e){setError(errorText(lang, e, at('تعذر الاستعادة. مفيش تغيير مؤكد.'), at))}finally{lock.current=false;setBusy(false);onBusyChange?.(false)}}
 return <Card title={scopeLabel?at('تاريخ سجل {scope} واستعادة نسخة',{scope:scopeLabel}):at('تاريخ سجل واستعادة نسخة')}><p className="text-xs leading-6">{at('النسخ الفردية الجديدة تشمل الحفظ والإزالة والاستعادة. اكتب الهوية لفتح سجل محذوفة كمان. التاريخ القديم قبل دعم النسخ مش بيتكون بأثر رجعي. الاستعادة ترجع الحالة كاملة، بما فيها الحقول الإضافية، ومش اعتماد جديد للمعلومة.')}</p><label className="grid gap-1 text-sm">{at('هوية السجل للتاريخ')}<input aria-label={at('هوية السجل للتاريخ')} className={inputCls} value={id} disabled={busy||!!review||disabled||state==='loading'} onChange={e=>setId(e.target.value)}/></label><Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>load(false)}>{at('تحميل تاريخ السجل')}</Button>{state==='loading'&&<p role="status">{at('جاري تحميل التاريخ…')}</p>}{error&&!review&&<p role="alert">{error}</p>}{history&&<div className="space-y-3"><p className="text-xs">{at('الحالة الحالية: {name}',{name:history.current?.route||at('لا يوجد سجل سحابي، السجلات المدمجة قد يظل ظاهرًا.')})}</p>{!history.entries.length&&<p>{at('مفيش نسخ فردية محفوظة للهوية دي.')}</p>}<p>{at('محمّل {n} نسخة. ترتيب ثابت بالهوية، مش الأحدث. كل دفعة 50 نسخة والقراءة مش لقطة ثابتة لكل التاريخ.',{n:history.entries.length})}</p>{history.entries.map(entry=><div key={entry.id} className="rounded-xl border p-3 text-xs space-y-2"><p>{entry.data.action} · {arDateTime(entry.data.archivedAt?.toDate?.(),{lang})||at('تاريخ غير متاح')}</p><p>{entry.data.by}</p><details><summary>{at('تفاصيل الحالة قبل وبعد')}</summary><pre dir="ltr" className="whitespace-pre-wrap break-all text-left">{JSON.stringify({before:entry.data.before,after:entry.data.after},null,2)}</pre></details>{canEdit&&entry.data.schemaVersion===1&&<Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>propose(entry)}>{at('مراجعة استعادة السجل قبل هذا التعديل')}</Button>}</div>)}{history.more&&<Button disabled={disabled||busy||!!review||state==='loading'} onClick={()=>load(true)}>{at('تحميل 50 نسخة أخرى')}</Button>}</div>}<ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at('مراجعة استعادة السجل')} confirmText={at('تأكيد استعادة السجل')} confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy){setReview(null);setError('')}}} onConfirm={restore} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-all"><bdi className="block">{history?.id}</bdi><span className="block">{at('الحالي: {name}',{name:history?.current?.route||at('لا يوجد سجل سحابي')})}</span><span className="block">{at('الاستعادة: {name}',{name:review?.after?.route||at('إزالة السجل السحابي والرجوع للدليل الأساسي لو موجود')})}</span><span className="block">{at('الاستعادة كاملة وليست تحققًا جديدًا. أي تغيير متزامن يوقفها. النسخة الحالية والتدقيق يتحفظوا مع الاستعادة أو مفيش تغيير.')}</span><span dir="ltr" className="block whitespace-pre-wrap text-left">{JSON.stringify(review?.after,null,2)}</span></span>}/></Card>
}
