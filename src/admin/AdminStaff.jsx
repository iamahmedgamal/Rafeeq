import {useEffect,useRef,useState} from 'react'
import { errorText } from './serverErrorText'
import {STAFF_PAGE,staffPage,mergeStaffRows} from './staffPages'
import {lastReadText} from './pagedSources'
import {collection,doc,getDocFromServer,getDocsFromServer,documentId,limit,orderBy,query,startAfter,runTransaction,serverTimestamp} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {STAFF_PRESETS,STAFF_PERMS,staffEmail,staffDraft,commitStaffChange} from './staffEditor'
import ConfirmModal from '../components/ui/ConfirmModal'
import AdminOwnerGrants from './AdminOwnerGrants'
import {Button,Card,Field,inputCls} from './ui'
import {adminDir,adminText} from './adminI18n'
const empty={role:'admin',perms:{}}
const ROLE_LABEL={owner:'المالك',superadmin:'مدير عام',admin:'مشرف',moderator:'مراقب',community_mod:'مشرف مجتمع',support:'دعم فني',reviewer:'مراجع',viewer:'قراءة فقط'}
const roleLabel=r=>ROLE_LABEL[r]||'صلاحية غير معروفة'
const permLabel=k=>STAFF_PERMS[k]||k
// What the confirm dialog shows instead of the raw record: the role, and which permissions this change opens or
// closes, named the way the checkboxes above name them. Unknown fields are kept by the commit and are not listed.
function reviewSummary(review,lang='ar'){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 if(!review)return null
 const before=review.before,after=review.after
 if(!after)return <span className="block">{at('هيتشال سجل صلاحيات')} <bdi>{review.email}</bdi> {at('بالكامل. الحساب نفسه مش بيتحذف.')}</span>
 const bp=before?.perms||{},ap=after.perms||{}
 const opened=Object.keys(ap).filter(k=>ap[k]===true&&bp[k]!==true)
 const closed=Object.keys(bp).filter(k=>bp[k]===true&&ap[k]!==true)
 return <>
  {!before&&<span className="block">{at('مفيش سجل صلاحيات للحساب ده. التأكيد هيضيف سجل جديد بدور {role}.',{role:at(roleLabel(after.role))})}</span>}
  {before&&before.role!==after.role&&<span className="block">{at('الدور: {before} ← {after}',{before:at(roleLabel(before.role)),after:at(roleLabel(after.role))})}</span>}
  {opened.length>0&&<span className="block">{at('صلاحيات بتتفتح: {perms}',{perms:opened.map(k=>at(permLabel(k))).join('، ')})}</span>}
  {closed.length>0&&<span className="block">{at('صلاحيات بتتقفل: {perms}',{perms:closed.map(k=>at(permLabel(k))).join('، ')})}</span>}
  {before&&before.role===after.role&&!opened.length&&!closed.length&&<span className="block">{at('مفيش تغيير في الدور أو الصلاحيات المعروضة.')}</span>}
 </>
}
export default function AdminStaff({actorRole,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const [email,setEmail]=useState(''),[target,setTarget]=useState(null),[form,setForm]=useState(empty),[rows,setRows]=useState([]),[state,setState]=useState('idle'),[busy,setBusy]=useState(false),[review,setReview]=useState(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[paging,setPaging]=useState({cursor:null,more:false}) ,[readAt,setReadAt]=useState(null),[discard,setDiscard]=useState(null)
 const lock=useRef(false),actor={email:auth.currentUser?.email||'',role:actorRole}
 const dirty=!!target&&JSON.stringify(form)!==JSON.stringify({role:target.before?.role||'admin',perms:target.before?.perms||{}})
 useAdminDraftProtection(dirty,busy)
 const load=async(value=email,force=false)=>{
  if(lock.current||busy)return
  if(!force&&dirty){setDiscard({value});return}
  const id=staffEmail(value);if(!/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(id)){setError(at('اكتب بريد صحيح.'));return}
  lock.current=true;setBusy(true);setError('');setMessage('')
  try{const snap=await getDocFromServer(doc(db,'admins',id)),before=snap.exists()?snap.data():null;setTarget({email:id,before});setEmail(id);setForm({role:before?.role||'admin',perms:before?.perms||{}})}catch{setTarget(null);setError(at('قراءة الحساب فشلت. الحفظ مقفول، جرّب تحميله تاني.'))}finally{setBusy(false);lock.current=false}
 }
 const list=async(append=false)=>{
  if(lock.current||append&&!paging.more)return
  lock.current=true;setState('loading')
  try{const constraints=[orderBy(documentId()),...(append&&paging.cursor?[startAfter(paging.cursor)]:[]),limit(STAFF_PAGE+1)],snap=await getDocsFromServer(query(collection(db,'admins'),...constraints)),page=staffPage(snap.docs);setRows(previous=>append?mergeStaffRows(previous,page.rows):page.rows);setPaging({cursor:page.cursor,more:page.more});setReadAt(Date.now());setState('ready')}
  catch{setState('error')}
  finally{lock.current=false}
 }
 // The list is the point of this section: a first-time admin should see who has access without hunting for a button.
 const canSeeStaff=actorRole==='owner'||actorRole==='superadmin'
 useEffect(()=>{if(canSeeStaff)list(false)},[canSeeStaff]) // eslint-disable-line react-hooks/exhaustive-deps
 const propose=(remove=false)=>{if(!target||busy)return;try{const next=remove?staffDraft({email:target.email,role:'admin',perms:{}},null,actor):staffDraft({email:target.email,...form},target.before,actor);if(remove&&!target.before)throw Error(at('مفيش مشرف مسجل بالهوية دي.'));if(remove&&actorRole!=='owner'&&!['admin','moderator'].includes(target.before.role))throw Error(at('حذف الدور ده يحتاج المالك.'));setReview({email:next.email,before:target.before,after:remove?null:next.after});setError('')}catch(e){setError(errorText(lang, e, at('تعذر تنفيذ الطلب.'), at))}}
 const save=async()=>{if(lock.current||!review||error)return;lock.current=true;setBusy(true);try{const approved=review;await runTransaction(db,transaction=>commitStaffChange({transaction,ref:doc(db,'admins',approved.email),auditRef:doc(collection(db,'auditLog')),expected:approved.before,after:approved.after,actor,timestamp:serverTimestamp()}));setTarget({email:approved.email,before:approved.after});setForm({role:approved.after?.role||'admin',perms:approved.after?.perms||{}});setReview(null);setState('idle');setRows([]);setPaging({cursor:null,more:false});setMessage(at('اتحفظ الإجراء مع سجل المراجعة. الحساب بيتسجل في Firebase بشكل منفصل، ده مش دعوة ولا إنشاء تسجيل دخول. والقائمة اتفرّغت بعد الحفظ، اضغط «تحميل قائمة المشرفين» تشوف الحالة الجديدة.'))}catch(e){setError(errorText(lang, e, at('الحفظ ما اتأكدش. المسودة موجودة.'), at))}finally{lock.current=false;setBusy(false)}}
 // The staff list is the owner's and the superadmin's screen, the same pair the rules let read the list. A staffer
 // who cannot read it would otherwise be shown an empty list, and an empty list reads as "there are no staff".
 if(!canSeeStaff)return null
 return <div className="space-y-3" dir={adminDir(lang)}><Card title={at('المشرفون المسجلون')}>{rows.length>0&&<p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400"><span className="whitespace-nowrap">{readAt?lastReadText(readAt,lang)+' · ':''}{at('محمّل {n} حساب',{n:rows.length})}</span><span className="whitespace-nowrap">{at(paging.more?'فيه المزيد':'خلص')}</span></p>}{state==='ready'&&!rows.length&&<p className="mt-2 text-sm">{at('مفيش سجلات صلاحيات مضافة من الشاشة دي. حساب المالك مش في القائمة دي — وصوله بالبريد مش بسجل مشرف، فمش هيظهر هنا.')}</p>}{state==='error'&&<p role="alert">{at('الدفعة ما اتحمّلتش. القائمة السابقة ومؤشر التحميل محفوظين، جرّب تاني. الحفظ يتطلب قراءة الحساب المستهدف وحده.')}</p>}{(state==='loading'||state==='idle')&&!rows.length&&<p role="status" className="mt-2 text-xs text-slate-500 dark:text-slate-400">{at('لسه ما اتقرأش: قائمة المشرفين.')}</p>}{rows.map(row=><div key={row.email} className="my-2 flex flex-wrap items-center gap-2 rounded-xl border p-2 text-xs"><bdi className="break-all">{row.email}</bdi><span>{at(roleLabel(row.role))}</span><Button disabled={busy||!!review} onClick={()=>load(row.email)}>{at('فتح حساب المشرف')}</Button></div>)}<div className="mt-2 flex flex-wrap gap-2"><Button disabled={busy||!!review||state==='loading'} onClick={()=>list(false)}>{at('تحديث القائمة')}</Button>{paging.more&&<Button disabled={busy||!!review||state==='loading'} onClick={()=>list(true)}>{at('تحميل {n} مشرف تالي',{n:STAFF_PAGE})}</Button>}</div></Card><Card title={at('إدارة حساب مشرف')}><p className="text-xs leading-6">{at('حمّل البريد من الخادم قبل التعديل أو الإضافة. ده تغيير وصول للوحة، مش رسالة أو دعوة. صلاحيات غير معروضة بتفضل محفوظة؛ صلاحيتا توثيق المستخدمين وسجل المساعد مستقلتان عن القوالب الجاهزة؛ حسابات المالك الأساسية وحسابك الحالي محمية هنا.')}</p><Field label={at('بريد المشرف')}><input type="email" autoComplete="off" aria-label={at('بريد المشرف')} dir="ltr" className={inputCls} disabled={busy||!!review} value={email} onChange={e=>setEmail(e.target.value)}/></Field><Button disabled={busy||!!review} onClick={()=>load()}>{at('تحميل حساب المشرف')}</Button>{target&&<fieldset disabled={busy||!!review} className="mt-3 space-y-3"><p dir="ltr" className="break-all">{target.email}</p><p className="text-xs">{at(target.before?'حساب مشرف مسجل':'الحساب مش مسجل كمشرف. التأكيد هيضيف سجل الصلاحيات فقط.')}</p><label className="grid gap-1 text-sm">{at('الدور')}<select aria-label={at('دور المشرف')} className={inputCls} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>{actorRole==='owner'&&<><option value="superadmin">{at(ROLE_LABEL.superadmin)}</option><option value="community_mod">{at(ROLE_LABEL.community_mod)}</option></>}{!['superadmin','community_mod','admin','moderator'].includes(form.role)&&<option value={form.role} disabled>{at(roleLabel(form.role))} · {at('دور قديم غير مدعوم للتعديل')}</option>}<option value="admin">{at(ROLE_LABEL.admin)}</option><option value="moderator">{at(ROLE_LABEL.moderator)}</option></select></label><p className="text-xs text-slate-500 dark:text-slate-400">{at('الدور اسم للعرض بس. الوصول الحقيقي بييجي من صناديق الصلاحيات اللي تحت.')}</p>{form.role==='community_mod'&&<p className="text-xs">{at(form.perms.tickets===true?'دور المجتمع مع التذاكر يتيح المراجعة والسجل المحفوظ، مش إعدادات أو مدفوعات تلقائية.':'دور المجتمع لوحده مش بيفتح شاشة المجتمع. علّم صلاحية التذاكر معاه عشان الشاشة تفتح.')}</p>}{form.role!=='superadmin'&&<div className="flex flex-wrap gap-2">{[['support','دعم فني فقط'],['editor','محرر محتوى'],['full','صلاحيات كاملة']].map(([key,label])=><Button key={key} onClick={()=>setForm({...form,perms:{...form.perms,...Object.fromEntries(Object.keys(STAFF_PERMS).filter(k=>!['users','ai'].includes(k)).map(k=>[k,STAFF_PRESETS[key][k]===true]))}})}>{at(label)}</Button>)}</div>}{form.role!=='superadmin'&&<div className="grid gap-2 sm:grid-cols-2">{Object.entries(STAFF_PERMS).map(([k,label])=><label key={k} className="flex min-h-11 items-center gap-2 text-xs sm:min-h-9"><input type="checkbox" className="h-5 w-5 shrink-0" checked={form.perms[k]===true} onChange={e=>setForm({...form,perms:{...form.perms,[k]:e.target.checked}})}/>{at(label)}</label>)}</div>}<div className="flex flex-wrap gap-2"><Button onClick={()=>propose()}>{at('مراجعة حفظ المشرف')}</Button>{target.before&&<Button variant="danger" onClick={()=>propose(true)}>{at('مراجعة إزالة المشرف')}</Button>}</div></fieldset>}{error&&!review&&<p role="alert" className="mt-2 text-sm">{error}</p>}{message&&<p role="status" className="mt-2 text-sm">{message}</p>}</Card><AdminOwnerGrants lang={lang}/><ConfirmModal open={!!discard} dir={adminDir(lang)} lang={lang} title={at('تسييب مسودة الصلاحيات؟')} confirmText={at('سيب المسودة وكمّل')} cancelText={at('رجّعني للمسودة')} onCancel={()=>setDiscard(null)} onConfirm={()=>{const next=discard?.value;setDiscard(null);load(next,true)}} message={<span className="block">{at('التعديلات اللي ما اتحفظتش هتضيع. الصلاحيات المسجلة على الخادم مش هتتغير، ومفيش حاجة اتحفظت.')}</span>}/><ConfirmModal open={!!review} dir={adminDir(lang)} lang={lang} title={at(review?.after?'مراجعة صلاحيات المشرف':'مراجعة إزالة المشرف')} danger={!review?.after} confirmText={at('تأكيد إجراء المشرف')} confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy){setReview(null);setError('')}}} onConfirm={save} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto [overflow-wrap:anywhere]"><bdi>{review?.email}</bdi><span className="block">{at('التأكيد يغير الوصول للوحة فقط. لا يحذف حساب الدخول أو سجلاته. أي تغيير متزامن يوقف التأكيد.')}</span><span dir={adminDir(lang)} className="block whitespace-pre-wrap break-all text-start">{reviewSummary(review,lang)}</span></span>}/></div>
}
