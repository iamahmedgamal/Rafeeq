import {CAMPAIGN_HISTORY_PAGE,campaignHistoryPage,mergeCampaignHistory} from './admin/campaignHistory'
import { MIN_NOTIFY_BODY, previewHashOf } from './utils/notifyPreview.js'
import { arDateTime } from './utils/dateFormat.js'
import { toDate, providerOf, DAY } from './admin/analytics'
import { useMetricClock } from './admin/useMetricClock'
import { CAMPAIGN_GROUP_LIMIT, campaignPushBatches } from './admin/campaign'
import ConfirmModal from './components/ui/ConfirmModal'
import { adminText, adminDir } from './admin/adminI18n.js'
import { announcementChannel, parseScheduledFor } from './utils/scheduledAnnouncement.js'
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

const inp='min-h-11 sm:min-h-9 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const card='rounded-2xl border border-softgray bg-white p-3 shadow-sm dark:border-night-line dark:bg-night-2'
const days=(t,now=Date.now())=>{const date=toDate(t);const age=date?(now-date.getTime())/DAY:Infinity;return age<0?Infinity:age}
// A record with no readable date is a missing state, not an old one: the old formula turned both a missing stamp and
// a stamp later than the screen's clock into «أقدم من 999 يوم».
const ago=(t,lang='ar')=>{const date=toDate(t);if(!date)return adminText(lang,'مفيش تاريخ مسجل');const age=(Date.now()-date.getTime())/DAY;if(age<0)return adminText(lang,'تاريخ لاحق لوقت الشاشة');return age<1?adminText(lang,'اليوم'):age<2?adminText(lang,'امبارح'):age<999?adminText(lang,'{count} يوم',{count:Math.floor(age)}):adminText(lang,'أقدم من 999 يوم')}
const Sel=({v,set,opts})=><select aria-label={opts[0]?.[1]} className={inp} value={v} onChange={e=>set(e.target.value)}>{opts.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>

export default function AdminAudience({ canReadTickets, lang='ar' }){
  const at=(ar,vars)=>adminText(lang,ar,vars)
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
    }catch{if(mounted.current&&revision===loadRevision.current){setTicketError(at('دفعة التذاكر ما اتحمّلتش. التذاكر المحمّلة والمؤشر السابق محفوظين.'));setSources(previous=>({...previous,tickets:previous.tickets==='ready'?'ready':'error'}))}}
    finally{ticketLock.current=false;if(mounted.current)setTicketBusy(false)}
  }
  const loadAudience=async(scope=audienceScopeRef.current,append=false)=>{
    if(audienceLock.current||append&&!audienceMore)return
    audienceLock.current=true;audienceRetry.current={scope,append};setAudienceBusy(true);setAudienceError('');const revision=loadRevision.current
    try{const snapshot=await getDocsFromServer(query(collection(db,'users'),...(scope==='all'?[orderBy(documentId())]:[orderBy('lastSeen','desc')]),...(append&&audienceCursor?[startAfter(audienceCursor)]:[]),limit(AUDIENCE_PAGE+1))),page=snapshot.docs.slice(0,AUDIENCE_PAGE),rows=page.map(row=>({...row.data(),id:row.id,uid:row.id}));if(!mounted.current||revision!==loadRevision.current)return;setUsers(previous=>append?[...new Map([...previous,...rows].map(row=>[row.id,row])).values()]:rows);setAudienceCursor(page.at(-1)||null);setAudienceMore(snapshot.size>AUDIENCE_PAGE);audienceScopeRef.current=scope;setAudienceScope(scope);setSources(previous=>({...previous,users:'ready'}));loadTokenFlags(rows.map(row=>row.id),append)}
    catch{if(mounted.current&&revision===loadRevision.current){setAudienceError(at('دفعة الجمهور ما اتحمّلتش. النطاق والنتائج والمؤشر السابق محفوظين.'));setSources(previous=>({...previous,users:previous.users||'error'}))}}
    finally{audienceLock.current=false;if(mounted.current)setAudienceBusy(false)}
  }
  const loadHistory=async(append=false)=>{
    if(historyLock.current||append&&!historyMore)return
    historyLock.current=true;const epoch=++historyEpoch.current;setHistoryState('loading');setHistoryError('')
    try{const snapshot=await getDocsFromServer(query(collection(db,'messages'),orderBy(documentId()),...(append&&historyCursor?[startAfter(historyCursor)]:[]),limit(CAMPAIGN_HISTORY_PAGE+1))),page=campaignHistoryPage(snapshot.docs);if(!mounted.current||epoch!==historyEpoch.current)return;setHist(previous=>append?mergeCampaignHistory(previous,page.rows):page.rows);setHistoryCursor(page.cursor);setHistoryMore(page.more);setHistoryState('ready')}
    catch{if(mounted.current&&epoch===historyEpoch.current){setHistoryState('error');setHistoryError(at('دفعة سجل الحملات ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.'))}}
    finally{historyLock.current=false}
  }
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;loadRevision.current++}},[canReadTickets])
  const nq=catalogSearchKey(q)
  const isGoogle=user=>providerOf(user)==='google.com'
  const [visibleCount,setVisibleCount]=useState(60)
  useEffect(()=>setVisibleCount(60),[q,authFlt,audienceScope])
  const filteredUsers=users.filter(u=>(authFlt==='all'||(authFlt==='google'?isGoogle(u):providerOf(u)==='anonymous'))&&(!nq||[u.name,u.email,u.uid,u.device].some(value=>catalogSearchKey(value).includes(nq))))
  const shown=filteredUsers.slice(0,visibleCount)
  const platformText = value => { const v = String(value || '').trim(); if (!v) return ''; return ({ android: 'Android', ios: 'iOS', web: 'Web' })[v.toLowerCase()] || v }
  const match=u=>(flt.auth==='any'||(flt.auth==='yes'?isGoogle(u):providerOf(u)==='anonymous'))&&(flt.push==='any'||!!tokens[u.id])&&(flt.platform==='any'||u.platform===flt.platform)&&(flt.active==='any'||days(u.lastSeen,metricNow)<=+flt.active)&&(flt.installed==='any'||!!u.standalone)
  const matches=mode==='all'?[]:mode==='filter'?users.filter(match):users.filter(u=>picked.includes(u.id))
  const targets=matches.slice(0,CAMPAIGN_GROUP_LIMIT)
  const pushCount=mode==='all'?(pushTotal??0):targets.filter(u=>tokens[u.id]).length

  const planSend=()=>{
    if(!m.body.trim()){setSt(at('اكتب نص الرسالة.'));return}
    // 28 Dec 2026 (main): a campaign is a message, not a ping. The same floor the server enforces is enforced here, so
    // the sender sees it before the review instead of getting a refusal after it.
    if(m.body.trim().length<MIN_NOTIFY_BODY){setSt(at('نص الرسالة قصير جدًا ({min} حرف على الأقل). اكتب جملة تقول للناس إيه الجديد.',{min:MIN_NOTIFY_BODY}));return}
    if(mode==='all'&&!m.title.trim()){setSt(at('الحملة لكل الأجهزة لازم يكون ليها عنوان.'));return}
    if(mode!=='all'&&audienceError){setSt(at('جمهور قديم محفوظ للمراجعة فقط. أعد قراءة ناجحة قبل الإرسال.'));return}
    if(mode==='all'&&m.push&&pushCountState!=='ready'){setSt(pushCountState==='error'?at('عدد سجلات ربط الإشعارات مش مقروء من الخادم، فمش هنأكد وصول Push. جرّب تحديث الحالة.'):at('استنى ما نقرا عدد سجلات ربط الإشعارات قبل المراجعة.'));return}
    if(audienceBusy){setSt(at('استنى اكتمال قراءة الجمهور قبل المراجعة.'));return}
    if(mode!=='all'&&(sources.users!=='ready'||!targets.length||(mode==='filter'&&flt.push!=='any'&&sources.tokens!=='ready'))){setSt(at('حمّل البيانات واختار مستلمين قبل الإرسال.'));return}
    const reach=m.push?pushCount:(mode==='all'?users.length:targets.length)
    if(!reach){setSt(m.push?at('مفيش سجل ربط إشعارات مربوط، فمفيش جهاز هيوصله Push. اختار «صامت في صندوق الوارد» أو مستلمين عندهم سجل إشعارات.'):(mode==='all'?at('مفيش سجلات جمهور محمّلة، فمش هنقدر نأكد إن فيه مستلم واحد. حمّل الجمهور الأول.'):at('مفيش مستلمين في المجموعة.')));return}
    const when=parseScheduledFor(m.scheduledFor)
    if(!when.ok){setSt(at(when.error));return}
    const channel=announcementChannel({scheduledForMs:when.ms,push:m.push,kind:m.kind})
    setSendError('');setTypedCount('');setConfirmation({ ...m, all:mode==='all', pushCount, reach, uids:targets.map(row=>row.id), scheduledForMs:channel.scheduledForMs, push:channel.push, kind:channel.kind,id:doc(collection(db,'messages')).id,accountUid:auth.currentUser?.uid,by:auth.currentUser?.email,count:targets.length,loaded:users.length,matched:matches.length,leftOut:Math.max(0,matches.length-targets.length) })
  }

  const send=async plan=>{
    if(sendLock.current||sendError)return
    sendLock.current=true;setSending(true);setSt('')
    let inboxSaved=false
    try{
      if(!plan?.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.')
      const d={title:plan.title.trim()||'رفيق',body:plan.body.trim(),kind:plan.kind,category:plan.category,targetTab:plan.targetTab,from:plan.by,ts:serverTimestamp(),scheduledForMs:Number(plan.scheduledForMs)||0}
      if(plan.all)d.to='all';else{d.to='group';d.toUids=plan.uids}
      const batch=writeBatch(db);batch.set(doc(db,'messages',plan.id),d);batch.set(doc(db,'auditLog',plan.id),{by:plan.by,action:'إرسال رسالة',detail:plan.all?'للجميع':`مجموعة (${plan.uids.length})`,messageId:plan.id,ts:serverTimestamp()});await batch.commit()
      // A committed batch is a queued write on this device. «تم حفظ الرسالة داخل التطبيق» waits for the
      // server's own copy of the message document, so a rules rejection or a dead connection is not
      // reported to the sender as a saved announcement.
      if(!(await readDocumentNow(doc(db,'messages',plan.id))))throw new Error(at('تعذر تأكيد حفظ الرسالة.'))
      inboxSaved=true;if(plan.all)markAnnouncementPublished(db)
      if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
      let result=at('تم حفظ الرسالة داخل التطبيق.')
      if(plan.push){
        const batches=campaignPushBatches(plan.all,plan.uids)
        let sent=0
        let incomplete=false
        let repeated=false
        for(const [index,batch] of batches.entries()){
          if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
          // The campaign id names each batch, so the server refuses a second send of the same batch: a reload, a second
          // admin, or a retry after a timeout cannot push the same campaign to every device twice.
          // What goes out is what was reviewed: the server recomputes this hash from the request and refuses a
          // message that changed after the preview, and a broadcast only leaves with an explicit confirmation.
          const push={...batch,title:d.title,body:d.body,targetTab:plan.targetTab}
          const response=await adminApi('/api/notify',{...push,confirmAll:!!plan.all,previewHash:previewHashOf(push),idempotencyKey:`${plan.id}-${index}`})
          if(response.duplicate){repeated=true;continue}
          if(!response.ok||response.skipped){incomplete=true;continue}
          sent+=Number(response.sent)||0
        }
        if(repeated)result+=at(' الدفعات اللي اتقفلت قبل كده ما اتبعتتش تاني.')
        result+=sent?at(' خدمة الإشعارات قبلت {count} طلب إرسال، مش تأكيد وصول أو عدد أجهزة فريدة.',{count:sent}):at(' إشعار الموبايل ما اتأكدش.')
        if(sent&&incomplete)result+=at(' بعض دفعات الإشعارات ما اتأكدتش.')
      }
      if(!mounted.current||auth.currentUser?.uid!==plan.accountUid)return
      setConfirmation(null);setSt(result)
      setM(previous=>({...previous,title:'',body:''}))
      await load()
    }catch{if(mounted.current){const text=inboxSaved?at('الرسالة اتحفظت في صندوق الوارد، لكن نتيجة إشعار الموبايل غير مؤكدة. متعيدش إرسال الرسالة.'):at('تعذر تأكيد حفظ الرسالة. ممكن تكون اتحفظت قبل انقطاع الرد. راجع السجل بالهوية قبل أي إعادة: {id}',{id:plan.id});setSt(text);setSendError(text)}}
    finally{sendLock.current=false;if(mounted.current)setSending(false)}
  }
  const o=open?users.find(u=>u.id===open):null
  const oT=o?tickets.filter(t=>t.uid===o.uid):[]
  return <div className="space-y-3" dir={adminDir(lang)}>
    <PageHeader title={at('الحملات والرسائل')}/>
    <ConfirmModal dir={adminDir(lang)} open={!!confirmation} title={at('مراجعة الحملة')} message={confirmation?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{confirmation.title.trim()||'رفيق'}</b><span className="block whitespace-pre-wrap" dir="auto">{confirmation.body.trim()}</span><span className="block">{confirmation.all?at('الجمهور: كل مستخدمي التطبيق'):at('الجمهور: مجموعة من {count} مستخدم',{count:confirmation.count||confirmation.uids.length})}</span>{confirmation.all&&<span className="block">{at('العدد اللي الشاشة تعرفه: {loaded} سجل جمهور محمّل في العينة، و{push} سجل ربط إشعارات. ده مش إجمالي المستخدمين ولا عدد أجهزة ولا تأكيد وصول.',{loaded:confirmation.loaded||0,push:confirmation.pushCount||0})}</span>}{confirmation.leftOut>0&&<span className="block">{at('المجموعة اتقصت عند الحد: {matched} مطابق، و{leftOut} مش هيوصلهم حاجة من الحملة دي.',{matched:confirmation.matched,leftOut:confirmation.leftOut})}</span>}{confirmation.all&&<span className="block">{at('الإرسال لكل المستخدمين محتاج تأكيد مكتوب: اكتب عدد سجلات الجمهور المحمّلة ({loaded}) في الخانة الجاية. زرار تأكيد الإرسال هيفضل مقفول لحد ما الرقم يطابق.',{loaded:confirmation.loaded||0})}</span>}{confirmation.all&&<input aria-label={at('اكتب عدد سجلات الجمهور للتأكيد')} dir="ltr" inputMode="numeric" className={inp+' rf-num'} value={typedCount} onChange={e=>setTypedCount(e.target.value)} />}{confirmation.all&&typedCount.trim()&&typedCount.trim()!==String(confirmation.loaded||0)&&<span className="block font-bold text-rose-600">{at('الرقم المكتوب مش مطابق. المطلوب {loaded}.',{loaded:confirmation.loaded||0})}</span>}<span className="block">{confirmation.push?at('القناة: Push عبر FCM + صندوق الوارد · سجلات إشعارات مربوطة: {count}',{count:confirmation.pushCount||0}):confirmation.kind==='popup'?at('القناة: تنبيه شاشة داخل التطبيق'):at('القناة: صامت في صندوق الوارد')}</span><details className="block"><summary className="cursor-pointer font-bold">{at('تفاصيل الإرسال')}</summary><span className="block">{at('الحساب المرسل:')} <bdi dir="ltr" className="break-all">{confirmation.by||confirmation.accountUid||at('غير معروف')}</bdi></span>{!confirmation.all&&<details><summary>{at('هويات المستلمين الملتقطة')}</summary><span dir="ltr" className="block break-all">{confirmation.uids.join(', ')}</span></details>}<span className="block">{at('النوع: {kind} · التصنيف: {category} · الوجهة: {target}',{kind:({inbox:at('صندوق الوارد'),popup:at('تنبيه شاشة')})[confirmation.kind]||confirmation.kind,category:({general:at('إشعار عام'),religious:at('ديني / أذكار / صيام'),parenting:at('تربوي وصحة الأسرة'),services:at('خدمات حكومية وفواتير'),update:at('تحديث ومميزات التطبيق')})[confirmation.category]||confirmation.category,target:({home:at('الرئيسية'),worship:at('صلاتك والأذكار'),services:at('خلّص ورقك'),transit:at('المواصلات'),bills:at('فواتيرك'),vault:at('الخزنة'),community:at('المجتمع')})[confirmation.targetTab]||confirmation.targetTab})}</span><span className="block">{confirmation.scheduledForMs?at('مجدولة لـ {when} — الصف بيتكتب دلوقتي والتطبيق بيعرضه في وقته، من غير بناء أو نشر.',{when:new Date(confirmation.scheduledForMs).toLocaleString('ar-EG-u-nu-latn')}):at('إرسال فوري. مفيش جدولة على الشاشة دي، ومفيش جدولة على السيرفر.')}</span><span className="block">{confirmation.push&&!confirmation.scheduledForMs?at('طلب Push منفصل، مش ضمان وصول.'):at('بدون إرسال Push. الجدولة تخص صندوق الوارد داخل التطبيق فقط.')}</span><span className="block">{at('هوية العملية:')} <bdi dir="ltr" className="break-all">{confirmation.id}</bdi></span></details></span>:''}
      cancelDisabled={sending} confirmDisabled={sending||!!sendError||!confirmation?.reach||(confirmation?.all&&typedCount.trim()!==String(confirmation?.loaded||0))} error={sendError} cancelText={at('إلغاء المراجعة')} confirmText={at('تأكيد الإرسال')} onCancel={()=>{if(!sending){setConfirmation(null);setSendError('');setTypedCount('')}}} onConfirm={()=>send(confirmation)}/>
    <fieldset disabled={sending||!!confirmation} className="space-y-3">
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">{at('إرسال رسالة أو إشعار')}</h2>
      <div className="flex flex-wrap gap-1.5">{[['all',at('كل المستخدمين')],['filter',at('بفلاتر')],['selected',at('مختارين ({count})',{count:picked.length})]].map(([k,l])=><button key={k} aria-pressed={mode===k} onClick={()=>setMode(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-3 py-1.5 text-xs font-bold '+(mode===k?'bg-navy text-white':'bg-slate-100 dark:bg-night dark:text-line')}>{l}</button>)}</div>
      {mode==='filter'&&<div className="grid grid-cols-2 gap-2">
        <Sel v={flt.auth} set={v=>setFlt({...flt,auth:v})} opts={[['any',at('الحساب: الكل')],['yes',at('مسجل بجوجل')],['no',at('زائر')]]}/>
        <Sel v={flt.push} set={v=>setFlt({...flt,push:v})} opts={[['any',at('Push: الكل')],['on',at('سجل ربط إشعارات موجود')]]}/>
        <Sel v={flt.platform} set={v=>setFlt({...flt,platform:v})} opts={[['any',at('الجهاز: الكل')],['android',at('أندرويد')],['ios',at('آيفون')],['desktop',at('كمبيوتر')]]}/>
        <Sel v={flt.active} set={v=>setFlt({...flt,active:v})} opts={[['any',at('النشاط: أي وقت')],['1',at('آخر يوم')],['7',at('آخر 7 أيام')],['30',at('آخر 30 يوم')]]}/>
        <Sel v={flt.installed} set={v=>setFlt({...flt,installed:v})} opts={[['any',at('التثبيت: الكل')],['yes',at('مثبّت كتطبيق')]]}/></div>}
      {mode==='selected'&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('اختار عملاء من القائمة فوق بزرار "ضيفه لمجموعة الإرسال".')}{picked.length>0&&<button type="button" className="ms-1 inline-flex min-h-11 items-center underline sm:min-h-9" onClick={()=>setPicked([])}>{at('مسح الكل')}</button>}</p>}
      <p className="rounded-xl bg-emerald/10 px-3 py-2 text-xs font-semibold">{at('الجمهور: {audience}',{audience:mode==='all'?(audienceCountState==='ready'&&audienceTotal!=null?at('كل المستخدمين ({count})',{count:Number(audienceTotal).toLocaleString('en-US')}):at('كل المستخدمين (الشاشة مش عارفة إجمالي المستخدمين)')):(sources.users==='ready'?at('{count} من العينة',{count:targets.length}):at('العينة لسه ما اتقرأتش'))})}{mode!=='all'&&sources.users==='ready'&&matches.length>targets.length?at(' · الحد {limit}: {matched} مطابق، {leftOut} مش هيوصلهم حاجة',{limit:CAMPAIGN_GROUP_LIMIT,matched:matches.length,leftOut:matches.length-targets.length}):''}{at(' · سجلات ربط إشعارات، مش إذن أو وصول مؤكد: {count}',{count:mode==='all'?(pushCountState==='ready'?pushTotal:(pushCountState==='error'?at('القراءة فشلت'):at('لسه بتتقرا'))):(sources.tokens==='ready'?pushCount:(sources.tokens==='error'?at('القراءة فشلت'):at('لسه ما اتقرأتش')))})}{matches.length>CAMPAIGN_GROUP_LIMIT?at(' · الحد الأقصى للمجموعة {limit}.',{limit:CAMPAIGN_GROUP_LIMIT}):''}</p>
      <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('عن الأرقام وحدودها')}</summary><p className="mt-1 leading-6">{at('علامة التثبيت بتتسجل وقت الزيارة لما تكون من تطبيق مثبّت، مش كشف حالي بكل التطبيقات المثبتة. وعداد الربط بيعدّ سجلات ربط الإشعارات، مش أجهزة فريدة ولا توكنات صالحة.')}</p></details>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {[['push',at('Push عبر FCM للمتصفحات المدعومة'),'inbox',true],['popup',at('تنبيه شاشة داخل التطبيق'),'popup',false],['silent',at('صامت في صندوق الوارد'),'inbox',false]].map(([id,lbl,kd,ps])=>{
          const active=(m.kind===kd&&m.push===ps)
          return <button type="button" key={id} aria-pressed={active} onClick={()=>setM({...m,kind:kd,push:ps})} className={'min-h-11 rounded-xl border px-3 py-2 text-xs font-bold sm:min-h-9 '+(active?'border-brand bg-brand text-white':'border-softgray bg-slate-50 dark:border-night-line dark:bg-night')}>{lbl}</button>
        })}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Sel v={m.category} set={v=>setM({...m,category:v})} opts={[['general',at('التصنيف: إشعار عام')],['religious',at('ديني / أذكار / صيام')],['parenting',at('تربوي وصحة الأسرة')],['services',at('خدمات حكومية وفواتير')],['update',at('تحديث ومميزات التطبيق')]]}/>
        <Sel v={m.targetTab} set={v=>setM({...m,targetTab:v})} opts={[['home',at('عند الضغط يفتح: الرئيسية')],['worship',at('صلاتك والأذكار')],['services',at('خلّص ورقك')],['transit',at('المواصلات')],['bills',at('فواتيرك')],['vault',at('الخزنة')],['community',at('المجتمع')]]}/>
      </div>
      <label className="block text-xs font-bold">{at('وقت الظهور (اختياري)')}<input aria-label={at('وقت ظهور الإشعار')} type="datetime-local" dir="ltr" className={inp} value={m.scheduledFor} onChange={e=>setM({...m,scheduledFor:e.target.value})}/></label>
      {m.scheduledFor&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('المجدول بيظهر في صندوق الوارد داخل التطبيق في وقته، من غير Push: خدمة الإشعارات مالهاش طابور، فالصف بيتكتب دلوقتي والتطبيق بيعرضه لما الوقت يوصل.')}</p>}
      <input aria-label={at('عنوان الرسالة')} dir="auto" className={inp} placeholder={at('عنوان الرسالة')} value={m.title} onChange={e=>setM({...m,title:e.target.value})}/>
      <textarea aria-label={at('نص الحملة')} dir="auto" className={inp} rows={3} placeholder={at('نص الرسالة')} value={m.body} onChange={e=>setM({...m,body:e.target.value})}/>
      <div className="flex flex-wrap items-center justify-end gap-2"><p className="text-xs text-slate-500 dark:text-slate-400">{at('اختار الجمهور وراجع نطاق الإرسال قبل التأكيد.')}</p><Button variant="primary" disabled={sending||!m.body.trim()} onClick={planSend}>{sending?at('جاري الحفظ…'):at('مراجعة الإرسال')}</Button>{!sending&&!m.body.trim()&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('اكتب نص الرسالة.')}</p>}</div>
      {st&&<p role="status" className="text-xs font-semibold">{st}</p>}
    </div>
    <div className={card+' space-y-2'}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="min-w-0 font-bold">{at('سجلات المستخدمين المحمّلة ({count})',{count:sources.users==='ready'?users.length:(sources.users==='error'?at('القراءة فشلت'):at('لسه ما اتقرأتش'))})}</h2><Button size="sm" disabled={audienceBusy} onClick={load}>{at('تحديث')}</Button></div>
      <p className="text-xs font-bold">{audienceCountState==='ready'?at(audienceScope==='all'?'محمّل {loaded} من {total} — بترتيب المعرّف':'محمّل {loaded} من {total} — الأحدث بآخر ظهور',{loaded:users.length,total:Number(audienceTotal).toLocaleString('en-US')}):audienceCountState==='error'?at('العدد الكلي مش مقروء من الخادم دلوقتي — ده مش صفر، القراءة فشلت.'):at('بجيب العدد الكلي…')}</p>
      <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('عن الأرقام وحدودها')}</summary><p className="mt-1 leading-6">{at('إجمالي السجلات عدّاد من فهرس المجموعة، مش قراية مستند لكل مستخدم. ')}{audienceScope==='all'?at('كل سجلات التطبيق بترتيب الهوية، ومعاها السجلات اللي ما اتسجلش لها آخر ظهور، مش كل حسابات الدخول. '):at('الأحدث بس من السجلات اللي ليها آخر ظهور مسجل. ')}{at('{page} في الدفعة، وحتى 60 نتيجة من المحمّل. مش بحث شامل، وتاريخ الدعم من تذاكر الشاشة دي بس. مستندات الخزنة والأسرة مش بتوصلنا.',{page:AUDIENCE_PAGE})}</p></details>
      <label className="block text-xs font-bold">{at('نطاق جمهور التطبيق')}<select aria-label={at('نطاق جمهور التطبيق')} className={inp} disabled={audienceBusy} value={audienceScope} onChange={e=>loadAudience(e.target.value)}><option value="recent">{at('الأحدث بآخر ظهور')}</option><option value="all">{at('كل السجلات بالهوية')}</option></select></label>
      <p className="text-xs">{sources.users==='ready'?at('محمّل {count} سجل جمهور. ',{count:users.length}):(sources.users==='error'?at('قراءة الجمهور فشلت، فمفيش عدد. '):at('عدد سجلات الجمهور لسه ما اتقرأش. '))}{at('أقصى حجم للمجموعة {limit}، والهويات بتتراجع قبل الإرسال.',{limit:CAMPAIGN_GROUP_LIMIT})}</p>
      {audienceError&&<p role="alert" className="text-xs text-rose-600">{audienceError}<button type="button" disabled={audienceBusy} onClick={()=>loadAudience(audienceRetry.current.scope,audienceRetry.current.append)} className="ms-2 inline-flex min-h-11 items-center underline sm:min-h-9">{at('إعادة محاولة الجمهور')}</button></p>}
      {audienceMore&&<button type="button" disabled={audienceBusy} onClick={()=>loadAudience(audienceScope,true)} className="min-h-11 rounded-xl border border-line p-2 text-xs sm:min-h-9">{at('تحميل {page} سجل جمهور إضافي',{page:AUDIENCE_PAGE})}</button>}
      <div className="flex flex-wrap gap-1.5">{[['all',at('الكل')],['google',at('مسجلين بجوجل')],['guest',at('زوار')]].map(([k,l])=><button type="button" key={k} aria-pressed={authFlt===k} onClick={()=>setAuthFlt(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold '+(authFlt===k?'bg-brand text-white':'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{l}</button>)}</div>
      <input aria-label={at('ابحث بالاسم أو البريد أو الجهاز...')} className={inp} placeholder={at('ابحث بالاسم أو البريد أو الجهاز...')} value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="max-h-64 space-y-1.5 overflow-y-auto">{shown.map(u=><button key={u.id} aria-expanded={open===u.id} onClick={()=>setOpen(u.id===open?null:u.id)} className={'w-full rounded-xl border p-2.5 text-start text-xs min-h-11 sm:min-h-0 '+(open===u.id?'border-brand bg-emerald/10':'border-slate-200 dark:border-night-line')}>
        <div className="flex justify-between gap-2"><span className="font-bold"><bdi dir="auto">{u.name||at('زائر')}</bdi> <span className="font-normal text-slate-500 dark:text-slate-400" dir="ltr">{u.email}</span></span><span className="text-slate-500 dark:text-slate-400">{ago(u.lastSeen,lang)}</span></div>
        <p className="text-slate-500 dark:text-slate-400">{u.platform?<bdi dir="auto">{platformText(u.platform)}</bdi>:at('منصة مش مسجلة')}{u.standalone?at(' · مثبّت كتطبيق'):''}{tokens[u.uid]?at(' · سجل ربط إشعارات موجود'):''}{sources.tickets==='ready'&&at(' · تذاكر في العينة: {count}',{count:tickets.filter(t=>t.uid===u.uid).length})}</p></button>)}
        {sources.users==='error'&&<p role="alert" className="text-xs">{at('قائمة المستخدمين ما اتحمّلتش.')}</p>}
        {!sources.users&&<p role="status" className="text-xs">{at('جاري تحميل المستخدمين…')}</p>}
        {sources.users==='ready'&&!shown.length&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('مفيش مستخدمين مطابقين للبحث.')}</p>}
        {shown.length<filteredUsers.length&&<button type="button" className="w-full min-h-11 text-sm font-bold underline" onClick={()=>setVisibleCount(n=>n+60)}>{at('عرض المزيد من النتائج المحمّلة ({left})',{left:filteredUsers.length-shown.length})}</button>}</div>
      {canReadTickets&&<p className="text-xs text-slate-500 dark:text-slate-400">{sources.tickets==='ready'?at('محمّل {count} تذكرة ({page} في الدفعة، الأحدث أولاً).',{count:tickets.length,page:TICKET_PAGE}):(sources.tickets==='error'?at('قراءة التذاكر فشلت، فمفيش عدّاد لكل مستخدم.'):at('جاري تحميل التذاكر…'))}</p>}
      {ticketError&&<p role="alert" className="text-xs text-rose-600">{ticketError}</p>}
      {ticketMore&&<button type="button" disabled={ticketBusy} onClick={()=>loadTickets(true)} className="min-h-11 rounded-xl border border-line p-2 text-xs sm:min-h-9">{at('تحميل {page} تذكرة إضافية',{page:TICKET_PAGE})}</button>}
      {o&&<div className="space-y-1.5 rounded-xl bg-slate-50 dark:bg-night p-3 text-xs">
        <p className="text-sm font-bold" dir="auto">{o.name||at('زائر')}</p>
        <p className="text-slate-600"><bdi dir="ltr">{o.email||at('غير مسجل')}</bdi> · <bdi dir="auto">{platformText(o.platform)||at('منصة مش مسجلة')}</bdi> · {at('أول زيارة {date}',{date:arDateTime(toDate(o.firstSeen),{time:false,lang})||at('مش مسجلة')})} · {at('آخر ظهور {ago}',{ago:ago(o.lastSeen,lang)})}</p>
        {sources.tickets==='ready'&&<p className="font-bold">{at('تاريخ الدعم في العينة ({count})',{count:oT.length})}</p>}
        {oT.map(t=><p key={t.id} className="rounded-lg bg-white p-2">{(t.status||'open')==='open'?at('[مفتوحة] '):t.status==='answered'?at('[تم الرد] '):t.status==='closed'?at('[مغلقة] '):at('[حالة غير معروفة] ')}<span dir="auto">{(t.text||'').slice(0,120)}</span></p>)}
        <button disabled={picked.includes(o.id)} className="min-h-11 rounded-lg bg-emerald/15 px-3 py-1.5 font-bold text-brand disabled:opacity-60 sm:min-h-9" onClick={()=>{setMode('selected');setPicked(p=>p.includes(o.id)?p:[...p,o.id])}}>{picked.includes(o.id)?at('موجود في مجموعة الإرسال'):at('ضيفه لمجموعة الإرسال')}</button></div>}
    </div>

    </fieldset>
    <div className={card+' space-y-2'}><h2 className="font-bold">{at('سجل الرسائل والحملات')}</h2>{historyState==='ready'&&<p className="text-xs" title={at('25 في الدفعة بترتيب الهوية، مش الأحدث. يشمل الرسائل بلا تاريخ، والقراءة مش لقطة ثابتة. الجدولة وقت عرض داخل التطبيق، مش إثبات وصول.')}>{at('محمّل {count} رسالة',{count:hist.length})}</p>}<div className="flex flex-wrap gap-2"><Button disabled={sending||historyState==='loading'} onClick={()=>loadHistory(false)}>{at('تحديث سجل الحملات')}</Button>{historyMore&&<Button disabled={sending||historyState==='loading'} onClick={()=>loadHistory(true)}>{at('تحميل 25 رسالة تالية')}</Button>}</div>{historyState==='loading'&&<p role="status">{at('جاري تحميل سجل الحملات…')}</p>}{historyError&&<p role="alert">{historyError}</p>}{historyState==='ready'&&!hist.length&&<p>{at('مفيش رسائل في القراءة المؤكدة.')}</p>}</div>
    {hist.map(x=><div key={x.id} className={card}><p className="text-xs text-slate-500 dark:text-slate-400">{x.to==='all'?at('للجميع'):x.to==='group'?(Array.isArray(x.toUids)&&x.toUids.length?at('مجموعة ({count})',{count:x.toUids.length}):at('مجموعة مستلمين')):(x.to?<bdi dir="auto">{x.to}</bdi>:at('جمهور غير مسجل'))} · {x.kind==='popup'?at('منبثقة'):at('صندوق')} · {ago(x.ts,lang)}</p><p className="break-all text-xs text-slate-500" dir="ltr">{x.id}</p><p className="font-semibold" dir="auto">{x.title}</p><p className="text-sm" dir="auto">{x.body}</p></div>)}
  </div>
}
