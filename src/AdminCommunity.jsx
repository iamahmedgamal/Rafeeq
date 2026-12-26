import {parseAdminPoints} from './utils/adminPoints'
import { arDateTime as arDate } from './utils/dateFormat'
import {filterReviewSnapshot} from './admin/filterReviewSnapshot'
import {memberRecordedDate} from './admin/communityMemberDate'
import {profilePatch} from './admin/userProfilePatch'
import {moderationSettingsSnapshot,moderationSettingsDraft} from './admin/moderationSettings'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import {takePendingCommunitySub} from './admin/communitySubHandoff'
import ConfirmModal from './components/ui/ConfirmModal'
import { RESERVED_USERNAMES } from './utils/usernames'
import { useModal } from './utils/useModal'
import { adminApi } from './admin/api'
import { apiUrl } from './utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import { collection, documentId, disableNetwork, enableNetwork, doc, getCountFromServer, getDocFromServer as getDoc, getDocsFromServer as getDocs, limit, orderBy, query, setDoc, startAfter, where } from 'firebase/firestore'
import { auth, db } from './firebase'
import { AVATAR_FRAMES, AVATARS, BADGE_DEFS, canGrantBadgeManually, getTierForPoints, PRO_NAME_COLORS, SPECIAL_EMOTES, STAFF_TAG_SUGGESTIONS } from './utils/communityProfile'
import { DEFAULT_BLOCKED_WORDS, REVIEW_WORD_ADDITIONS } from './utils/profanityFilter'
import AvatarSvg from './components/AvatarSvg'
import { failureText } from './utils/failureText'
import { orderByPriority, orderLine } from './admin/listOrder'
import { adminText, adminDir } from './admin/adminI18n'

const card = 'rounded-2xl border border-softgray bg-white p-3 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy dark:border-night-line dark:bg-night dark:text-line'
const valueText=(v,at)=>Array.isArray(v)?(v.length?v.join(at('، ')):at('فاضية')):v&&typeof v==='object'?at('سجل محفوظ'):String(v)
const COMMUNITY_STATUS_LABELS = { active: 'منشور', hold: 'معلّق للمراجعة', hidden: 'مخفي', deleted: 'محذوف', deleted_by_user: 'حذفه المستخدم' }
const REPORT_REASON_LABELS = { spam: 'إعلان أو سبام', abuse: 'ألفاظ غير لائقة أو إساءة', misleading: 'معلومة مضللة أو غير صحيحة', personal_info: 'نشر أرقام هواتف أو بيانات شخصية' }
const REPORT_STATUS_LABELS = { open: 'مفتوح', resolved: 'اتحل' }
const codeLabel = (map, code, at) => at(map[code] || code)
// A badge is shown the way the member sees it, with the stored id beside it, so the person fixing a counter can
// tell which chip on the phone screen they are about to change.
const badgeNames = (ids, at) => { const list = Array.isArray(ids) ? ids : []; return list.length ? list.map(id => BADGE_DEFS[id] ? `${at(BADGE_DEFS[id].label)} (${id})` : id).join(' · ') : at('مفيش') }

