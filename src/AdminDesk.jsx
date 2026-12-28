import { arDateTime } from './utils/dateFormat.js'
import { previewHashOf } from './utils/notifyPreview.js'
import {uniqueTickets} from './admin/ticketCounts.js'
import {ticketKindLabel} from './utils/ticketLabels.js'
import {TICKET_THREAD_PAGE,ticketThreadPage,mergeTicketThread} from './admin/ticketThreadPages'
import {DESK_PAGE} from './admin/pagedSources'
import {commitTicketReply} from './admin/ticketReply'
import {commitTicketState} from './admin/ticketState'
import ConfirmModal from './components/ui/ConfirmModal'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import { adminApi } from './admin/api'
import { catalogSearchKey } from './utils/catalogBrowse'
import { Button, Card, Empty, PageHeader } from './admin/ui'
import {useEffect,useRef,useState} from 'react'
import {collection,doc,documentId,getDocFromServer,getDocsFromServer,limit,onSnapshot,orderBy,query,runTransaction,serverTimestamp,startAfter} from 'firebase/firestore'
import {auth,db} from './firebase'
import { failureText } from './utils/failureText'
import { orderByPriority, orderLine } from './admin/listOrder'
import { adminText, adminDir } from './admin/adminI18n.js'

const slaBadge=(t,lang)=>{if(!t?.ts?.seconds)return adminText(lang,'تاريخ الإنشاء مش متاح، مفيش تقييم SLA');const hrs=(Date.now()/1000-t.ts.seconds)/3600;if(hrs<0)return adminText(lang,'تاريخ لاحق لوقت الشاشة');return adminText(lang,hrs>48?'تأخير +48س':hrs>24?'تنبيه +24س':'SLA ممتاز')}
const when=(t,lang)=>{const s=t?.seconds;if(!s)return '';const d=Date.now()/1000-s;if(d<0)return adminText(lang,'تاريخ لاحق لوقت الشاشة');if(d<60)return adminText(lang,'دلوقتي');if(d<3600)return adminText(lang,'{n} د',{n:Math.floor(d/60)});if(d<86400)return adminText(lang,'{n} س',{n:Math.floor(d/3600)});return arDateTime(new Date(s*1000),{time:false,lang})}
const TICKET_FILTERS=[['open','تحتاج رد'],['answered','تم الرد'],['closed','مغلقة'],['all','الكل']]
const ticketFilterLabel=f=>(TICKET_FILTERS.find(([k])=>k===f)||['','الكل'])[1]
const ticketEmptyTitle=(f,q,lang)=>{const term=(q||'').trim();if(term)return adminText(lang,'مفيش تذاكر مطابقة لـ«{term}»',{term});return f==='all'?adminText(lang,'مفيش تذاكر في المحمّل'):adminText(lang,'مفيش تذاكر {filter} في المحمّل',{filter:adminText(lang,ticketFilterLabel(f))})}
const ticketEmptyBody=(f,q,loaded,lang)=>{const term=(q||'').trim();const filter=adminText(lang,ticketFilterLabel(f));if(term)return adminText(lang,'البحث بيدوّر في المحمّل بس. امسح كلمة البحث تشوف تذاكر «{filter}»، أو جرّب كلمة تانية.',{filter});if(!loaded)return adminText(lang,'مفيش تذاكر محمّلة من الخادم. جرّب «تحديث نطاق التذاكر».');if(f==='all')return adminText(lang,'المحمّل {loaded} تذكرة. جرّب «تحميل 100 تذكرة أقدم» أو نطاق «كل الهويات» لو المتوقع تذاكر أقدم.',{loaded});return adminText(lang,'الفلتر الحالي «{filter}». فيه {loaded} تذكرة محمّلة على حالات تانية؛ غيّر الفلتر تشوفها.',{filter,loaded})}
const ST={open:['تحتاج رد','bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'],answered:['تم الرد','bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-mint'],closed:['مغلقة','bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200']}
// Canned replies are customer-facing text: they stay Arabic in the draft exactly as sent to the
// customer; only the button label is translated for the dashboard language.
// A canned reply goes out as the company to a real customer, so it says what happens and where the customer sees it,
// and it never promises a step or a date it cannot keep: «هنراجع ونحدّثها في أقرب وقت» is a promise with no step and
// no place. The rule is a verb and a place, no promise.
const CANNED=['وصلتنا ملاحظتك. لو المعلومة اتأكدت هتتحدّث في التطبيق، وهتلاقي التحديث في نفس الشاشة.','تم تحديث المعلومة في التطبيق، شكراً على ملاحظتك.','ممكن توضّح أكتر أو تبعتلنا لقطة شاشة عشان نفهم المشكلة؟','اقتراحك متسجل عندنا. لو دخل التطبيق هتلاقيه في نفس الشاشة.']
const inp='min-h-11 sm:min-h-9 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
// The kind is an internal id. Printing it put the latin word «message» under the customer's name.
const subj=(x,lang)=>x.serviceName&&x.serviceId!=='suggestion'?adminText(lang,'بلاغ: {name}',{name:x.serviceName}):(x.kind?adminText(lang,ticketKindLabel(x.kind)):(x.serviceName||adminText(lang,'رسالة')))

