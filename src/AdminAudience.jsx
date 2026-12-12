import {CAMPAIGN_HISTORY_PAGE,campaignHistoryPage,mergeCampaignHistory} from './admin/campaignHistory'
import { arDateTime } from './utils/dateFormat.js'
import DateTimeInput from './components/ui/DateTimeInput.jsx'
import { toDate, providerOf, DAY } from './admin/analytics'
import { useMetricClock } from './admin/useMetricClock'
import { CAMPAIGN_GROUP_LIMIT, campaignPushBatches } from './admin/campaign'
import ConfirmModal from './components/ui/ConfirmModal'
import { adminApi } from './admin/api'
import { Button, PageHeader } from './admin/ui'
import { catalogSearchKey } from './utils/catalogBrowse'
import {useEffect,useRef,useState} from 'react'
import {doc,writeBatch,collection,getCountFromServer,getDocsFromServer,documentId,limit,orderBy,query,startAfter,serverTimestamp,where} from 'firebase/firestore'

// 2026-12-10: the audience picker asked Firestore for a thousand-and-one users on every open to show a thousand-row list, so opening
// «الإشعارات والحملات» cost that many reads before anyone typed anything: 8 openings a day was 8,008 reads, and the
// free quota was at 60%. The page is what the screen shows, and the total is its own aggregation.
const AUDIENCE_PAGE = 50
// Same rule for the two other lists this screen read on every open: the support tickets were a flat 500 documents
// and the token collection was read whole, so an open cost 500 reads plus one per token before anyone picked a
// recipient. A page is what the screen shows, and the reach number is a count over the collection, not a read of it.
const TICKET_PAGE = 50
const TOKEN_ID_BATCH = 30
import {markAnnouncementPublished} from './utils/inboxSignalWrite'
import {readDocumentNow} from './utils/confirmedWrite'
import {auth,db} from './firebase'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'

