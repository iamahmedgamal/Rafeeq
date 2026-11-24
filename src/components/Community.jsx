import { withRequestDeadline } from '../utils/requestDeadline'
import { usernameMentions } from '../utils/usernames'
import { createPortal } from 'react-dom'
import { visibleProfileAsset } from '../utils/profileAssets'
import { filterPostsByRoom } from '../utils/communityRooms.js'
import { communityFeedErrorText } from '../utils/communityFeedError.js'
import { publicAppearance } from '../utils/cosmetics'
import RewardsCenter from './RewardsCenter'
import { normalizeCommunityTags } from '../utils/communityTags'
import { useModal } from '../utils/useModal'
import { apiUrl } from '../utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import ConfirmModal from './ui/ConfirmModal'
import { communityDeletePrompt } from '../utils/communityDelete'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { Award, BadgeCheck, Bookmark, CornerDownLeft, Edit3, Flag, Lock, MessageSquare, Pin, Plus, Send, ShieldCheck, ThumbsDown, ThumbsUp, Trash2, Trophy, Volume2, VolumeX, WifiOff, X } from 'lucide-react'
import { auth, db } from '../firebase'
import { OWNER_EMAIL, OWNER_EMAILS } from '../config'
import { signInWithGoogle, googleErrorText } from '../utils/googleAuth'
import { useSubscription } from '../utils/pro'
import RankInsignia from './RankInsignia'
import { BADGE_DEFS, COMMUNITY_ROOMS, formatPoints, getTierForPoints, pickDefaultAvatar, POST_TAGS } from '../utils/communityProfile'
import { isSoundMuted, playLikeSound, playPostSound, playReplySound, setSoundMuted } from '../utils/soundFx'
import { haptic } from '../utils/haptics'
import AvatarSvg from './AvatarSvg'

const REPORT_REASONS = [
  ['spam', 'إعلان أو سبام'],
  ['abuse', 'ألفاظ غير لائقة أو إساءة'],
  ['misleading', 'معلومة مضللة أو غير صحيحة'],
  ['personal_info', 'نشر أرقام هواتف أو بيانات شخصية']
]

const tsMs = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (typeof v === 'number' ? v : Date.parse(v) || 0)
const byCreatedAt = (a, b) => tsMs(a.createdAt) - tsMs(b.createdAt)

function renderMentionText(text = '', onMentionClick = null) {
  return usernameMentions(text).parts.map((part, i) =>
    part.handle
      ? <button type="button" key={i} onClick={e => { e.stopPropagation(); onMentionClick?.(part.handle) }} className="mx-0.5 inline-block max-w-full break-all rounded bg-brand/15 px-1 font-bold text-brand hover:underline dark:text-mint" dir="ltr">{part.text}</button>
      : <span key={i}>{part.text}</span>
  )
}

function CommunityTime({ row, lang }) {
  const format=new Intl.DateTimeFormat(lang==='en'?'en-EG':'ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',dateStyle:'long',timeStyle:'short'})
  const render=(value, edited=false)=>{
    const date=value?.toDate?.()||new Date(value||'')
    return Number.isFinite(date.getTime())&&<time dateTime={date.toISOString()}>{edited&&(lang==='en'?'Edited ':'اتعدّل ')}{format.format(date)}</time>
  }
  return <span className="flex flex-wrap gap-x-2 text-[10px] text-slate-500 dark:text-slate-400">{render(row.createdAt)}{render(row.editedAt,true)}</span>
}

