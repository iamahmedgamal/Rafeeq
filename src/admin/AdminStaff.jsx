import {useEffect,useRef,useState} from 'react'
import {STAFF_PAGE,staffPage,mergeStaffRows} from './staffPages'
import {lastReadText} from './pagedSources'
import {collection,doc,getDocFromServer,getDocsFromServer,documentId,limit,orderBy,query,startAfter,runTransaction,serverTimestamp} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {STAFF_PRESETS,STAFF_PERMS,staffEmail,staffDraft,commitStaffChange} from './staffEditor'
import ConfirmModal from '../components/ui/ConfirmModal'
import AdminOwnerGrants from './AdminOwnerGrants'
import {Button,Card,Field,inputCls} from './ui'
const empty={role:'admin',perms:{}}
const ROLE_LABEL={owner:'المالك',superadmin:'مدير عام',admin:'مشرف',moderator:'مراقب',community_mod:'مشرف مجتمع',support:'دعم فني',reviewer:'مراجع',viewer:'قراءة فقط'}
const roleLabel=r=>ROLE_LABEL[r]||'صلاحية غير معروفة'
const permLabel=k=>STAFF_PERMS[k]||k
// What the confirm dialog shows instead of the raw record: the role, and which permissions this change opens or
// closes, named the way the checkboxes above name them. Unknown fields are kept by the commit and are not listed.
function reviewSummary(review){
 if(!review)return null
 const before=review.before,after=review.after
 if(!after)return <span className="block">هيتشال سجل صلاحيات <bdi>{review.email}</bdi> بالكامل. الحساب نفسه مش بيتحذف.</span>
 const bp=before?.perms||{},ap=after.perms||{}
 const opened=Object.keys(ap).filter(k=>ap[k]===true&&bp[k]!==true)
 const closed=Object.keys(bp).filter(k=>bp[k]===true&&ap[k]!==true)
 return <>
  {!before&&<span className="block">مفيش سجل صلاحيات للحساب ده. التأكيد هيضيف سجل جديد بدور {roleLabel(after.role)}.</span>}
  {before&&before.role!==after.role&&<span className="block">الدور: {roleLabel(before.role)} ← {roleLabel(after.role)}</span>}
  {opened.length>0&&<span className="block">صلاحيات بتتفتح: {opened.map(permLabel).join('، ')}</span>}
  {closed.length>0&&<span className="block">صلاحيات بتتقفل: {closed.map(permLabel).join('، ')}</span>}
  {before&&before.role===after.role&&!opened.length&&!closed.length&&<span className="block">مفيش تغيير في الدور أو الصلاحيات المعروضة.</span>}
 </>
}
export default function AdminStaff({actorRole}){
 const [email,setEmail]=useState(''),[target,setTarget]=useState(null),[form,setForm]=useState(empty),[rows,setRows]=useState([]),[state,setState]=useState('idle'),[busy,setBusy]=useState(false),[review,setReview]=useState(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[paging,setPaging]=useState({cursor:null,more:false}) ,[readAt,setReadAt]=useState(null),[discard,setDiscard]=useState(null)
 const lock=useRef(false),actor={email:auth.currentUser?.email||'',role:actorRole}
 const dirty=!!target&&JSON.stringify(form)!==JSON.stringify({role:target.before?.role||'admin',perms:target.before?.perms||{}})
 useAdminDraftProtection(dirty,busy)
 const load=async(value=email,force=false)=>{
  if(lock.current||busy)return
  if(!force&&dirty){setDiscard({value});return}
  const id=staffEmail(value);if(!/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(id)){setError('اكتب بريد صحيح.');return}
  lock.current=true;setBusy(true);setError('');setMessage('')
  try{const snap=await getDocFromServer(doc(db,'admins',id)),before=snap.exists()?snap.data():null;setTarget({email:id,before});setEmail(id);setForm({role:before?.role||'admin',perms:before?.perms||{}})}catch{setTarget(null);setError('قراءة الحساب فشلت. الحفظ مقفول، جرّب تحميله تاني.')}finally{setBusy(false);lock.current=false}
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
 const propose=(remove=false)=>{if(!target||busy)return;try{const next=remove?staffDraft({email:target.email,role:'admin',perms:{}},null,actor):staffDraft({email:target.email,...form},target.before,actor);if(remove&&!target.before)throw Error('مفيش مشرف مسجل بالهوية دي.');if(remove&&actorRole!=='owner'&&!['admin','moderator'].includes(target.before.role))throw Error('حذف الدور ده يحتاج المالك.');setReview({email:next.email,before:target.before,after:remove?null:next.after});setError('')}catch(e){setError(e.message)}}
 const save=async()=>{if(lock.current||!review||error)return;lock.current=true;setBusy(true);try{const approved=review;await runTransaction(db,transaction=>commitStaffChange({transaction,ref:doc(db,'admins',approved.email),auditRef:doc(collection(db,'auditLog')),expected:approved.before,after:approved.after,actor,timestamp:serverTimestamp()}));setTarget({email:approved.email,before:approved.after});setForm({role:approved.after?.role||'admin',perms:approved.after?.perms||{}});setReview(null);setState('idle');setRows([]);setPaging({cursor:null,more:false});setMessage('اتحفظ الإجراء مع سجل المراجعة. الحساب بيتسجل في Firebase بشكل منفصل، ده مش دعوة ولا إنشاء تسجيل دخول. والقائمة اتفرّغت بعد الحفظ، اضغط «تحميل قائمة المشرفين» تشوف الحالة الجديدة.')}catch(e){setError(e.message||'الحفظ ما اتأكدش. المسودة موجودة.')}finally{lock.current=false;setBusy(false)}}
 // The staff list is the owner's and the superadmin's screen, the same pair the rules let read the list. A staffer
 // who cannot read it would otherwise be shown an empty list, and an empty list reads as "there are no staff".
 if(!canSeeStaff)return null
 return <div className="space-y-3"><Card title="المشرفون المسجلون">{rows.length>0&&<p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400"><span className="whitespace-nowrap">{readAt?lastReadText(readAt)+' · ':''}محمّل {rows.length} حساب</span><span className="whitespace-nowrap">{paging.more?'فيه المزيد':'خلص'}</span></p>}{state==='ready'&&!rows.length&&<p className="mt-2 text-sm">مفيش سجلات صلاحيات مضافة من الشاشة دي. حساب المالك مش في القائمة دي — وصوله بالبريد مش بسجل مشرف، فمش هيظهر هنا.</p>}{state==='error'&&<p role="alert">الدفعة ما اتحمّلتش. القائمة السابقة ومؤشر التحميل محفوظين، جرّب تاني. الحفظ يتطلب قراءة الحساب المستهدف وحده.</p>}{state==='loading'&&<p role="status" className="mt-2 text-xs text-slate-500 dark:text-slate-400">لسه ما اتقرأش: قائمة المشرفين.</p>}{rows.map(row=><div key={row.email} className="my-2 flex flex-wrap items-center gap-2 rounded-xl border p-2 text-xs"><bdi className="break-all">{row.email}</bdi><span>{roleLabel(row.role)}</span><Button disabled={busy||!!review} onClick={()=>load(row.email)}>فتح حساب المشرف</Button></div>)}<div className="mt-2 flex flex-wrap gap-2"><Button disabled={busy||!!review||state==='loading'} onClick={()=>list(false)}>تحديث القائمة</Button>{paging.more&&<Button disabled={busy||!!review||state==='loading'} onClick={()=>list(true)}>تحميل {STAFF_PAGE} مشرف تالي</Button>}</div></Card><Card title="إدارة حساب مشرف"><p className="text-xs leading-6">حمّل البريد من الخادم قبل التعديل أو الإضافة. ده تغيير وصول للوحة، مش رسالة أو دعوة. صلاحيات غير معروضة بتفضل محفوظة؛ صلاحيتا توثيق المستخدمين وسجل المساعد مستقلتان عن القوالب الجاهزة؛ حسابات المالك الأساسية وحسابك الحالي محمية هنا.</p><Field label="بريد المشرف"><input aria-label="بريد المشرف" dir="ltr" className={inputCls} disabled={busy||!!review} value={email} onChange={e=>setEmail(e.target.value)}/></Field><Button disabled={busy||!!review} onClick={()=>load()}>تحميل حساب المشرف</Button>{target&&<fieldset disabled={busy||!!review} className="mt-3 space-y-3"><p dir="ltr" className="break-all">{target.email}</p><p className="text-xs">{target.before?'حساب مشرف مسجل':'الحساب مش مسجل كمشرف. التأكيد هيضيف سجل الصلاحيات فقط.'}</p><label className="grid gap-1 text-sm">الدور<select aria-label="دور المشرف" className={inputCls} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>{actorRole==='owner'&&<><option value="superadmin">{ROLE_LABEL.superadmin}</option><option value="community_mod">{ROLE_LABEL.community_mod}</option></>}{!['superadmin','community_mod','admin','moderator'].includes(form.role)&&<option value={form.role} disabled>{roleLabel(form.role)} · دور قديم غير مدعوم للتعديل</option>}<option value="admin">{ROLE_LABEL.admin}</option><option value="moderator">{ROLE_LABEL.moderator}</option></select></label><p className="text-xs text-slate-500 dark:text-slate-400">الدور اسم للعرض بس. الوصول الحقيقي بييجي من صناديق الصلاحيات اللي تحت.</p>{form.role==='community_mod'&&<p className="text-xs">{form.perms.tickets===true?'دور المجتمع مع التذاكر يتيح المراجعة والسجل المحفوظ، مش إعدادات أو مدفوعات تلقائية.':'دور المجتمع لوحده مش بيفتح شاشة المجتمع. علّم صلاحية التذاكر معاه عشان الشاشة تفتح.'}</p>}{form.role!=='superadmin'&&<div className="flex flex-wrap gap-2">{[['support','دعم فني فقط'],['editor','محرر محتوى'],['full','صلاحيات كاملة']].map(([key,label])=><Button key={key} onClick={()=>setForm({...form,perms:{...form.perms,...Object.fromEntries(Object.keys(STAFF_PERMS).filter(k=>!['users','ai'].includes(k)).map(k=>[k,STAFF_PRESETS[key][k]===true]))}})}>{label}</Button>)}</div>}{form.role!=='superadmin'&&<div className="grid gap-2 sm:grid-cols-2">{Object.entries(STAFF_PERMS).map(([k,label])=><label key={k} className="flex min-h-11 items-center gap-2 text-xs sm:min-h-9"><input type="checkbox" className="h-5 w-5 shrink-0" checked={form.perms[k]===true} onChange={e=>setForm({...form,perms:{...form.perms,[k]:e.target.checked}})}/>{label}</label>)}</div>}<div className="flex flex-wrap gap-2"><Button onClick={()=>propose()}>مراجعة حفظ المشرف</Button>{target.before&&<Button variant="danger" onClick={()=>propose(true)}>مراجعة إزالة المشرف</Button>}</div></fieldset>}{error&&!review&&<p role="alert" className="mt-2 text-sm">{error}</p>}{message&&<p role="status" className="mt-2 text-sm">{message}</p>}</Card><AdminOwnerGrants/><ConfirmModal open={!!discard} title="تسييب مسودة الصلاحيات؟" confirmText="سيب المسودة وكمّل" cancelText="رجّعني للمسودة" onCancel={()=>setDiscard(null)} onConfirm={()=>{const next=discard?.value;setDiscard(null);load(next,true)}} message={<span className="block">التعديلات اللي ما اتحفظتش هتضيع. الصلاحيات المسجلة على الخادم مش هتتغير، ومفيش حاجة اتحفظت.</span>}/><ConfirmModal open={!!review} title={review?.after?'مراجعة صلاحيات المشرف':'مراجعة إزالة المشرف'} danger={!review?.after} confirmText="تأكيد إجراء المشرف" confirmDisabled={busy||!!error} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy){setReview(null);setError('')}}} onConfirm={save} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto [overflow-wrap:anywhere]"><bdi>{review?.email}</bdi><span className="block">التأكيد يغير الوصول للوحة فقط. لا يحذف حساب الدخول أو سجلاته. أي تغيير متزامن يوقف التأكيد.</span><pre dir="ltr" className="whitespace-pre-wrap break-all text-left">{reviewSummary(review)}</pre></span>}/></div>
}