const inp='w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const days=(t,now=Date.now())=>{const date=toDate(t);const age=date?(now-date.getTime())/DAY:Infinity;return age<0?Infinity:age}
// A record with no readable date is a missing state, not an old one: the old formula turned both a missing stamp and
// a stamp later than the screen's clock into «أقدم من 999 يوم».
const ago=t=>{const date=toDate(t);if(!date)return 'مفيش تاريخ مسجل';const age=(Date.now()-date.getTime())/DAY;if(age<0)return 'تاريخ لاحق لوقت الشاشة';return age<1?'اليوم':age<2?'امبارح':age<999?Math.floor(age)+' يوم':'أقدم من 999 يوم'}
const Sel=({v,set,opts})=><select className={inp} value={v} onChange={e=>set(e.target.value)}>{opts.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>

export default function AdminAudience({ canReadTickets }){
  const [users,setUsers]=useState([]),[tickets,setTickets]=useState([]),[tokens,setTokens]=useState({}),[hist,setHist]=useState([])
  const [historyState,setHistoryState]=useState('idle'),[historyCursor,setHistoryCursor]=useState(null),[historyMore,setHistoryMore]=useState(false),[historyError,setHistoryError]=useState('')
  const historyLock=useRef(false),historyEpoch=useRef(0)
  const [q,setQ]=useState(''),[authFlt,setAuthFlt]=useState('all'),[open,setOpen]=useState(null),[mode,setMode]=useState('all'),[picked,setPicked]=useState([])
  const [flt,setFlt]=useState({auth:'any',push:'any',platform:'any',active:'any',installed:'any'})
  const [m,setM]=useState({kind:'inbox',category:'general',targetTab:'home',scheduledFor:'',title:'',body:'',push:true}),[st,setSt]=useState('')
  const [sources,setSources]=useState({}),[sending,setSending]=useState(false),[confirmation,setConfirmation]=useState(null),[typedCount,setTypedCount]=useState('')
  const sendLock=useRef(false),mounted=useRef(true)
  const [sendError,setSendError]=useState('')
  useAdminDraftProtection(!!m.title||!!m.body,sending)
  const loadRevision=useRef(0),audienceLock=useRef(false),audienceScopeRef=useRef('recent'),audienceRetry=useRef({scope:'recent',append:false}),ticketLock=useRef(false)
  const [audienceScope,setAudienceScope]=useState('recent'),[audienceCursor,setAudienceCursor]=useState(null),[audienceMore,setAudienceMore]=useState(false),[audienceBusy,setAudienceBusy]=useState(false),[audienceError,setAudienceError]=useState(''),[audienceTotal,setAudienceTotal]=useState(null),[audienceCountState,setAudienceCountState]=useState('idle')
  const [ticketCursor,setTicketCursor]=useState(null),[ticketMore,setTicketMore]=useState(false),[ticketBusy,setTicketBusy]=useState(false),[ticketError,setTicketError]=useState('')
  const [pushTotal,setPushTotal]=useState(null),[pushCountState,setPushCountState]=useState('idle')
  const metricNow=useMetricClock()
  const load=async()=>{
    if(audienceLock.current)return
    const revision=++loadRevision.current
    setSources(previous=>({...previous,tickets:undefined,tokens:undefined}));setTickets([]);setTokens({});loadHistory(false);loadAudience(audienceScopeRef.current,false);loadTickets(false)
    // The total is one indexed count, not a document per user. When it cannot be read the box says so: a count that
    // failed is not zero users, and the old screen would have shown the list size as if it were the whole thing.
    setAudienceCountState('counting')
    getCountFromServer(query(collection(db,'users'))).then(result=>{if(!mounted.current||revision!==loadRevision.current)return;setAudienceTotal(result.data().count);setAudienceCountState('ready')}).catch(()=>{if(mounted.current&&revision===loadRevision.current)setAudienceCountState('error')})
    // Push reach is a count over the token collection, not a read of it. The per-user flag comes from the ids of the
    // audience page that is actually on screen (loadTokenFlags), so an open costs one page instead of every token.
    setPushCountState('counting')
    getCountFromServer(query(collection(db,'fcmTokens'))).then(result=>{if(!mounted.current||revision!==loadRevision.current)return;setPushTotal(result.data().count);setPushCountState('ready')}).catch(()=>{if(mounted.current&&revision===loadRevision.current)setPushCountState('error')})
  }
  // Which of the users on this page have a token record. Two chunks of 30 (the `in` limit) instead of the whole
  // collection: the screen only ever asks the flag for users it is showing.
  const loadTokenFlags=async(ids,append=false)=>{
    if(!ids.length){setSources(previous=>({...previous,tokens:'ready'}));return}
    const revision=loadRevision.current
    try{
      const found=[]
      for(let i=0;i<ids.length;i+=TOKEN_ID_BATCH){
        const snapshot=await getDocsFromServer(query(collection(db,'fcmTokens'),where(documentId(),'in',ids.slice(i,i+TOKEN_ID_BATCH))))
        found.push(...snapshot.docs.filter(row=>row.data().token).map(row=>row.id))
      }
      if(!mounted.current||revision!==loadRevision.current)return
      setTokens(previous=>append?{...previous,...Object.fromEntries(found.map(id=>[id,true]))}:Object.fromEntries(found.map(id=>[id,true])))
      setSources(previous=>({...previous,tokens:'ready'}))
    }catch{if(mounted.current&&revision===loadRevision.current)setSources(previous=>({...previous,tokens:previous.tokens==='ready'?'ready':'error'}))}
  }
  const loadTickets=async(append=false)=>{
    if(!canReadTickets||ticketLock.current||append&&!ticketMore)return
    ticketLock.current=true;setTicketBusy(true);setTicketError('');const revision=loadRevision.current
    try{
      const snapshot=await getDocsFromServer(query(collection(db,'tickets'),orderBy('ts','desc'),...(append&&ticketCursor?[startAfter(ticketCursor)]:[]),limit(TICKET_PAGE+1)))
      const page=snapshot.docs.slice(0,TICKET_PAGE),rows=page.map(row=>({...row.data(),id:row.id,uid:row.data().uid||row.id}))
      if(!mounted.current||revision!==loadRevision.current)return
      setTickets(previous=>append?[...new Map([...previous,...rows].map(row=>[row.id,row])).values()]:rows)
      setTicketCursor(page.at(-1)||null);setTicketMore(snapshot.size>TICKET_PAGE)
      setSources(previous=>({...previous,tickets:'ready'}))
    }catch{if(mounted.current&&revision===loadRevision.current){setTicketError('دفعة التذاكر ما اتحمّلتش. التذاكر المحمّلة والمؤشر السابق محفوظين.');setSources(previous=>({...previous,tickets:previous.tickets==='ready'?'ready':'error'}))}}
    finally{ticketLock.current=false;if(mounted.current)setTicketBusy(false)}
  }
  const loadAudience=async(scope=audienceScopeRef.current,append=false)=>{
    if(audienceLock.current||append&&!audienceMore)return
    audienceLock.current=true;audienceRetry.current={scope,append};setAudienceBusy(true);setAudienceError('');const revision=loadRevision.current
    try{const snapshot=await getDocsFromServer(query(collection(db,'users'),...(scope==='all'?[orderBy(documentId())]:[orderBy('lastSeen','desc')]),...(append&&audienceCursor?[startAfter(audienceCursor)]:[]),limit(AUDIENCE_PAGE+1))),page=snapshot.docs.slice(0,AUDIENCE_PAGE),rows=page.map(row=>({...row.data(),id:row.id,uid:row.id}));if(!mounted.current||revision!==loadRevision.current)return;setUsers(previous=>append?[...new Map([...previous,...rows].map(row=>[row.id,row])).values()]:rows);setAudienceCursor(page.at(-1)||null);setAudienceMore(snapshot.size>AUDIENCE_PAGE);audienceScopeRef.current=scope;setAudienceScope(scope);setSources(previous=>({...previous,users:'ready'}));loadTokenFlags(rows.map(row=>row.id),append)}
    catch{if(mounted.current&&revision===loadRevision.current){setAudienceError('دفعة الجمهور ما اتحمّلتش. النطاق والنتائج والمؤشر السابق محفوظين.');setSources(previous=>({...previous,users:previous.users||'error'}))}}
    finally{audienceLock.current=false;if(mounted.current)setAudienceBusy(false)}
  }
  const loadHistory=async(append=false)=>{
    if(historyLock.current||append&&!historyMore)return
    historyLock.current=true;const epoch=++historyEpoch.current;setHistoryState('loading');setHistoryError('')
    try{const snapshot=await getDocsFromServer(query(collection(db,'messages'),orderBy(documentId()),...(append&&historyCursor?[startAfter(historyCursor)]:[]),limit(CAMPAIGN_HISTORY_PAGE+1))),page=campaignHistoryPage(snapshot.docs);if(!mounted.current||epoch!==historyEpoch.current)return;setHist(previous=>append?mergeCampaignHistory(previous,page.rows):page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    catch{if(mounted.current&&epoch===historyEpoch.current){setHistoryState('error');setHistoryError('دفعة سجل الحملات ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.')}}
    finally{historyLock.current=false}
  }
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;loadRevision.current++}},[canReadTickets])
  const nq=catalogSearchKey(q)
  const isGoogle=user=>providerOf(user)==='google.com'
  const shown=users.filter(u=>(authFlt==='all'||(authFlt==='google'?isGoogle(u):providerOf(u)==='anonymous'))&&(!nq||[u.name,u.email,u.uid,u.device].some(value=>catalogSearchKey(value).includes(nq)))).slice(0,60)
  const match=u=>(flt.auth==='any'||(flt.auth==='yes'?isGoogle(u):providerOf(u)==='anonymous'))&&(flt.push==='any'||!!tokens[u.id])&&(flt.platform==='any'||u.platform===flt.platform)&&(flt.active==='any'||days(u.lastSeen,metricNow)<=+flt.active)&&(flt.installed==='any'||!!u.standalone)
  const matches=mode==='all'?[]:mode==='filter'?users.filter(match):users.filter(u=>picked.includes(u.id))
  const targets=matches.slice(0,CAMPAIGN_GROUP_LIMIT)
  const pushCount=mode==='all'?(pushTotal??0):targets.filter(u=>tokens[u.id]).length

  const planSend=()=>{
    if(!m.body.trim()){setSt('اكتب نص الرسالة.');return}
    if(mode!=='all'&&audienceError){setSt('جمهور قديم محفوظ للمراجعة فقط. أعد قراءة ناجحة قبل الإرسال.');return}
    if(mode==='all'&&m.push&&pushCountState!=='ready'){setSt(pushCountState==='error'?'عدد سجلات ربط الإشعارات مش مقروء من الخادم، فمش هنأكد وصول Push. جرّب تحديث الحالة.':'استنى ما نقرا عدد سجلات ربط الإشعارات قبل المراجعة.');return}
    if(audienceBusy){setSt('استنى اكتمال قراءة الجمهور قبل المراجعة.');return}
    if(mode!=='all'&&(sources.users!=='ready'||!targets.length||(mode==='filter'&&flt.push!=='any'&&sources.tokens!=='ready'))){setSt('حمّل البيانات واختار مستلمين قبل الإرسال.');return}
    const reach=m.push?pushCount:(mode==='all'?users.length:targets.length)
    if(!reach){setSt(m.push?'مفيش سجل ربط إشعارات مربوط، فمفيش جهاز هيوصله Push. اختار «صامت في صندوق الوارد» أو مستلمين عندهم سجل إشعارات.':(mode==='all'?'مفيش سجلات جمهور محمّلة، فمش هنقدر نأكد إن فيه مستلم واحد. حمّل الجمهور الأول.':'مفيش مستلمين في المجموعة.'));return}
    setSendError('');setTypedCount('');setConfirmation({ ...m, all:mode==='all', pushCount, reach, uids:targets.map(row=>row.id), scheduledForMs:0,id:doc(collection(db,'messages')).id,accountUid:auth.currentUser?.uid,by:auth.currentUser?.email,count:targets.length,loaded:users.length,matched:matches.length,leftOut:Math.max(0,matches.length-targets.length) })
  }

  const send=async plan=>{
    if(sendLock.current||sendError)return
    sendLock.current=true;setSending(true);setSt('')
    let inboxSaved=false
    try{
      if(!plan?.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.')
      const d={title:plan.title.trim()||'رفيق',body:plan.body.trim(),kind:plan.kind,category:plan.category,targetTab:plan.targetTab,from:plan.by,ts:serverTimestamp()}
      if(plan.all)d.to='all';else{d.to='group';d.toUids=plan.uids}
      const batch=writeBatch(db);batch.set(doc(db,'messages',plan.id),d);batch.set(doc(db,'auditLog',plan.id),{by:plan.by,action:'إرسال رسالة',detail:plan.all?'للجميع':`مجموعة (${plan.uids.length})`,messageId:plan.id,ts:serverTimestamp()});await batch.commit()
      // A committed batch is a queued write on this device. «تم حفظ الرسالة داخل التطبيق» waits for the
      // server's own copy of the message document, so a rules rejection or a dead connection is not
      // reported to the sender as a saved announcement.
      if(!(await readDocumentNow(doc(db,'messages',plan.id))))throw new Error('تعذر تأكيد حفظ الرسالة.')
      inboxSaved=true;if(plan.all)markAnnouncementPublished(db)
      if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
      let result='تم حفظ الرسالة داخل التطبيق.'
      if(plan.push){
        const batches=campaignPushBatches(plan.all,plan.uids)
        let sent=0
        let incomplete=false
        for(const batch of batches){
          if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
          const response=await adminApi('/api/notify',{...batch,title:d.title,body:d.body,targetTab:plan.targetTab})
          if(!response.ok||response.skipped){incomplete=true;continue}
          sent+=Number(response.sent)||0
        }
        result+=sent?` خدمة الإشعارات قبلت ${sent} طلب إرسال، مش تأكيد وصول أو عدد أجهزة فريدة.`:' إشعار الموبايل ما اتأكدش.'
        if(sent&&incomplete)result+=' بعض دفعات الإشعارات ما اتأكدتش.'
      }
      if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
      setConfirmation(null);setSt(result)
      setM(previous=>({...previous,title:'',body:''}))
      await load()
    }catch{if(mounted.current){const text=inboxSaved?'الرسالة اتحفظت في صندوق الوارد، لكن نتيجة إشعار الموبايل غير مؤكدة. متعيدش إرسال الرسالة.':'تعذر تأكيد حفظ الرسالة. ممكن تكون اتحفظت قبل انقطاع الرد. راجع السجل بالهوية قبل أي إعادة: '+plan.id;setSt(text);setSendError(text)}}
    finally{sendLock.current=false;if(mounted.current)setSending(false)}
  }
  const o=open?users.find(u=>u.id===open):null
  const oT=o?tickets.filter(t=>t.uid===o.uid):[]
  return <div className="space-y-3">
    <PageHeader title="الحملات والرسائل" subtitle="اختار الجمهور وراجع نطاق الإرسال قبل التأكيد."/>
    <ConfirmModal open={!!confirmation} title="مراجعة الحملة" message={confirmation?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{confirmation.title.trim()||'رفيق'}</b><span className="block whitespace-pre-wrap">{confirmation.body.trim()}</span><span className="block">الجمهور: {confirmation.all?'كل مستخدمي التطبيق':`مجموعة من ${confirmation.count||confirmation.uids.length} مستخدم`}</span>{confirmation.all&&<span className="block">العدد اللي الشاشة تعرفه: {confirmation.loaded||0} سجل جمهور محمّل في العينة، و{confirmation.pushCount||0} سجل ربط إشعارات. ده مش إجمالي المستخدمين ولا عدد أجهزة ولا تأكيد وصول.</span>}{confirmation.leftOut>0&&<span className="block">المجموعة اتقصت عند الحد: {confirmation.matched} مطابق، و{confirmation.leftOut} مش هيوصلهم حاجة من الحملة دي.</span>}{confirmation.all&&<span className="block">الإرسال لكل المستخدمين محتاج تأكيد مكتوب: اكتب عدد سجلات الجمهور المحمّلة ({confirmation.loaded||0}) في الخانة الجاية. زرار تأكيد الإرسال هيفضل مقفول لحد ما الرقم يطابق.</span>}{confirmation.all&&<input aria-label="اكتب عدد سجلات الجمهور للتأكيد" dir="ltr" inputMode="numeric" placeholder={String(confirmation.loaded||0)} className={inp} value={typedCount} onChange={e=>setTypedCount(e.target.value)} />}{confirmation.all&&typedCount.trim()&&typedCount.trim()!==String(confirmation.loaded||0)&&<span className="block font-bold text-rose-600">الرقم المكتوب مش مطابق. المطلوب {confirmation.loaded||0}.</span>}<span className="block">القناة: {confirmation.push?`Push عبر FCM + صندوق الوارد · سجلات إشعارات مربوطة: ${confirmation.pushCount||0}`:confirmation.kind==='popup'?'تنبيه شاشة داخل التطبيق':'صامت في صندوق الوارد'}</span><span className="block">الحساب المرسل: <bdi dir="ltr" className="break-all">{confirmation.by||confirmation.accountUid||'غير معروف'}</bdi></span>{!confirmation.all&&<details><summary>هويات المستلمين الملتقطة</summary><span dir="ltr" className="block break-all">{confirmation.uids.join(', ')}</span></details>}<span className="block">النوع: {confirmation.kind} · التصنيف: {confirmation.category} · الوجهة: {confirmation.targetTab}</span><span className="block">إرسال فوري. مفيش جدولة على الشاشة دي، ومفيش جدولة على السيرفر.</span><span className="block">{confirmation.push&&!confirmation.scheduledForMs?'طلب Push منفصل، مش ضمان وصول.':'بدون إرسال Push. الجدولة تخص صندوق الوارد داخل التطبيق فقط.'}</span><span className="block">هوية العملية: {confirmation.id}</span></span>:''}
      cancelDisabled={sending} confirmDisabled={sending||!!sendError||!confirmation?.reach||(confirmation?.all&&typedCount.trim()!==String(confirmation?.loaded||0))} error={sendError} cancelText="إلغاء المراجعة" confirmText="تأكيد الإرسال" onCancel={()=>{if(!sending){setConfirmation(null);setSendError('');setTypedCount('')}}} onConfirm={()=>send(confirmation)}/>
    <fieldset disabled={sending||!!confirmation} className="space-y-3">
    <div className={card+' space-y-2'}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="min-w-0 font-bold">سجلات المستخدمين المحمّلة ({sources.users==='ready'?users.length:(sources.users==='error'?'القراءة فشلت':'لسه ما اتقرأتش')})</h2><button className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-xs underline sm:min-h-0" disabled={audienceBusy} onClick={load}>تحديث</button></div>
      <p className="text-xs font-bold">{audienceCountState==='ready'?`إجمالي سجلات المستخدمين: ${audienceTotal} — عدّاد من فهرسة المجموعة، مش قراية مستند لكل مستخدم.`:audienceCountState==='error'?'العدد الكلي مش مقروء من الخادم دلوقتي — ده مش صفر، القراءة فشلت.':'بجيب العدد الكلي…'}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{audienceScope==='all'?'كل سجلات التطبيق بترتيب الهوية، ومعاها السجلات اللي ما اتسجلش لها آخر ظهور، مش كل حسابات الدخول. ':'الأحدث بس من السجلات اللي ليها آخر ظهور مسجل. '}{AUDIENCE_PAGE} في الدفعة، والمعروض حتى 60 نتيجة من المحمّل، مش بحث شامل. تغيير النطاق يبدّل السجلات المحمّلة، وإضافة دفعات ممكن تغيّر جمهور الفلتر اللي بيتثبت عند المراجعة. تاريخ الدعم من أحدث 500 تذكرة فقط، وسجل الحملات تحت بيكمل بدفعات 25 بترتيب الهوية، مش ترتيب زمني. البيانات هنا بيانات الحساب والجهاز وتاريخ الدعم فقط. مستندات الخزنة والأسرة على جهاز العميل ومبتوصلش لنا.</p>
      <label className="block text-xs font-bold">نطاق جمهور التطبيق<select aria-label="نطاق جمهور التطبيق" className={inp} disabled={audienceBusy} value={audienceScope} onChange={e=>loadAudience(e.target.value)}><option value="recent">الأحدث بآخر ظهور</option><option value="all">كل السجلات بالهوية</option></select></label>
      <p className="text-xs">{sources.users==='ready'?`محمّل ${users.length} سجل جمهور. `:(sources.users==='error'?'قراءة الجمهور فشلت، فمفيش عدد. ':'عدد سجلات الجمهور لسه ما اتقرأش. ')}أقصى حجم للمجموعة {CAMPAIGN_GROUP_LIMIT}، والهويات بتتراجع قبل الإرسال.</p>
      {audienceError&&<p role="alert" className="text-xs text-rose-600">{audienceError}<button type="button" disabled={audienceBusy} onClick={()=>loadAudience(audienceRetry.current.scope,audienceRetry.current.append)} className="ms-2 underline">إعادة محاولة الجمهور</button></p>}
      {audienceMore&&<button type="button" disabled={audienceBusy} onClick={()=>loadAudience(audienceScope,true)} className="rounded-xl border border-line p-2 text-xs">تحميل {AUDIENCE_PAGE} سجل جمهور إضافي</button>}
      <div className="flex flex-wrap gap-1.5">{[['all','الكل'],['google','مسجلين بجوجل'],['guest','زوار']].map(([k,l])=><button type="button" key={k} onClick={()=>setAuthFlt(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold '+(authFlt===k?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{l}</button>)}</div>
      <input className={inp} placeholder="ابحث بالاسم أو البريد أو الجهاز..." value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="max-h-64 space-y-1.5 overflow-y-auto">{shown.map(u=><button key={u.id} onClick={()=>setOpen(u.id===open?null:u.id)} className={'w-full rounded-xl border p-2.5 text-right text-xs '+(open===u.id?'border-brand bg-emerald/10':'border-slate-200 dark:border-night-line')}>
        <div className="flex justify-between gap-2"><span className="font-bold">{u.name||'زائر'} <span className="font-normal text-slate-500 dark:text-slate-400" dir="ltr">{u.email}</span></span><span className="text-slate-500 dark:text-slate-400">{ago(u.lastSeen)}</span></div>
        <p className="text-slate-500 dark:text-slate-400">{u.platform||'منصة مش مسجلة'}{u.standalone?' · مثبّت':''}{tokens[u.uid]?' · سجل ربط إشعارات موجود':''}{sources.tickets==='ready'&&` · تذاكر في العينة: ${tickets.filter(t=>t.uid===u.uid).length}`}</p></button>)}
        {sources.users==='error'&&<p role="alert" className="text-xs">قائمة المستخدمين ما اتحمّلتش.</p>}
        {!sources.users&&<p role="status" className="text-xs">جاري تحميل المستخدمين…</p>}
        {sources.users==='ready'&&!shown.length&&<p className="text-xs text-slate-500 dark:text-slate-400">مفيش مستخدمين مطابقين للبحث.</p>}</div>
      {canReadTickets&&<p className="text-xs text-slate-500 dark:text-slate-400">{sources.tickets==='ready'?`محمّل ${tickets.length} تذكرة (${TICKET_PAGE} في الدفعة، الأحدث أولاً).`:(sources.tickets==='error'?'قراءة التذاكر فشلت، فمفيش عدّاد لكل مستخدم.':'جاري تحميل التذاكر…')}</p>}
      {ticketError&&<p role="alert" className="text-xs text-rose-600">{ticketError}</p>}
      {ticketMore&&<button type="button" disabled={ticketBusy} onClick={()=>loadTickets(true)} className="rounded-xl border border-line p-2 text-xs">تحميل {TICKET_PAGE} تذكرة إضافية</button>}
      {o&&<div className="space-y-1.5 rounded-xl bg-slate-50 dark:bg-night p-3 text-xs">
        <p className="text-sm font-bold">{o.name||'زائر'}</p>
        <p dir="ltr" className="text-slate-600">{o.email||'غير مسجل'} · {o.platform} · أول زيارة {arDateTime(toDate(o.firstSeen),{time:false})||'مش مسجلة'} · آخر ظهور {ago(o.lastSeen)}</p>
        {sources.tickets==='ready'&&<p className="font-bold">تاريخ الدعم في العينة ({oT.length})</p>}
        {oT.map(t=><p key={t.id} className="rounded-lg bg-white p-2">{(t.status||'open')==='open'?'[مفتوحة] ':(t.status==='answered'?'[تم الرد] ':'[مغلقة] ')}{(t.text||'').slice(0,120)}</p>)}
        <button className="min-h-11 rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-brand sm:min-h-9" onClick={()=>{setMode('selected');setPicked(p=>p.includes(o.id)?p:[...p,o.id])}}>ضيفه لمجموعة الإرسال</button></div>}
    </div>
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">إرسال رسالة أو إشعار</h2>
      <div className="flex flex-wrap gap-1.5">{[['all','كل المستخدمين'],['filter','بفلاتر'],['selected',`مختارين (${picked.length})`]].map(([k,l])=><button key={k} onClick={()=>setMode(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-3 py-1.5 text-xs font-bold '+(mode===k?'bg-navy text-white':'bg-slate-100 dark:bg-night dark:text-line')}>{l}</button>)}</div>
      {mode==='filter'&&<div className="grid grid-cols-2 gap-2">
        <Sel v={flt.auth} set={v=>setFlt({...flt,auth:v})} opts={[['any','الحساب: الكل'],['yes','مسجل بجوجل'],['no','زائر']]}/>
        <Sel v={flt.push} set={v=>setFlt({...flt,push:v})} opts={[['any','Push: الكل'],['on','سجل ربط إشعارات موجود']]}/>
        <Sel v={flt.platform} set={v=>setFlt({...flt,platform:v})} opts={[['any','الجهاز: الكل'],['android','أندرويد'],['ios','آيفون'],['desktop','كمبيوتر']]}/>
        <Sel v={flt.active} set={v=>setFlt({...flt,active:v})} opts={[['any','النشاط: أي وقت'],['1','آخر يوم'],['7','آخر 7 أيام'],['30','آخر 30 يوم']]}/>
        <Sel v={flt.installed} set={v=>setFlt({...flt,installed:v})} opts={[['any','التثبيت: الكل'],['yes','مثبّت كتطبيق']]}/></div>}
      {mode==='selected'&&<p className="text-xs text-slate-500 dark:text-slate-400">اختار عملاء من القائمة فوق بزرار "ضيفه لمجموعة الإرسال". {picked.length>0&&<button className="underline" onClick={()=>setPicked([])}>مسح الكل</button>}</p>}
      <p className="rounded-xl bg-emerald/10 px-3 py-2 text-xs font-semibold">الجمهور: {mode==='all'?'كل المستخدمين (الشاشة مش عارفة إجمالي المستخدمين)':(sources.users==='ready'?`${targets.length} من العينة`:'العينة لسه ما اتقرأتش')}{mode!=='all'&&sources.users==='ready'&&matches.length>targets.length?` · الحد ${CAMPAIGN_GROUP_LIMIT}: ${matches.length} مطابق، ${matches.length-targets.length} مش هيوصلهم حاجة`:''} · سجلات ربط إشعارات، مش إذن أو وصول مؤكد: {mode==='all'?(pushCountState==='ready'?pushTotal:(pushCountState==='error'?'القراءة فشلت':'لسه بتتقرا')):(sources.tokens==='ready'?pushCount:(sources.tokens==='error'?'القراءة فشلت':'لسه ما اتقرأتش'))}{matches.length>CAMPAIGN_GROUP_LIMIT?` · الحد الأقصى للمجموعة ${CAMPAIGN_GROUP_LIMIT}.`:''}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">علامة التثبيت بتتسجل وقت الزيارة لما تكون من تطبيق مثبّت، مش كشف حالي بكل التطبيقات المثبتة. وعداد الربط بيعدّ سجلات ربط الإشعارات، مش أجهزة فريدة ولا توكنات صالحة.</p>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {[['push','Push عبر FCM للمتصفحات المدعومة','inbox',true],['popup','تنبيه شاشة داخل التطبيق','popup',false],['silent','صامت في صندوق الوارد','inbox',false]].map(([id,lbl,kd,ps])=>{
          const active=(m.kind===kd&&m.push===ps)
          return <button type="button" key={id} onClick={()=>setM({...m,kind:kd,push:ps})} className={'rounded-xl border px-3 py-2 text-xs font-bold '+(active?'border-brand bg-brand text-white':'border-softgray bg-slate-50 dark:border-night-line dark:bg-night')}>{lbl}</button>
        })}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Sel v={m.category} set={v=>setM({...m,category:v})} opts={[['general','التصنيف: إشعار عام'],['religious','ديني / أذكار / صيام'],['parenting','تربوي وصحة الأسرة'],['services','خدمات حكومية وفواتير'],['update','تحديث ومميزات التطبيق']]}/>
        <Sel v={m.targetTab} set={v=>setM({...m,targetTab:v})} opts={[['home','عند الضغط يفتح: الرئيسية'],['worship','صلاتك والأذكار'],['family','بيتك وولادك'],['services','ورقك والمصالح'],['transit','المواصلات'],['bills','فواتيرك'],['vault','الخزنة'],['community','المجتمع']]}/>
      </div>
      <input aria-label="عنوان الرسالة" className={inp} placeholder="العنوان" value={m.title} onChange={e=>setM({...m,title:e.target.value})}/>
      <textarea aria-label="نص الحملة" className={inp} rows={3} placeholder="نص الرسالة" value={m.body} onChange={e=>setM({...m,body:e.target.value})}/>
      <Button variant="primary" disabled={sending||!m.body.trim()} onClick={planSend}>{sending?'جاري الحفظ…':'مراجعة الإرسال'}</Button>
      {st&&<p role="status" className="text-xs font-semibold">{st}</p>}
    </div>
    </fieldset>
    <div className={card+' space-y-2'}><h2 className="font-bold">سجل الرسائل والحملات</h2>{historyState==='ready'&&<p className="text-xs" title="25 في الدفعة بترتيب الهوية، مش الأحدث. يشمل الرسائل بلا تاريخ، والقراءة مش لقطة ثابتة. الجدولة وقت عرض داخل التطبيق، مش إثبات وصول.">محمّل {hist.length} رسالة</p>}<div className="flex flex-wrap gap-2"><Button disabled={sending||historyState==='loading'} onClick={()=>loadHistory(false)}>تحديث سجل الحملات</Button>{historyMore&&<Button disabled={sending||historyState==='loading'} onClick={()=>loadHistory(true)}>تحميل 25 رسالة تالية</Button>}</div>{historyState==='loading'&&<p role="status">جاري تحميل سجل الحملات…</p>}{historyError&&<p role="alert">{historyError}</p>}{historyState==='ready'&&!hist.length&&<p>مفيش رسائل في القراءة المؤكدة.</p>}</div>
    {hist.map(x=><div key={x.id} className={card}><p className="text-xs text-slate-500 dark:text-slate-400">{x.to==='all'?'للجميع':x.to==='group'?`مجموعة${Array.isArray(x.toUids)&&x.toUids.length?` (${x.toUids.length})`:''}`:x.to||'جمهور غير مسجل'} · {x.kind==='popup'?'منبثقة':'صندوق'} · {ago(x.ts)}</p><p className="break-all text-xs text-slate-500" dir="ltr">{x.id}</p><p className="font-semibold">{x.title}</p><p className="text-sm">{x.body}</p></div>)}
  </div>
}
