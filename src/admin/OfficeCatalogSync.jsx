import {useState} from 'react'
import {adminApi} from './api'
import {Button,Card} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import { failureText } from '../utils/failureText'

// One button that moves the 4444-row offices directory out of the app bundle and into the database. The same shape
// as the school catalog sync: it writes and updates rows and never removes one, so it is safe to press twice - the
// second press writes nothing and says so.
export default function OfficeCatalogSync({canEdit}){
  const [state,setState]=useState('idle'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
  const [review,setReview]=useState(null),[confirmError,setConfirmError]=useState('')
  const loadState=async()=>{
    if(busy)return
    setBusy(true);setError('')
    try{
      const result=await adminApi('/api/account',{action:'offices_catalog_state'},30000)
      if(!result.ok)throw new Error(result.error||'حالة دليل المكاتب ما اتقرأتش.')
      setState('ready')
      setReview({count:Number(result.count)||0,docsInCollection:result.docsInCollection,syncedAt:result.syncedAt||''})
    }catch(e){setState('error');setError(failureText(e, 'ar', 'حالة دليل المكاتب ما اتقرأتش. جرّب تاني.'))}
    finally{setBusy(false)}
  }
  const run=async()=>{
    if(busy)return
    setBusy(true);setConfirmError('');setMessage('')
    try{
      const result=await adminApi('/api/account',{action:'offices_catalog_sync'},120000)
      if(!result.ok)throw new Error(result.error||'المزامنة ما اتأكدتش.')
      setReview(null)
      setMessage(`دليل المكاتب: ${result.count} مكتب. جديد ${result.created||0} · اتحدّث ${result.updated||0} · من غير تغيير ${result.unchanged||0} · في السحابة ومش في النسخة ${result.staleNotDeleted||0} (مش هيتشالوا).`)
    }catch(e){setConfirmError(failureText(e, 'ar', 'المزامنة ما اتأكدتش.'))}
    finally{setBusy(false)}
  }
  const countText=state==='ready'&&review?(Number.isFinite(review.docsInCollection)?`${review.docsInCollection} مستند في المجموعة · العدد المسجّل ${review.count}`:`العدد المسجّل ${review.count}`):(state==='loading'?'بيتقرأ…':'لسه ما اتقرأش عدد المكاتب على الخادم')
  return <Card title="مزامنة دليل المكاتب" subtitle="4444 مكتب في التطبيق بيتحوّلوا لمستند لكل مكتب في قاعدة البيانات. المزامنة بتضيف اللي ناقص وتحدّث اللي اتغيّر، ومش بتحذف حاجة." actions={<Button disabled={busy} onClick={loadState}>{busy?'بيتنفّذ…':'مزامنة الآن'}</Button>}>
    <p role="status" className="text-xs font-bold text-slate-600 dark:text-slate-300">{countText}</p>
    {message&&<p role="status" className="mt-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{message}</p>}
    {error&&<p role="alert" className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300">{error}</p>}
    {state==='error'&&<p className="mt-1 text-xs">العدد مش معروف لحد ما القراءة تنجح.</p>}
    <ConfirmModal open={!!review} title="مزامنة دليل المكاتب" confirmText="ابدأ المزامنة" cancelText="إلغاء" confirmDisabled={busy} cancelDisabled={busy} error={confirmError} onCancel={()=>{if(!busy){setReview(null);setConfirmError('')}}} onConfirm={run} message={review?<span className="block space-y-2 break-words"><span className="block">هيقرا دليل المكاتب المدمج (4444) ويكتب سجل لكل مكتب في `officesDirectory`: اللي مش موجود بيتضاف، واللي اتغيّر محتواه بيتحدّث، واللي مطابق بيتخطّى.</span><span className="block">حاليًا على الخادم: {Number.isFinite(review.docsInCollection)?`${review.docsInCollection} مستند`:'عدد المستندات مش مسجّل'} · العدد المسجّل: {Number.isFinite(review.count)?review.count:'مش مسجّل'}.</span><span className="block">مفيش حذف: أي مكتب في السحابة ومش في النسخة هيفضل موجود.</span></span>:''}/>
  </Card>
}