// Arabic counts: one, two, 3-10, 11+. The desk used to print «محمّل 8 رد» and «محمّل 3 تذكرة».
const repliesLabel=(n,lang)=>adminText(lang,n===0?'مفيش ردود':n===1?'رد واحد':n===2?'ردّين':n>=3&&n<=10?'{n} ردود':'{n} رد',{n})
export default function AdminDesk({onOpenUser,lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [rawRows,setRawRows]=useState([]),[f,setF]=useState('open'),[q,setQ]=useState(''),[sel,setSel]=useState(null),[thread,setThread]=useState([]),[draft,setDraft]=useState(''),[msg,setMsg]=useState('')
  const threadCursor=useRef(null),threadLock=useRef(false),threadEpoch=useRef(0),threadStarted=useRef(false)
  const [threadMore,setThreadMore]=useState(false),[threadOlderState,setThreadOlderState]=useState('idle'),[threadReload,setThreadReload]=useState(0)
  const [lookupId,setLookupId]=useState('')
  const [listState,setListState]=useState('loading'),[threadState,setThreadState]=useState('loading')
  const [busy,setBusy]=useState(false),[editing,setEditing]=useState(null),[replyReview,setReplyReview]=useState(null),[replyError,setReplyError]=useState(''),[stateReview,setStateReview]=useState(null),[stateError,setStateError]=useState(''),[editReview,setEditReview]=useState(null)
  const lock=useRef(false),pageLock=useRef(false),pageStarted=useRef(false),pageEpoch=useRef(0)
  const [listReload,setListReload]=useState(0)
  const [pageVisible,setPageVisible]=useState(()=>document.visibilityState!=='hidden')
  useEffect(()=>{const changed=()=>setPageVisible(document.visibilityState!=='hidden');document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed)},[])
  const [scope,setScope]=useState('dated'),scopeRef=useRef('dated'),mounted=useRef(true),listRetry=useRef({append:false,scope:'dated'})
  const [listPage,setListPage]=useState(1)
  const [pageCursor,setPageCursor]=useState(null),[pageMore,setPageMore]=useState(false),[pageBusy,setPageBusy]=useState(false),[pageError,setPageError]=useState('')
  const replyDirty=!!draft.trim()||!!editing&&editing.text!==editing.expectedText
  useAdminDraftProtection(replyDirty||!!replyReview||!!stateReview||!!editReview,busy)
  const abandonReply=()=>!busy&&!replyReview&&!stateReview&&!editReview&&(!replyDirty||window.confirm(at('فيه رد أو تعديل غير محفوظ. تتجاهله وتفتح محادثة تانية؟')))
  useEffect(()=>setEditing(null),[sel])
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pageEpoch.current++}},[])
  useEffect(()=>{if(scope!=='dated'||!pageVisible)return;const subscriptionEpoch=pageEpoch.current;const unsubscribe=onSnapshot(query(collection(db,'tickets'),orderBy('ts','desc'),orderBy('__name__','desc'),limit(DESK_PAGE+1)),{includeMetadataChanges:true},snap=>{
    if(snap.metadata.fromCache||subscriptionEpoch!==pageEpoch.current)return
    const page=snap.docs.slice(0,DESK_PAGE),incoming=page.map(d=>({...d.data(),id:d.id}))
    setRawRows(previous=>[...new Map([...previous,...incoming].map(row=>[row.id,row])).values()]);setListState('ready')
    const epoch=pageEpoch.current
    for(const change of snap.docChanges().filter(change=>change.type==='removed'))getDocFromServer(change.doc.ref).then(current=>{if(epoch!==pageEpoch.current)return;setRawRows(previous=>current.exists()?previous.map(row=>row.id===current.id?{...current.data(),id:current.id}:row):previous.filter(row=>row.id!==change.doc.id))}).catch(()=>{if(mounted.current&&epoch===pageEpoch.current)setPageError(at('تعذر تأكيد تغيير تذكرة خرجت من الجزء المباشر. راجع المصدر قبل إجراء عليها.'))})
    if(!pageStarted.current){setPageCursor(page.at(-1)||null);setPageMore(snap.docs.length>DESK_PAGE);pageStarted.current=true}
  },()=>{if(subscriptionEpoch===pageEpoch.current)setListState('error')});return()=>{unsubscribe()}},[scope,listReload,pageVisible])
  const readTickets=async(append=false,nextScope=scopeRef.current)=>{
    if(pageLock.current||busy||replyReview||stateReview||editReview||append&&(!pageCursor||!pageMore))return
    if(!append&&replyDirty&&!window.confirm(at('تغيير نطاق القائمة هيقفل المحادثة الحالية بعد نجاح القراءة. تتجاهل مسودة الرد أو التعديل غير المحفوظ؟')))return
    pageLock.current=true;setPageBusy(true);setPageError('');listRetry.current={append,scope:nextScope}
    const epoch=pageEpoch.current
    try{
      const size=append||nextScope==='all'?100:DESK_PAGE
      const snap=await getDocsFromServer(query(collection(db,'tickets'),...(nextScope==='all'?[orderBy(documentId(),'asc')]:[orderBy('ts','desc'),orderBy('__name__','desc')]),...(append?[startAfter(pageCursor)]:[]),limit(size+1))),page=snap.docs.slice(0,size),incoming=page.map(d=>({...d.data(),id:d.id}))
      if(!mounted.current||epoch!==pageEpoch.current)return
      if(!append){setListPage(1);pageEpoch.current++;scopeRef.current=nextScope;setScope(nextScope);setListReload(value=>value+1);setRawRows(incoming);setSel(null);setDraft('');setEditing(null);setMsg('')}
      else setRawRows(previous=>[...new Map([...(nextScope==='all'?[...previous,...incoming]:[...incoming,...previous])].map(row=>[row.id,row])).values()])
      if(append)setListPage(n=>n+1)
      setPageCursor(page.at(-1)||null);setPageMore(snap.docs.length>size);pageStarted.current=true;setListState('ready')
    }catch{if(mounted.current&&epoch===pageEpoch.current)setPageError(at('قراءة نطاق أو دفعة التذاكر ما اتأكدتش. القائمة والنطاق والمؤشر والمسودة السابقين محفوظين؛ أعد نفس المحاولة.'))}
    finally{pageLock.current=false;if(mounted.current)setPageBusy(false)}
  }
  const older=()=>readTickets(true)
  // التذاكر: اللي محتاجة رد الأول، وبعدها المتردود عليها، وآخر حاجة المغلقة.
  useEffect(()=>{
    if(!pageVisible)return
    const epoch=++threadEpoch.current;threadCursor.current=null;threadLock.current=false;threadStarted.current=false
    setThread([]);setThreadState('loading');setThreadMore(false);setThreadOlderState('idle')
    if(!sel)return
    const unsubscribe=onSnapshot(query(collection(db,'tickets',sel,'thread'),orderBy('ts','desc'),orderBy('__name__','desc'),limit(TICKET_THREAD_PAGE+1)),{includeMetadataChanges:true},snap=>{
      if(snap.metadata.fromCache||epoch!==threadEpoch.current)return
      const page=ticketThreadPage(snap.docs)
      setThread(previous=>mergeTicketThread(previous,page.rows));setThreadState('ready')
      if(!threadStarted.current){threadCursor.current=page.cursor;setThreadMore(page.more);threadStarted.current=true}
      for(const change of snap.docChanges().filter(row=>row.type==='removed'))getDocFromServer(change.doc.ref).then(current=>{if(epoch!==threadEpoch.current)return;setThread(previous=>current.exists()?mergeTicketThread(previous,[{...current.data(),id:current.id}]):previous.filter(row=>row.id!==change.doc.id))}).catch(()=>{if(epoch===threadEpoch.current)setThreadOlderState('error')})
    },()=>{if(epoch===threadEpoch.current)setThreadState('error')})
    return()=>{threadEpoch.current++;unsubscribe()}
  },[sel,threadReload,pageVisible])
  const olderThread=async()=>{
    if(threadLock.current||!threadMore||!threadCursor.current)return
    threadLock.current=true;setThreadOlderState('loading');const epoch=threadEpoch.current
    try{const snap=await getDocsFromServer(query(collection(db,'tickets',sel,'thread'),orderBy('ts','desc'),orderBy('__name__','desc'),startAfter(threadCursor.current),limit(TICKET_THREAD_PAGE+1)))
      if(epoch!==threadEpoch.current)return
      const page=ticketThreadPage(snap.docs);setThread(previous=>mergeTicketThread(previous,page.rows));threadCursor.current=page.cursor;setThreadMore(page.more);setThreadOlderState('ready')
    }catch{if(epoch===threadEpoch.current)setThreadOlderState('error')}finally{if(epoch===threadEpoch.current)threadLock.current=false}
  }
  // One deduplicated array feeds the chips, the count sentence, the list, the open ticket and its history.
  const rows=uniqueTickets(rawRows)
  const datedCount=rows.filter(row=>row.ts).length,undatedCount=rows.length-datedCount
  const cnt=k=>rows.filter(x=>(x.status||'open')===k).length
  const nq=catalogSearchKey(q)
  const list=rows.filter(x=>(f==='all'||(x.status||'open')===f)&&(!nq||[x.text,x.email,x.name,x.serviceName].some(v=>catalogSearchKey(v).includes(nq)))).sort((a,b)=>scope==='all'?a.id.localeCompare(b.id):((b.updatedAt||b.ts)?.seconds||0)-((a.updatedAt||a.ts)?.seconds||0))
  const orderedList = orderByPriority(list, { statusOf: x => x.status || 'open', ranks: { open: 0, answered: 1, closed: 2 } })
  const cur=rows.find(x=>x.id===sel)
  const history=cur?.uid?rows.filter(x=>x.uid===cur.uid):[]
  const change=async work=>{
    if(lock.current||!cur)return
    lock.current=true;setBusy(true);setMsg('')
    try{setMsg(await work())}
    catch{setMsg(at('التغيير ما اتحفظش. اتأكد من الاتصال والصلاحيات وحاول تاني.'))}
    finally{lock.current=false;setBusy(false)}
  }
  const selectTicket=async id=>{
    if(lock.current||pageLock.current||!abandonReply())return
    if(!id||id.includes('/')){setMsg(at('اكتب هوية تذكرة واحدة بدون شرطة مائلة.'));return}
    lock.current=true;setBusy(true);setMsg('')
    try{const current=await getDocFromServer(doc(db,'tickets',id));if(!current.exists()){setRawRows(previous=>previous.filter(row=>row.id!==id));setMsg(at('التذكرة مش موجودة على الخادم.'));return}setRawRows(previous=>previous.some(row=>row.id===id)?previous.map(row=>row.id===id?{...current.data(),id}:row):[...previous,{...current.data(),id}]);setSel(id);setDraft('');setMsg('')}
    catch{setMsg(at('التذكرة ما اتفتحتش من الخادم. جرّب تاني.'))}finally{lock.current=false;setBusy(false)}
  }
  // The review carries its own id because the notification's idempotency key is built from it. Without one, every
  // reply sent «reply-undefined»: the second reply to anyone was treated as a duplicate of the first and its
  // notification was dropped without a word (main, 23 Dec).
  const proposeReply=()=>{
    if(!cur||busy||!draft.trim())return
    setReplyError('')
    setReplyReview({id:globalThis.crypto?.randomUUID?.()||`${cur.id}-${Date.now()}`,ticketId:cur.id,uid:cur.uid||'',status:cur.status||'open',name:cur.name||cur.email||at('زائر'),text:draft.trim()})
  }
  const send=()=>{
    const approved=replyReview
    if(!approved||replyError||approved.ticketId!==cur?.id)return
    change(async()=>{
      try{await runTransaction(db,transaction=>commitTicketReply({transaction,ticketRef:doc(db,'tickets',approved.ticketId),messageRef:doc(collection(db,'tickets',approved.ticketId,'thread')),auditRef:doc(collection(db,'auditLog')),review:approved,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}))}catch(e){setReplyError(failureText(e, lang, at('تعذر حفظ الرد. ألغِ المراجعة وحدّث المصدر.')));return at('الرد ما اتحفظش. المسودة لسه موجودة.')}
      setDraft('');setReplyReview(null)
      if(!approved.uid)return at('تم حفظ الرد في المحادثة.')
      // Push title/body are customer-facing, so they stay Arabic regardless of dashboard language.
      const push={uids:[approved.uid],title:'رد جديد من فريق رفيق',body:'افتح الدعم الفني لقراءة الرد.',targetTab:'support'}
      const notification=await adminApi('/api/notify',{...push,previewHash:previewHashOf(push),idempotencyKey:`reply-${approved.id}`})
      return notification.ok&&notification.sent>0?at('تم حفظ الرد وإرسال إشعار.'):at('تم حفظ الرد. إشعار الموبايل ما اتأكدش.')
    })
  }
  const saveEdit=()=>{
    if(!editReview||editReview.ticketId!==cur?.id)return
    const current=editReview
    change(async()=>{
      const result=await adminApi('/api/community',{action:'admin_edit_support_reply',ticketId:current.ticketId,messageId:current.id,text:current.text,expectedText:current.expectedText})
      if(!result.ok)return result.error||at('التعديل ما اتحفظش. النص لسه موجود.')
      setEditing(null);setEditReview(null)
      return at('اتحفظ تعديل ردك. سجل التعديل محفوظ للمراجعة الداخلية، ومش بيظهر للعميل وسم تعديل.')
    })
  }
  const proposeState=(field,after)=>{if(!cur||busy||replyReview||stateReview)return;setStateError('');setStateReview({id:cur.id,name:cur.name||cur.email||at('زائر'),field,expected:field==='status'?cur.status||'open':!!cur.escalated,after})}
  const confirmState=async()=>{
    if(lock.current||!stateReview||stateError||stateReview.id!==cur?.id)return
    lock.current=true;setBusy(true)
    try{const approved=stateReview;await runTransaction(db,transaction=>commitTicketState({lang,transaction,ref:doc(db,'tickets',approved.id),auditRef:doc(collection(db,'auditLog')),field:approved.field,expected:approved.expected,after:approved.after,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));setRawRows(previous=>previous.map(row=>row.id===approved.id?{...row,[approved.field]:approved.after}:row));setStateReview(null);setMsg(at('اتحفظت حالة التذكرة مع التدقيق. الرد غير المرسل لسه موجود.'))}
    catch(e){setStateError(failureText(e, lang, at('تعذر تغيير الحالة. مفيش تغيير مؤكد.')))}
    finally{lock.current=false;setBusy(false)}
  }
  const setStatus=status=>proposeState('status',status)
  const toggleEscalate=()=>proposeState('escalated',!cur.escalated)
  const Bubble=({by,text,ts,staff,message})=><div className={'flex max-w-[85%] flex-col gap-0.5 '+(by==='staff'?'self-end':'self-start')}>
    <div dir="auto" className={'rounded-2xl px-3 py-2 text-sm leading-6 '+(by==='staff'?'bg-brand text-white':'bg-slate-100 text-navy dark:bg-night-2 dark:text-line')}>{text}</div>
    <span className="px-1 text-xs text-slate-500 dark:text-slate-400">{by==='staff'?<bdi>{staff||at('الفريق')}</bdi>:at('العميل')} · {when(ts,lang)}</span>
    {message?.id&&by==='staff'&&staff?.toLowerCase()===auth.currentUser?.email?.toLowerCase()&&<button type="button" disabled={busy} onClick={()=>{if(editing&&editing.text!==editing.expectedText&&!window.confirm(at('فيه تعديل رد غير محفوظ. تتجاهله وتعدل رد تاني؟')))return;setEditing({id:message.id,text,expectedText:text});setMsg('')}} className="inline-flex min-h-11 items-center self-end px-2 text-xs font-bold text-brand underline sm:min-h-9">{at('تعديل الرد')}</button>}</div>
  const loadedUndated=undatedCount?at(' و{undated} بدون تاريخ ضمن المحمّل',{undated:undatedCount}):''
  const loadedLine=at(datedCount===2?'محمّل {dated} تذكرتين مؤرّخة{undated}. المطابق {matching}. ':datedCount>=3&&datedCount<=10?'محمّل {dated} تذاكر مؤرّخة{undated}. المطابق {matching}. ':'محمّل {dated} تذكرة مؤرّخة{undated}. المطابق {matching}. ',{dated:datedCount,undated:loadedUndated,matching:list.length})
  const stateValue=(field,value)=>field==='status'?at(ST[value]?.[0]||value):at(value?'مصعّدة':'مش مصعّدة')

  return <div dir={adminDir(lang)}><PageHeader title={at('الدعم الفني')} subtitle={at('رد على التذاكر من هنا.')}/>
    <details className="mb-3 rounded-xl border border-line px-4 py-2.5 text-xs text-slate-600 dark:border-night-line dark:text-slate-300"><summary className="flex min-h-11 cursor-pointer items-center font-bold sm:min-h-0">{at('عن الأرقام وحدودها')}</summary><p className="mt-2 leading-6">{at('اختار الأحدث المؤرّخ بتحديث مباشر أو كل الهويات في دفعات 100 تشمل بدون تاريخ. العدادات والبحث في المحمّل فقط، مش كل تاريخ الدعم. الدفعات مش لقطة ثابتة.')}</p></details>
    <Card title={at('نطاق قائمة التذاكر')} className="mb-3"><label className="grid min-w-0 gap-1 text-xs">{at('نطاق التذاكر')}<select aria-label={at('نطاق التذاكر')} className={inp+' min-w-0 truncate text-ellipsis'} value={scope} disabled={busy||pageBusy||!!replyReview||!!stateReview||!!editReview} onChange={e=>readTickets(false,e.target.value)}><option value="dated">{at('الأحدث المؤرخ (100 مباشر)')}</option><option value="all">{at('كل الهويات (يشمل بدون تاريخ)')}</option></select></label><p className="text-xs">{at(scope==='all'?'بيتعرض 100 تذكرة بترتيب الهوية، من غير تحديث لحظي، والتذاكر اللي من غير تاريخ داخلة معاهم. الأقدم بتتحمّل 100 في المرة بزرار «تحميل 100 تذكرة بالهوية». غياب التاريخ مش معناه إن التذكرة جديدة.':'آخر 100 تذكرة مؤرخة، لحظيًا. الأقدم بزرار التحميل.')}</p><div className="flex flex-wrap gap-2"><Button disabled={busy||pageBusy||!!replyReview||!!stateReview||!!editReview} onClick={()=>readTickets(false)}>{at('تحديث نطاق التذاكر')}</Button>{pageError&&<Button disabled={busy||pageBusy} onClick={()=>readTickets(listRetry.current.append,listRetry.current.scope)}>{at('إعادة نفس قراءة التذاكر')}</Button>}</div>{pageBusy&&<p role="status">{at('جاري قراءة نطاق أو دفعة التذاكر…')}</p>}{pageError&&<p role="alert" dir="auto">{pageError}</p>}</Card>
    <fieldset disabled={pageBusy} className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
    <div className={'space-y-2 '+(sel?'hidden md:block':'')}>
      <div className="flex flex-wrap gap-1.5">{TICKET_FILTERS.map(([k,l])=><button key={k} aria-pressed={f===k} onClick={()=>setF(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-3 py-1.5 text-xs font-bold '+(f===k?'bg-nile text-white dark:bg-brand':'bg-white shadow-sm dark:bg-night-2 dark:text-line')}>{at(l)}{k!=='all'&&listState==='ready'?` (${cnt(k)})`:''}</button>)}</div>
      <input type="search" aria-label={at('البحث في التذاكر')} className={inp} placeholder={at('بحث بالاسم أو البريد أو النص...')} value={q} onChange={e=>setQ(e.target.value)}/>
      <p role="status" className="text-xs">{listState==='ready'?loadedLine:at('عدد التذاكر لسه ما اتقرأش. ')}{at(scope==='all'?'نطاق الهوية من غير تحديث مباشر.':'التذاكر القديمة المحمّلة مش باشتراك مباشر.')}</p>
      {orderedList.length>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{orderLine({ page: listPage, count: orderedList.length, more: pageMore, lang })}</p>}
      {pageMore&&<Button disabled={busy||pageBusy} onClick={older}>{at(scope==='all'?'تحميل 100 تذكرة بالهوية':'تحميل 100 تذكرة أقدم')}</Button>}
      <div className="max-h-[70vh] space-y-1.5 overflow-y-auto">
        {orderedList.map(x=>{const st=ST[x.status||'open'];return <button key={x.id} disabled={busy} onClick={()=>selectTicket(x.id)} className={'w-full rounded-2xl p-3 text-start shadow-sm min-h-11 sm:min-h-0 '+(sel===x.id?'bg-emerald/10 ring-1 ring-brand dark:bg-brand/20':'bg-white dark:bg-night-2')}>
          <div className="flex items-center justify-between gap-2"><span dir="auto" className="truncate text-sm font-bold">{x.name||x.email||at('زائر')}</span><span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{when(x.updatedAt||x.ts,lang)}</span></div>
          <p dir="auto" className="truncate text-xs text-slate-500 dark:text-slate-400">{subj(x,lang)}</p>
          <p dir="auto" className="truncate text-xs">{x.lastBy==='staff'?at('أنت: '):''}{x.lastReply&&x.lastBy==='staff'?x.lastReply:x.text}</p>
          <span className={'mt-1 inline-block rounded-lg px-2 py-0.5 text-xs font-bold '+(st?st[1]:'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200')}>{st?at(st[0]):at('حالة غير معروفة')}</span></button>})}
              {listState==='loading'&&<p role="status" className="p-3 text-sm">{at('جاري تحميل التذاكر…')}</p>}
        {listState==='error'&&<p role="alert" className="p-3 text-sm text-rose-700 dark:text-rose-300">{at('التذاكر ما اتحمّلتش. اتأكد من الاتصال والصلاحيات.')}</p>}
        {listState==='ready'&&!list.length&&<Card><Empty title={ticketEmptyTitle(f,q,lang)} body={ticketEmptyBody(f,q,datedCount,lang)}/></Card>}
      </div>
      {/* The list is what the screen is for, so it comes first and the by-id door is a link under it: it took the top of
          the column and pushed the queue below the fold (24 Dec 2026). */}
      <details className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold sm:min-h-9">{at('فتح تذكرة بالهوية')}</summary>
        <p className="mt-2 leading-6">{at('افتح تذكرة معروفة خارج الصفحات أو بدون تاريخ. بنقرأها من الخادم قبل فتح المحادثة، من غير تغيير الهوية.')}</p>
        <label className="mt-2 grid gap-1">{at('هوية التذكرة')}<input aria-label={at('هوية التذكرة للفتح')} dir="ltr" className={inp} disabled={busy} value={lookupId} onChange={e=>setLookupId(e.target.value)}/></label>
        <Button disabled={busy||!lookupId.trim()} onClick={()=>selectTicket(lookupId.trim())}>{at('فتح التذكرة من الخادم')}</Button>
        {!busy&&!lookupId.trim()&&<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{at('اكتب هوية تذكرة واحدة بدون شرطة مائلة.')}</p>}
      </details>
    </div>
    <div className={sel?'':'hidden md:block'}>
      {!cur?<p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm dark:bg-night-2 dark:text-slate-400">{at(list.length?'اختار محادثة من القائمة.':listState==='ready'?'مفيش تذاكر في الفلتر الحالي، فمفيش محادثة تتفتح. غيّر الفلتر أو امسح البحث.':listState==='loading'?'التذاكر لسه بتتحمل، فما فيش محادثة تتفتح دلوقتي.':'التذاكر ما اتحمّلتش، فما فيش محادثة تتفتح. جرّب تحديث القائمة.')}</p>:
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><button className="mb-1 inline-flex min-h-11 items-center text-xs underline sm:min-h-0 md:hidden" disabled={busy||!!replyReview} onClick={()=>{if(abandonReply()){setDraft('');setEditing(null);setSel(null)}}}>{at('رجوع للقائمة')}</button>
            <h2 className="font-bold flex flex-wrap items-center gap-2"><span dir="auto">{cur.name||cur.email||at('زائر')}</span>{cur.name&&cur.email&&<span className="text-xs font-normal text-slate-500 dark:text-slate-400" dir="ltr">{cur.email}</span>}{onOpenUser&&cur.uid&&<button type="button" onClick={()=>{if(abandonReply())onOpenUser(cur.uid)}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand/15 px-2 py-0.5 text-xs font-bold text-brand hover:bg-brand/25">{at('ملف المستخدم ↗')}</button>}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span dir="auto" className="rounded-lg bg-paper px-2 py-0.5 dark:bg-night">{cur.appType || (/Capacitor|wv/i.test(cur.device||'') ? at('📱 تطبيق أندرويد (APK)') : cur.device ? at('🌐 نسخة الويب') : at('نوع التطبيق مش مسجل'))}</span>
              {cur.appVersion && <span className="rounded-lg bg-brand/10 px-2 py-0.5 text-brand" dir="ltr">{cur.appVersion}</span>}
              {(cur.deviceModel || cur.device) && <span dir="auto" className="rounded-lg bg-paper px-2 py-0.5 dark:bg-night">{cur.deviceModel || (/Android/i.test(cur.device) ? at('📱 أندرويد') : /iPhone|iPad/i.test(cur.device) ? at('🍎 آيفون') : /Windows/i.test(cur.device) ? at('💻 كمبيوتر (Windows)') : at('🌐 متصفح'))}</span>}
              {(cur.countryName || cur.country || cur.city) && <span dir="auto" className="rounded-lg bg-emerald-50 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/40 dark:text-mint">{cur.countryName || cur.country}{cur.city ? ` · ${cur.city}` : ''}</span>}
              {cur.ip && <span className="rounded-lg bg-paper px-2 py-0.5 font-mono text-xs text-slate-500 dark:bg-night" dir="ltr">IP: {cur.ip}</span>}
              {cur.screenRes && <span className="rounded-lg bg-paper px-2 py-0.5 text-xs text-slate-500 dark:bg-night" dir="ltr">{cur.screenRes}</span>}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400"><span dir="auto">{subj(cur,lang)}</span> · {cur.uid?at('تذاكر العميل في القائمة: {count}',{count:history.length}):at('مفيش معرّف عميل على التذكرة دي')} · {slaBadge(cur,lang)}</p></div>
          <div className="flex shrink-0 flex-wrap gap-1.5"><Button size="sm" disabled={busy} onClick={toggleEscalate}>{at(cur.escalated?'إلغاء التصعيد':'تصعيد')}</Button>{cur.status==='closed'?<button className="min-h-11 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold sm:min-h-9 dark:bg-night dark:text-line" disabled={busy} onClick={()=>setStatus('open')}>{at('إعادة فتح')}</button>:<button className="min-h-11 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold sm:min-h-9 dark:bg-night dark:text-line" disabled={busy} onClick={()=>setStatus('closed')}>{at('إغلاق')}</button>}</div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs"><span>{threadState==='ready'?at('محمّل {replies}. ',{replies:repliesLabel(thread.length,lang)}):at('الردود لسه ما اتقرأتش. ')}{at('الأحدث {page} رد بيوصلوا مع التحديث المباشر، والأقدم بيتحمّلوا 50 في المرة بزرار «تحميل 50 رد أقدم». الردود اللي من غير تاريخ مش داخلة في الترتيب.',{page:TICKET_THREAD_PAGE})}</span><Button disabled={busy||threadState==='loading'||threadOlderState==='loading'} onClick={()=>setThreadReload(value=>value+1)}>{at('تحديث الردود')}</Button>{threadMore&&<Button disabled={busy||threadOlderState==='loading'} onClick={olderThread}>{at('تحميل 50 رد أقدم')}</Button>}</div>
        {threadOlderState==='loading'&&<p role="status">{at('جاري قراءة ردود أقدم…')}</p>}{threadOlderState==='error'&&<p role="alert">{at('تعذر قراءة بعض الردود. النتائج السابقة والمؤشر محفوظين؛ جرّب تاني أو حدّث الردود. المسودة محفوظة.')}</p>}
        <div className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto rounded-xl bg-slate-50 p-3 dark:bg-night">
          <Bubble by="user" text={cur.text} ts={cur.ts}/>
          {cur.reply&&<Bubble by="staff" text={cur.reply}/>}
          {threadState==='loading'&&<p role="status" className="text-sm">{at('جاري تحميل الردود…')}</p>}
          {threadState==='error'&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{at('الردود ما اتحمّلتش.')}</p>}
          {thread.map(t=><Bubble key={t.id} by={t.by} text={t.text} ts={t.ts} staff={t.staff} message={t}/>)}
        </div>
        {editing&&<div className="space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
          <p className="text-xs">{at('تعديل ردك المرسل. حالة التذكرة وعلامة القراءة مش هيتغيروا. السجل الداخلي محفوظ.')}</p>
          <textarea aria-label={at('تعديل الرد المرسل')} dir="auto" className={inp} rows={3} maxLength={900} disabled={busy||!!editReview} value={editing.text} onChange={e=>setEditing(previous=>({...previous,text:e.target.value}))}/>
          <div className="flex gap-2"><Button variant="primary" disabled={busy||!editing.text.trim()||editing.text.trim()===editing.expectedText} onClick={()=>setEditReview({...editing,text:editing.text.trim(),ticketId:cur.id,name:cur.name||cur.email||at('زائر')})}>{at('حفظ تعديل الرد')}</Button>{!busy&&editing.text.trim()===editing.expectedText&&<span className="self-center text-xs text-slate-500 dark:text-slate-400">{at('مفيش تعديل لسه محتاج حفظ.')}</span>}<Button disabled={busy} onClick={()=>{if(editing.text===editing.expectedText||window.confirm(at('تتجاهل تعديل الرد غير المحفوظ؟')))setEditing(null)}}>{at('إلغاء التعديل')}</Button></div>
        </div>}
        <p className="text-xs text-slate-500 dark:text-slate-400">{at('الردود الجاهزة بتتحط في المسودة بالعربي زي ما بتتبعت للعميل.')}</p>
        <div className="flex flex-wrap gap-1.5">{CANNED.map((c,i)=><button key={i} title={at(c)} disabled={busy||!!editing||!!replyReview} onClick={()=>{if(!draft.trim()||window.confirm(at('تستبدل مسودة الرد بالنص الجاهز؟')))setDraft(c)}} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2 py-1 text-xs dark:bg-night dark:text-line">{at(c).slice(0,26)}...</button>)}</div>
        <textarea aria-label={at('نص الرد')} dir="auto" disabled={busy||!!editing} maxLength={900} className={inp} rows={3} placeholder={at('اكتب ردك (بيوصل للعميل جوه التطبيق لحظياً)...')} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <Button variant="primary" disabled={busy||!!editing||!draft.trim()} onClick={proposeReply}>{busy?at('جاري الحفظ…'):at('إرسال الرد')}</Button>{!busy&&!editing&&!draft.trim()&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('اكتب نص الرسالة.')}</p>}
      </div>}
    </div>
  </fieldset>{msg&&<p role="status" dir="auto" className="mt-2 text-sm">{msg}</p>}<ConfirmModal dir={adminDir(lang)} cancelText={at('إلغاء')} open={!!editReview} title={at('مراجعة تعديل الرد المرسل')} confirmText={at('تأكيد تعديل الرد')} confirmDisabled={busy||editReview?.ticketId!==cur?.id} cancelDisabled={busy} onCancel={()=>{if(!busy)setEditReview(null)}} onConfirm={saveEdit} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><span className="block">{at('المستلم:')} <bdi>{editReview?.name}</bdi></span><bdi className="block break-all">{editReview?.ticketId} / {editReview?.id}</bdi><span className="block">{at('قبل:')}</span><span dir="auto" className="block whitespace-pre-wrap rounded-xl border p-3">{editReview?.expectedText}</span><span className="block">{at('بعد:')}</span><span dir="auto" className="block whitespace-pre-wrap rounded-xl border p-3">{editReview?.text}</span><span className="block">{at('التعديل يخص ردك ده فقط. النص السابق محفوظ في السجل الداخلي. حالة التذكرة والقراءة مش هيتغيروا. الإلغاء يحتفظ بالمسودة.')}</span></span>}/><ConfirmModal dir={adminDir(lang)} cancelText={at('إلغاء')} open={!!stateReview} title={at('مراجعة حالة التذكرة')} confirmText={at('تأكيد تغيير الحالة')} confirmDisabled={busy||!!stateError||stateReview?.id!==cur?.id} cancelDisabled={busy} error={stateError} onCancel={()=>{if(!busy){setStateReview(null);setStateError('')}}} onConfirm={confirmState} message={<span className="block space-y-2 break-words"><span className="block">{at('التذكرة:')} <bdi>{stateReview?.name}</bdi></span><bdi className="block">{stateReview?.id}</bdi><span className="block">{at('التغيير:')} {at(stateReview?.field==='status'?'حالة المحادثة':'التصعيد')}</span><bdi className="block">{stateValue(stateReview?.field,stateReview?.expected)} → {stateValue(stateReview?.field,stateReview?.after)}</bdi><span className="block">{at('أي تغيير متزامن في نفس الحالة يوقف الحفظ. الحالة والتدقيق يتحفظوا مع بعض. المسودة غير المرسلة مش هتتحذف.')}</span></span>}/><ConfirmModal dir={adminDir(lang)} cancelText={at('إلغاء')} open={!!replyReview} title={at('مراجعة إرسال الرد')} confirmText={at('تأكيد إرسال الرد')} confirmDisabled={busy||!!replyError||replyReview?.ticketId!==cur?.id} error={replyError} cancelDisabled={busy} onCancel={()=>{if(!busy)setReplyReview(null)}} onConfirm={send} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><span className="block">{at('المستلم:')} <bdi>{replyReview?.name}</bdi></span><bdi className="block break-all">{replyReview?.ticketId}</bdi><span className="block">{at('الحالة الحالية: {status}. حفظ الرد يحوّلها لتم الرد، حتى لو كانت مغلقة.',{status:at(ST[replyReview?.status]?.[0]||replyReview?.status||'')})}</span><span dir="auto" className="block whitespace-pre-wrap rounded-xl border p-3">{replyReview?.text}</span><span className="block">{at('الرد هيتحفظ في المحادثة مع محاولة إشعار العميل. الإلغاء يحتفظ بالمسودة، ومفيش ضمان لوصول إشعار الموبايل.')}</span></span>}/></div>
}