export default function Community({ initialRoom = 'services', remoteCfg = {}, lang = 'ar', studioAssets=[] }) {
  const en = lang === 'en'
  const { isPro } = useSubscription()
  const [user, setUser] = useState(auth.currentUser)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const badgeSize = remoteCfg?.badgeSize || 'tiny'
  const badgeCls = badgeSize === 'normal' ? 'px-2 py-0.5 text-[10px]' : badgeSize === 'small' ? 'px-1.5 py-0.5 text-[9px]' : 'px-1 py-[1px] text-[8px] leading-tight'
  const [profile, setProfile] = useState(null)
  const [room, setRoom] = useState(initialRoom || 'services')
  const [tagFilter, setTagFilter] = useState('all')
  const [roomFilter, setRoomFilter] = useState('all')
  const [viewMode, setViewMode] = useState('feed')
  const [posts, setPosts] = useState([])
  const [feedError,setFeedError]=useState('')
  const [bookmarkedIds, setBookmarkedIds] = useState([])
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [muted, setMuted] = useState(() => isSoundMuted())
  const [msg, setMsg] = useState('')

  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [commSearch, setCommSearch] = useState('')
  const [commGovFilter, setCommGovFilter] = useState('all')
  const [helperLoc, setHelperLoc] = useState('')
  const [helperType, setHelperType] = useState('')
  const [helperWait, setHelperWait] = useState('')
  const [helperFee, setHelperFee] = useState('')
  const [newBody, setNewBody] = useState('')
  const activeTags = normalizeCommunityTags(remoteCfg?.communityTags)
  const [newTag, setNewTag] = useState(() => activeTags[0]?.id || 'question')
  const tagIds = activeTags.map(tag => tag.id).join(',')
  useEffect(() => {
    if (!activeTags.some(tag => tag.id === newTag)) setNewTag(activeTags[0].id)
    if (tagFilter !== 'all' && !activeTags.some(tag => tag.id === tagFilter)) setTagFilter('all')
  }, [tagIds])
  const [asOfficial, setAsOfficial] = useState(false)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const deleteFlight = useRef(false)

  const [editingPost, setEditingPost] = useState(null)
  const [openPostId, setOpenPostId] = useState(null)
  const [focusPostId, setFocusPostId] = useState(() => { try { const v = sessionStorage.getItem('rfq_focus_post') || ''; if (v) sessionStorage.removeItem('rfq_focus_post'); return v } catch { return '' } })
  const focusedTarget=useRef(null)
  const [focusCommentId, setFocusCommentId] = useState(() => { try { const v = sessionStorage.getItem('rfq_focus_comment') || ''; if (v) sessionStorage.removeItem('rfq_focus_comment'); return v } catch { return '' } })
  const [liveProfiles, setLiveProfiles] = useState({})
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDraft, setCommentDraft] = useState({})
  const [commentOfficial, setCommentOfficial] = useState(false)
  const [replyTarget, setReplyTarget] = useState(null) // { postId, parentId, username }
  const [myVotes, setMyVotes] = useState({})
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('spam')
  const [appearanceClock,setAppearanceClock]=useState(Date.now)
  useEffect(()=>{
    const update=()=>setAppearanceClock(Date.now())
    const timer=setInterval(update,60_000)
    window.addEventListener('focus',update)
    return()=>{clearInterval(timer);window.removeEventListener('focus',update)}
  },[])
  const [profileModal, setProfileModal] = useState(null)
  const profileRevision = useRef(0)
  const closeProfileModal = () => { profileRevision.current++; setProfileModal(null) }

  const [sortBy, setSortBy] = useState('latest')
  const profilePanelRef = useModal(!!user?.email && !!profileModal, closeProfileModal)
  const reportPanelRef = useModal(!!user?.email && !!reportTarget, () => setReportTarget(null))
  const [blockedUids, setBlockedUids] = useState(() => { try { return JSON.parse(localStorage.getItem('rfq_blocked_uids') || '[]') } catch { return [] } })
  const blockUser = (uid) => {
    if (!uid) return
    const next = [...new Set([...blockedUids, uid])]
    setBlockedUids(next)
    try { localStorage.setItem('rfq_blocked_uids', JSON.stringify(next)) } catch {}
  }
  const unblockAll = () => {
    setBlockedUids([])
    try { localStorage.removeItem('rfq_blocked_uids') } catch {}
  }

  useEffect(() => {
    const onOn = () => setOffline(false)
    const onOff = () => setOffline(true)
    window.addEventListener('online', onOn)
    window.addEventListener('offline', onOff)
    return () => { window.removeEventListener('online', onOn); window.removeEventListener('offline', onOff) }
  }, [])

  useEffect(() => { if (initialRoom) setRoom(initialRoom) }, [initialRoom])
  useEffect(() => onAuthStateChanged(auth, u => { profileRevision.current++; setProfileModal(null); setReportTarget(null); setDeleteTarget(null); setUser(u) }), [])
  useEffect(() => {
    const onOpenPost = ev => {
      const pid = ev?.detail?.postId || ''
      const cid = ev?.detail?.commentId || ''
      if (pid) {setFocusPostId(pid);setFocusCommentId(cid);setViewMode('feed');setTagFilter('all');setRoomFilter('all');setCommSearch('');setCommGovFilter('all')}
    }
    const onProfUpd = ev => {
      const pr = ev?.detail
      if (pr?.uid) setLiveProfiles(m => ({ ...m, [pr.uid]: pr }))
    }
    window.addEventListener('rfq_open_post', onOpenPost)
    window.addEventListener('rfq_profile_updated', onProfUpd)
    return () => {
      window.removeEventListener('rfq_open_post', onOpenPost)
      window.removeEventListener('rfq_profile_updated', onProfUpd)
    }
  }, [])
  useEffect(() => {
    if (!focusPostId || !user?.email) return
    let live = true
    const jumpToTarget = async () => {
      try {
        const pSnap = await getDoc(doc(db, 'communityPosts', focusPostId))
        if (!live) return
        if(!pSnap.exists()||pSnap.data().status!=='active'){
          setMsg(en?'This post is no longer available.':'المشاركة دي مش متاحة دلوقتي.');setFocusPostId('');setFocusCommentId('');return
        }
        const pObj={...pSnap.data(),id:pSnap.id}
        focusedTarget.current=pObj
        setViewMode('feed');setTagFilter('all');setRoomFilter('all');setCommSearch('');setCommGovFilter('all')
        if(pObj.room&&pObj.room!==room)setRoom(pObj.room)
        setPosts(prev=>[pObj,...prev.filter(x=>x.id!==pObj.id)])
        setOpenPostId(focusPostId)
        const cSnap=await getDocs(query(collection(db,'communityPosts',focusPostId,'comments'),where('status', '==', 'active'),limit(200)))
        if(!live)return
        let cList=cSnap.docs.map(d=>({...d.data(),id:d.id})).filter(c=>c.status==='active').sort(byCreatedAt).slice(0,80)
        if(focusCommentId){
          try{const exact=await getDoc(doc(db,'communityPosts',focusPostId,'comments',focusCommentId));if(!live)return
            if(exact.exists()&&exact.data().status==='active'){const comment={...exact.data(),id:exact.id};cList=[comment,...cList.filter(x=>x.id!==comment.id)];if(comment.parentCommentId&&!cList.some(x=>x.id===comment.parentCommentId)){const parent=await getDoc(doc(db,'communityPosts',focusPostId,'comments',comment.parentCommentId));if(!live)return;if(parent.exists()&&parent.data().status==='active')cList=[{...parent.data(),id:parent.id},...cList]}}
            else setMsg(en?'The comment is no longer available.':'التعليق ده مش متاح دلوقتي.')
          }catch{setMsg(en?'The comment could not be opened.':'التعليق مش متاح أو اتعذر تحميله دلوقتي.')}
        }
        setCommentsByPost(p=>({...p,[focusPostId]:cList}))
        setTimeout(() => {
          const el = (focusCommentId && document.getElementById('rfq-cmt-' + focusCommentId)) || document.getElementById('rfq-post-' + focusPostId)
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            el.classList.add('ring-2', 'ring-brand')
            setTimeout(() => el.classList.remove('ring-2', 'ring-brand'), 2600)
          }
          setFocusPostId('')
          setFocusCommentId('')
        }, 280)
      } catch {
        if(live)setMsg(en?'This post is unavailable or could not be loaded.':'المشاركة مش متاحة أو اتعذر تحميلها دلوقتي.')
        setFocusPostId('')
        setFocusCommentId('')
      }
    }
    jumpToTarget()
    return () => { live = false }
  }, [focusPostId, focusCommentId, user])

  useEffect(() => {
    if (!user || !user.email) { focusedTarget.current=null;setProfile(null); setIsAdminUser(false); setBookmarkedIds([]); setPosts([]); return }
    const em = user.email.toLowerCase()
    if (em === OWNER_EMAIL || OWNER_EMAILS.includes(em)) setIsAdminUser(true)
    else getDoc(doc(db, 'admins', em)).then(s => setIsAdminUser(s.exists())).catch(() => setIsAdminUser(false))

    getDoc(doc(db, 'communityProfiles', user.uid)).then(s => {
      if (s.exists()) setProfile(s.data())
      else setProfile({
        uid: user.uid,
        displayName: user.displayName || user.email.split('@')[0],
        username: '',
        avatarId: pickDefaultAvatar(user.uid).id,
        points: 0,
        badges: []
      })
    }).catch(() => {})

    getDocs(query(collection(db, 'communityBookmarks'), where('uid', '==', user.uid), limit(50)))
      .then(s => setBookmarkedIds(s.docs.map(d => d.data().postId).filter(Boolean)))
      .catch(() => {})
  }, [user])

  const loadFeed = async (reset = true) => {
    if (!user?.email) return
    setLoading(true)
    setFeedError('')
    try {
      const q=query(collection(db,'communityPosts'),where('status','==','active'),orderBy('createdAt','desc'),...(!reset&&lastDoc?[startAfter(lastDoc)]:[]),limit(15))
      const snap=await getDocs(q)
      const list=snap.docs.map(d=>({...d.data(),id:d.id}))
      setPosts(previous=>reset?(focusedTarget.current?[focusedTarget.current,...list.filter(x=>x.id!==focusedTarget.current.id)]:list):[...new Map([...previous,...list].map(item=>[item.id,item])).values()])
      hydrateProfiles(list)
      setLastDoc(snap.docs.at(-1)||null)
      setHasMore(snap.docs.length===15)
    }catch(error){
      const code=String(error?.code||'').replace('firestore/','')
      try{console.warn('community feed failed',code)}catch{}
      setFeedError(communityFeedErrorText(code,en))
    }finally{setLoading(false)}
  }

  useEffect(()=>{if(viewMode==='feed')loadFeed(true)},[viewMode,user?.uid])

  const openUserByUsername = async (rawUname = '') => {
    const clean = String(rawUname || '').replace(/^@+/, '').trim().toLowerCase()
    if (!clean || !user?.email) return
    try {
      const uSnap = await getDoc(doc(db, 'usernames', clean))
      if (uSnap.exists() && uSnap.data()?.uid) {
        return openUserModal(uSnap.data().uid, '@' + clean)
      }
      const qSnap = await getDocs(query(collection(db, 'communityProfiles'), where('username', '==', clean), limit(1)))
      if (!qSnap.empty) {
        return openUserModal(qSnap.docs[0].id, '@' + clean)
      }
    } catch {}
  }

  const openUserModal = async (uid, fallbackName = '', fallbackAvatar = 'av_1', fallbackIsPro = false, isOfficial = false) => {
    if ((!uid && !isOfficial) || !user?.email) return
    const revision = ++profileRevision.current, viewerUid = auth.currentUser?.uid
    if (isOfficial || fallbackAvatar === 'rafeeq_official') {
      setProfileModal({
        loading: false,
        uid: 'rafeeq_official',
        displayName: 'رفيق',
        username: 'rafeeq',
        avatarId: 'rafeeq_official',
        isOfficial: true,
        isPro: true,
        points: 1000,
        badges: ['vip_founder', 'pro_supporter'],
        postsCount: posts.filter(x => x.isOfficialRafeeq).length,
        commentsCount: 0,
        bestAnswersCount: 0,
        posts: posts.filter(x => x.isOfficialRafeeq).slice(0, 5)
      })
      return
    }
    setProfileModal({ loading: true, uid, displayName: fallbackName, avatarId: fallbackAvatar, isPro: false, posts: [] })
    try {
      const [pSnap, uPostsSnap] = await Promise.all([
        getDoc(doc(db, 'communityProfiles', uid)),
        getDocs(query(collection(db, 'communityPosts'), where('uid', '==', uid), where('status', '==', 'active'), limit(10)))
      ])
      const prof = pSnap.exists() ? pSnap.data() : { uid, displayName: fallbackName, avatarId: fallbackAvatar, isPro: fallbackIsPro, points: 0, badges: [] }
      const userPosts = uPostsSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.status === 'active' && !x.isOfficialRafeeq).slice(0, 5)
      if (revision !== profileRevision.current || auth.currentUser?.uid !== viewerUid) return
      setProfileModal({ loading: false, ...prof, posts: userPosts })
    } catch {
      if (revision !== profileRevision.current || auth.currentUser?.uid !== viewerUid) return
      setProfileModal(m => m ? { ...m, loading: false } : null)
    }
  }

  const callApi = async payload => {
    if (!auth.currentUser || !auth.currentUser.email) {
      setMsg('سجّل الدخول بجوجل أولاً للمشاركة والتفاعل.')
      return null
    }
    const token = await auth.currentUser.getIdToken()
    const r = await fetch(apiUrl('/api/community'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok || !j.ok) {
      setMsg(j.error || 'تعذر تنفيذ العملية.')
      return null
    }
    return j
  }

  // Staff moderation shortcuts on a post (pin / lock / hold). The server checks staff permission.
  const moderatePost = async (postId, action, extra = {}) => {
    const res = await callApi({ action, targetType: 'post', postId, ...extra })
    if (res) setMsg('تم تنفيذ إجراء الإشراف.')
  }

  const toggleBookmark = async postId => {
    const res = await callApi({ action: 'bookmark', postId })
    if (!res) return
    haptic(6)
    setBookmarkedIds(prev => res.bookmarked ? [...new Set([...prev, postId])] : prev.filter(id => id !== postId))
  }

  const submitPost = async e => {
    e.preventDefault()
    if (busy) return
    const bLen = newBody.trim().length
    if (bLen < 4) {
      setMsg(`اكتب تفاصيل واضحة للمشاركة (4 أحرف على الأقل — الحالي ${bLen}).`)
      return
    }
    if (/\b[23]\d{13}\b/.test(newBody + ' ' + newTitle) || /\b01[0125]\d{8}\b/.test(newBody + ' ' + newTitle)) {
      setMsg('⚠️ لحماية خصوصيتك، يمنع نشر الرقم القومي (14 رقماً) أو أرقام الهواتف الشخصية في المجتمع العام.')
      return
    }
    setBusy(true); setMsg('')
    const fullBody = newBody.trim()
    const res = await callApi({ action: 'create_post', room, tag: newTag, title: newTitle.trim(), body: fullBody, asOfficialRafeeq: isAdminUser && asOfficial })
    setBusy(false)
    if (res?.reviewRequired) {setMsg(res.message);setNewTitle('');setNewBody('');setShowNew(false)}
    if (res?.post) {
      haptic(12); playPostSound()
      setPosts(p => [res.post, ...p])
      setNewTitle(''); setNewBody(''); setHelperLoc(''); setHelperType(''); setHelperWait(''); setHelperFee(''); setShowNew(false)
      setProfile(pr => pr ? { ...pr, points: res.points, badges: res.badges } : pr)
    }
  }

  const saveOwnEdit = async () => {
    if (!editingPost || busy) return
    const draft=editingPost
    setBusy(true)
    try {
      const res = await callApi({ action: 'edit_own_post', postId: draft.id, title: draft.title, body: draft.body, tag: draft.tag, expectedBody:draft.expectedBody, expectedTitle:draft.expectedTitle })
      if (res?.reviewRequired) {setMsg(res.message);setEditingPost(null);return}
      if (res?.ok) {
        setPosts(p => p.map(x => x.id === draft.id ? { ...x, title: res.title, body: res.body, tag:res.tag, editedAt: res.editedAt } : x))
        setEditingPost(null)
        if(res.supersededReview)setMsg('اتحفظ التعديل، واتقفل طلب المراجعة الأقدم من غير نشره.')
      }
    } catch {setMsg('التعديل ما اتأكدش حفظه. نصك لسه موجود، راجع الاتصال وجرّب تاني.')}
    finally {setBusy(false)}
  }

  const hydrateProfiles = async (items = []) => {
    const uids = [...new Set(items.filter(x => x?.uid && !x.isOfficialRafeeq).map(x => x.uid))].filter(uid => !liveProfiles[uid]).slice(0, 20)
    if (!uids.length) return
    const entries = await Promise.all(uids.map(async uid => {
      try {
        const s = await getDoc(doc(db, 'communityProfiles', uid))
        return s.exists() ? [uid, s.data()] : null
      } catch { return null }
    }))
    const valid = entries.filter(Boolean)
    if (valid.length) setLiveProfiles(prev => ({ ...prev, ...Object.fromEntries(valid) }))
  }

  const shownModal=profileModal&&(profileModal.isOfficial?profileModal:{...profileModal,...publicAppearance(profileModal,appearanceClock)})
  const resolveAuthor = item => {
    if (!item || item.isOfficialRafeeq) return item
    const lp = liveProfiles[item.uid]||{}
    const appearance=publicAppearance({...lp,avatarId:lp.avatarId||item.authorAvatar,frameId:lp.frameId||item.authorFrame},appearanceClock)
    return {
      ...item,
      authorName: lp.displayName || item.authorName,
      authorUsername: lp.username || item.authorUsername,
      authorAvatar: appearance.avatarId,
      authorFrame: appearance.frameId,
      authorNameColor: appearance.nameColor,
      authorIsPro: appearance.isPro,
      authorVerified: lp.isVerified ?? item.authorVerified,
      authorCustomTag: lp.customTag ?? item.authorCustomTag,
      authorPoints: lp.points ?? item.authorPoints
    }
  }

  const toggleComments = async postId => {
    if (openPostId === postId) { setOpenPostId(null); return }
    setOpenPostId(postId)
    try {
      const snap = await getDocs(query(collection(db, 'communityPosts', postId, 'comments'), where('status', '==', 'active'), limit(200)))
      const cList = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.status === 'active').sort(byCreatedAt).slice(0, 80)
      setCommentsByPost(p => ({ ...p, [postId]: cList }))
      hydrateProfiles(cList)
    } catch {}
  }

  const submitComment = async (postId, parentId = '', replyToUsername = '') => {
    const key = parentId ? `reply_${parentId}` : postId
    const body = (commentDraft[key] || '').trim()
    if (body.length < 2) { setMsg('اكتب تعليقاً لا يقل عن حرفين.'); return }
    if (busy) return
    setBusy(true); setMsg('')
    const res = await callApi({ action: 'create_comment', postId, body, parentCommentId: parentId, replyToUsername, asOfficialRafeeq: isAdminUser && commentOfficial })
    setBusy(false)
    if (res?.reviewRequired) {setMsg(res.message);setCommentDraft(d=>({...d,[key]:''}));if(parentId)setReplyTarget(null)}
    if (res?.comment) {
      haptic(10); playReplySound()
      setCommentsByPost(p => ({ ...p, [postId]: [...(p[postId] || []), res.comment] }))
      setPosts(p => p.map(x => x.id === postId ? { ...x, commentsCount: (x.commentsCount || 0) + 1 } : x))
      setCommentDraft(d => ({ ...d, [key]: '' }))
      if (parentId) setReplyTarget(null)
      setProfile(pr => pr ? { ...pr, points: res.points, badges: res.badges } : pr)
    }
  }

  const handleVote = async (targetType, postId, commentId, vote) => {
    const key = `${targetType}_${commentId || postId}`
    const res = await callApi({ action: 'vote', targetType, postId, commentId, vote })
    if (!res) return
    haptic(6); playLikeSound()
    setMyVotes(v => ({ ...v, [key]: res.myVote }))
    if (targetType === 'post') {
      setPosts(p => p.map(x => x.id === postId ? { ...x, likesCount: res.likesCount, dislikesCount: res.dislikesCount } : x))
    } else {
      setCommentsByPost(p => ({
        ...p,
        [postId]: (p[postId] || []).map(c => c.id === commentId ? { ...c, likesCount: res.likesCount, dislikesCount: res.dislikesCount } : c)
      }))
    }
  }

  const markBest = async (postId, commentId, unselect = false) => {
    const res = await callApi({ action: 'best_answer', postId, commentId, ...(unselect ? { unselect: true } : {}) })
    if (!res) return
    haptic(12); playPostSound()
    setPosts(p => p.map(x => x.id === postId ? { ...x, acceptedCommentId: res.acceptedCommentId } : x))
    setCommentsByPost(p => ({
      ...p,
      [postId]: (p[postId] || []).map(c => ({ ...c, isAccepted: c.id === res.acceptedCommentId }))
    }))
  }

  const requestDelete = (targetType, postId, commentId, preview) => {
    if (!auth.currentUser?.email) { setMsg('سجّل الدخول بجوجل أولاً.'); return }
    if (deleteFlight.current) return
    setDeleteError('')
    setDeleteTarget({ targetType, postId, commentId, preview, actorUid: auth.currentUser.uid })
  }
  const cancelDelete = () => { if (!deleteFlight.current) { setDeleteTarget(null); setDeleteError('') } }
  const confirmDelete = async () => {
    if (!deleteTarget || deleteFlight.current) return
    if (!auth.currentUser?.email || auth.currentUser.uid !== deleteTarget.actorUid) { setDeleteError('الحساب اتغيّر. اقفل التأكيد واختار المشاركة من جديد.'); return }
    deleteFlight.current = true; setDeleting(true); setDeleteError('')
    const { targetType, postId, commentId } = deleteTarget
    try {
      const { r, j } = await withRequestDeadline(async signal => {
        const token = await auth.currentUser.getIdToken()
        if (signal.aborted) throw new Error('Request cancelled')
        if (auth.currentUser?.uid !== deleteTarget.actorUid) throw new Error('Account changed')
        const r = await fetch(apiUrl('/api/community'), { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'delete_item', targetType, postId, commentId }) })
        const j = await r.json().catch(() => ({}))
        return { r, j }
      })
      if (r.status !== 404 && (!r.ok || !j.ok)) { setDeleteError(j.error || 'تعذر الحذف. جرّب تاني.'); return }
      if (targetType === 'post') {if(focusedTarget.current?.id===postId)focusedTarget.current=null;setPosts(p => p.filter(x => x.id !== postId))}
      else setCommentsByPost(p => ({ ...p, [postId]: (p[postId] || []).filter(c => c.id !== commentId) }))
      setDeleteTarget(null)
      setMsg(r.status === 404 ? 'المشاركة مش موجودة بالفعل، واتشالت من القائمة.' : targetType === 'post' ? 'تم حذف المنشور من العرض.' : 'تم حذف التعليق من العرض.')
    } catch { setDeleteError('تعذر تأكيد الحذف. حدّث القائمة قبل إعادة المحاولة.') }
    finally { deleteFlight.current = false; setDeleting(false) }
  }

  const sendReport = async () => {
    if (!reportTarget) return
    const res = await callApi({ action: 'report', ...reportTarget, reason: reportReason })
    setReportTarget(null)
    if (res?.ok) setMsg(res.autoHidden ? 'تم إرسال البلاغ وتعليق المحتوى للمراجعة.' : 'تم إرسال البلاغ للإدارة بنجاح.')
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    setSoundMuted(next)
  }

  const EN_ROOMS = {
    services: { label: 'Paperwork & services', desc: 'Paperwork, fees, office steps & government services' },
    transit: { label: 'Getting around', desc: 'Metro, trains, SuperJet & microbus: routes, traffic, fares & updates' },
    family: { label: 'Home & family', desc: 'Home, family, kids, school & daily health (not medical advice)' }
  }
  const getRoomLabel = r => (lang === 'ar' && remoteCfg?.labels?.['room_' + r.id]?.trim()) || (lang === 'en' ? (EN_ROOMS[r.id]?.label || r.label) : r.label)
  const similarExistingPosts = (newTitle.trim().length >= 4
    ? posts.filter(p => {
        const words = newTitle.trim().split(/\s+/).filter(w => w.length > 3)
        return words.some(w => `${p.title || ''} ${p.body || ''}`.includes(w))
      }).slice(0, 2)
    : [])

  const visiblePosts = filterPostsByRoom(tagFilter === 'all'
    ? posts
    : tagFilter === 'saved'
      ? posts.filter(p => bookmarkedIds.includes(p.id))
      : tagFilter === 'solved'
        ? posts.filter(p => !!p.acceptedCommentId)
        : posts.filter(p => (p.tag || 'question') === tagFilter), roomFilter)
    .filter(p => !blockedUids.includes(p.uid) && !p.deletedByUser && p.status === 'active')
    .filter(p => {
      if (!commSearch.trim()) return true
      const q = commSearch.trim().toLowerCase()
      return `${p.title || ''} ${p.body || ''} ${p.authorName || ''}`.toLowerCase().includes(q)
    })
    .slice()
    .sort((a, b) => sortBy === 'helpful' ? ((b.likesCount || 0) - (a.likesCount || 0)) : 0)

  const titleLen = newTitle.trim().length
  const bodyLen = newBody.trim().length
  const postReady = bodyLen >= 4

  // Strict Google Login Gate (even for viewing posts & comments)
  if (!user?.email) {
    return (
      <div className="space-y-3">
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-night-2 space-y-3">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-night">
            <Lock size={26} />
          </div>
          <h2 className="text-base font-extrabold text-nile dark:text-white">شارك وساعد (الخطوط والخبرات)</h2>
          <p className="mx-auto max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">
            للحفاظ على خصوصية الأعضاء وجودة النقاشات، تصفح المشاركات والتعليقات والنشر متاح فقط بعد تسجيل الدخول بحساب Google.
          </p>
          <button onClick={() => signInWithGoogle().catch(e => setMsg(googleErrorText(e)))} className="rf-grad-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-bold shadow-sm">
            تسجيل الدخول بحساب Google للمتابعة
          </button>
          {msg && <p className="text-xs font-bold text-red-600">{msg}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
            {isAdminUser && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-300/60 bg-blue-50 px-3.5 py-2 text-[11px] font-bold text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
          <span>🛡️ أنت مشرف في المجتمع — يظهر للناس شارة «مشرف المجتمع» بجانب اسمك</span>
        </div>
      )}
      {offline && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <WifiOff size={15} />أنت بدون إنترنت حالياً — قد لا تظهر المشاركات الجديدة.
        </div>
      )}

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-nile dark:text-white">اسأل مجرّب — مجتمع رفيق</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">اسأل، ساعد الناس بتجربتك، واكسب نقاط ورتب</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={toggleMute} aria-label="كتم الصوت" className="rounded-xl bg-paper p-2 text-slate-600 dark:bg-night dark:text-slate-300">
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} className="rf-theme-text" />}
            </button>
            <button onClick={() => setViewMode(v => v === 'feed' ? 'leaderboard' : 'feed')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ' + (viewMode === 'leaderboard' ? 'bg-brass text-nile' : 'bg-paper text-nile dark:bg-night dark:text-white')}>
              <Trophy size={14} />{viewMode === 'leaderboard' ? (en ? 'Back to feed' : 'الرجوع للمشاركات') : (en ? 'Top Helpers' : 'الأكثر مساعدة')}
            </button>
          </div>
        </div>

        {viewMode === 'feed' && (
          <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={en ? 'Community areas' : 'أقسام المجتمع'}>
            <button type="button" aria-pressed={roomFilter === 'all'} onClick={() => setRoomFilter('all')} className={'min-h-[36px] rounded-full px-2.5 py-1.5 text-center text-[11px] font-bold ' + (roomFilter === 'all' ? 'bg-nile text-white dark:bg-brass dark:text-nile' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{en ? 'All areas' : 'كل الأقسام'}</button>
            {COMMUNITY_ROOMS.map(r => (
              <button type="button" key={r.id} aria-pressed={roomFilter === r.id} onClick={() => setRoomFilter(r.id)} className={'min-h-[36px] rounded-full px-2.5 py-1.5 text-center text-[11px] font-bold ' + (roomFilter === r.id ? 'bg-nile text-white dark:bg-brass dark:text-nile' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{getRoomLabel(r)}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setTagFilter('all')} className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === 'all' ? 'rf-grad-btn' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{en ? 'All' : 'الكل'}</button>
            {activeTags.map(tg => (
              <button key={tg.id} onClick={() => setTagFilter(tg.id)} className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === tg.id ? 'rf-grad-btn' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>{tg.label}</button>
            ))}
            <button onClick={() => setTagFilter('solved')} className={'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === 'solved' ? 'bg-emerald-600 text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>
              تم الحل ({posts.filter(p => !!p.acceptedCommentId).length})
            </button>
            <button onClick={() => setTagFilter('saved')} className={'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === 'saved' ? 'bg-brass text-nile' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>
              <Bookmark size={11} />المحفوظات ({bookmarkedIds.length})
            </button>
          </div>
          </div>
        )}
        {viewMode === 'feed' && (
          <div className="pt-1">
            <input
              value={commSearch}
              onChange={e => setCommSearch(e.target.value)}
              placeholder={en ? '🔍 Search community...' : '🔍 ابحث في المجتمع...'}
              className="w-full rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-semibold outline-none focus:border-brand dark:border-night-line dark:bg-night"
            />
          </div>
        )}
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{en?'One feed for all of Egypt. Topics are optional.':'مجتمع واحد لكل مصر. اختار التصنيف اللي يهمك.'}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-3.5 shadow-sm dark:bg-night-2">
        <button onClick={() => openUserModal(user.uid, profile?.displayName, profile?.avatarId, isPro)} className="flex items-center gap-2.5 text-right">
          <AvatarSvg avatarId={profile?.avatarId || pickDefaultAvatar(user.uid).id} isPro={isPro} />
          <div>
            <div className="flex flex-wrap items-center gap-1">
              <span className={'text-sm font-extrabold ' + (isPro && profile?.nameColor ? 'rf-glow-name' : '')} style={isPro && profile?.nameColor ? { color: profile.nameColor } : undefined}>
                {profile?.displayName || user.displayName || 'مستخدم رفيق'}
              </span>
              {profile?.username && <span className="max-w-full break-all text-[10px] text-slate-400" dir="ltr">@{profile.username}</span>}
              {isPro && <span className={`rounded-full bg-nile font-extrabold text-brass ${badgeCls}`}>PRO</span>}
              {profile?.customTag?.label && (
                <span className={`rounded-full font-extrabold ${badgeCls}`} style={{ backgroundColor: profile.customTag.bg || '#123F46', color: profile.customTag.text || '#F4B942' }}>
                  {profile.customTag.label}
                </span>
              )}
              {(() => { const tr = getTierForPoints(profile?.points || 0); return <><span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold ${badgeCls} ${tr.bg} ${tr.text}`}><RankInsignia rankId={tr.id} size={18}/>{tr.label}</span><span className="whitespace-nowrap rounded-full bg-brand/10 px-1.5 py-0.5 text-[10px] font-extrabold text-brand dark:bg-mint/15 dark:text-mint">{formatPoints(profile?.points || 0)} ن</span></> })()}
            </div>
          </div>
        </button>
        <button onClick={() => setShowNew(v => !v)} className="rf-grad-btn inline-flex items-center gap-1 rounded-2xl px-3.5 py-2 text-xs font-bold">
          <Plus size={14} />{showNew ? (en ? 'Cancel' : 'إلغاء') : (en ? 'New Post' : 'بوست جديد')}
        </button>
      </div>

      {msg && <div role="status" aria-live="polite" className="sticky top-20 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"><span>{msg}</span><button type="button" onClick={() => setMsg('')} className="shrink-0 rounded-lg p-1 hover:bg-amber-200/50" aria-label="إغلاق"><X size={14} /></button></div>}

      {showNew && (
        <form onSubmit={submitPost} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
          <label className="grid gap-1 text-xs font-bold">{en?'Topic':'موضوع المشاركة'}<select value={room} onChange={e=>setRoom(e.target.value)} className="rounded-xl border border-line bg-paper p-2 dark:bg-night">{COMMUNITY_ROOMS.map(row=><option key={row.id} value={row.id}>{getRoomLabel(row)}</option>)}</select></label>
          <p className="text-xs text-slate-600 dark:text-slate-300">{en?'Health posts are personal experiences. Keep health and identifying details private.':'مشاركات الصحة تجارب شخصية. حافظ على خصوصية البيانات الصحية وأي معلومات بتعرّف بالأشخاص.'}</p>
          <div className="flex flex-wrap gap-1.5">
            {activeTags.map(tg => (
              <button type="button" key={tg.id} onClick={() => setNewTag(tg.id)} className={'rounded-full px-3 py-1 text-[11px] font-bold ' + (newTag === tg.id ? 'rf-grad-btn' : 'bg-paper dark:bg-night')}>{tg.label}</button>
            ))}
          </div>
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder={en ? "Title (optional)" : "العنوان (اختياري)"} className="w-full rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night" />
          <textarea rows={3} value={newBody} onChange={e => setNewBody(e.target.value)} placeholder={en ? "Write your post here..." : "اكتب البوست هنا..."} className="w-full rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night" />
          {isAdminUser && (
            <label className="flex items-center gap-2 text-xs font-bold text-nile dark:text-mint">
              <input type="checkbox" checked={asOfficial} onChange={e => setAsOfficial(e.target.checked)} />
              النشر كحساب «رفيق» الرسمي الموثّق
            </label>
          )}
          <button type="submit" disabled={busy || !postReady} className="rf-grad-btn w-full rounded-2xl py-2.5 text-xs font-bold disabled:opacity-45">{busy ? (en ? 'Posting...' : 'جاري النشر...') : (en ? 'Publish post' : 'نشر المشاركة')}</button>
        </form>
      )}

      {viewMode === 'leaderboard' ? (
        <RewardsCenter lang={lang}/>
      ) : (
        <div className="space-y-3 pb-16 ps-12">
          {feedError&&<div role="status" className="flex items-center justify-between gap-2 rounded-xl bg-paper p-3 text-sm dark:bg-night">{feedError}<button type="button" disabled={loading} onClick={()=>loadFeed(true)} className="font-bold text-brand dark:text-mint">{en?'Retry':'حاول تاني'}</button></div>}
          {loading && !posts.length && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="rf-skeleton h-28 rounded-3xl" />)}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2 text-[11px] dark:bg-night">
            <span className="text-xs">قواعد المجتمع: الاحترام المتبادل، عدم نشر بيانات شخصية، والالتزام بالموضوع.</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => setSortBy('latest')} className={"rounded-lg px-2 py-0.5 font-bold " + (sortBy === 'latest' ? 'bg-brand text-white' : 'bg-white dark:bg-night-2')}>الأحدث</button>
              <button type="button" onClick={() => setSortBy('helpful')} className={"rounded-lg px-2 py-0.5 font-bold " + (sortBy === 'helpful' ? 'bg-brand text-white' : 'bg-white dark:bg-night-2')}>الأكثر فائدة</button>
              {blockedUids.length > 0 && <button type="button" onClick={unblockAll} className="rounded-lg bg-rose-50 px-2 py-0.5 font-bold text-rose-700">إلغاء حظر الجميع ({blockedUids.length})</button>}
            </div>
          </div>
          {!loading && !feedError && !visiblePosts.length && <div role="status" className="space-y-2 rounded-3xl bg-white p-6 text-center text-sm leading-6 text-slate-600 dark:bg-night-2 dark:text-slate-300">لسه مفيش مشاركات هنا. ابدأ بأول سؤال أو نصيحة، أو جرّب قسم تاني.{tagFilter!=='all'&&<><br/><button type="button" onClick={()=>setTagFilter('all')} className="font-bold text-brand underline dark:text-mint">اعرض كل المشاركات</button></>}</div>}
          {visiblePosts.map(rawP => { const p = resolveAuthor(rawP)
            const tr = getTierForPoints(p.authorPoints || 0)
            const tagObj = activeTags.find(t => t.id === (p.tag || 'question')) || POST_TAGS.find(t => t.id === (p.tag || 'question')) || activeTags[0] || POST_TAGS[0]
            const myV = myVotes[`post_${p.id}`] || 0
            const isOwner = user?.uid === p.uid
            const isSaved = bookmarkedIds.includes(p.id)
            const allCmts = commentsByPost[p.id] || []
            const topCmts = allCmts.filter(c => !c.parentCommentId)
            const repliesMap = {}
            allCmts.filter(c => c.parentCommentId).forEach(r => {
              ;(repliesMap[r.parentCommentId] = repliesMap[r.parentCommentId] || []).push(r)
            })

            return (
              <div id={'rfq-post-' + p.id} key={p.id} className={'rounded-3xl border bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 ' + (p.pinned ? 'border-brass' : 'border-softgray dark:border-night-line')}>
                <div className="space-y-1.5">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                    <button onClick={() => openUserModal(p.uid, p.authorName, p.authorAvatar, p.authorIsPro, p.isOfficialRafeeq)} className="flex min-w-0 flex-1 items-center gap-2.5 text-right">
                      <AvatarSvg avatarId={p.authorAvatar} frameId={p.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,p.authorAvatar,'avatar',p.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,p.authorFrame,'frame',p.authorIsPro)} isOfficial={p.isOfficialRafeeq} isPro={p.authorIsPro} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className={'max-w-full break-words text-sm font-extrabold hover:underline ' + (p.authorIsPro && p.authorNameColor ? 'rf-glow-name' : '')} style={p.authorIsPro && p.authorNameColor ? { color: p.authorNameColor } : undefined}>{p.authorName}</span>
                          {(p.isOfficialRafeeq || p.authorVerified) && <BadgeCheck size={14} className="shrink-0 fill-sky-500 text-white" aria-label="حساب موثّق" />}
                          {!p.isOfficialRafeeq && p.authorIsPro && <span className={`shrink-0 whitespace-nowrap rounded-full bg-nile font-extrabold text-brass ${badgeCls}`}>PRO</span>}
                          {p.authorCustomTag?.label && (
                            <span className={`shrink-0 whitespace-nowrap rounded-full font-extrabold ${badgeCls}`} style={{ backgroundColor: p.authorCustomTag.bg || '#123F46', color: p.authorCustomTag.text || '#F4B942' }}>
                              {p.authorCustomTag.label}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                          {p.authorUsername && <span dir="ltr" className="max-w-full break-all font-semibold">@{p.authorUsername}</span>}
                          {!p.isOfficialRafeeq && <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold ${badgeCls} ${tr.bg} ${tr.text}`}><RankInsignia rankId={tr.id} size={18}/>{tr.label} · {formatPoints(p.authorPoints || 0)} نقطة</span>}
                          {p.pinned && <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900"><Pin size={9} />مثبت</span>}
                          {p.locked && <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-700"><Lock size={9} />مغلق</span>}
                          <CommunityTime row={p} lang={lang}/>
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center justify-between gap-1 sm:flex-col sm:items-end">
                      <div className="flex items-center gap-0.5">
                      <button onClick={() => toggleBookmark(p.id)} aria-label="حفظ" className={'rounded-lg p-1.5 ' + (isSaved ? 'text-brass' : 'text-slate-400 hover:text-brand')}>
                        <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                      {isOwner && isPro && <button disabled={busy} onClick={() => setEditingPost({ id: p.id, title: p.title || '', body: p.body || '', tag: p.tag || 'question', expectedBody:p.body || '', expectedTitle:p.title || '' })} aria-label="تعديل" className="rounded-lg p-1.5 text-brand"><Edit3 size={14} /></button>}
                      {(isOwner || isAdminUser) && <button onClick={() => requestDelete('post', p.id, undefined, p.title || p.body)} aria-label="حذف المنشور" className="rounded-lg p-1.5 text-red-500"><Trash2 size={14} /></button>}
                      <button onClick={() => setReportTarget({ targetType: 'post', postId: p.id, targetUid: p.uid })} aria-label="إبلاغ" className="rounded-lg p-1.5 text-slate-400 hover:text-amber-600"><Flag size={14} /></button>
                      </div>
                      <button type="button" onClick={() => setTagFilter(tagFilter === tagObj.id ? 'all' : tagObj.id)} className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-[9px] font-bold transition hover:opacity-80 ${tagObj.color}`}>#{tagObj.label}</button>
                    </div>
                  </div>
                  {isAdminUser && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button onClick={() => moderatePost(p.id, 'admin_pin_lock', { pinned: !p.pinned })} title={p.pinned ? 'إلغاء التثبيت' : 'تثبيت'} className={'rounded-lg px-2 py-1 text-[10px] font-bold ' + (p.pinned ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{p.pinned ? 'مثبّت' : 'تثبيت'}</button>
                      <button onClick={() => moderatePost(p.id, 'admin_pin_lock', { locked: !p.locked })} title={p.locked ? 'فتح التعليقات' : 'قفل التعليقات'} className={'rounded-lg px-2 py-1 text-[10px] font-bold ' + (p.locked ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{p.locked ? 'مقفول' : 'قفل'}</button>
                      <button onClick={() => moderatePost(p.id, 'admin_moderate', { status: 'hold' })} title="إخفاء للمراجعة" className="rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">مراجعة</button>
                    </div>
                  )}
                </div>

                {editingPost?.id === p.id ? (
                  <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                    <input aria-label="عنوان تعديل منشوري" maxLength={120} disabled={busy} value={editingPost.title} onChange={e => setEditingPost(x => ({ ...x, title: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night-2" />
                    <textarea aria-label="نص تعديل منشوري" maxLength={1500} disabled={busy} rows={3} value={editingPost.body} onChange={e => setEditingPost(x => ({ ...x, body: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs dark:border-night-line dark:bg-night-2" />
                    <div className="flex gap-2">
                      <button onClick={saveOwnEdit} disabled={busy} className="rf-grad-btn rounded-xl px-3 py-1.5 text-xs font-bold">حفظ</button>
                      <button disabled={busy} onClick={() => setEditingPost(null)} className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {p.title && <h4 className="break-words [overflow-wrap:anywhere] text-sm font-extrabold text-nile dark:text-white">{p.title}</h4>}
                    <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs leading-6 text-slate-600 dark:text-slate-300 whitespace-pre-line">{renderMentionText(p.body, openUserByUsername)}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <button onClick={() => handleVote('post', p.id, null, 1)} className={'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold ' + (myV === 1 ? 'rf-grad-btn' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>
                    <ThumbsUp size={13} />{p.likesCount || 0}
                  </button>
                  <button onClick={() => handleVote('post', p.id, null, -1)} className={'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold ' + (myV === -1 ? 'bg-red-600 text-white' : 'bg-paper text-slate-600 dark:bg-night dark:text-slate-300')}>
                    <ThumbsDown size={13} />{p.dislikesCount || 0}
                  </button>
                  <button onClick={() => toggleComments(p.id)} className="inline-flex items-center gap-1.5 rounded-xl bg-paper px-3 py-1.5 font-bold text-nile dark:bg-night dark:text-white">
                    <MessageSquare size={13} />{(p.commentsCount || 0) > 0 ? `عرض التعليقات (${p.commentsCount})` : 'اكتب أول تعليق'}
                  </button>
                  {p.acceptedCommentId && <span className="inline-flex items-center gap-1 rounded-full bg-emerald/15 px-2.5 py-1 text-[10px] font-bold text-brand"><Award size={12} />محلولة ✓</span>}
                </div>

                {openPostId === p.id && (
                  <div className="mt-2 space-y-2 border-t border-softgray pt-3 dark:border-night-line">
                    {topCmts.map(rawC => { const c = resolveAuthor(rawC)
                      const cVote = myVotes[`comment_${c.id}`] || 0
                      const isBest = p.acceptedCommentId === c.id || c.isAccepted
                      const children = repliesMap[c.id] || []
                      const replyKey = `reply_${c.id}`
                      const isReplying = replyTarget?.postId === p.id && replyTarget?.parentId === c.id
                      return (
                        <div id={'rfq-cmt-' + c.id} key={c.id} className="space-y-1.5 rounded-2xl transition-all">
                          <div className={'mr-2 rounded-2xl border-r-2 p-2.5 text-[11px] space-y-1 ' + (isBest ? 'border-brand bg-emerald/10' : 'border-[var(--rf-emerald)]/45 bg-[#EFF5F2] dark:bg-[#081D21]')}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <button onClick={() => openUserModal(c.uid, c.authorName, c.authorAvatar, c.authorIsPro, c.isOfficialRafeeq)} className="relative block w-full min-w-0 text-right">
                                <span className="absolute right-0 top-0"><AvatarSvg avatarId={c.authorAvatar} frameId={c.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,c.authorAvatar,'avatar',c.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,c.authorFrame,'frame',c.authorIsPro)} isOfficial={c.isOfficialRafeeq} isPro={c.authorIsPro} size="sm" /></span>
                                <span className="block min-w-0 space-y-0.5"><span className={'block min-h-9 break-words pr-11 font-bold hover:underline ' + (c.authorIsPro && c.authorNameColor ? 'rf-glow-name' : '')} style={c.authorIsPro && c.authorNameColor ? { color: c.authorNameColor } : undefined}>{c.authorName}</span>
                                {(c.isOfficialRafeeq || c.authorVerified) && <BadgeCheck size={13} className="fill-sky-500 text-white" aria-label="حساب موثّق" />}
                                {c.authorUsername && <span className="block max-w-full break-words [overflow-wrap:anywhere] text-[10px] leading-4 text-slate-500 dark:text-slate-400" dir="ltr">@{c.authorUsername}</span>}
                                {!c.isOfficialRafeeq && c.authorIsPro && <span className={`rounded-full bg-nile font-bold text-brass ${badgeCls}`}>PRO</span>}
                                {c.authorCustomTag?.label && (
                                  <span className="rounded-full px-1.5 py-0.5 text-[8px] font-bold" style={{ backgroundColor: c.authorCustomTag.bg || '#123F46', color: c.authorCustomTag.text || '#F4B942' }}>
                                    {c.authorCustomTag.label}
                                  </span>
                                )}
                                {isBest && <span className="rounded-full bg-brand px-2 py-0.5 text-[9px] font-bold text-white">أفضل إجابة ✓</span>}
                              </span></button>
                              <div className="flex items-center gap-1">
                                {(user?.uid === c.uid || isAdminUser) && <button aria-label="حذف التعليق" onClick={() => requestDelete('comment', p.id, c.id, c.body)} className="text-red-500"><Trash2 size={12} /></button>}
                                <button onClick={() => setReportTarget({ targetType: 'comment', postId: p.id, commentId: c.id, targetUid: c.uid })} className="text-slate-400"><Flag size={12} /></button>
                              </div>
                            </div>
                            <CommunityTime row={c} lang={lang}/>
                            <p className="break-words [overflow-wrap:anywhere] leading-5 text-slate-700 dark:text-slate-200">{renderMentionText(c.body, openUserByUsername)}</p>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <button onClick={() => handleVote('comment', p.id, c.id, 1)} className={'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ' + (cVote === 1 ? 'rf-grad-btn' : 'bg-white dark:bg-night-2')}>
                                <ThumbsUp size={10} />{c.likesCount || 0}
                              </button>
                              <button onClick={() => handleVote('comment', p.id, c.id, -1)} className={'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ' + (cVote === -1 ? 'bg-red-600 text-white' : 'bg-white dark:bg-night-2')}>
                                <ThumbsDown size={10} />{c.dislikesCount || 0}
                              </button>
                              {!p.locked && (
                                <button
                                  onClick={() => {
                                    const uname = c.authorUsername || c.authorName
                                    setReplyTarget(isReplying ? null : { postId: p.id, parentId: c.id, username: uname })
                                    if (!isReplying && c.authorUsername) setCommentDraft(d => ({ ...d, [replyKey]: `@${c.authorUsername} ` }))
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-brand dark:bg-night-2"
                                >
                                  <CornerDownLeft size={10} />رد
                                </button>
                              )}
                              {(isOwner || isAdminUser) && (
                                <button onClick={() => markBest(p.id, c.id, isBest)} aria-pressed={isBest} className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">{isBest ? 'إزالة اختيار أفضل إجابة' : 'اختيار أفضل إجابة'}</button>
                              )}
                            </div>
                          </div>

                          {/* Nested Replies */}
                          {children.map(rawRc => { const rc = resolveAuthor(rawRc)
                            const rVote = myVotes[`comment_${rc.id}`] || 0
                            return (
                              <div id={'rfq-cmt-' + rc.id} key={rc.id} className="mr-7 rounded-2xl border-r-2 transition-all border-amber-400/60 bg-white/80 p-2 text-[10px] shadow-sm dark:bg-[#0D2A2F] space-y-1">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <button onClick={() => openUserModal(rc.uid, rc.authorName, rc.authorAvatar, rc.authorIsPro, rc.isOfficialRafeeq)} className="relative block w-full min-w-0 text-right">
                                    <span className="absolute right-0 top-0"><AvatarSvg avatarId={rc.authorAvatar} frameId={rc.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,rc.authorAvatar,'avatar',rc.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,rc.authorFrame,'frame',rc.authorIsPro)} isOfficial={rc.isOfficialRafeeq} isPro={rc.authorIsPro} size="sm" /></span>
                                    <span className="block min-w-0 space-y-0.5"><span className={'block min-h-9 break-words pr-11 font-bold hover:underline ' + (rc.authorIsPro && rc.authorNameColor ? 'rf-glow-name' : '')} style={rc.authorIsPro && rc.authorNameColor ? { color: rc.authorNameColor } : undefined}>{rc.authorName}</span>
                                    {(rc.isOfficialRafeeq || rc.authorVerified) && <BadgeCheck size={12} className="fill-sky-500 text-white" />}
                                    {rc.authorUsername && <span className="block max-w-full break-words [overflow-wrap:anywhere] text-[10px] leading-4 text-slate-500 dark:text-slate-400" dir="ltr">@{rc.authorUsername}</span>}
                                  </span></button>
                                  <div className="flex items-center gap-1">
                                    {(user?.uid === rc.uid || isAdminUser) && <button aria-label="حذف الرد" onClick={() => requestDelete('comment', p.id, rc.id, rc.body)} className="text-red-500"><Trash2 size={11} /></button>}
                                    <button onClick={() => setReportTarget({ targetType: 'comment', postId: p.id, commentId: rc.id, targetUid: rc.uid })} className="text-slate-400"><Flag size={11} /></button>
                                  </div>
                                </div>
                                {rc.replyToUsername && <p className="text-[9px] font-bold text-brand dark:text-mint">↩ رداً على @{rc.replyToUsername}</p>}
                                <CommunityTime row={rc} lang={lang}/>
                            <p className="break-words [overflow-wrap:anywhere] leading-5 text-slate-700 dark:text-slate-200">{renderMentionText(rc.replyToUsername ? String(rc.body || '').replace(new RegExp(`(^|\\s)@${rc.replyToUsername}\\b`, 'gi'), '').trim() : rc.body, openUserByUsername)}</p>
                                <div className="flex items-center gap-2">
                                  <button onClick={() => handleVote('comment', p.id, rc.id, 1)} className={'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ' + (rVote === 1 ? 'rf-grad-btn' : 'bg-paper dark:bg-night-2')}>
                                    <ThumbsUp size={10} />{rc.likesCount || 0}
                                  </button>
                                  <button onClick={() => handleVote('comment', p.id, rc.id, -1)} className={'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ' + (rVote === -1 ? 'bg-red-600 text-white' : 'bg-paper dark:bg-night-2')}>
                                    <ThumbsDown size={10} />{rc.dislikesCount || 0}
                                  </button>
                                  {!p.locked && (
                                    <button
                                      onClick={() => {
                                        const uname = rc.authorUsername || rc.authorName
                                        setReplyTarget({ postId: p.id, parentId: c.id, username: uname })
                                        if (rc.authorUsername) setCommentDraft(d => ({ ...d, [replyKey]: `@${rc.authorUsername} ` }))
                                      }}
                                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold bg-paper text-brand dark:bg-night-2"
                                    >
                                      <CornerDownLeft size={10} />رد
                                    </button>
                                  )}
                                </div>
                              </div>
                            )
                          })}

                          {isReplying && (
                            <div className="mr-7 space-y-1.5">
                              {isAdminUser && (
                                <label className="flex items-center gap-1.5 text-[10px] font-bold text-nile dark:text-mint">
                                  <input type="checkbox" checked={commentOfficial} onChange={e => setCommentOfficial(e.target.checked)} />
                                  الرد كـ رفيق الرسمي ✓
                                </label>
                              )}
                              <div className="flex gap-1.5">
                                <input
                                  value={commentDraft[replyKey] || ''}
                                  onChange={e => setCommentDraft(d => ({ ...d, [replyKey]: e.target.value }))}
                                  placeholder={`رد على ${replyTarget.username}...`}
                                  className="flex-1 rounded-xl border border-softgray bg-paper px-2.5 py-1.5 text-[11px] dark:border-night-line dark:bg-night"
                                />
                                <button onClick={() => submitComment(p.id, c.id, replyTarget?.username || c.authorUsername || '')} disabled={busy} className="rf-grad-btn rounded-xl px-3 py-1.5 text-[11px] font-bold">رد</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {!p.locked && (
                      <div className="space-y-1.5 pt-1">
                        {isAdminUser && (
                          <label className="flex items-center gap-2 text-[11px] font-bold text-nile dark:text-mint">
                            <input type="checkbox" checked={commentOfficial} onChange={e => setCommentOfficial(e.target.checked)} />
                            الرد كحساب «رفيق» الرسمي الموثّق
                          </label>
                        )}
                        <div className="flex gap-2">
                          <input value={commentDraft[p.id] || ''} onChange={e => setCommentDraft(d => ({ ...d, [p.id]: e.target.value }))} placeholder="اكتب تعليقك أو منشن @username..." className="min-w-0 flex-1 rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night" />
                          <button onClick={() => submitComment(p.id)} disabled={busy} className="rf-grad-btn inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"><Send size={13} />رد</button>
                        </div>
                      </div>
                    )}
                    {p.locked && <p className="text-[11px] font-bold text-slate-500">تم إغلاق التعليقات على هذه المشاركة.</p>}
                  </div>
                )}
              </div>
            )
          })}
          {hasMore && <button onClick={() => loadFeed(false)} className="w-full rounded-2xl bg-white py-3 text-xs font-bold text-brand shadow-sm dark:bg-night-2">تحميل مشاركات أقدم</button>}
        </div>
      )}

      {shownModal && createPortal(
        <div ref={profilePanelRef} role="dialog" aria-modal="true" aria-label="الملف الشخصي" tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onClick={closeProfileModal}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <AvatarSvg avatarId={shownModal.avatarId} frameId={shownModal.frameId} studioAvatar={visibleProfileAsset(studioAssets,shownModal.avatarId,'avatar',shownModal.isPro)} studioFrame={visibleProfileAsset(studioAssets,shownModal.frameId,'frame',shownModal.isPro)} isOfficial={shownModal.isOfficial} isPro={shownModal.isPro} size="lg" />
                <div>
                  <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                    <span className={shownModal.isPro && shownModal.nameColor ? 'rf-glow-name' : ''} style={shownModal.isPro && shownModal.nameColor ? { color: shownModal.nameColor } : undefined}>{shownModal.displayName || 'مستخدم رفيق'}</span>
                    {shownModal.isPro && <span className={`rounded bg-nile text-brass ${badgeCls}`}>PRO</span>}
                  </h3>
                  {shownModal.username && <p className="break-all text-[11px] text-slate-400" dir="ltr">@{shownModal.username}</p>}
                  {(() => { const tr = getTierForPoints(shownModal.points || 0); return <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full font-bold ${badgeCls} ${tr.bg} ${tr.text}`}><RankInsignia rankId={tr.id} size={28}/>{tr.label} · {formatPoints(shownModal.points || 0)}</span> })()}
                </div>
              </div>
              <button onClick={closeProfileModal} aria-label="إغلاق"><X size={17} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center text-xs dark:bg-night">
              <div><div className="font-extrabold text-brand">{shownModal.postsCount || 0}</div><div className="text-[10px] text-slate-500">مشاركات</div></div>
              <div><div className="font-extrabold text-brand">{shownModal.commentsCount || 0}</div><div className="text-[10px] text-slate-500">تعليقات</div></div>
              <div><div className="font-extrabold text-brass">{shownModal.bestAnswersCount || 0}</div><div className="text-[10px] text-slate-500">أفضل إجابة</div></div>
            </div>
            {!!(shownModal.badges || []).length && (
              <div className="flex flex-wrap gap-1.5">
                {shownModal.badges.map(b => BADGE_DEFS[b] && <span key={b} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${BADGE_DEFS[b].color}`}>{BADGE_DEFS[b].label}</span>)}
              </div>
            )}
            {!!shownModal.posts?.length && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold">آخر المشاركات:</p>
                {shownModal.posts.map(up => (
                  <div key={up.id} className="rounded-xl bg-paper px-3 py-2 text-[11px] dark:bg-night">
                    <p className="font-bold truncate">{up.title}</p>
                    <p className="text-slate-500">{up.likesCount || 0} إعجاب · {up.commentsCount || 0} تعليق</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      , document.body)}

      {reportTarget && createPortal(
        <div ref={reportPanelRef} role="dialog" aria-modal="true" aria-label="الإبلاغ عن مشاركة" tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-amber-600" />إبلاغ عن مخالفة</h3>
            <select value={reportReason} onChange={e => setReportReason(e.target.value)} className="w-full rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night">
              {REPORT_REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <div className="flex gap-2">
              <button onClick={sendReport} className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white">إرسال البلاغ</button>
              {reportTarget?.targetUid && <button type="button" onClick={() => { blockUser(reportTarget.targetUid); setReportTarget(null) }} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white">حظر المستخدم</button>}
              <button onClick={() => setReportTarget(null)} className="flex-1 rounded-xl bg-slate-100 py-2 text-xs font-bold dark:bg-slate-700">إلغاء</button>
            </div>
          </div>
        </div>
      , document.body)}
      <ConfirmModal open={!!deleteTarget} {...(deleteTarget ? communityDeletePrompt(deleteTarget.targetType, deleteTarget.preview) : {})} danger confirmText={deleting ? 'جاري الحذف…' : deleteTarget ? communityDeletePrompt(deleteTarget.targetType).confirmText : 'حذف'} confirmDisabled={deleting} cancelDisabled={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={confirmDelete}/>
    </div>
  )
}