export default function AdminCommunity({ onInspectUser, canGrantPro = false, canReadAccounts = false, canEditMembers = false, canDmMembers = false, canManageSettings = false, lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const fmtDate=v=>{if(lang!=='en')return arDate(v);if(v===null||v===undefined||v==='')return '';const d=v instanceof Date?v:new Date(v);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'}).format(d):''}
  const [sub, setSub] = useState(() => takePendingCommunitySub() || 'posts')
  const [filterDecision,setFilterDecision]=useState(null),[filterDecisionError,setFilterDecisionError]=useState('')
  const [reviewSaving,setReviewSaving]=useState(false),reviewSaveLock=useRef(false)

  const [listsBaseline,setListsBaseline]=useState(null),[listsReview,setListsReview]=useState(null),[listsSaving,setListsSaving]=useState(false),[listsError,setListsError]=useState(''),[listsLoadedText,setListsLoadedText]=useState(null),[listsReadError,setListsReadError]=useState('')
  const listsLock=useRef(false),listsDirtyRef=useRef(false)
  const [controlReview,setControlReview]=useState(null),[controlSaving,setControlSaving]=useState(false),[controlError,setControlError]=useState('')
  const [awardReview,setAwardReview]=useState(null),[awardSaving,setAwardSaving]=useState(false),[awardError,setAwardError]=useState('')
  const [reportAwardReview,setReportAwardReview]=useState(null),[reportAwardSaving,setReportAwardSaving]=useState(false),[reportAwardError,setReportAwardError]=useState('')
  // Every discard asks in the panel's own dialog, says what is lost, and defaults to keeping the draft.
  const [discardAsk,setDiscardAsk]=useState(null)
  const controlLock=useRef(false)
  const [purgeReview,setPurgeReview]=useState(null),[purgeReason,setPurgeReason]=useState(''),[purgeSaving,setPurgeSaving]=useState(false),[purgeError,setPurgeError]=useState('')
  const purgeLock=useRef(false)
  const [counterFix,setCounterFix]=useState(null),[counterSaving,setCounterSaving]=useState(false),[counterError,setCounterError]=useState('')
  const counterLock=useRef(false)
  const planControl=(post,key)=>{setControlError('');setControlReview({post:{...post},key,value:!post[key],accountUid:auth.currentUser?.uid})}
  const [memberReview,setMemberReview]=useState(null),[memberSaving,setMemberSaving]=useState(false),[memberError,setMemberError]=useState('')
  const memberLock=useRef(false)
  const planMember=async(uid,mode,reason)=>{if(memberLock.current)return;memberLock.current=true;setMemberSaving(true);setMemberError('');try{const snapshot=await getDoc(doc(db,'communityProfiles',uid));if(!snapshot.exists())throw Error('ملف العضو غير موجود في القراءة الحالية.');const profile=snapshot.data();setMemberReview({uid,mode,reason,profile,accountUid:auth.currentUser?.uid})}catch{setMsg(at('حالة العضو ما اتأكدتش من الخادم. مفيش إجراء اتبعت.'))}finally{memberLock.current=false;setMemberSaving(false)}}
  const [contentReview,setContentReview]=useState(null),[contentSaving,setContentSaving]=useState(false),[contentSaveError,setContentSaveError]=useState('')
  const contentSaveLock=useRef(false)
  const planContent=(post,status)=>{setContentSaveError('');setContentReview({post:{...post},status,accountUid:auth.currentUser?.uid})}
  const [reportReview,setReportReview]=useState(null),[reportSaving,setReportSaving]=useState(false),[reportSaveError,setReportSaveError]=useState('')
  const reportSaveLock=useRef(false)
  const planReport=(report,status)=>{setReportSaveError('');setReportReview({report:{...report},status,accountUid:auth.currentUser?.uid})}
  const [posts, setPosts] = useState([])
  const [postCursor, setPostCursor] = useState(null)
  const [postMore, setPostMore] = useState(false)
  const [postScope,setPostScope]=useState('recent'),[postError,setPostError]=useState('')
  const postReadLock=useRef(false),postScopeRef=useRef('recent')
  const resetPostScope=async scope=>{if(postReadLock.current||dataLoading)return;postReadLock.current=true;setPostBusy(true);setPostError('');try{const snapshot=await getDocs(query(collection(db,'communityPosts'),scope==='all'?orderBy(documentId()):orderBy('createdAt','desc'),limit(81))),page=snapshot.docs.slice(0,80);postScopeRef.current=scope;setPostScope(scope);setPosts(page.map(d=>({...d.data(),id:d.id})));setPostCursor(page.at(-1)||null);setPostMore(snapshot.size>80)}catch{setPostError(at('تغيير نطاق المنشورات ما اتأكدش. النتائج والنطاق السابق محفوظين.'))}finally{postReadLock.current=false;setPostBusy(false)}}
  const [postBusy, setPostBusy] = useState(false)
  const [commentHistory, setCommentHistory] = useState({})
  const commentReadLocks=useRef(new Set())
  const [legacyReports,setLegacyReports]=useState([])
  const [reports, setReports] = useState([])
  const [reportCursor,setReportCursor]=useState(null),[reportMore,setReportMore]=useState(false),[reportBusy,setReportBusy]=useState(false),[reportError,setReportError]=useState('')
  const [reportPage,setReportPage]=useState(1)
  // بلاغات المجتمع: المفتوح الأول لأنه مستني إجراء، وبعده المقفول.
  const orderedReports = orderByPriority(reports, {
    statusOf: r => r.status,
    ranks: { open: 0, resolved: 1, dismissed: 1, superseded: 2 }
  })
  const reportLock=useRef(false)
  const [profiles, setProfiles] = useState([])
  const [accountsError,setAccountsError]=useState('')
  const [profileScope,setProfileScope]=useState('points'),[profileCursor,setProfileCursor]=useState(null),[profileMore,setProfileMore]=useState(false),[profileBusy,setProfileBusy]=useState(false),[profilePageError,setProfilePageError]=useState('')
  const profileReadLock=useRef(false),profileScopeRef=useRef('points')
  const readProfiles=async(scope=profileScopeRef.current,append=false)=>{if(profileReadLock.current||dataLoading)return;profileReadLock.current=true;setProfileBusy(true);setProfilePageError('');const revision=dataRevision.current;try{const snapshot=await getDocs(query(collection(db,'communityProfiles'),scope==='all'?orderBy(documentId()):orderBy('points','desc'),...(append&&profileCursor?[startAfter(profileCursor)]:[]),limit(151))),page=snapshot.docs.slice(0,150);if(revision!==dataRevision.current)return;profileScopeRef.current=scope;setProfileScope(scope);setProfiles(old=>append?[...new Map([...old,...page.map(d=>({...d.data(),id:d.id}))].map(row=>[row.id,row])).values()]:page.map(d=>({...d.data(),id:d.id})));setProfileCursor(page.at(-1)||null);setProfileMore(snapshot.size>150);void readAccounts(page)}catch{if(revision===dataRevision.current)setProfilePageError(at('دفعة الأعضاء ما اتأكدتش. النتائج والنطاق والمؤشر السابق محفوظين.'))}finally{profileReadLock.current=false;setProfileBusy(false)}}
  const [reviewScope,setReviewScope]=useState('pending'),[reviewError,setReviewError]=useState('')
  const reviewReadLock=useRef(false),reviewScopeRef=useRef('pending'),reviewRetryRef=useRef({scope:'pending',append:false})
  const [reviewCursor,setReviewCursor]=useState(null),[reviewMore,setReviewMore]=useState(false),[reviewLoading,setReviewLoading]=useState(false)
  const [modLogs, setModLogs] = useState([])
  const [blockedText, setBlockedText] = useState(DEFAULT_BLOCKED_WORDS.join(', '))
  const [whitelistText, setWhitelistText] = useState('')
  const [reservedText, setReservedText] = useState(RESERVED_USERNAMES.join(', '))
  const [usersMap, setUsersMap] = useState({})
  const [q, setQ] = useState('')
  const [editComment,setEditComment]=useState(null)
  const [editReview,setEditReview]=useState(null),[editSaving,setEditSaving]=useState(false),[editError,setEditError]=useState('')
  const commentSaving=editSaving
  const editLock=useRef(false)
  const planEdit=(target,body,title)=>{const text=String(body||'').trim(),heading=title===undefined?undefined:String(title||'').trim();if(text.length<2||text.length>(target.type==='comment'?1000:1500)||heading?.length>120){setMsg(at('راجع النص: من 2 إلى {max} حرف، والعنوان حتى 120 ، من غير قص تلقائي.',{max:target.type==='comment'?'1000':'1500'}));return}setEditError('');setEditReview({...target,body:text,...(heading!==undefined?{title:heading}:{}),accountUid:auth.currentUser?.uid})}
  const commitEdit=async()=>{if(editLock.current||!editReview||editError)return;editLock.current=true;setEditSaving(true);try{const review=editReview;if(auth.currentUser?.uid!==review.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_edit',targetType:review.type,postId:review.postId,...(review.commentId?{commentId:review.commentId}:{}),body:review.body,...(review.title!==undefined?{title:review.title}:{}),expectedBody:review.expectedBody,...(review.expectedTitle!==undefined?{expectedTitle:review.expectedTitle}:{})});if(!ok)throw Error('الحفظ ما اتأكدش. المسودة محفوظة. اقفل المراجعة وحدّث المحتوى قبل محاولة جديدة.');if(review.type==='comment'){await loadCommentHistory(review.postId);setEditComment(null)}else setEditId(null);setEditReview(null);setMsg(at('النص وسجل المراجعة اتحفظوا مع بعض. وسم التعديل بيظهر للناس.'))}catch(error){setEditError(at(failureText(error, 'ar')))}finally{editLock.current=false;setEditSaving(false)}}
  const [editExpected,setEditExpected]=useState(null)
  const [editId, setEditId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [selectedUid, setSelectedUid] = useState('')
  const [postFilter, setPostFilter] = useState('all')
  const [editUser, setEditUser] = useState(null) // { uid, displayName, username, avatarId, points, manualBadges, customTag, nameColor }
  const [profileReview,setProfileReview]=useState(null),[profileSaving,setProfileSaving]=useState(false),[profileError,setProfileError]=useState('')
  const profileLock=useRef(false),profileOpenLock=useRef(false)
  function memberDraftKeys(){
    if(!editUser?.baseline)return []
    const points=parseAdminPoints(editUser.points)
    const after={...profileForm(editUser),points,customTag:editUser.customTag?.label?editUser.customTag:null}
    return Object.keys(profilePatch(editUser.baseline,after,editUser.profile).after)
  }
  const profileForm=profile=>({displayName:profile.displayName||'',username:profile.username||'',avatarId:profile.avatarId||'av_1',points:profile.points??0,manualBadges:profile.manualBadges||[],customTag:profile.customTag||null,nameColor:profile.nameColor||''})
  const openMemberEditor=async uid=>{if(!canEditMembers||profileOpenLock.current)return;profileOpenLock.current=true;try{const accountUid=auth.currentUser?.uid,[snapshot,acct]=await Promise.all([getDoc(doc(db,'communityProfiles',uid)),canReadAccounts?getDoc(doc(db,'users',uid)):Promise.resolve(null)]);if(!snapshot.exists()||accountUid!==auth.currentUser?.uid)throw Error();const profile=snapshot.data(),form=profileForm(profile);setEditUser({...form,uid,profile,baseline:form,accountUid});if(acct?.exists())setUsersMap(old=>({...old,[uid]:acct.data()}));setProfileError('')}catch{setMsg(at('ملف العضو ما اتأكدش من الخادم. مفيش مسودة قديمة اتفتحت.'))}finally{profileOpenLock.current=false}}
  const [dmReview,setDmReview]=useState(null),[dmSaving,setDmSaving]=useState(false),[dmError,setDmError]=useState('')
  const [radarStagingId,setRadarStagingId]=useState('')
  const dmLock=useRef(false)
  const [grantReview,setGrantReview]=useState(null),[grantSaving,setGrantSaving]=useState(false),[grantError,setGrantError]=useState('')
  const grantLock=useRef(false)
  const planGrant=async uid=>{if(grantLock.current)return;grantLock.current=true;setGrantSaving(true);setGrantError('');try{const accountUid=auth.currentUser?.uid,[p,s]=await Promise.all([getDoc(doc(db,'communityProfiles',uid)),getDoc(doc(db,'subscriptions',uid))]);if(!p.exists()||accountUid!==auth.currentUser?.uid)throw Error();setGrantReview({uid,name:p.data().displayName||'',accountUid,subscription:s.exists()?s.data():null})}catch{setMsg(at('العضو والاشتراك ما اتأكدوش من الخادم. مفيش منحة اتبعتت.'))}finally{grantLock.current=false;setGrantSaving(false)}}
  const commitReportAward=async()=>{if(!reportAwardReview||reportAwardSaving)return;setReportAwardSaving(true);setReportAwardError('');try{const report=reportAwardReview.report;const ok=await callAdmin({action:'points_report_award',reference:report.id});if(!ok)throw Error('الاعتماد ما اتأكدش. اقفل النافذة وحدّث البلاغات قبل محاولة جديدة.');setReportAwardReview(null);setMsg(at('البلاغ اتعتمد كبلاغ صحيح، والنقاط وسجل المراجعة اتحفظوا مع بعض.'))}catch(error){setReportAwardError(at(failureText(error, 'ar')))}finally{setReportAwardSaving(false)}}
  const commitAward=async()=>{if(!awardReview||awardSaving)return;setAwardSaving(true);setAwardError('');try{const post=awardReview.post;const ok=await callAdmin({action:'points_post_award',reference:post.id});if(!ok)throw Error('الاعتماد ما اتأكدش. اقفل النافذة وحدّث المحتوى قبل محاولة جديدة.');setAwardReview(null);setMsg(at('المساهمة اتعتمدت، والنقاط وسجل المراجعة اتحفظوا مع بعض.'))}catch(error){setAwardError(at(failureText(error, 'ar')))}finally{setAwardSaving(false)}}
  const commitGrant=async()=>{if(grantLock.current||!grantReview||grantError)return;grantLock.current=true;setGrantSaving(true);try{const review=grantReview;if(auth.currentUser?.uid!==review.accountUid)throw Error('جلسة الإدارة اتغيّرت.');if(!await callAdmin({action:'admin_grant_pro',targetUid:review.uid,days:30,expectedSubscription:review.subscription}))throw Error('المنحة ما اتأكدتش. اقفل المراجعة وأعد القراءة.');setGrantReview(null);setMsg(at('منحة 30 يوم وسجل المراجعة اتحفظوا مع بعض.'))}catch(error){setGrantError(at(failureText(error, 'ar')))}finally{grantLock.current=false;setGrantSaving(false)}}
  const [dmTarget, setDmTarget] = useState(null) // { uid, email, name, body }
  const [msg, setMsg] = useState('')
  listsDirtyRef.current=!!listsLoadedText&&(blockedText!==listsLoadedText.blocked||whitelistText!==listsLoadedText.white||reservedText!==listsLoadedText.reserved)
  useAdminDraftProtection(!!(editId||editComment||editReview||editUser||profileReview||dmTarget?.body?.trim()||dmReview||grantReview||listsReview||contentReview||reportReview||memberReview||controlReview||filterDecision)||listsDirtyRef.current,editSaving||dmSaving||grantSaving||profileSaving||listsSaving||contentSaving||reportSaving||memberSaving||controlSaving||reviewSaving)

  const [dataLoading,setDataLoading]=useState(false),[dataLoaded,setDataLoaded]=useState(false),[dataError,setDataError]=useState('')
  const dataRevision=useRef(0)
  // Opening this tab used to read eight lists at once: 585 reads before the screen drew anything, every single time.
  // Counts are what the tab strip and the headings need, and four count aggregations cost about four reads. Each list
  // is read when its own sub-tab is opened, one page of 50, and kept for five minutes with the «آخر قراءة · من الكاش»
  // line. A count is a total and says so; a page says «محمّل» and how much of the total it is.
  const [counts,setCounts]=useState(null),[countsAt,setCountsAt]=useState(0)
  const [loadedAt,setLoadedAt]=useState({})
  const SUB_TTL=5*60*1000
  const subStale=k=>!loadedAt[k]||Date.now()-loadedAt[k]>SUB_TTL
  const markLoaded=k=>setLoadedAt(old=>({...old,[k]:Date.now()}))
  const loadCounts=async()=>{
    setDataLoading(true);setDataError('')
    let timeout
    try{
      await auth.authStateReady?.()
      if(!auth.currentUser)throw new Error('No authenticated session')
      const [postsN,openN,membersN,pendingN]=await Promise.race([Promise.all([
        getCountFromServer(collection(db,'communityPosts')),
        getCountFromServer(query(collection(db,'communityReports'),where('status','==','open'))),
        getCountFromServer(collection(db,'communityProfiles')),
        getCountFromServer(query(collection(db,'communityModerationLogs'),where('status','==','pending')))
      ]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Community read timeout')),15000)})])
      setCounts({posts:postsN.data().count,openReports:openN.data().count,members:membersN.data().count,pendingReviews:pendingN.data().count})
      setCountsAt(Date.now());setDataLoaded(true)
    }catch{setDataError(at('عدادات المجتمع ما اتقرأتش من الخادم. اللي معروض آخر قراءة محفوظة.'))}
    finally{clearTimeout(timeout);setDataLoading(false)}
  }
  // The moderation lists are one settings document, read when that sub-tab is opened.
  const readLists=async(force=false)=>{
    if(listsDirtyRef.current&&!force)return
    setListsReadError('')
    try{const mSnap=await getDoc(doc(db,'settings','moderation'))
      const md=mSnap.exists()?mSnap.data():{},text={blocked:Array.isArray(md.blockedWords)?[...new Set([...md.blockedWords,...REVIEW_WORD_ADDITIONS])].join(', '):DEFAULT_BLOCKED_WORDS.join(', '),white:Array.isArray(md.whitelistWords)?md.whitelistWords.join(', '):'',reserved:Array.isArray(md.reservedUsernames)?[...new Set([...RESERVED_USERNAMES,...md.reservedUsernames])].join(', '):RESERVED_USERNAMES.join(', ')}
      setListsBaseline(moderationSettingsSnapshot(md));setListsLoadedText(text);setBlockedText(text.blocked);setWhitelistText(text.white);setReservedText(text.reserved)
    }catch{setListsReadError(at('القراءة فشلت'))}
  }
  const readReportsFirst=async()=>{
    if(reportLock.current||dataLoading)return
    reportLock.current=true;setReportBusy(true);setReportError('');const revision=dataRevision.current
    try{const [snapshot,legacySnap]=await Promise.all([
      getDocs(query(collection(db,'communityReports'),orderBy(documentId()),limit(81))),
      getDocs(query(collection(db,'userReports'),limit(30)))
    ]);if(revision!==dataRevision.current)return
      setReports(snapshot.docs.slice(0,80).map(d=>({...d.data(),id:d.id})));setReportCursor(snapshot.docs.slice(0,80).at(-1)||null);setReportMore(snapshot.size>80);setReportPage(1)
      setLegacyReports(legacySnap.docs.map(d=>({...d.data(),id:d.id})))
    }catch{if(revision===dataRevision.current)setReportError(at('دفعة البلاغات ما اتحمّلتش. جرّب تاني.'))}
    finally{reportLock.current=false;setReportBusy(false)}
  }
  // Account records (the email column) for the members on screen only. The old open read 150 of them to show 50.
  const readAccounts=async rows=>{
    if(!canReadAccounts)return
    const uids=[...new Set(rows.map(r=>r.uid||r.id).filter(Boolean))]
    const found={}
    let failed=false
    for(let i=0;i<uids.length;i+=30){
      try{const snap=await getDocs(query(collection(db,'users'),where(documentId(),'in',uids.slice(i,i+30))))
        snap.docs.forEach(d=>{found[d.id]=d.data()})}catch{failed=true}
    }
    if(Object.keys(found).length)setUsersMap(old=>({...old,...found}))
    // An email cell that is blank because the read failed looks exactly like a member with no email on file, and the
    // dashboard used to say nothing at all (independent review, 23 Dec).
    setAccountsError(failed?at('إيميلات بعض الأعضاء ما اتحمّلتش. الخانة الفاضية مش معناها إن مفيش إيميل. حدّث الأعضاء وجرّب تاني.'):'')
  }
  const openSub=async(key=sub,force=false)=>{
    try{
      if(key==='posts'&&(force||subStale('posts'))){await resetPostScope(postScopeRef.current);markLoaded('posts');return}
      if(key==='reports'&&(force||subStale('reports'))){await readReportsFirst();markLoaded('reports');return}
      if(key==='users'&&(force||subStale('users'))){await readProfiles(profileScopeRef.current);markLoaded('users');return}
      if(key==='moderation'){if(canManageSettings)await readLists(force);if(force||subStale('moderation')){await readReviews(reviewScopeRef.current);markLoaded('moderation')}}
    }catch(e){
      // Each reader above reports its own failure on its own card; this catch is the backstop for one that throws
      // before it can, and it used to leave no trace anywhere (independent review, 23 Dec).
      console.warn('[community] ' + key + ' open failed: ' + (e?.message || e))
    }
  }
  const refreshLock=useRef(false)
  const retryAll=async()=>{
    if(refreshLock.current||postReadLock.current||profileReadLock.current||reviewReadLock.current)return
    if(editId||editComment){setMsg(at('اقفل مسودة النص أو احفظها قبل تحديث المجتمع.'));return}
    if(listsDirtyRef.current){setDiscardAsk({kind:'lists',run:()=>{listsDirtyRef.current=false;retryAll()}});return}
    refreshLock.current=true;setDataLoading(true)
    try{await disableNetwork(db);await enableNetwork(db);await loadCounts();return await openSub(sub,true)}
    catch{setDataError(at('تعذر تجديد الاتصال. آخر بيانات اتحمّلت لسه محفوظة، جرّب تاني لما الاتصال يرجع.'));setDataLoading(false);return false}
    finally{refreshLock.current=false}
  }
  const readReviews=async(scope=reviewScopeRef.current,append=false)=>{
    if(reviewReadLock.current||dataLoading||(append&&(!reviewCursor||!reviewMore)))return
    reviewReadLock.current=true;reviewRetryRef.current={scope,append};setReviewLoading(true);setReviewError('');const revision=dataRevision.current
    try{const snapshot=await getDocs(query(collection(db,'communityModerationLogs'),...(scope==='pending'?[where('status','==','pending')]:[]),orderBy(documentId()),...(append?[startAfter(reviewCursor)]:[]),limit(51))),page=snapshot.docs.slice(0,50);if(revision!==dataRevision.current)return;reviewScopeRef.current=scope;setReviewScope(scope);setModLogs(old=>append?[...new Map([...old,...page.map(d=>({...d.data(),id:d.id}))].map(row=>[row.id,row])).values()]:page.map(d=>({...d.data(),id:d.id})));setReviewCursor(page.at(-1)||null);setReviewMore(snapshot.size>50)}
    catch{if(revision===dataRevision.current)setReviewError(at('دفعة سجل الفلتر ما اتأكدتش. النتائج والنطاق والمؤشر السابق محفوظين.'))}
    finally{reviewReadLock.current=false;setReviewLoading(false)}
  }
  const loadMoreReports=async()=>{
    if(reportLock.current||dataLoading||!reportMore||!reportCursor)return
    reportLock.current=true;setReportBusy(true);setReportError('');const revision=dataRevision.current
    try{const snapshot=await getDocs(query(collection(db,'communityReports'),orderBy(documentId()),startAfter(reportCursor),limit(81)));if(revision!==dataRevision.current)return;const page=snapshot.docs.slice(0,80);setReportPage(n=>n+1);setReports(previous=>[...new Map([...previous,...page.map(row=>({...row.data(),id:row.id}))].map(row=>[row.id,row])).values()]);setReportCursor(page.at(-1)||null);setReportMore(snapshot.size>80)}
    catch{if(revision===dataRevision.current)setReportError(at('دفعة البلاغات ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين، جرّب تاني.'))}
    finally{reportLock.current=false;setReportBusy(false)}
  }
  const loadOlderPosts=async()=>{
    if(postReadLock.current||dataLoading||!postCursor||!postMore)return
    postReadLock.current=true;setPostBusy(true);setPostError('');const revision=dataRevision.current
    try{
      const snapshot=await getDocs(query(collection(db,'communityPosts'),postScopeRef.current==='all'?orderBy(documentId()):orderBy('createdAt','desc'),startAfter(postCursor),limit(81)))
      if(revision!==dataRevision.current)return
      setPosts(old=>[...old,...snapshot.docs.slice(0,80).map(d=>({...d.data(),id:d.id})).filter(row=>!old.some(p=>p.id===row.id))])
      setPostCursor(snapshot.docs.slice(0,80).at(-1)||null);setPostMore(snapshot.size>80)
    }catch{if(revision===dataRevision.current)setPostError(at('دفعة المنشورات ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين.'))}
    finally{postReadLock.current=false;setPostBusy(false)}
  }
  const loadCommentHistory=async(postId,more=false)=>{
    const current=commentHistory[postId]
    if(commentReadLocks.current.has(postId))return
    commentReadLocks.current.add(postId)
    setCommentHistory(old=>({...old,[postId]:{...current,open:true,busy:true,error:''}}))
    try{
      const filters=[orderBy(documentId()),...(more&&current?.cursor?[startAfter(current.cursor)]:[]),limit(51)]
      const snapshot=await getDocs(query(collection(db,'communityPosts',postId,'comments'),...filters))
      setCommentHistory(old=>({...old,[postId]:{open:true,busy:false,error:'',rows:[...(more?current?.rows||[]:[]),...snapshot.docs.slice(0,50).map(d=>({...d.data(),id:d.id}))],cursor:snapshot.docs.slice(0,50).at(-1)||null,more:snapshot.size>50}}))
    }catch{setCommentHistory(old=>({...old,[postId]:{...old[postId],busy:false,error:at('سجل التعليقات ما اتحمّلش. جرّب تاني.')}}))}finally{commentReadLocks.current.delete(postId)}
  }

  const editUserRef=useModal(!!editUser,()=>{if(profileSaving||profileReview)return;if(!memberDraftKeys().length){setEditUser(null);return}setDiscardAsk({kind:'member',run:()=>setEditUser(null)})})
  const dmRef=useModal(!!dmTarget,()=>{if(dmSaving||dmReview)return;if(!dmTarget?.body?.trim()){setDmTarget(null);return}setDiscardAsk({kind:'dm',run:()=>setDmTarget(null)})})
  useEffect(() => { loadCounts().then(()=>openSub()) ;return()=>{dataRevision.current++} }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if(sub&&sub!=='posts')openSub(sub) }, [sub]) // eslint-disable-line react-hooks/exhaustive-deps

  const callAdmin = async payload => {
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch(apiUrl('/api/community'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(payload)
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setMsg(j.error || at('فشل التنفيذ')); return false }
      await loadCounts();await openSub(sub,true)
      return true
    } catch (e) {
      setMsg(at(failureText(e, 'ar')))
      return false
    }
  }

  // Final delete of a test row. It reads the record from the server first so the confirmation shows what is about to go,
  // and it refuses anything the server-side guards would refuse (a live post, a profile with an identity).
  const planPurge=async(kind,id)=>{
    if(purgeLock.current)return
    purgeLock.current=true;setPurgeSaving(true);setPurgeError('');setPurgeReason('');setPurgeReview(null)
    try{
      const tok=await auth.currentUser.getIdToken()
      const r=await fetch(apiUrl('/api/community'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok}`},body:JSON.stringify({action:'admin_purge_community_row',kind,id,reason:'مراجعة قبل الحذف',dryRun:true})})
      const j=await r.json().catch(()=>({}))
      if(!r.ok||!j.ok)throw Error(j.error||at('مراجعة الحذف ما رجعتش من الخادم.'))
      setPurgeReview({kind,id,plan:j.plan||null,accountUid:auth.currentUser?.uid})
    }catch(error){setPurgeError(at(failureText(error, 'ar')));setMsg(at('مراجعة الحذف ما اكتملتش من الخادم. مفيش إجراء اتبعت.'))}
    finally{purgeLock.current=false;setPurgeSaving(false)}
  }
  const commitPurge=async()=>{
    if(purgeLock.current||!purgeReview||purgeError)return
    if(purgeReview.plan?.blockers?.length)return
    purgeLock.current=true;setPurgeSaving(true)
    try{const plan=purgeReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_purge_community_row',kind:plan.kind,id:plan.id,reason:purgeReason.trim()});if(!ok)throw Error('الحذف ما اتأكدش. حدّث وراجع قبل محاولة جديدة.');setPurgeReview(null);setMsg(at('السجل اتحذف نهائي وسجل التدقيق اتحفظ معه.'))}
    catch(error){setPurgeError(at(failureText(error, 'ar')))}finally{purgeLock.current=false;setPurgeSaving(false)}
  }
  // The counter correction repairs a counter that no longer matches the rows. It reads the stored counters and the
  // rows behind them from the server, and the confirm stays locked until a preview of the exact numbers it would
  // write has come back, so the badges are seen changing before anything is saved.
  const counterKey=fix=>`${String(fix.posts).trim()}|${String(fix.comments).trim()}|${String(fix.reason).trim()}`
  // Two refusals arrive as the same 409 and mean different things, so the person fixing a badge is told which one it
  // was and what to do next instead of being shown a sentence that could be either.
  const counterRefusal=r=>r.code==='counters_moved'
    ?at('العدّادات اتغيّرت بعد ما قرأتها، ومفيش حاجة اتحفظت. اقفل النافذة وافتحها من جديد واقرأ الأرقام الجديدة قبل أي محاولة.')
    :r.code==='commit_refused'
    ?at('قاعدة البيانات رفضت الحفظ، ومفيش أي تغيير اتحفظ. جرّب مرة واحدة كمان، ولو اتكرر بلّغ المهندس بالوقت والرقم اللي كنت بتحفظه.')
    :(r.error||at('التصحيح ما اتأكدش. مفيش تغيير اتحفظ.'))
  const openCounterFix=async uid=>{
    if(counterLock.current)return
    counterLock.current=true;setCounterError('')
    setCounterFix({uid,current:null,recount:null,posts:'',comments:'',reason:'',preview:null,previewKey:'',loading:true})
    try{
      const r=await adminApi('/api/community',{action:'admin_correct_counters',targetUid:uid,counters:{postsCount:0,commentsCount:0},reason:'مراجعة قبل التصحيح',dryRun:true})
      if(!r.ok)throw Error(r.error||at('تعذّرت قراءة العدّادات من الخادم.'))
      const cur=r.current||{}
      setCounterFix({uid,current:cur,recount:r.recount||null,posts:String(cur.postsCount??0),comments:String(cur.commentsCount??0),reason:'',preview:null,previewKey:'',loading:false})
    }catch(error){setCounterFix(x=>x?{...x,loading:false}:null);setCounterError(at(failureText(error, 'ar')))}
    finally{counterLock.current=false}
  }
  const previewCounterFix=async()=>{
    if(counterLock.current||!counterFix)return
    const fix=counterFix,key=counterKey(fix)
    counterLock.current=true;setCounterSaving(true);setCounterError('')
    try{
      const r=await adminApi('/api/community',{action:'admin_correct_counters',targetUid:fix.uid,counters:{postsCount:Number(fix.posts),commentsCount:Number(fix.comments)},reason:fix.reason,dryRun:true})
      if(!r.ok)throw Error(r.error||at('المعاينة ما رجعتش من الخادم.'))
      if(!r.patch)throw Error(r.patchError||at('مفيش تغيير في العدّادات. عدّل رقم الأول.'))
      setCounterFix({...fix,preview:r.patch,previewKey:key})
    }catch(error){setCounterError(at(failureText(error, 'ar')))}
    finally{counterLock.current=false;setCounterSaving(false)}
  }
  const commitCounterFix=async()=>{
    if(counterLock.current||!counterFix?.preview||counterFix.previewKey!==counterKey(counterFix))return
    const fix=counterFix
    counterLock.current=true;setCounterSaving(true);setCounterError('')
    try{
      const r=await adminApi('/api/community',{action:'admin_correct_counters',targetUid:fix.uid,counters:{postsCount:Number(fix.posts),commentsCount:Number(fix.comments)},expectedCounters:{postsCount:fix.current?.postsCount??0,commentsCount:fix.current?.commentsCount??0},reason:fix.reason.trim()})
      if(!r.ok)throw Error(counterRefusal(r))
      setCounterFix(null);setMsg(at('العدّادات اتصححت والشارات اتحسبت من جديد، وسجل التدقيق اتحفظ مع السبب.'))
      await openMemberEditor(fix.uid).catch(()=>{})
    }catch(error){setCounterError(at(failureText(error, 'ar')))}
    finally{counterLock.current=false;setCounterSaving(false)}
  }
  const saveControlReview=async()=>{
    if(controlLock.current||!controlReview||controlError)return
    controlLock.current=true;setControlSaving(true)
    try{const plan=controlReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_pin_lock',postId:plan.post.id,[plan.key]:plan.value,expectedPostControl:Object.fromEntries(['pinned','locked','status','title'].map(key=>[key,plan.post[key]??null]))});if(!ok)throw Error('تعذر تأكيد الإعداد. حدّث وراجع قبل محاولة جديدة.');setControlReview(null);setMsg(at('إعداد المنشور وسجل المراجعة اتحفظوا مع بعض.'))}
    catch(error){setControlError(at(failureText(error, 'ar')))}finally{controlLock.current=false;setControlSaving(false)}
  }
  const saveMemberReview=async()=>{
    if(memberLock.current||!memberReview||memberError)return
    memberLock.current=true;setMemberSaving(true)
    try{const plan=memberReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_ban',targetUid:plan.uid,mode:plan.mode,reason:plan.reason,expectedModeration:{banned:plan.profile.banned??null,mutedUntil:plan.profile.mutedUntil??null}});if(!ok)throw Error('تعذر تأكيد إجراء العضو. حدّث وراجع قبل محاولة جديدة.');setMemberReview(null);setMsg(at('حالة العضو وسجل المراجعة اتحفظوا مع بعض. السبب وتفاصيل المشرف للإدارة فقط.'))}
    catch(error){setMemberError(at(failureText(error, 'ar')))}finally{memberLock.current=false;setMemberSaving(false)}
  }
  const saveContentReview=async()=>{
    if(contentSaveLock.current||!contentReview||contentSaveError)return
    contentSaveLock.current=true;setContentSaving(true)
    try{const plan=contentReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_moderate',targetType:'post',postId:plan.post.id,status:plan.status,expectedContent:{status:plan.post.status??null,title:plan.post.title??null,body:plan.post.body??null,uid:plan.post.uid??null}});if(!ok)throw Error('تعذر تأكيد القرار. حدّث المنشور وراجع قبل محاولة جديدة.');setContentReview(null);setMsg(at('قرار المنشور وسجل المراجعة اتحفظوا مع بعض.'))}
    catch(error){setContentSaveError(at(failureText(error, 'ar')))}finally{contentSaveLock.current=false;setContentSaving(false)}
  }
  const saveReportReview=async()=>{
    if(reportSaveLock.current||!reportReview||reportSaveError)return
    reportSaveLock.current=true;setReportSaving(true)
    try{const plan=reportReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_moderate',targetType:plan.report.targetType,postId:plan.report.postId,commentId:plan.report.commentId,status:plan.status,reportId:plan.report.id,expectedReport:plan.report});if(!ok)throw Error('تعذر تأكيد القرار. حدّث السجل وراجع قبل محاولة جديدة.');setReportReview(null);setMsg(at('قرار المحتوى وإغلاق البلاغ وسجل المراجعة اتحفظوا مع بعض.'))}
    catch(error){setReportSaveError(at(failureText(error, 'ar')))}finally{reportSaveLock.current=false;setReportSaving(false)}
  }
  const saveCommentEdit=()=>{if(!editComment)return;planEdit({type:'comment',postId:editComment.postId,commentId:editComment.id,expectedBody:editComment.expectedBody},editComment.body)}
  const planFilterReview=(review,decision)=>{setFilterDecisionError('');setFilterDecision({review:{...review},decision,accountUid:auth.currentUser?.uid})}
  const saveFilterReview=async()=>{if(reviewSaveLock.current||!filterDecision||filterDecisionError)return;reviewSaveLock.current=true;setReviewSaving(true);try{const plan=filterDecision;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');if(!await callAdmin({action:'admin_review_filtered',reviewId:plan.review.id,decision:plan.decision,expectedReview:filterReviewSnapshot(plan.review)}))throw Error('القرار ما اتأكدش. اقفل المراجعة وحدّث السجل قبل محاولة جديدة.');setFilterDecision(null);setMsg(plan.decision==='approve'?at('الموافقة اتحفظت والمحتوى اتحدّث. مفيش نقاط أو عقوبات تلقائية.'):at('طلب المراجعة اتقفل من غير نشر النص المقترح. النص محفوظ ومفيش حظر تلقائي.'))}catch(error){setFilterDecisionError(at(failureText(error, 'ar')))}finally{reviewSaveLock.current=false;setReviewSaving(false)}}
  const splitList=text=>text.split(/[,\n،]+/).map(x=>x.trim()).filter(Boolean)
  const planModerationWords=()=>{if(!listsBaseline||listsSaving)return;try{const draft=moderationSettingsDraft({blockedWords:splitList(blockedText),whitelistWords:splitList(whitelistText),reservedUsernames:splitList(reservedText)});setListsError('');setListsReview({draft,baseline:listsBaseline,accountUid:auth.currentUser?.uid})}catch(error){setMsg(at(failureText(error, 'ar')))}}
  const saveModerationWords=async()=>{
    if(listsLock.current||!listsReview||listsError)return
    listsLock.current=true;setListsSaving(true)
    try{const plan=listsReview;if(!plan.accountUid||auth.currentUser?.uid!==plan.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_update_moderation',...plan.draft,expectedSettings:plan.baseline});if(!ok)throw Error('تعذر تأكيد حفظ القوائم. المسودة محفوظة، حدّث وراجع قبل محاولة جديدة.');setListsBaseline(moderationSettingsSnapshot(plan.draft));setListsLoadedText({blocked:plan.draft.blockedWords.join(', '),white:plan.draft.whitelistWords.join(', '),reserved:plan.draft.reservedUsernames.join(', ')});setBlockedText(plan.draft.blockedWords.join(', '));setWhitelistText(plan.draft.whitelistWords.join(', '));setReservedText(plan.draft.reservedUsernames.join(', '));setListsReview(null);setMsg(at('القوائم وسجل المراجعة اتحفظوا مع بعض.'))}
    catch(error){setListsError(at(failureText(error, 'ar')))}finally{listsLock.current=false;setListsSaving(false)}
  }

  const saveUserEdit = () => {
    if(!editUser||profileSaving)return
    const points=parseAdminPoints(editUser.points)
    if(points===null){setMsg(at('النقاط لازم تكون رقم من 0 إلى 10000000 ، من غير تحويل قيمة غير صحيحة لصفر.'));return}
    const after={...profileForm(editUser),points,customTag:editUser.customTag?.label?editUser.customTag:null}
    const patch=profilePatch(editUser.baseline,after,editUser.profile)
    if(!Object.keys(patch.after).length){setMsg(at('مفيش تغيير في الملف للحفظ.'));return}
    setProfileError('');setProfileReview({uid:editUser.uid,name:editUser.profile.displayName||'',accountUid:editUser.accountUid,patch})
  }
  const commitUserEdit=async()=>{
    if(profileLock.current||!profileReview||profileError)return
    profileLock.current=true;setProfileSaving(true)
    try{const review=profileReview;if(!review.accountUid||auth.currentUser?.uid!==review.accountUid)throw Error('جلسة الإدارة اتغيّرت.');const ok=await callAdmin({action:'admin_update_user',targetUid:review.uid,...review.patch.after,expectedProfile:review.patch.expected,pointsReason:'تعديل إداري من مراجعة ملف عضو المجتمع'});if(!ok)throw Error('الحفظ ما اتأكدش. المسودة محفوظة. اقفل المراجعة وأعد قراءة الملف قبل محاولة جديدة.');setProfileReview(null);setEditUser(null);setMsg(at('اتحفظت الحقول المعدلة وسجل المراجعة مع بعض.'))}
    catch(error){setProfileError(at(failureText(error, 'ar')))}finally{profileLock.current=false;setProfileSaving(false)}
  }

  const sendDirectDm = () => {
    if(!dmTarget?.body?.trim()||dmSaving)return
    if(dmTarget.body.trim().length>1000){setMsg(at('الرسالة حدها 1000 حرف، من غير قص تلقائي.'));return}
    setDmError('');setDmReview({...dmTarget,body:dmTarget.body.trim(),accountUid:auth.currentUser?.uid})
  }
  const commitDirectDm=async()=>{if(dmLock.current||!dmReview||dmError)return;dmLock.current=true;setDmSaving(true);try{const review=dmReview;if(auth.currentUser?.uid!==review.accountUid)throw Error('جلسة الإدارة اتغيّرت.');if(!await callAdmin({action:'admin_dm_user',targetUid:review.uid,targetEmail:review.email,targetName:review.name,body:review.body}))throw Error('الإرسال ما اتأكدش. المسودة محفوظة، راجع التذاكر قبل إعادة المحاولة عشان ما تتكررش.');setDmReview(null);setDmTarget(null);setMsg(at('الرسالة وتذكرة الرد وسجل المراجعة اتحفظوا مع بعض.'))}catch(error){setDmError(at(failureText(error, 'ar')))}finally{dmLock.current=false;setDmSaving(false)}}

  const nq = q.trim().toLowerCase()
  const filteredPosts = posts.filter(p =>
    (postFilter === 'all' || p.status === postFilter) &&
    (!selectedUid || p.uid === selectedUid) &&
    (!nq || `${p.title || ''} ${p.body || ''} ${p.authorName || ''} ${p.authorUsername || ''} ${p.uid || ''}`.toLowerCase().includes(nq))
  )
  const filteredProfiles = profiles.filter(pr => {
    const u = usersMap[pr.id || pr.uid] || {}
    return !nq || `${pr.displayName || ''} ${pr.username || ''} ${u.email || ''} ${pr.id || ''}`.toLowerCase().includes(nq)
  })

  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <ConfirmModal dir={adminDir(lang)} open={!!filterDecision} title={at('مراجعة قرار فلتر المجتمع')} confirmText={at('تأكيد قرار الفلتر')} cancelText={at('إلغاء القرار')} confirmDisabled={reviewSaving||!!filterDecisionError} cancelDisabled={reviewSaving} error={filterDecisionError} onCancel={()=>{if(!reviewSaving){setFilterDecision(null);setFilterDecisionError('')}}} onConfirm={saveFilterReview} message={filterDecision?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{filterDecision.decision==='approve'?at('السماح بالنشر بعد المراجعة'):at('عدم نشر النص المقترح')}</b><span className="block" dir="ltr">{filterDecision.review.id}</span><span className="block">{at('الهدف:')} {({post:at('منشور'),comment:at('تعليق')})[filterDecision.review.targetType]||filterDecision.review.targetType} · {filterDecision.review.postId}{filterDecision.review.commentId?' / '+filterDecision.review.commentId:''}</span><span className="block" dir="ltr">{filterDecision.review.uid}</span>{filterDecision.review.operation==='edit_post'&&<span className="block"><b className="block">{at('النسخة الأصلية وقت الطلب')}</b><span className="block whitespace-pre-wrap" dir="auto">{filterDecision.review.originalTitle}</span><span className="block whitespace-pre-wrap" dir="auto">{filterDecision.review.originalBody}</span></span>}<b className="block">{at('النص المقترح')}</b><span className="block whitespace-pre-wrap" dir="auto">{filterDecision.review.title}</span><span className="block whitespace-pre-wrap" dir="auto">{filterDecision.review.fullText}</span><span className="block">{filterDecision.decision==='approve'?(filterDecision.review.operation==='edit_post'?at('هيستبدل النص المنشور بالنسخة المقترحة مع وسم التعديل لو النسخة الأصلية ما اتغيرتش.'):at('هيظهر النص لو ما زال معلق وبنفس المحتوى، والعدادات تتحدث مرة واحدة. مفيش نقاط مكافأة.')):at('الطلب يتقفل والنص يفضل محفوظ للإدارة. النص المعلق المطابق يختفي، وأي محتوى متغير أو تعديل منشور يفضل زي ما هو.')}{at(' مفيش حظر أو عقوبة تلقائية. القرار وسجل المراجعة يتحفظوا مع بعض. تغيير الطلب بعد المراجعة يوقف الحفظ.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!editReview} title={at('مراجعة تعديل محتوى المجتمع')} confirmText={at('تأكيد حفظ النص')} cancelText={at('رجوع للنص')} confirmDisabled={editSaving||!!editError} cancelDisabled={editSaving} error={editError} onCancel={()=>{if(!editSaving){setEditReview(null);setEditError('')}}} onConfirm={commitEdit} message={editReview?<span className="block space-y-3 break-words [overflow-wrap:anywhere]"><b className="block">{editReview.type==='comment'?at('تعديل تعليق'):at('تعديل منشور')}</b><span className="block" dir="ltr">{editReview.postId}{editReview.commentId?' / '+editReview.commentId:''}</span><span className="block">{at('النص الحالي المقروء')}</span>{editReview.expectedTitle!==undefined&&<b className="block whitespace-pre-wrap" dir="auto">{editReview.expectedTitle}</b>}<span className="block whitespace-pre-wrap" dir="auto">{editReview.expectedBody}</span><b className="block">{at('النص بعد الحفظ')}</b>{editReview.title!==undefined&&<b className="block whitespace-pre-wrap" dir="auto">{editReview.title}</b>}<span className="block whitespace-pre-wrap" dir="auto">{editReview.body}</span><span className="block">{at('هيظهر للناس وسم التعديل. النص وسجل المراجعة يتحفظوا مع بعض. مفيش تغيير حالة النشر أو النقاط. أي تغيير متزامن يوقف الحفظ. الرجوع يحتفظ بالمسودة.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!dmReview} title={at('مراجعة رسالة العضو')} confirmText={at('تأكيد إرسال الرسالة')} cancelText={at('رجوع للرسالة')} confirmDisabled={dmSaving||!!dmError} cancelDisabled={dmSaving} error={dmError} onCancel={()=>{if(!dmSaving){setDmReview(null);setDmError('')}}} onConfirm={commitDirectDm} message={dmReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{dmReview.name||at('بدون اسم')}</b><span className="block" dir="ltr">{dmReview.uid} · {dmReview.email||at('بدون بريد')}</span><span className="block whitespace-pre-wrap" dir="auto">{dmReview.body}</span><span className="block">{at('هتوصله كتذكرة دعم يقدر يرد عليها، مش بريد إلكتروني أو حملة عامة. الرسالة وسجل المراجعة يتحفظوا مع بعض. الإلغاء يحتفظ بالمسودة.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!grantReview} title={at('مراجعة منحة Pro للعضو')} confirmText={at('تأكيد منحة 30 يوم')} cancelText={at('إلغاء المنحة')} confirmDisabled={grantSaving||!!grantError} cancelDisabled={grantSaving} error={grantError} onCancel={()=>{if(!grantSaving){setGrantReview(null);setGrantError('')}}} onConfirm={commitGrant} message={grantReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{grantReview.name||at('بدون اسم')}</b><span className="block" dir="ltr">{grantReview.uid}</span><span className="block">{at('منحة إدارية 30 يوم. بتضاف لنهاية الاشتراك المستقبلية لو موجودة، وإلا بتبدأ من وقت الحفظ. مش تحصيل فلوس أو دفع أو استرداد.')}</span><span className="block">{at('النهاية المقروءة:')} {grantReview.subscription?.expiresAt||at('غير مسجلة')}</span><span className="block">{at('الاشتراك وعلامة Pro وسجل المراجعة يتحفظوا مع بعض. أي تغيير متزامن يوقف الحفظ. الإلغاء من غير تغيير.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!profileReview} title={at('مراجعة تعديل عضو المجتمع')} confirmText={at('تأكيد تعديل العضو')} cancelText={at('رجوع للمسودة')} confirmDisabled={profileSaving||!!profileError} cancelDisabled={profileSaving} error={profileError} onCancel={()=>{if(!profileSaving){setProfileReview(null);setProfileError('')}}} onConfirm={commitUserEdit} message={profileReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{profileReview.name}</b><span className="block" dir="ltr">{profileReview.uid}</span><span className="block">{at('الحقول المتغيرة فقط. غيرها، زي الإطار والنقاط غير المعدلة، يفضل زي ما هو. لو قيمة اتغيرت بعد القراءة الحفظ يترفض. الإلغاء يحتفظ بالمسودة.')}</span>{Object.keys(profileReview.patch.after).map(key=><span key={key} className="block"><b>{({displayName:at('الاسم'),username:at('اسم المستخدم'),points:at('النقاط'),avatarId:at('الأفاتار'),manualBadges:at('البادجات'),customTag:at('التاج وألوانه'),nameColor:at('لون الاسم')})[key]||key}</b><span className="block whitespace-pre-wrap" dir="auto">{valueText(profileReview.patch.expected[key].value??at('غير مسجل'),at)} ← {valueText(profileReview.patch.after[key],at)}</span></span>)}</span>:''}/>

      <ConfirmModal dir={adminDir(lang)} open={!!listsReview} title={at('مراجعة قوائم المجتمع')} confirmText={at('تأكيد حفظ القوائم')} cancelText={at('إلغاء المراجعة')} confirmDisabled={listsSaving||!!listsError} cancelDisabled={listsSaving} error={listsError} onCancel={()=>{if(!listsSaving){setListsReview(null);setListsError('')}}} onConfirm={saveModerationWords} message={listsReview?<span className="block space-y-3 break-words [overflow-wrap:anywhere]">{[['blockedWords',at('ألفاظ المراجعة')],['whitelistWords',at('الاستثناءات')],['reservedUsernames',at('الأسماء المحجوزة')]].map(([key,label])=><span key={key} className="block"><b className="block">{label}: {listsReview.baseline[key]?.length??at('غير مسجلة')} ← {listsReview.draft[key].length}</b><span className="block">{at('المضاف، أول 8 فقط:')} {listsReview.draft[key].filter(value=>!(listsReview.baseline[key]||[]).includes(value)).slice(0,8).join(at('، '))||at('مفيش')}</span><span className="block">{at('المحذوف، أول 8 فقط:')} {(listsReview.baseline[key]||[]).filter(value=>!listsReview.draft[key].includes(value)).slice(0,8).join(at('، '))||at('مفيش')}</span><details><summary>{at('القائمة السابقة كاملة')}</summary><span className="block">{listsReview.baseline[key]?.join(at('، '))||at('غير مسجلة')}</span></details><details><summary>{at('القائمة النهائية كاملة')}</summary><span className="block">{listsReview.draft[key].join(at('، '))||at('قائمة فاضية')}</span></details></span>)}<span className="block">{at('القوائم وسجل المراجعة يتحفظوا مع بعض. مفيش إعادة تقييم أو عقوبة أو سحب أسماء لحسابات قديمة. الإلغاء يحتفظ بالمسودة.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!counterFix} title={at('تصحيح عدّادات عضو')} confirmText={at('تأكيد التصحيح')} cancelText={at('إلغاء')} confirmDisabled={counterSaving||!counterFix?.preview||counterFix.previewKey!==counterKey(counterFix)} cancelDisabled={counterSaving} error={counterError} onCancel={()=>{if(!counterSaving){setCounterFix(null);setCounterError('')}}} onConfirm={commitCounterFix} message={counterFix?(()=>{
        const cur=counterFix.current||{},rec=counterFix.recount||{},pv=counterFix.preview
        const badgesAfter=pv&&pv.fields&&pv.fields.badges!==undefined?pv.fields.badges:(cur.badges||[])
        return <span className="block space-y-2 break-words [overflow-wrap:anywhere]">
          <b className="block">{at('عدّادات العضو')}</b>
          <span className="block" dir="ltr">{counterFix.uid}</span>
          {counterFix.loading?<span className="block">{at('جاري قراءة العدّادات والسجلات…')}</span>:<>
            <span className="block">{at('المخزّن الآن: منشورات {posts} · تعليقات {comments} · إعجابات {likes}',{posts:cur.postsCount??at('غير مسجلة'),comments:cur.commentsCount??at('غير مسجلة'),likes:cur.likesReceived??at('غير مسجلة')})}</span>
            <span className="block">{at('موجود فعلًا في القاعدة: منشورات {posts} · سجلات تعليقات {comments}',{posts:rec.postsCount??at('تعذّر العد'),comments:rec.commentRows??at('تعذّر العد')})}</span>
            <span className="block text-slate-500">{at('سجلات التعليقات صفوف في القاعدة، مش تعليقات حد يقدر يفتحها. الرقم اللي هيتكتب تحت قرارك انت، مش رقم بيتحسب لوحده.')}</span>
            <span className="block">{at('الشارات الآن:')} {badgeNames(cur.badges,at)}</span>
            <label className="block font-bold">{at('منشورات')}<input type="number" min="0" className={inp} value={counterFix.posts} disabled={counterSaving} onChange={event=>setCounterFix(x=>({...x,posts:event.target.value,preview:null,previewKey:''}))}/></label>
            <label className="block font-bold">{at('تعليقات')}<input type="number" min="0" className={inp} value={counterFix.comments} disabled={counterSaving} onChange={event=>setCounterFix(x=>({...x,comments:event.target.value,preview:null,previewKey:''}))}/></label>
            <label className="block font-bold">{at('سبب التصحيح')}<input className={inp} maxLength={200} value={counterFix.reason} disabled={counterSaving} onChange={event=>setCounterFix(x=>({...x,reason:event.target.value,preview:null,previewKey:''}))}/></label>
            <button type="button" disabled={counterSaving||String(counterFix.reason).trim().length<3} onClick={previewCounterFix} className="min-h-11 sm:min-h-9 rounded-xl border border-brand px-3 py-1.5 font-bold text-brand">{at('معاينة قبل الحفظ')}</button>
            {pv&&<span className="block rounded-xl bg-white p-2 dark:bg-night">
              <b className="block">{at('هيتكتب كده:')}</b>
              {String(pv.audit.before.postsCount)!==String(pv.audit.after.postsCount)&&<span className="block">{at('منشورات:')} {pv.audit.before.postsCount} ← {pv.audit.after.postsCount}</span>}
              {String(pv.audit.before.commentsCount)!==String(pv.audit.after.commentsCount)&&<span className="block">{at('تعليقات:')} {pv.audit.before.commentsCount} ← {pv.audit.after.commentsCount}</span>}
              <span className="block">{at('الشارات بعد التصحيح:')} {badgeNames(badgesAfter,at)}</span>
              <span className="block text-slate-500">{at('لو غيّرت أي رقم بعد المعاينة، التأكيد بيقفل لحد ما تعمل معاينة تانية.')}</span>
            </span>}
            {!pv&&<span className="block text-slate-500">{at('التأكيد مقفول لحد ما تعمل معاينة بالأرقام دي بالظبط.')}</span>}
          </>}
        </span>
      })():''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!purgeReview} danger title={purgeReview?.kind==='profile'?at('مسح ملف عضو نهائي'):at('مسح منشور نهائي')} confirmText={at('تأكيد المسح النهائي')} cancelText={at('إلغاء')} confirmDisabled={purgeSaving||purgeReason.trim().length<5||!!purgeReview?.plan?.blockers?.length} cancelDisabled={purgeSaving} error={purgeError} onCancel={()=>{if(!purgeSaving){setPurgeReview(null);setPurgeError('')}}} onConfirm={commitPurge} message={purgeReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{purgeReview.plan?.before?.displayName||at('سجل بدون اسم')}</b><span className="block" dir="ltr">{purgeReview.id}</span><span className="block">{at('نتيجة المراجعة قبل الحذف، ومفيش حاجة اتحذفت لحد الآن:')}</span><span className="block">{purgeReview.kind==='post'?at('منشور'):at('ملف عضو')}{purgeReview.plan?.before?.status?at(' · الحالة: {status}',{status:purgeReview.plan.before.status}):''}{purgeReview.plan?.before?.deletedByUser?at(' · حذفه المستخدم'):''}{purgeReview.plan?.before?.pinned?at(' · مثبّت'):''}{purgeReview.plan?.before?.reportCount?at(' · بلاغات: {count}',{count:purgeReview.plan.before.reportCount}):''}{purgeReview.plan?.before?.points?at(' · نقاط: {count}',{count:purgeReview.plan.before.points}):''}{purgeReview.plan?.before?.uid?' · '+purgeReview.plan.before.uid:''}</span>{purgeReview.plan?.counts&&<span className="block">{at('العدادات المقروءة قبل الحذف: منشورات {posts} · ملفات {profiles}',{posts:purgeReview.plan.counts.posts,profiles:purgeReview.plan.counts.profiles})}</span>}{purgeReview.plan?.blockers?.length>0&&<span className="block text-rose-700 dark:text-rose-300">{at('مرفوض:')} {purgeReview.plan.blockers.join(' · ')}</span>}<span className="block">{at('السجل يختفي نهائي وسجل التدقيق فيه السبب والقراءة دي يتحفظوا مع بعض. مش فيه استرجاع بعد التأكيد.')}</span><label className="block font-bold">{at('سبب الحذف')}<input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-night-line dark:bg-night" value={purgeReason} maxLength={200} disabled={purgeSaving} onChange={event=>setPurgeReason(event.target.value)}/></label></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!controlReview} title={at('مراجعة إعداد المنشور')} confirmText={at('تأكيد إعداد المنشور')} cancelText={at('إلغاء المراجعة')} confirmDisabled={controlSaving||!!controlError} cancelDisabled={controlSaving} error={controlError} onCancel={()=>{if(!controlSaving){setControlReview(null);setControlError('')}}} onConfirm={saveControlReview} message={controlReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{controlReview.key==='pinned'?(controlReview.value?at('تثبيت المنشور'):at('إلغاء التثبيت')):(controlReview.value?at('قفل التعليقات'):at('فتح التعليقات'))}</b><span className="block" dir="ltr">{controlReview.post.id}</span><span className="block" dir="auto">{controlReview.post.title||at('بدون عنوان')}</span><span className="block">{at('الحالة المقروءة:')} {codeLabel(COMMUNITY_STATUS_LABELS,controlReview.post.status,at)} {at('· التثبيت:')} {controlReview.post.pinned?at('نعم'):at('لا')} {at('· التعليقات:')} {controlReview.post.locked?at('مقفولة'):at('مفتوحة')}</span><span className="block">{at('بيتغيّر الإعداد ده بس، مش حالة النشر أو النص أو النقاط. القرار وسجل المراجعة يتحفظوا مع بعض.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!memberReview} danger={memberReview?.mode!=='unban'} title={at('مراجعة إجراء العضو')} confirmText={at('تأكيد إجراء العضو')} cancelText={at('إلغاء المراجعة')} confirmDisabled={memberSaving||!!memberError} cancelDisabled={memberSaving} error={memberError} onCancel={()=>{if(!memberSaving){setMemberReview(null);setMemberError('')}}} onConfirm={saveMemberReview} message={memberReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{({ban:at('حظر العضو'),unban:at('فك الحظر والكتم'),mute_24h:at('كتم 24 ساعة'),mute_7d:at('كتم 7 أيام')})[memberReview.mode]}</b><span className="block" dir="auto">{memberReview.profile.displayName||memberReview.profile.username||at('بدون اسم')}</span><span className="block" dir="ltr">{memberReview.uid}</span><span className="block">{at('الحالة المقروءة:')} {memberReview.profile.banned?at('محظور'):at('مش محظور')} {at('· نهاية الكتم المسجلة:')} {memberReview.profile.mutedUntil||at('غير مسجلة')}</span><span className="block">{at('السبب:')} {memberReview.reason||at('فك إجراء سابق')}</span><span className="block">{memberReview.mode.startsWith('mute')?at('الكتم يبدأ من وقت الحفظ. الإجراء يستبدل حالة الحظر والكتم الحالية.'):memberReview.mode==='ban'?at('الحظر يستبدل الكتم الحالي.'):at('بيتشال الحظر والكتم الحاليين.')}{at(' مفيش حذف للمحتوى أو تغيير للنقاط. الحالة وسجل المراجعة يتحفظوا مع بعض، والسبب للمشرفين فقط.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!reportAwardReview} title={at('اعتماد بلاغ صحيح')} confirmText={at('اعتمد البلاغ وامنح النقاط')} cancelText={at('إلغاء')} confirmDisabled={reportAwardSaving} cancelDisabled={reportAwardSaving} error={reportAwardError} onCancel={()=>{if(!reportAwardSaving){setReportAwardReview(null);setReportAwardError('')}}} onConfirm={commitReportAward} message={reportAwardReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{at('بلاغ معلومة غلط')}</b><span className="block" dir="ltr">{reportAwardReview.report.id}</span><span className="block">{at('المنشور:')} {reportAwardReview.report.postId||at('غير مسجل')}{reportAwardReview.report.commentId?at(' · التعليق: {id}',{id:reportAwardReview.report.commentId}):''}</span><span className="block">{at('السبب المسجّل: بلاغ صحيح عن معلومة غلط. النقاط بتتحدد من قواعد النقاط المحفوظة في إعدادات المجتمع، مش من الشاشة دي.')}</span><span className="block">{at('الاعتماد بيدّي المُبلّغ النقاط مرة واحدة وبيتسجل في سجل المراجعة باسمك. البلاغ يتقفل كمحلول. مفيش تراجع من الشاشة دي، ومش بيبعت إشعار للعضو.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!awardReview} title={at('اعتماد مساهمة مفيدة')} confirmText={at('اعتمد المساهمة وامنح النقاط')} cancelText={at('إلغاء')} confirmDisabled={awardSaving} cancelDisabled={awardSaving} error={awardError} onCancel={()=>{if(!awardSaving){setAwardReview(null);setAwardError('')}}} onConfirm={commitAward} message={awardReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block" dir="auto">{awardReview.post.authorName||awardReview.post.uid||at('عضو غير مسجل')}</b><span className="block" dir="ltr">{awardReview.post.uid||''} · {awardReview.post.id}</span><span className="block font-bold" dir="auto">{awardReview.post.title||at('بدون عنوان')}</span><span className="block">{at('السبب المسجّل: مساهمة مفيدة في المجتمع. النقاط بتتحدد من قواعد النقاط المحفوظة في إعدادات المجتمع، مش من الشاشة دي.')}</span><span className="block">{at('الاعتماد بيدّي العضو النقاط مرة واحدة وبيتسجل في سجل المراجعة باسمك. مفيش تراجع من الشاشة دي، ومش بيبعت إشعار ولا رسالة للعضو.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!contentReview} danger={contentReview?.status==='deleted'} title={at('مراجعة قرار المنشور')} confirmText={at('تأكيد قرار المنشور')} cancelText={at('إلغاء المراجعة')} confirmDisabled={contentSaving||!!contentSaveError} cancelDisabled={contentSaving} error={contentSaveError} onCancel={()=>{if(!contentSaving){setContentReview(null);setContentSaveError('')}}} onConfirm={saveContentReview} message={contentReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{({active:at('إظهار المنشور'),hidden:at('إخفاء المنشور'),deleted:at('حذف المنشور من العرض')})[contentReview.status]}</b><span className="block" dir="ltr">{contentReview.post.id}</span><span className="block">{at('الحالة المقروءة:')} {contentReview.post.status} {at('· الكاتب:')} <bdi>{contentReview.post.authorName||contentReview.post.uid||at('غير مسجل')}</bdi></span><span className="block font-bold" dir="auto">{contentReview.post.title||at('بدون عنوان')}</span><span className="block whitespace-pre-wrap" dir="auto">{contentReview.post.body}</span><span className="block">{at('القرار وسجل المراجعة يتحفظوا مع بعض. لو بيانات المنشور اتغيّرت بعد المراجعة، الحفظ يترفض. حذف العرض مش مسح دائم للتاريخ ولا حظر للعضو.')}</span></span>:''}/>
      <ConfirmModal dir={adminDir(lang)} open={!!reportReview} title={at('مراجعة قرار بلاغ المحتوى')} confirmText={at('تأكيد قرار البلاغ')} cancelText={at('إلغاء المراجعة')} confirmDisabled={reportSaving||!!reportSaveError} cancelDisabled={reportSaving} error={reportSaveError} onCancel={()=>{if(!reportSaving){setReportReview(null);setReportSaveError('')}}} onConfirm={saveReportReview} message={reportReview?<span className="block space-y-2 break-words [overflow-wrap:anywhere]"><b className="block">{reportReview.status==='deleted'?at('حذف المحتوى من العرض'):at('تجاهل البلاغ وإظهار المحتوى')}</b><span className="block" dir="ltr">{reportReview.report.id}</span><span className="block">{at('الهدف:')} {reportReview.report.targetType} · {reportReview.report.postId}{reportReview.report.commentId?' / '+reportReview.report.commentId:''}</span><span className="block">{at('الحالة المقروءة:')} {reportReview.report.status} · {at('السبب:')} {reportReview.report.reason}</span><span className="block whitespace-pre-wrap" dir="auto">{reportReview.report.preview}</span><span className="block">{at('قرار المحتوى وإغلاق البلاغ وسجل المراجعة يتحفظوا مع بعض. حذف العرض مش مسح دائم للتاريخ، ومش حظر للعضو أو مكافأة تلقائية.')}</span></span>:''}/>
      <div className={card + ' flex flex-wrap items-center gap-2'}>
        <h2 className="min-w-0 font-bold">{at('إدارة المجتمع وقاعدة بيانات الأعضاء')}</h2>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['posts', counts?at('البوستات ({count} إجمالي)',{count:counts.posts}):at('البوستات')],
            ['reports', counts?at('البلاغات ({count} مفتوح)',{count:counts.openReports}):at('البلاغات')],
            ['users', counts?at('الأعضاء ({count} إجمالي)',{count:counts.members}):at('الأعضاء')],
            ['moderation', counts?at('الفلاتر والمحجوز ({count} معلّق)',{count:counts.pendingReviews}):at('الفلاتر والمحجوز')]
          ].map(([k, l]) => (
            <button key={k} aria-pressed={sub===k} onClick={() => setSub(k)} className={'min-h-11 sm:min-h-9 rounded-xl px-3 py-1.5 text-xs font-bold ' + (sub === k ? 'bg-brand/15 text-brand ring-1 ring-brand/40 dark:text-mint' : 'bg-slate-100 dark:bg-night')}>{l}</button>
          ))}
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('عن الأرقام وحدودها')}</summary><p className="mt-1 leading-6">{at('العدادات من السجلات المحمّلة بس: يبدأ التحميل بأحدث 80 منشور له تاريخ، أو نطاق كل السجلات بترتيب الهوية عند اختياره. والبلاغات: 80 بلاغ بترتيب الهوية، بما فيها اللي بدون تاريخ، وأعلى 150 ملف بالنقاط، أو كل الملفات بالهوية عند اختيار نطاق الأعضاء. مش إجمالي المجتمع أو كل البلاغات المفتوحة. سجل الفلتر يبدأ بأحدث 40 ومعاه 50 معلّق، أو كل الحالات بترتيب الهوية عند اختيارها، 50 في الدفعة. تحكم كامل في البوستات، اليوزرنيم، البادجات، التاجات المخصصة، أفاتارات VIP، ومراسلة الأعضاء.')}</p></details>
          <button type="button" disabled={dataLoading} onClick={retryAll} className="min-h-11 sm:min-h-9 rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand">{dataLoading?at('جاري تأكيد بيانات المجتمع...'):at('تحديث بيانات المجتمع')}</button>
        </div>
      </div>

      {sub !== 'moderation' && (
        <div className="flex gap-2">
          <input aria-label={at('ابحث بالاسم، @username، البريد، UID، أو محتوى البوست...')} className={inp} placeholder={at('ابحث بالاسم، @username، البريد، UID، أو محتوى البوست...')} value={q} onChange={e => setQ(e.target.value)} />
          {selectedUid && <button onClick={() => setSelectedUid('')} className="min-h-11 sm:min-h-9 shrink-0 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">{at('إلغاء فلتر العضو')}</button>}
        </div>
      )}

      {dataError&&<p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-950">{dataError}</p>}
      {!dataLoaded&&<p role="status" className="text-xs text-slate-500">{dataLoading?at('البيانات لسه بتتحمل، الأعداد مش مؤكدة بعد.'):at('الأعداد والبيانات مش مؤكدة لحد ما التحميل ينجح.')}</p>}
      {msg && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{msg}</p>}

      {sub === 'posts' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-end gap-2 text-xs"><label className="min-w-48 flex-1 font-bold">{at('نطاق سجل المنشورات')}<select aria-label={at('نطاق سجل المنشورات')} disabled={postBusy||dataLoading} className={inp} value={postScope} onChange={e=>resetPostScope(e.target.value)}><option value="recent">{at('الأحدث بتاريخ مسجل')}</option><option value="all">{at('كل السجلات بترتيب الهوية، يشمل بدون تاريخ')}</option></select></label><p>{postScope==='all'?at('بالهوية، ويشمل المحذوف وبدون تاريخ.'):at('الأحدث أولًا، اللي عندها تاريخ بس.')}{at(' 80 في الدفعة.')}</p>{postError&&<p role="alert">{postError}</p>}</div>
          <div className="flex flex-wrap gap-1.5">
            {[['all', at('كل البوستات')], ['hold', at('معلّق للمراجعة ({count})',{count:posts.filter(p => p.status === 'hold').length})], ['active', at('منشور')], ['hidden', at('مخفي')]].map(([fk, fl]) => (
              <button key={fk} aria-pressed={postFilter===fk} onClick={() => setPostFilter(fk)} className={'min-h-11 sm:min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold ' + (postFilter === fk ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{fl}</button>
            ))}
          </div>
          {filteredPosts.map(p => (
            <div key={p.id} className={card + ' space-y-2 text-xs'}>
              {editId === p.id ? (
                <div className="space-y-2 pt-1">
                  <input aria-label={at('عنوان المنشور المعدل')} className={inp} value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                  <textarea aria-label={at('نص المنشور المعدل')} className={inp} rows={3} value={editBody} onChange={e => setEditBody(e.target.value)} />
                  <div className="flex gap-2">
                    <button disabled={editSaving} onClick={() => planEdit({type:'post',postId:p.id,expectedBody:editExpected?.body,expectedTitle:editExpected?.title},editBody,editTitle)} className="min-h-11 sm:min-h-9 rounded-xl bg-brand px-3 py-1.5 font-bold text-white">{at('حفظ التعديل')}</button>
                    <button disabled={editSaving} onClick={() => {if(editTitle===(editExpected?.title??editTitle)&&editBody===(editExpected?.body??editBody)){setEditId(null);return}setDiscardAsk({kind:'postEdit',run:()=>setEditId(null)})}} className="min-h-11 sm:min-h-9 rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-night">{at('إلغاء')}</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold text-sm" dir="auto">{p.deletedByUser && <span className="me-1 rounded bg-rose-100 px-1.5 py-0.5 text-xs font-bold text-rose-700">{at('حذفه المستخدم ({date})',{date:fmtDate(p.deletedAt)})}</span>}{p.title}</p>
                  <p className="text-slate-600 dark:text-slate-300" dir="auto">{p.body}</p>
                </>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <button type="button" disabled={!onInspectUser} onClick={() => onInspectUser?.(p.uid)} className="min-h-11 sm:min-h-9 font-bold text-brand hover:underline" dir="auto">{p.authorName}</button> {p.authorUsername && <span className="text-slate-400" dir="ltr">@{p.authorUsername}</span>} · <span className="text-slate-500" title={p.room}>{({services:at('خلّص ورقك'),transit:at('مواصلاتك')})[p.room]||p.room}</span> · <span title={p.status} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-night">{({active:at('منشور'),published:at('منشور'),hold:at('معلّق للمراجعة'),hidden:at('مخفي'),deleted:at('محذوف'),deleted_by_user:at('حذفه المستخدم'),pending:at('معلّق للمراجعة')})[p.status]||(p.status?<bdi dir="ltr">{p.status}</bdi>:at('غير مسجلة'))}</span>
                  {p.pinned && <span className="ms-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900">{at('منشور مثبت')}</span>}
                  {p.locked && <span className="ms-1 rounded bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-700">{at('مغلق')}</span>}
                  <button disabled={controlSaving} onClick={() => planControl(p,'pinned')} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900">{p.pinned ? at('إلغاء التثبيت') : at('تثبيت')}</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  
                  <button disabled={controlSaving} onClick={() => planControl(p,'locked')} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">{p.locked ? at('فتح التعليقات') : at('قفل التعليقات')}</button>
                  {p.status==='active'&&<button type="button" disabled={radarStagingId===p.id} onClick={async()=>{if(radarStagingId===p.id)return;setRadarStagingId(p.id);try{
                    if(await callAdmin({action:'points_knowledge_stage',reference:p.id}))setMsg(at('المرجع وصل لرادار الأسرة للمراجعة، من غير نشر نص المشاركة.'))
                  }finally{setRadarStagingId('')}}} className="min-h-11 sm:min-h-9 rounded-lg bg-mint-wash px-2.5 py-1 font-bold text-brand dark:bg-brand/20 dark:text-mint">{at('ترشيح للرادار')}</button>}
                  <button disabled={['deleted','deleted_by_user'].includes(p.status)||p.deletedByUser} onClick={() => { setEditId(p.id); setEditExpected({body:p.body,title:p.title}); setEditTitle(p.title); setEditBody(p.body) }} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">{at('تعديل')}</button>
                  {p.status==='active'&&!p.qualifiedAt&&<button type="button" onClick={()=>{setAwardError('');setAwardReview({post:p})}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('اعتماد مساهمة')}</button>}
                  {p.status !== 'active' && <button disabled={contentSaving} onClick={() => planContent(p,'active')} className="min-h-11 sm:min-h-9 rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">{at('إظهار')}</button>}
                  {p.status === 'active' && <button disabled={contentSaving} onClick={() => planContent(p,'hidden')} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">{at('إخفاء')}</button>}
                  <span aria-hidden="true" className="mx-1 h-6 w-px self-center bg-line dark:bg-night-line" />{!['deleted','deleted_by_user'].includes(p.status)&&!p.deletedByUser&&<button disabled={contentSaving} onClick={() => planContent(p,'deleted')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">{at('حذف')}</button>}
                  {(['deleted','deleted_by_user'].includes(p.status)||p.deletedByUser)&&<button type="button" disabled={purgeSaving} onClick={()=>planPurge('post',p.id)} className="min-h-11 sm:min-h-9 rounded-lg bg-red-700 px-2.5 py-1 font-bold text-white" title={at('مسح السجل نهائي مع سجل تدقيق')}>{at('حذف نهائي')}</button>}
                </div>
              </div>
              <button type="button" aria-expanded={!!commentHistory[p.id]?.open} className="min-h-11 sm:min-h-9 text-xs font-bold text-brand underline dark:text-mint" onClick={()=>commentHistory[p.id]?.open?setCommentHistory(old=>({...old,[p.id]:{...old[p.id],open:false}})):loadCommentHistory(p.id)}>{at('سجل التعليقات، بما فيها المحذوفة')}</button>
              {commentHistory[p.id]?.open&&<section aria-label={at('سجل تعليقات المنشور')} className="space-y-2 rounded-xl border border-line p-3">
                <p className="text-slate-500" title={at('50 تعليق في الدفعة بترتيب الهوية، مش الأحدث، بما فيها اللي من غير تاريخ.')}>{at('سجل للإدارة فقط، والعرض ده مش بيعيد نشر أي تعليق.')}</p>
                {(commentHistory[p.id].rows||[]).map(c=><article key={c.id} className="rounded-lg bg-slate-50 p-3 dark:bg-night">
                  <p className="font-bold"><bdi>{c.authorName||c.authorUsername||c.uid}</bdi> · <span title={c.status||''}>{c.status?codeLabel(COMMUNITY_STATUS_LABELS,c.status,at):null}</span>{c.deletedByUser&&<span>{at(' · حذفه المستخدم')}</span>}</p>
                  {c.parentCommentId&&<p className="text-slate-500">{at('رد على تعليق:')} <bdi>{c.parentCommentId}</bdi></p>}
                  <p dir="auto" className="whitespace-pre-wrap break-words">{c.body}</p>
                  {!['deleted','deleted_by_user'].includes(c.status)&&!c.deletedByUser&&<button type="button" className="min-h-11 sm:min-h-9 mt-2 font-bold text-brand underline" disabled={commentSaving} onClick={()=>setEditComment({postId:p.id,id:c.id,body:c.body,expectedBody:c.body})}>{at('تعديل التعليق')}</button>}
                  {editComment?.postId===p.id&&editComment.id===c.id&&<div className="mt-2 space-y-2"><p>{at('بعد الحفظ هيظهر للناس وسم التعديل.')}</p><textarea aria-label={at('تعديل تعليق المجتمع')} rows={3} maxLength={1000} className={inp} disabled={commentSaving} value={editComment.body} onChange={e=>setEditComment(current=>({...current,body:e.target.value}))}/><div className="flex gap-2"><button type="button" disabled={commentSaving||!editComment.body.trim()} onClick={saveCommentEdit} className="min-h-11 sm:min-h-9 rounded-xl bg-brand px-3 py-2 font-bold text-white">{at('حفظ تعديل التعليق')}</button><button type="button" className="min-h-11 sm:min-h-9 rounded-xl border border-line px-3 py-2 text-xs font-bold text-brand" disabled={commentSaving} onClick={()=>{if(editComment.body===editComment.expectedBody){setEditComment(null);return}setDiscardAsk({kind:'commentEdit',run:()=>setEditComment(null)})}}>{at('إلغاء التعديل')}</button></div></div>}
                </article>)}
                {!commentHistory[p.id].busy&&!commentHistory[p.id].error&&!commentHistory[p.id].rows?.length&&<p>{at('مفيش تعليقات مسجلة.')}</p>}
                {commentHistory[p.id].error&&<p role="alert">{commentHistory[p.id].error}</p>}
                <p>{commentHistory[p.id].busy?at('التعليقات المحمّلة: لسه ما اتقرأتش'):commentHistory[p.id].error?at('التعليقات المحمّلة: مش متاحة'):at('التعليقات المحمّلة: {count}',{count:commentHistory[p.id].rows?.length||0})}</p>{commentHistory[p.id].busy&&<p role="status">{at('جاري تحميل السجل…')}</p>}
                {(commentHistory[p.id].more||commentHistory[p.id].error)&&<button type="button" disabled={commentHistory[p.id].busy} className="min-h-11 sm:min-h-9 font-bold underline" onClick={()=>loadCommentHistory(p.id,!!commentHistory[p.id].more)}>{commentHistory[p.id].error?at('إعادة المحاولة'):at('تحميل 50 تعليق تالي')}</button>}
              </section>}
            </div>
          ))}
          {loadedAt.posts&&!filteredPosts.length&&<p className={card + ' text-xs text-slate-500'}>{posts.length?at('مفيش منشور مطابق للبحث أو الفلتر الحالي. جرّب «كل البوستات» أو امسح البحث.'):at('مفيش منشورات في القراءة المؤكدة دي. اضغط «تحديث بيانات المجتمع» فوق، أو غيّر نطاق السجل لـ«كل السجلات بترتيب الهوية».')}</p>}
          <p className="text-xs text-slate-500">{at('البحث والفلاتر في المنشورات المحمّلة:')} {loadedAt.posts?posts.length:at('لسه ما اتقرأتش')}. {postScope==='all'?at('بترتيب الهوية، يشمل بدون تاريخ والمحذوف.'):at('الأحدث أولًا للسجلات المؤرخة، بما فيها المحذوفة.')}</p>
          {postMore&&<button type="button" disabled={postBusy} onClick={loadOlderPosts} className="min-h-11 sm:min-h-9 rounded-xl border border-line px-4 py-2 text-sm font-bold">{postBusy?at('جاري التحميل…'):(postScope==='all'?at('تحميل 80 منشور تالي بالهوية'):at('تحميل منشورات أقدم'))}</button>}
        </div>
      )}

      {sub === 'reports' && (
        <div className="space-y-2.5">
          <div className={card+' space-y-2 text-xs'}>{loadedAt.reports&&<p title={at('80 في الدفعة بترتيب الهوية مش الأحدث، بما فيها السجلات بدون تاريخ. العدد فوق للمفتوح في المحمّل فقط. الدفعات مش لقطة ثابتة.')}>{at('محمّل {count} بلاغ محتوى',{count:reports.length})}</p>}{reportMore&&<button type="button" disabled={reportBusy||dataLoading} onClick={loadMoreReports} className="min-h-11 sm:min-h-9 rounded-xl border border-line px-3 py-2 font-bold">{at('تحميل 80 بلاغ تالي')}</button>}{reportBusy&&<p role="status">{at('جاري قراءة دفعة البلاغات…')}</p>}{reportError&&<p role="alert">{reportError}</p>}</div>
          {loadedAt.reports&&reports.length>0&&<p className="text-xs text-slate-500 dark:text-slate-400">{orderLine({ page: reportPage, count: orderedReports.length, more: reportMore, lang })}</p>}
          {orderedReports.map(r => (
            <div key={r.id} className={card + ' space-y-2 text-xs'}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-red-600"><span title={r.reason||''}>{r.reason?codeLabel(REPORT_REASON_LABELS,r.reason,at):at('بلاغ')}</span> · ({r.targetType==='comment'?at('تعليق'):r.targetType==='post'?at('منشور'):r.targetType})</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs dark:bg-night" title={r.status||''}>{r.status?codeLabel(REPORT_STATUS_LABELS,r.status,at):at('غير مسجلة')}</span>
              </div>
              <p className="break-all text-xs text-slate-500 dark:text-slate-400" dir="ltr">{r.id}</p>
              <p className="rounded-xl bg-slate-50 p-2 dark:bg-night" dir="auto">{r.preview}</p>
              <div className="flex flex-wrap gap-1.5">
                {r.reason==='misleading'&&r.status==='open'&&<button type="button" onClick={()=>{setReportAwardError('');setReportAwardReview({report:r})}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('اعتماد البلاغ')}</button>}
                <button disabled={reportSaving||r.status!=='open'} onClick={() => planReport(r,'deleted')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">{at('حذف المحتوى')}</button>
                <button disabled={reportSaving||r.status!=='open'} onClick={() => planReport(r,'active')} className="min-h-11 sm:min-h-9 rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">{at('تجاهل البلاغ وإظهار')}</button>
                {r.targetAuthorUid && (
                  <>
                    <button disabled={memberSaving} onClick={() => planMember(r.targetAuthorUid,'mute_24h',r.reason)} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">{at('كتم 24 ساعة')}</button>
                    <button disabled={memberSaving} onClick={() => planMember(r.targetAuthorUid,'ban',r.reason)} className="min-h-11 sm:min-h-9 rounded-lg bg-red-700 px-2.5 py-1 font-bold text-white hover:bg-red-800">{at('حظر نهائي')}</button>
                  </>
                )}
              </div>
            </div>
          ))}
          <details className={card+' space-y-2 text-xs'}><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at('نسخ سجل بلاغات الأعضاء، المعروض بحد أقصى 30')}{loadedAt.reports?` (${legacyReports.length})`:''}</summary><p>{at('سجل إضافي للاطلاع فقط، مش بديل لقائمة بلاغات المحتوى فوق. حالة المراجعة والأفعال بتعتمد على بلاغ المحتوى، مش النسخة دي.')}</p>{legacyReports.map(r=><p key={r.id} className="break-words" dir="auto">{r.reason||at('بلاغ بدون سبب مسجل')}{r.postId?at(' · منشور: {id}',{id:r.postId}):''}{r.commentId?at(' · تعليق: {id}',{id:r.commentId}):''}</p>)}</details>
          {loadedAt.reports&&!reports.length && <p className={card + ' text-xs text-slate-500'}>{at('مفيش بلاغات محتوى في القراءة المؤكدة دي.')}</p>}
        </div>
      )}

      {sub === 'users' && (
        <div className="space-y-2.5">
          <div className={card+' space-y-2 text-xs'}><label className="block font-bold">{at('نطاق ملفات الأعضاء')}<select aria-label={at('نطاق ملفات الأعضاء')} disabled={profileBusy||dataLoading} value={profileScope} className={inp} onChange={e=>readProfiles(e.target.value)}><option value="points">{at('الأعلى بالنقاط المسجلة')}</option><option value="all">{at('كل الملفات بالهوية')}</option></select></label><p title={at('150 ملف في الدفعة، مش إجمالي الحسابات أو قائمة Firebase Auth.')}>{profileScope==='all'?at('كل الملفات بترتيب الهوية، يشمل اللي بدون نقاط مسجلة.'):at('الأعلى بالنقاط، والملفات اللي بدون حقل نقاط مش ضمن النطاق ده.')}</p><p>{loadedAt.users?at('ملفات الأعضاء المحمّلة: {count}',{count:profiles.length}):at('لسه ما اتقرأتش')}</p>{profilePageError&&<p role="alert">{profilePageError}</p>}{accountsError&&<p role="alert">{accountsError}</p>}</div>
          {filteredProfiles.map(pr => {
            const uid = pr.id || pr.uid
            const u = usersMap[uid] || {}
            const tr = getTierForPoints(pr.points || 0)
            return (
              <div key={uid} className={card + ' space-y-2 text-xs'}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AvatarSvg still avatarId={pr.avatarId} isPro={pr.isPro} size="sm" />
                    <div>
                      <p className="font-bold">
                        <bdi>{pr.displayName || u.name || at('مستخدم')}</bdi> {pr.username && <span className="text-slate-400 font-normal" dir="ltr">@{pr.username}</span>} {pr.isPro && <span className="rounded bg-nile px-1.5 py-0.5 text-xs text-brass">PRO</span>}
                        {pr.customTag?.label && <span className="ms-1 rounded-full px-2 py-0.5 text-xs" style={{ backgroundColor: pr.customTag.bg, color: pr.customTag.text }} dir="auto">{pr.customTag.label}</span>}
                        {' · '}
                        <span className={`rounded-full px-2 py-0.5 text-xs ${tr.bg} ${tr.text}`}>{at(tr.label)} {at('({points} ن)',{points:pr.points || 0})}</span>
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{u.email || uid} {at('· انضم:')} {memberRecordedDate(u,pr)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {canEditMembers&&<button onClick={() => openMemberEditor(uid)} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('تعديل كامل / VIP')}</button>}
                    {/* Granting Pro is the owner's alone (api/community.js admin_grant_pro refuses anyone else), so the
                        button is not shown to a staffer who cannot use it. */}
                    {canGrantPro && <button disabled={grantSaving} onClick={() => planGrant(uid)} className="min-h-11 sm:min-h-9 rounded-lg bg-nile px-2.5 py-1 font-bold text-brass">{at('تفعيل Pro 30 يوم')}</button>}
                    {canDmMembers&&<button onClick={() => setDmTarget({ uid, email: u.email || '', name: pr.displayName || '', body: '' })} className="min-h-11 sm:min-h-9 rounded-lg bg-sky-100 px-2.5 py-1 font-bold text-sky-900 dark:bg-sky-900/40 dark:text-sky-200">{at('رسالة للعضو')}</button>}
                    <button onClick={() => { setSelectedUid(uid); setSub('posts') }} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">{at('مشاركاته')}{Number.isFinite(pr.postsCount)?` (${pr.postsCount})`:''}</button>
                    {pr.banned || pr.mutedUntil ? (
                      <button disabled={memberSaving} onClick={() => planMember(uid,'unban','')} className="min-h-11 sm:min-h-9 rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">{at('فك الحظر')}</button>
                    ) : (
                      <button disabled={memberSaving} onClick={() => planMember(uid,'ban','مخالفة قواعد المجتمع')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">{at('حظر')}</button>
                    )}
                  </div>
                </div>
                {!!(pr.badges || []).length && (
                  <div className="flex flex-wrap items-center gap-1">
                    {/* The ids stored on the profile doc, which is what a correction writes. They are not the earned set,
                        so a stale badge and an earned one look the same here on purpose: this panel shows the data. */}
                    <span className="text-xs font-bold text-slate-400">{at('مخزّنة:')}</span>
                    {pr.badges.map(b => BADGE_DEFS[b] && <span key={b} className={`rounded-full px-2 py-0.5 text-xs font-bold ${BADGE_DEFS[b].color}`}>{at(BADGE_DEFS[b].label)}</span>)}
                  </div>
                )}
              </div>
            )
          })}
          {loadedAt.users&&!filteredProfiles.length && <p className={card + ' text-xs text-slate-500'}>{at('لا يوجد أعضاء مطابقون للبحث.')}</p>}
          {profileMore&&<button type="button" disabled={profileBusy} onClick={()=>readProfiles(profileScope,true)} className="min-h-11 sm:min-h-9 rounded-xl border border-line px-4 py-2 text-sm font-bold">{profileBusy?at('جاري تحميل الأعضاء…'):at('تحميل 150 عضو تالي')}</button>}
        </div>
      )}

      {sub === 'moderation' && (
        <div className="space-y-3">
          {canManageSettings&&<div className={card + ' space-y-2.5 text-xs'}>
            <h3 className="font-bold text-sm">{at('ألفاظ التشابه المحتمل للمراجعة (افصل بفاصلة)')}</h3>
            <p className="text-slate-500">{at('الألفاظ الإضافية بتدخل فلتر المراجعة دائماً، مش بتعمل عقوبة. استخدم القائمة البيضاء لاستثناء الألفاظ المسموحة.')}</p>
            <textarea aria-label={at('ألفاظ مراجعة المجتمع')} disabled={listsSaving||!!listsReview||!listsBaseline} rows={3} className={inp} value={blockedText} onChange={e => setBlockedText(e.target.value)} />
            <h3 className="font-bold text-sm">{at('القائمة البيضاء / الاستثناءات (White List)')}</h3>
            <textarea aria-label={at('استثناءات مراجعة المجتمع')} disabled={listsSaving||!!listsReview||!listsBaseline} rows={2} className={inp} placeholder={at('كلمات مسموحة حتى لو تشابهت...')} value={whitelistText} onChange={e => setWhitelistText(e.target.value)} />
            <h3 className="font-bold text-sm">{at('اليوزرات المحجوزة للإدارة فقط (Reserved Usernames)')}</h3>
            <textarea aria-label={at('أسماء المجتمع المحجوزة')} disabled={listsSaving||!!listsReview||!listsBaseline} rows={4} className={inp} dir="ltr" placeholder={at('أسماء إضافية محجوزة...')} value={reservedText} onChange={e => setReservedText(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">{at('أسماء الإدارة والدعم ورفيق الأساسية محمية دائماً، ومعاها الأسماء المكررة والمتسلسلة جداً. الحجز يمنع المطالبة الجديدة، مش بيسحب أسماء حسابات موجودة. الإدارة تقدر تخصّص اسماً محجوزاً من ملف المستخدم.')}</p>
            {!listsBaseline&&listsReadError&&<p role="alert" className="font-bold text-rose-600">{listsReadError}<button type="button" onClick={()=>readLists(true)} className="ms-2 inline-flex min-h-11 items-center underline sm:min-h-9">{at('إعادة المحاولة')}</button></p>}
            <button disabled={listsSaving||!!listsReview||!listsBaseline} onClick={planModerationWords} className="min-h-11 sm:min-h-9 rounded-xl bg-brand px-4 py-2 font-bold text-white">{at('حفظ القوائم')}</button>
          </div>}
          <div className={card + ' space-y-2 text-xs'}>
            <h3 className="font-bold text-sm">{loadedAt.moderation?at('نصوص محتاجة مراجعة وسجل الفلتر، المعروض ({count})',{count:modLogs.length}):at('نصوص محتاجة مراجعة وسجل الفلتر')}</h3>
            <p className="text-slate-500">{at('التشابه اللفظي مش مخالفة مؤكدة. النصوص المقترحة مش ظاهرة للناس، وتعديلات المنشورات ما بتبدلش النسخة المنشورة إلا بعد الموافقة. القرار يدوي، من غير حظر أو إنذار عقابي أو نقاط تلقائية.')}</p>
            <label className="block font-bold">{at('نطاق سجل الفلتر')}<select aria-label={at('نطاق سجل الفلتر')} className={inp} value={reviewScope} disabled={reviewLoading||dataLoading} onChange={e=>readReviews(e.target.value)}><option value="pending">{at('المعلق، مع أحدث سجل عند التحديث')}</option><option value="all">{at('كل الحالات بالهوية، يشمل بدون تاريخ')}</option></select></label>
            <p className="text-slate-500" title={at('50 في الدفعة. العدد للمعروض بس، مش إجمالي السجل.')}>{reviewScope==='all'?at('كل الحالات بترتيب الهوية، مش الأحدث، ويشمل السجلات بدون تاريخ.'):at('دفعات المعلق بترتيب الهوية، والتحديث يضيف أحدث 40 سجل مؤرخ من باقي الحالات.')}</p>
            {reviewError&&<p role="alert" className="text-rose-600">{reviewError}<button type="button" disabled={reviewLoading||dataLoading} onClick={()=>readReviews(reviewRetryRef.current.scope,reviewRetryRef.current.append)} className="min-h-11 sm:min-h-9 ms-2 underline">{at('إعادة المحاولة')}</button></p>}
            {modLogs.map(ml => (
              <div key={ml.id} className="rounded-xl bg-slate-50 p-2.5 dark:bg-night">
                <p className="font-bold text-amber-700">{at('تشابه محتمل:')} <bdi>{ml.matchedWord}</bdi> · ({ml.type}) · {ml.status==='pending'?at('معلق'):ml.status==='approved'?at('نُشر بعد المراجعة'):ml.status==='rejected'?at('لم يُنشر'):ml.status==='superseded'?at('استُبدل بطلب أحدث'):at('سجل قديم')}</p>
                {ml.operation==='edit_post'&&<div className="my-2 space-y-1 rounded-xl border border-line bg-white p-2 dark:bg-night-2"><p className="font-bold">{at('تعديل مقترح. النسخة وقت إرسال الطلب:')}</p><p dir="auto" className="break-words font-bold">{ml.originalTitle}</p><p dir="auto" className="whitespace-pre-wrap break-words">{ml.originalBody}</p><p className="pt-2 font-bold text-amber-700">{at('النص المقترح للمراجعة:')}</p></div>}
                {ml.title&&<p className="font-bold" dir="auto">{ml.title}</p>}
                <p dir="auto" className="whitespace-pre-wrap break-words text-slate-600 dark:text-slate-300">{ml.fullText||ml.preview}</p>
                {ml.status==='pending'&&ml.source==='automatic_filter'&&<div className="mt-2 flex flex-wrap gap-2"><button type="button" disabled={reviewSaving} onClick={()=>planFilterReview(ml,'approve')} className="min-h-11 sm:min-h-9 rounded-xl bg-brand px-3 py-2 font-bold text-white">{ml.operation==='edit_post'?at('اعتماد التعديل مع وسم الشفافية'):at('السماح بالنشر بعد المراجعة')}</button><button type="button" disabled={reviewSaving} onClick={()=>planFilterReview(ml,'reject')} className="min-h-11 sm:min-h-9 rounded-xl bg-slate-200 px-3 py-2 font-bold text-slate-800">{ml.operation==='edit_post'?at('قفل طلب التعديل من غير تغيير المنشور'):at('عدم النشر مع حفظ النص')}</button></div>}
                <p className="text-xs text-slate-400" dir="ltr">{ml.email} · {memberRecordedDate({firstSeen:ml.ts})}</p>
              </div>
            ))}
            {reviewMore&&<button type="button" disabled={reviewLoading||dataLoading} onClick={()=>readReviews(reviewScope,true)} className="min-h-11 sm:min-h-9 rounded-xl border border-line px-3 py-2 font-bold text-brand">{reviewLoading?at('تحميل المراجعات...'):at('تحميل 50 سجل فلتر إضافي')}</button>}
            {loadedAt.moderation&&!modLogs.length && <p className="text-slate-500">{at('لا يوجد سجل مراجعة متاح.')}</p>}
          </div>
        </div>
      )}

      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-4">
          <div ref={editUserRef} role="dialog" aria-modal="true" aria-label={at('تعديل عضو المجتمع')} className="rf-dialog-panel w-full max-w-lg rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3 text-xs">
            <h3 className="text-sm font-bold">{at('تحكم كامل في العضو ({name})',{name:editUser.displayName || editUser.uid})}</h3><button disabled={profileSaving} onClick={()=>setDiscardAsk({kind:'memberReload',run:()=>openMemberEditor(editUser.uid)})} className="min-h-11 sm:min-h-9 rounded-xl border p-2">{at('إعادة قراءة ملف العضو')}</button>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="mb-1 block font-bold">{at('الاسم الظاهر')}</label><input aria-label={at('الاسم الظاهر')} className={inp} value={editUser.displayName} onChange={e => setEditUser(x => ({ ...x, displayName: e.target.value }))} /></div>
              <div><label className="mb-1 block font-bold">{at('اليوزرنيم (@username)')}</label><input aria-label={at('اليوزرنيم (@username)')} className={inp} dir="ltr" value={editUser.username} onChange={e => setEditUser(x => ({ ...x, username: e.target.value }))} /></div>
              <div><label className="mb-1 block font-bold">{at('النقاط')}</label><input aria-label={at('النقاط')} type="number" className={inp} value={editUser.points} onChange={e => setEditUser(x => ({ ...x, points: e.target.value }))} /></div>
              <div>
                <label className="mb-1 block font-bold">{at('لون الاسم المتوهج')}</label>
                <select className={inp} value={editUser.nameColor} onChange={e => setEditUser(x => ({ ...x, nameColor: e.target.value }))}>
                  {PRO_NAME_COLORS.map(c => <option key={c.id} value={c.hex}>{at(c.label)}</option>)}
                </select>
              </div>
            </div>

            <div>
              <p className="mb-1 font-bold">{at('تاج مخصص (بألوان مثل رتب ديسكورد):')}</p>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {STAFF_TAG_SUGGESTIONS.map(tg => (
                  <button key={tg.label} type="button" onClick={() => setEditUser(x => ({ ...x, customTag: { ...tg } }))} className="min-h-11 sm:min-h-9 rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: tg.bg, color: tg.text }}>{at(tg.label)}</button>
                ))}
                <button type="button" onClick={() => setEditUser(x => ({ ...x, customTag: { label: '', bg: '#123F46', text: '#F4B942' } }))} className="min-h-11 sm:min-h-9 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold dark:bg-slate-700">{at('مسح التاج')}</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input aria-label={at('نص التاج (مثلاً: فريق رفيق)')} className={inp} placeholder={at('نص التاج (مثلاً: فريق رفيق)')} value={editUser.customTag?.label || ''} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), label: e.target.value } }))} />
                <input type="color" className="h-11 w-full rounded-xl sm:h-9" value={editUser.customTag?.bg || '#123F46'} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), bg: e.target.value } }))} title={at('لون الخلفية')} />
                <input type="color" className="h-11 w-full rounded-xl sm:h-9" value={editUser.customTag?.text || '#F4B942'} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), text: e.target.value } }))} title={at('لون الخط')} />
              </div>
            </div>

            <div className="rounded-2xl border border-amber-400 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
              <p className="mb-1 font-bold">{at('تصحيح العدّادات')}</p>
              <p className="mb-2 text-xs">{at('العدّادات هي اللي الشارات بتتكسب منها، والتصحيح بيعيد حسابها. مفيش رقم بيتحفظ قبل ما تشوف قبل وبعد، والشارات معاهم.')}</p>
              {canManageSettings&&<button type="button" disabled={counterSaving} onClick={()=>openCounterFix(editUser.uid)} className="min-h-11 sm:min-h-9 rounded-xl border border-amber-600 px-3 py-1.5 font-bold text-amber-800 dark:text-amber-200">{at('مراجعة تصحيح العدّادات')}</button>}
            </div>

            <div>
              <p className="mb-1 font-bold">{at('البادجات اليدوية:')}</p>
              {/* Only the badges with no rule to earn them. The rest are earned from counters or come with رفيق Pro, and
                  the server refuses them here anyway, so offering them would only produce a save that fails. */}
              <div className="flex flex-wrap gap-1.5">
                {Object.values(BADGE_DEFS).filter(b => canGrantBadgeManually(b.id)).map(b => {
                  const has = (editUser.manualBadges || []).includes(b.id)
                  return (
                    <button key={b.id} type="button" aria-pressed={has} onClick={() => setEditUser(x => ({ ...x, manualBadges: has ? x.manualBadges.filter(i => i !== b.id) : [...(x.manualBadges || []), b.id] }))} className={'min-h-11 sm:min-h-9 rounded-full px-2.5 py-1 text-xs font-bold border ' + (has ? 'border-brand ring-2 ring-brand/40 ' + b.color : 'border-slate-300 opacity-60')}>
                      {has ? '✓ ' : '+ '}{at(b.label)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-1 font-bold">{at('اختيار أي أفاتار (يشمل أفاتارات VIP المخفية):')}</p>
              <div className="grid max-h-36 grid-cols-6 gap-1.5 overflow-y-auto p-1">
                {AVATARS.map(a => (
                  <button key={a.id} type="button" aria-pressed={editUser.avatarId===a.id} onClick={() => setEditUser(x => ({ ...x, avatarId: a.id }))} className={'min-h-11 sm:min-h-9 flex flex-col items-center rounded-xl p-1 ' + (editUser.avatarId === a.id ? 'ring-2 ring-brand bg-emerald/10' : '')}>
                    <AvatarSvg still avatarId={a.id} isPro={a.proOnly} size="sm" />
                    {a.vipOnly && <span className="mt-0.5 rounded bg-fuchsia-700 px-1 text-xs font-bold text-white">VIP</span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button disabled={profileSaving} onClick={saveUserEdit} className="min-h-11 sm:min-h-9 flex-1 rounded-xl bg-brand py-2 font-bold text-white">{at('حفظ التعديلات')}</button>
              <button disabled={profileSaving} onClick={() => {if(!memberDraftKeys().length){setEditUser(null);return}setDiscardAsk({kind:'member',run:()=>setEditUser(null)})}} className="min-h-11 sm:min-h-9 flex-1 rounded-xl bg-slate-200 py-2 font-bold dark:bg-slate-700">{at('إلغاء')}</button>
            </div>
          </div>
        </div>
      )}

      {dmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div ref={dmRef} role="dialog" aria-modal="true" aria-label={at('رسالة لعضو المجتمع')} className="rf-dialog-panel w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3 text-xs">
            <h3 className="text-sm font-bold">{at('إرسال رسالة مباشرة إلى {name}',{name:dmTarget.name || dmTarget.email})}</h3>
            <textarea aria-label={at('اكتب رسالتك (هتوصله في تذاكر الدعم ويقدر يرد عليك)...')} dir="auto" rows={4} className={inp} placeholder={at('اكتب رسالتك (هتوصله في تذاكر الدعم ويقدر يرد عليك)...')} value={dmTarget.body} onChange={e => setDmTarget(d => ({ ...d, body: e.target.value }))} />
            {!dmSaving&&!dmTarget.body?.trim()&&<p className="text-xs text-slate-500 dark:text-slate-400">{at('اكتب نص الرسالة.')}</p>}
            <div className="flex gap-2">
              <button disabled={dmSaving||!dmTarget.body?.trim()} onClick={sendDirectDm} className="min-h-11 sm:min-h-9 flex-1 rounded-xl bg-brand py-2 font-bold text-white">{at('إرسال')}</button>
              <button disabled={dmSaving} onClick={() => {if(!dmTarget.body?.trim()){setDmTarget(null);return}setDiscardAsk({kind:'dm',run:()=>setDmTarget(null)})}} className="min-h-11 sm:min-h-9 flex-1 rounded-xl bg-slate-200 py-2 font-bold dark:bg-slate-700">{at('إلغاء')}</button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal dir={adminDir(lang)} open={!!discardAsk} title={{lists:at('تحديث المجتمع؟'),member:at('تسييب مسودة العضو؟'),memberReload:at('إعادة قراءة العضو؟'),dm:at('تسييب مسودة الرسالة؟')}[discardAsk?.kind]||at('تسييب المسودة؟')} confirmText={{lists:at('حدّث واستبدل المسودة'),member:at('سيب المسودة واقفل'),memberReload:at('اقرا واستبدل المسودة'),dm:at('سيب المسودة واقفل')}[discardAsk?.kind]||at('كمّل')} cancelText={at('رجّعني للمسودة')} onCancel={()=>setDiscardAsk(null)} onConfirm={()=>{const ask=discardAsk;setDiscardAsk(null);ask?.run?.()}} message={<span className="block">{{lists:at('فيه مسودة قوائم مراجعة غير محفوظة. التحديث هيستبدلها بالنسخة المحفوظة على الخادم.'),member:at('التعديلات على ملف العضو ما اتحفظتش وهتضيع. بيانات العضو على الخادم مش هتتغير.'),memberReload:at('القراءة الجديدة هتستبدل المسودة الحالية بالقيم المحفوظة على الخادم.'),dm:at('نص الرسالة اللي كتبته هيتشال. مفيش رسالة هتتبعت.')}[discardAsk?.kind]||at('المسودة غير المحفوظة هتضيع.')}</span>}/>
    </div>
  )
}
