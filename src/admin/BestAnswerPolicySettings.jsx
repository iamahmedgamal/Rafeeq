import {useEffect,useRef,useState} from 'react'
import {adminApi} from './api'
import {Button,Card,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {versionPublishedAt} from './versionRowText'
import { adminDir, adminText } from './adminI18n'
export default function BestAnswerPolicySettings({lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const [source,setSource]=useState(null),[draft,setDraft]=useState(null),[busy,setBusy]=useState(false)
 const [readState,setReadState]=useState('reading'),[message,setMessage]=useState(''),[review,setReview]=useState(null),[error,setError]=useState('')
 const lock=useRef(false),mounted=useRef(true)
 const dirty=!!draft&&JSON.stringify(source?.policy)!==JSON.stringify(draft)
 useAdminDraftProtection(dirty,busy)
 const load=async()=>{if(lock.current)return;if(dirty&&!window.confirm(at('تسيب مسودة سياسة المكافآت؟')))return;lock.current=true;setBusy(true);setMessage('');setReadState('reading');try{const r=await adminApi('/api/community',{action:'points_catalog_policy_read'});if(!mounted.current)return;if(!r.ok){setSource(null);setMessage(r.error);setReadState('error');return}setSource(r);setDraft(r.policy);setReadState('ready')}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false}},[])
 const save=async()=>{if(lock.current||!review||error)return;lock.current=true;setBusy(true);try{const r=await adminApi('/api/community',{action:'points_catalog_policy_save',value:review.value,expectedRevision:review.revision});if(!mounted.current)return;if(!r.ok){setError(at('{error} راجع النتيجة قبل إعادة المحاولة.',{error:r.error}));return}setReview(null);setSource(null);setMessage(at('اتحفظت السياسة وسجلها. حدّث قبل تعديل جديد.'))}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 return <Card title={at('سياسة أفضل إجابة الجديدة')} subtitle={at('قيم الخادم للمكافآت الجديدة فقط. تغييرها لا يحتاج تحديث التطبيق.')}>
  <details className="mb-3 text-sm" data-testid="answer-policy-rules"><summary className="flex min-h-11 cursor-pointer items-center font-bold">{at('قواعد البونص الثابتة')}</summary><ul className="mt-2 list-disc space-y-1 pe-5"><li>{at('البونص يتبع الإجابة المقبولة الحالية غير المحذوفة، بنفس قيمته وشهره الأصلي.')}</li><li>{at('الاستبدال ينقله، وإزالة الاختيار أو حذف الإجابة يسحبه من السمعة ورصيد المتجر.')}</li><li>{at('حذف صاحب السؤال للبوست لا يسحب مكافأة الإجابة.')}</li><li>{at('الفرق المصروف يتخصم من المكاسب الجاية، والمتاح يقف عند صفر.')}</li><li>{at('مفيش دين فلوس أو سحب مظهر سابق.')}</li><li>{at('الأرصدة والجوائز القديمة لا تتحوّل.')}</li><li>{at('القواعد دي ثابتة في الإصدار ده.')}</li></ul></details>
  {source?.configured===false&&<p role="status" className="mb-3 text-sm">{at('السياسة الجديدة لسه مش محفوظة. مسار النقاط القديم مستمر من غير تغيير. الحفظ هنا يبدأ الإعداد الجديد للجوائز اللاحقة فقط.')}</p>}
  {readState==='reading'&&<p role="status" className="mb-3 text-sm text-slate-500 dark:text-slate-400">{at('جاري تحميل السياسة من الخادم… الحقول مقفولة لحد ما توصل.')}</p>}
  {readState==='error'&&<p role="status" className="mb-3 text-sm text-slate-600 dark:text-slate-300">{at('السياسة مش مقروءة من الخادم، والحقول مقفولة لحد ما القراءة تنجح. زرار «إعادة قراءة السياسة من الخادم» تحت بيقرا الكارت ده بس من جديد، من غير ما يعيد تحميل اللوحة.')}</p>}
  {readState==='ready'&&<p className="mb-3 rounded-xl bg-paper p-2 text-xs dark:bg-night" data-testid="answer-policy-state">{source?.configured?<>{at('منشور على الخادم: {state} · {bonus} نقطة',{state:at(source.policy.enabled?'منح مفعل':'منح موقوف'),bonus:source.policy.bonus})}{source.revision?<> {at('· آخر تحديث')} <bdi>{versionPublishedAt(source.revision, lang)}</bdi></>:null}</>:at('مفيش سياسة مكافآت محفوظة على الخادم، والمسار القديم شغال زي ما هو.')}{dirty&&<span className="block font-bold text-amber-800 dark:text-amber-200">{at('مسودة على الجهاز، لسه مش منشورة.')}</span>}</p>}
  <fieldset disabled={busy||!!review||!source} className="grid gap-3 sm:grid-cols-2">
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand" checked={draft?.enabled||false} onChange={e=>setDraft(d=>({...d,enabled:e.target.checked}))}/>{at('منح بونص للإجابات الجديدة المؤهلة')}</label>
   <label className="grid gap-1 text-sm">{at('قيمة البونص الجديد (من 0 إلى 100)')}<input className={inputCls} type="number" min="0" max="100" value={draft?.bonus??''} onChange={e=>setDraft(d=>({...d,bonus:e.target.value===''?'':Number(e.target.value)}))}/></label>
   <Button disabled={!dirty||!Number.isInteger(draft?.bonus)||draft.bonus<0||draft.bonus>100} onClick={()=>{setError('');setReview({value:structuredClone(draft),revision:source.revision})}}>{at('مراجعة سياسة الإجابات')}</Button>
  </fieldset>
  <details className="my-2 text-sm" open><summary className="flex min-h-11 cursor-pointer items-center font-bold">{at('لو أوقفت المنح')}</summary><p className="mt-2">{at('إيقاف المنح لا يوقف نقل أو سحب الجوائز الجديدة المسجلة بالفعل. لن نغيّر قيمتها بعد تسجيلها.')}</p></details>
  <Button disabled={busy||!!review} onClick={load}>{at(readState==='error'?'إعادة قراءة السياسة من الخادم':readState==='reading'?'جاري القراءة…':'تحديث سياسة الإجابات')}</Button>{message&&<p role="status">{message}</p>}
  <ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at('مراجعة سياسة الإجابات الجديدة')} message={<span className="block space-y-2"><span className="block">{at('الحالي: {state} · {bonus} نقطة',{state:at(source?.configured===false?'السياسة الجديدة غير محفوظة، القديم مستمر':source?.policy.enabled?'منح مفعل':'منح موقوف'),bonus:source?.policy.bonus})}</span><span className="block">{at('المقترح: {state} · {bonus} نقطة',{state:at(review?.value.enabled?'منح مفعل':'منح موقوف'),bonus:review?.value.bonus})}</span><span className="block">{at('لجوائز جديدة فقط. القديم لا يتغير، والمكافأة المسجلة تفضل بنفس قيمتها وشهرها.')}</span></span>} confirmText={at('تأكيد سياسة الإجابات')} cancelText={at('إلغاء')} confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onConfirm={save} onCancel={()=>{if(!busy){setReview(null);setError('')}}}/>
 </Card>
}
