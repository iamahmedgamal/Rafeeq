import {useState} from 'react'
import {adminApi} from './api'
import {Button,Card} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import { failureText } from '../utils/failureText'
import {adminText,adminDir} from './adminI18n'
import { OFFICE_TOTAL } from '../data/officesIndex.js'
import { fmtNum } from './ui'

// One button that moves the bundled offices directory (OFFICE_TOTAL rows) out of the app bundle and into the database. The same shape
// as the school catalog sync: it writes and updates rows and never removes one, so it is safe to press twice - the
// second press writes nothing and says so. An office a person corrected or deleted from the dashboard is pinned and
// skipped: the sync cannot overwrite a correction or bring back a row that was taken out on purpose.
export default function OfficeCatalogSync({canEdit,lang='ar'}){
  const at=(s,v)=>adminText(lang,s,v)
  const [state,setState]=useState('idle'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
  const [review,setReview]=useState(null),[confirmError,setConfirmError]=useState('')
  const loadState=async()=>{
    if(busy)return
    setBusy(true);setError('')
    try{
      const result=await adminApi('/api/account',{action:'offices_catalog_state'},30000)
      if(!result.ok)throw new Error(result.error||at('حالة دليل المكاتب ما اتقرأتش.'))
      setState('ready')
      setReview({count:Number(result.count)||0,docsInCollection:result.docsInCollection,syncedAt:result.syncedAt||''})
    }catch(e){setState('error');setError(failureText(e, lang, at('حالة دليل المكاتب ما اتقرأتش. جرّب تاني.')))}
    finally{setBusy(false)}
  }
  const run=async()=>{
    if(busy)return
    setBusy(true);setConfirmError('');setMessage('')
    try{
      const result=await adminApi('/api/account',{action:'offices_catalog_sync'},120000)
      if(!result.ok)throw new Error(result.error||at('المزامنة ما اتأكدتش.'))
      setReview(null)
      setMessage(at('دليل المكاتب: {count} مكتب. جديد {created} · اتحدّث {updated} · من غير تغيير {unchanged} · اتعدّل أو اتشال من الداشبورد {pinned} (مش هيتلمسوا) · في السحابة ومش في النسخة {stale} (مش هيتشالوا).',{count:result.count,created:result.created||0,updated:result.updated||0,unchanged:result.unchanged||0,pinned:result.pinnedByDashboard||0,stale:result.staleNotDeleted||0}))
    }catch(e){setConfirmError(failureText(e, lang, at('المزامنة ما اتأكدتش.')))}
    finally{setBusy(false)}
  }
  const countText=state==='ready'&&review?(Number.isFinite(review.docsInCollection)?at('{docs} مستند في المجموعة · العدد المسجّل {count}',{docs:review.docsInCollection,count:review.count}):at('العدد المسجّل {count}',{count:review.count})):(state==='loading'?at('بيتقرأ…'):at('لسه ما اتقرأش عدد المكاتب على الخادم'))
  return <Card title={at('مزامنة دليل المكاتب')} subtitle={at('{total} مكتب في التطبيق بيتحوّلوا لمستند لكل مكتب في قاعدة البيانات. المزامنة بتضيف اللي ناقص وتحدّث اللي اتغيّر، ومش بتحذف حاجة.', { total: fmtNum(OFFICE_TOTAL, lang) })} actions={<Button disabled={busy} onClick={loadState}>{busy?at('بيتنفّذ…'):at('مزامنة الآن')}</Button>}>
    <p role="status" className="text-xs font-bold text-slate-600 dark:text-slate-300">{countText}</p>
    {message&&<p role="status" className="mt-2 rounded-xl bg-paper p-2 text-xs font-bold dark:bg-night">{message}</p>}
    {error&&<p role="alert" className="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300">{error}</p>}
    {state==='error'&&<p className="mt-1 text-xs">{at('العدد مش معروف لحد ما القراءة تنجح.')}</p>}
    <ConfirmModal dir={adminDir(lang)} open={!!review} title={at('مزامنة دليل المكاتب')} confirmText={at('ابدأ المزامنة')} cancelText={at('إلغاء')} confirmDisabled={busy} cancelDisabled={busy} error={confirmError} onCancel={()=>{if(!busy){setReview(null);setConfirmError('')}}} onConfirm={run} message={review?<span className="block space-y-2 break-words"><span className="block">{at('هيقرا دليل المكاتب المدمج ({total}) ويكتب سجل لكل مكتب في `officesDirectory`: اللي مش موجود بيتضاف، واللي اتغيّر محتواه بيتحدّث، واللي مطابق بيتخطّى.',{total:fmtNum(OFFICE_TOTAL,lang)})}</span><span className="block">{at('حاليًا على الخادم: {docs} · العدد المسجّل: {count}.',{docs:Number.isFinite(review.docsInCollection)?at('{docs} مستند',{docs:review.docsInCollection}):at('عدد المستندات مش مسجّل'),count:Number.isFinite(review.count)?review.count:at('مش مسجّل')})}</span><span className="block">{at('مفيش حذف: أي مكتب في السحابة ومش في النسخة هيفضل موجود.')}</span></span>:''}/>
  </Card>
}
