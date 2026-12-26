import { COMMENT_PAGE_SIZE, commentPage, commentThreads } from '../utils/communityComments.js'
import { serverErrorText } from '../admin/serverErrorText'
import { arDateTime } from '../utils/dateFormat.js'
import { arabicCount, COMMENT_COUNT, DAY_COUNT, HOUR_COUNT, MINUTE_COUNT } from '../utils/arabicCount.js'
import { postEditAllowed } from '../utils/postEditWindow'
import { SAVED_PAGE_SIZE, readSavedPostPage, mergeSavedPosts } from '../utils/communitySaved.js'
import { withRequestDeadline } from '../utils/requestDeadline'
import { usernameMentions } from '../utils/usernames'
import { createPortal } from 'react-dom'
import { visibleProfileAsset } from '../utils/profileAssets'
import { filterPostsByRoom } from '../utils/communityRooms.js'
import { readCachedProfiles, writeCachedProfiles } from '../utils/communityProfileCache.js'
import { communityFeedErrorText } from '../utils/communityFeedError.js'
import { isCommunityAdmin } from '../utils/communityAdmin.js'
import { publicAppearance } from '../utils/cosmetics'
import RewardsCenter from './RewardsCenter'
import { SimilarPostsHint } from './ui/SimilarPostsHint.jsx'
import { normalizeCommunityTags } from '../utils/communityTags'
import { useModal } from '../utils/useModal'
import { apiUrl } from '../utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import ConfirmModal from './ui/ConfirmModal'
import { SavedTabLabel } from './ui/SavedTabLabel.jsx'
import { communityDeletePrompt } from '../utils/communityDelete'
import { communityText } from '../utils/communityI18n.js'
import { collection, doc, documentId, getDoc, getDocs, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { RefreshCw, Search, Award, BadgeCheck, Bookmark, CornerDownLeft, Edit3, Flag, Lock, MessageSquare, Pin, Plus, Send, ShieldCheck, ThumbsDown, ThumbsUp, Trash2, Trophy, WifiOff, X, ChevronDown } from 'lucide-react'
import { auth, db } from '../firebase'
import { OWNER_EMAIL, OWNER_EMAILS } from '../config'
import { signInWithGoogle, googleErrorText } from '../utils/googleAuth'
import { useSubscription } from '../utils/pro'
import RankInsignia from './RankInsignia'
import { BADGE_DEFS, COMMUNITY_ROOMS, computeEarnedBadges, formatPoints, getTierForPoints, pickDefaultAvatar, POST_TAGS } from '../utils/communityProfile'
import { playLikeSound, playPostSound, playReplySound } from '../utils/soundFx'
import { haptic } from '../utils/haptics'
import AvatarSvg from './AvatarSvg'

// A public post or comment may not carry a national ID (14 digits starting with 2 or 3) or a personal phone
// number. The same rule guards both, so a comment cannot slip past what a post is refused for.
const PRIVATE_DIGITS = /\b[23]\d{13}\b|\b01[0125]\d{8}\b/
const PRIVATE_DIGITS_MSG = 'لحماية خصوصيتك، يمنع نشر الرقم القومي (14 رقماً) أو أرقام الهواتف الشخصية في المجتمع العام.'

// Blocked UIDs come from localStorage, so a hand-edited or stale value must never reach .includes/.length
// with the wrong shape. Keep only bounded, non-empty strings, trimmed and de-duplicated.
function sanitizeBlockedUids(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value
    .filter(uid => typeof uid === 'string')
    .map(uid => uid.trim())
    .filter(uid => uid.length > 0 && uid.length <= 128))]
    .slice(0, 1000)
}

const REPORT_REASONS = [
  ['spam', 'إعلان أو سبام'],
  ['abuse', 'ألفاظ غير لائقة أو إساءة'],
  ['misleading', 'معلومة مضللة أو غير صحيحة'],
  ['personal_info', 'نشر أرقام هواتف أو بيانات شخصية']
]


function renderMentionText(text = '', onMentionClick = null) {
  return usernameMentions(text).parts.map((part, i) =>
    part.handle
      ? <button type="button" key={i} onClick={e => { e.stopPropagation(); onMentionClick?.(part.handle) }} className="mx-0.5 inline-block max-w-full break-all rounded bg-brand/15 px-1 font-bold text-brand-ink hover:underline dark:text-mint" dir="ltr">{part.text}</button>
      : <span key={i}>{part.text}</span>
  )
}

function CommunityTime({ row, lang }) {
  const format={format:d=>arDateTime(d)}
  const render=(value, edited=false)=>{
    const date=value?.toDate?.()||new Date(value||'')
    if(!Number.isFinite(date.getTime()))return false
    const mins=Math.max(0,Math.round((Date.now()-date.getTime())/60000))
    // The count carries its noun: «من 10 دقايق» but «من 15 دقيقة». Same table as every other count in the
    // app, so the card cannot grow a second Arabic grammar rule. Ahmed, 9 Dec.
    const ar=(n,forms)=>arabicCount(n,forms,{dropDigitForOneTwo:true})
    const rel=mins<1?communityText(lang,'دلوقتي'):mins<60?communityText(lang,'من {count}',{count:lang==='en'?`${mins}m`:ar(mins,MINUTE_COUNT)}):mins<1440?communityText(lang,'من {count}',{count:lang==='en'?`${Math.floor(mins/60)}h`:ar(Math.floor(mins/60),HOUR_COUNT)}):mins<10080?communityText(lang,'من {count}',{count:lang==='en'?`${Math.floor(mins/1440)}d`:ar(Math.floor(mins/1440),DAY_COUNT)}):format.format(date)
    return <time dateTime={date.toISOString()} title={format.format(date)}>{edited&&communityText(lang,'اتعدّل ')}{rel}</time>
  }
  return <span className="flex flex-wrap gap-x-2 text-xs text-slate-500 dark:text-slate-300">{render(row.createdAt)}{render(row.editedAt,true)}</span>
}

// One filter segment: a 44px button that names its filter and shows the value it holds, with the
// options in a panel under the row. The panel spans the row so a long label cannot push it off screen.
function FilterSegment({ id, label, value, openId, setOpenId, children }) {
  const open = openId === id
  return (
    <div className="min-w-0 flex-1">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}
        className={'flex min-h-11 w-full items-center justify-between gap-1 rounded-xl border px-2.5 text-xs font-bold ' + (open || value ? 'border-brand bg-white text-brand dark:border-brass dark:bg-night-2 dark:text-mint' : 'border-softgray bg-white text-slate-600 dark:border-night-line dark:bg-night-2 dark:text-slate-300')}>
        <span className="truncate">{value || label}</span>
        <ChevronDown size={13} className={'shrink-0 transition-transform ' + (open ? 'rotate-180' : '')} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-lg dark:border-night-line dark:bg-night-2">
          {children}
        </div>
      )}
    </div>
  )
}

function FilterOption({ active, onClick, children }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={active} onClick={onClick}
      className={'flex min-h-11 w-full items-center rounded-lg px-2.5 text-start text-xs font-bold ' + (active ? 'rf-grad-btn text-white' : 'text-slate-600 hover:bg-paper dark:text-slate-300 dark:hover:bg-night')}>
      {children}
    </button>
  )
}

export default function Community({ initialRoom = 'services', remoteCfg = {}, lang = 'ar', studioAssets=[] }) {
  const en = lang === 'en'
  const { isPro } = useSubscription()
  const [user, setUser] = useState(auth.currentUser)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const badgeSize = remoteCfg?.badgeSize || 'tiny'
  const badgeCls = badgeSize === 'normal' ? 'px-2 py-0.5 text-xs' : badgeSize === 'small' ? 'px-1.5 py-0.5 text-xs' : 'px-1.5 py-0.5 text-xs leading-tight'
  const [profile, setProfile] = useState(null)
  const [room, setRoom] = useState(initialRoom || 'services')
  const [tagFilter, setTagFilter] = useState('all')
  // The logged-out gate is mostly empty; it opens on the real questions we already ship instead of
  // asking a visitor to tap a closed row to find them (Ahmed, 9 Dec).
  const [samplesOpen, setSamplesOpen] = useState(true)
  // Which filter segment has its options open: 'room' | 'type' | 'status' | null.
  const [openFilter, setOpenFilter] = useState(null)
  const [roomFilter, setRoomFilter] = useState('all')
  const [viewMode, setViewMode] = useState('feed')
  const [posts, setPosts] = useState([])
  const [feedError,setFeedError]=useState('')
  const [bookmarkedIds, setBookmarkedIds] = useState([])
  const [savedPosts, setSavedPosts] = useState([])
  const [savedCount, setSavedCount] = useState(0)
  const [savedMore, setSavedMore] = useState(false)
  const [savedLoading, setSavedLoading] = useState(false)
  const [savedError, setSavedError] = useState('')
  const feedRead = useRef({ busy: false, retryReset: true })
  const commentWrite = useRef(null)
  const postWrite = useRef(null)
  const reportWrite = useRef(null)
  const interactionWrites = useRef(new Set())
  const bookmarkWrites = useRef(new Set())
  const hasBookmarks = useRef(null)
  const savedState = useRef({ uid: user?.uid, epoch: 0, cursor: null, busy: false })
  const resetSaved = uid => {
    savedState.current = { uid, epoch: savedState.current.epoch + 1, cursor: null, busy: false }
    setProfile(null); setIsAdminUser(false); setLiveProfiles({}); setMyVotes({}); setMsg('');
    commentWrite.current = null; postWrite.current = null; reportWrite.current = null; setReportSending(false); setReportError(''); setBusy(false);
    setShowNew(false); setNewTitle(''); setNewBody(''); setHelperLoc(''); setHelperType(''); setHelperWait(''); setHelperFee('');
    feedRead.current = { busy: false, retryReset: true }; setPosts([]); setLastDoc(null); setHasMore(false); setFeedError(''); setLoading(false);
    commentPages.current = {}; setCommentsByPost({}); setCommentReads({}); setOpenPostId(null); setCommentDraft({}); setReplyTarget(null);
    setSavedPosts([]); setSavedCount(0); setSavedMore(false); setSavedError(''); setSavedLoading(false); setBookmarkedIds([]); hasBookmarks.current = null
  }
  const loadSaved = async (reset = false) => {
    const state = savedState.current
    if (!state.uid || state.busy || bookmarkWrites.current.size) return
    state.busy = true; setSavedLoading(true); setSavedError('')
    try {
      const page = await readSavedPostPage(async () => (await getDocs(query(collection(db, 'communityBookmarks'), where('uid', '==', state.uid), orderBy(documentId()), ...(!reset && state.cursor ? [startAfter(state.cursor)] : []), limit(SAVED_PAGE_SIZE + 1)))).docs,
        async ids => {
          const rows = await Promise.all(ids.map(async id => {
            try {
              const result = await getDoc(doc(db, 'communityPosts', id))
              return result.exists() ? { ...result.data(), id: result.id } : null
            } catch (error) {
              // A saved target may have been removed or moderated. Never widen its read grant.
              if (String(error?.code || '').replace('firestore/', '') === 'permission-denied') return null
              throw error
            }
          }))
          return rows.filter(Boolean)
        })
      if (savedState.current !== state) return
      state.cursor = page.cursor
      setSavedPosts(prev => reset ? page.posts : mergeSavedPosts(prev, page.posts))
      setSavedCount(n => (reset ? 0 : n) + page.checked)
      setSavedMore(page.hasMore)
      if (page.entries.length) hasBookmarks.current = true
      setBookmarkedIds(prev => [...new Set([...prev, ...page.entries.map(e => e.postId)])])
      hydrateProfiles(page.posts)
    } catch (error) {
      try { console.warn('Saved page read failed', error?.code) } catch {}
      if (savedState.current === state) setSavedError(communityText(lang,'تعذر التحقق من المحفوظات. المشاركات اللي اتحملت لسه موجودة. حاول تاني.'))
    } finally {
      state.busy = false
      if (savedState.current === state) setSavedLoading(false)
    }
  }
  useEffect(() => () => { savedState.current = { epoch: savedState.current.epoch + 1 } }, [])
  const changePosts = update => { setPosts(update); setSavedPosts(update) }
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [msg, setMsg] = useState('')

  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [commSearch, setCommSearch] = useState('')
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
  const [focusCommentId, setFocusCommentId] = useState(() => { try { const v = sessionStorage.getItem('rfq_focus_comment') || ''; if (v) sessionStorage.removeItem('rfq_focus_comment'); return v } catch { return '' } })
  const [liveProfiles, setLiveProfiles] = useState({})
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentReads, setCommentReads] = useState({})
  const commentPages = useRef({})
  const loadComments = async (postId, reset = false) => {
    const scope = savedState.current
    const state = commentPages.current[postId] ||= { busy: false, cursor: null }
    if (!scope.uid || state.busy) return
    state.busy = true
    setCommentReads(previous => ({ ...previous, [postId]: { ...previous[postId], loading: true, error: '' } }))
    try {
      const result = await getDocs(query(collection(db, 'communityPosts', postId, 'comments'), where('status', '==', 'active'), orderBy(documentId()), ...(!reset && state.cursor ? [startAfter(state.cursor)] : []), limit(COMMENT_PAGE_SIZE + 1)))
      if (savedState.current !== scope || commentPages.current[postId] !== state) return
      const page = commentPage(result.docs)
      state.cursor = page.cursor
      setCommentsByPost(previous => ({ ...previous, [postId]: reset ? page.rows : mergeSavedPosts(previous[postId] || [], page.rows) }))
      setCommentReads(previous => ({ ...previous, [postId]: { loaded: true, more: page.hasMore, loading: false, error: '' } }))
      hydrateProfiles(page.rows)
    } catch {
      if (savedState.current === scope && commentPages.current[postId] === state) setCommentReads(previous => ({ ...previous, [postId]: { ...previous[postId], loading: false, error: communityText(lang,'تعذر التحقق من التعليقات. التعليقات المحمّلة لسه موجودة.') } }))
    } finally { state.busy = false }
  }
  const [commentDraft, setCommentDraft] = useState({})
  const [commentOfficial, setCommentOfficial] = useState(false)
  const [replyTarget, setReplyTarget] = useState(null) // { postId, parentId, username }
  const [myVotes, setMyVotes] = useState({})
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('spam')
  const [reportSending, setReportSending] = useState(false)
  const [reportError, setReportError] = useState('')
  useEffect(() => { setReportError('') }, [reportTarget])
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
  const reportPanelRef = useModal(!!user?.email && !!reportTarget, () => { if (!reportWrite.current) setReportTarget(null) })
  const [blockedUids, setBlockedUids] = useState(() => { try { return sanitizeBlockedUids(JSON.parse(localStorage.getItem('rfq_blocked_uids') || '[]')) } catch { return [] } })
  const blockUser = (uid) => {
    const cleanUid = typeof uid === 'string' ? uid.trim() : ''
    if (!cleanUid || cleanUid.length > 128) return
    const next = sanitizeBlockedUids([...blockedUids, cleanUid])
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
  useEffect(() => onAuthStateChanged(auth, u => { profileRevision.current++; if (savedState.current.uid !== u?.uid) resetSaved(u?.uid); setProfileModal(null); setReportTarget(null); setDeleteTarget(null); setUser(u) }), [])
  useEffect(() => {
    const onOpenPost = ev => {
      const pid = ev?.detail?.postId || ''
      const cid = ev?.detail?.commentId || ''
      if (pid) setFocusPostId(pid)
      if (cid) setFocusCommentId(cid)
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
        if (pSnap.exists()) {
          const pObj = { id: pSnap.id, ...pSnap.data() }
          if (pObj.room && pObj.room !== room) setRoom(pObj.room)
          setPosts(prev => prev.some(x => x.id === pObj.id) ? prev : [pObj, ...prev])
        }
        setOpenPostId(focusPostId)
        await loadComments(focusPostId, true)
        if (!live) return
        if (focusCommentId) {
          try {
            const target = await getDoc(doc(db, 'communityPosts', focusPostId, 'comments', focusCommentId))
            if (live && target.exists() && target.data().status === 'active' && !target.data().deletedByUser) {
              setCommentsByPost(previous => ({ ...previous, [focusPostId]: mergeSavedPosts(previous[focusPostId] || [], [{ ...target.data(), id: target.id }]) }))
            }
          } catch { /* Do not expand access to an unavailable notification target. */ }
        }
        setTimeout(() => {
          if (!live) return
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
        setFocusPostId('')
        setFocusCommentId('')
      }
    }
    jumpToTarget()
    return () => { live = false }
  }, [focusPostId, focusCommentId, user])

  useEffect(() => {
    let active = true
    const scope = savedState.current
    const current = () => active && savedState.current === scope && auth.currentUser?.uid === user?.uid
    if (!user?.email) { setProfile(null); setIsAdminUser(false); return }
    const em = user.email.toLowerCase()
    // Root list first (no read), then the grant row, then the staff record: the same order and the same sources the
    // rules use, so a granted owner is an admin here instead of holding authority the screen never shows.
    if (isCommunityAdmin({ email: em, ownerEmails: OWNER_EMAILS, ownerEmail: OWNER_EMAIL })) setIsAdminUser(true)
    else getDoc(doc(db, 'ownerGrants', em)).then(grant => {
      if (!current()) return
      const grantActive = grant.exists() && grant.data()?.active === true
      return getDoc(doc(db, 'admins', em)).then(staff => {
        if (current()) setIsAdminUser(isCommunityAdmin({ email: em, grantActive, staffExists: staff.exists() }))
      })
    }).catch(() => { if (current()) setIsAdminUser(false) })
    getDoc(doc(db, 'communityProfiles', user.uid)).then(s => {
      if (!current()) return
      setProfile(s.exists() ? s.data() : {
        uid: user.uid, displayName: user.displayName || user.email.split('@')[0], username: '',
        avatarId: pickDefaultAvatar(user.uid).id, points: 0, badges: []
      })
    }).catch(() => {})
    loadSaved(true)
    return () => { active = false }
  }, [user])

  const loadFeed = async (reset = true) => {
    if (!user?.email || feedRead.current.busy) return
    const operation = feedRead.current
    operation.busy = true; operation.retryReset = reset
    const feedScope = savedState.current
    setLoading(true)
    setFeedError('')
    try {
      const q=query(collection(db,'communityPosts'),where('status','==','active'),orderBy('createdAt','desc'),...(!reset&&lastDoc?[startAfter(lastDoc)]:[]),limit(10))
      const snap=await getDocs(q)
      if (savedState.current !== feedScope) return
      const list=snap.docs.map(d=>({...d.data(),id:d.id}))
      setPosts(previous=>reset?list:[...new Map([...previous,...list].map(item=>[item.id,item])).values()])
      hydrateProfiles(list)
      try {
      const savedScope = savedState.current
      const matches = []
      if (hasBookmarks.current === null) hasBookmarks.current = !(await getDocs(query(collection(db, 'communityBookmarks'), where('uid', '==', user.uid), limit(1)))).empty
      for (let at = 0; hasBookmarks.current && at < list.length; at += 10) {
        const ids = list.slice(at, at + 10).map(p => p.id)
        if (ids.length) {
          const bookmarks = await getDocs(query(collection(db, 'communityBookmarks'), where('uid', '==', user.uid), where('postId', 'in', ids)))
          matches.push(...bookmarks.docs.map(d => d.data().postId))
        }
      }
      if (savedState.current === savedScope) setBookmarkedIds(prev => [...new Set([...prev, ...matches])])
      } catch {}
      if (savedState.current !== feedScope || feedRead.current !== operation) return
      setLastDoc(snap.docs.at(-1)||null)
      setHasMore(snap.docs.length===10)
    }catch(error){
      if (savedState.current !== feedScope) return
      const code=String(error?.code||'').replace('firestore/','')
      try{console.warn('community feed failed',code)}catch{}
      setFeedError(communityFeedErrorText(code,en))
    }finally{operation.busy = false; if (savedState.current === feedScope) setLoading(false)}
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
      // The رفيق account is the app itself, not a member, and it has no profile doc behind it. This card is written by
      // hand on purpose and its badges do not come from the award rule, so do not "fix" it into one: the founder mark
      // has nothing to earn it from and the card would lose it.
      setProfileModal({
        loading: false,
        uid: 'rafeeq_official',
        displayName: communityText(lang,'رفيق'),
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

  const callApi = async (payload, signal) => {
    if (!auth.currentUser || !auth.currentUser.email) {
      setMsg(communityText(lang,'سجّل الدخول بجوجل أولاً للمشاركة والتفاعل.'))
      return null
    }
    const callerUid = auth.currentUser.uid
    const token = await auth.currentUser.getIdToken()
    if (auth.currentUser?.uid !== callerUid) throw Error('Session changed')
    const r = await fetch(apiUrl('/api/community'), {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    })
    const j = await r.json().catch(() => ({}))
    if (auth.currentUser?.uid !== callerUid) throw Error('Session changed')
    if (!r.ok || !j.ok) {
      setMsg(j.error || communityText(lang,'تعذر تنفيذ العملية.'))
      return null
    }
    return j
  }

  // Staff moderation shortcuts on a post (pin / lock / hold). The server checks staff permission.
  const moderatePost = async (postId, action, extra = {}) => {
    const res = await callApi({ action, targetType: 'post', postId, ...extra })
    if (res) setMsg(communityText(lang,'تم تنفيذ إجراء الإشراف.'))
  }

  const toggleBookmark = async postId => {
    const scope = savedState.current
    if (scope.busy || bookmarkWrites.current.has(postId)) return
    bookmarkWrites.current.add(postId); hasBookmarks.current = true
    try {
      const res = await withRequestDeadline(signal => callApi({ action: 'bookmark', postId, bookmarked: !bookmarkedIds.includes(postId) }, signal))
      if (!res || savedState.current !== scope) return
      if (!res.bookmarked) setSavedPosts(prev => prev.filter(p => p.id !== postId))
      else setSavedPosts(prev => mergeSavedPosts(prev, posts.filter(p => p.id === postId)))
      haptic(6)
      setBookmarkedIds(prev => res.bookmarked ? [...new Set([...prev, postId])] : prev.filter(id => id !== postId))
    } catch {
      if (savedState.current === scope) setMsg(communityText(lang,'حالة الحفظ ما اتأكدتش. المعروض زي ما هو. حدّث قبل ما تحاول تاني.'))
    } finally { bookmarkWrites.current.delete(postId) }
  }

  const postDraft = { room, newTag, newTitle, newBody, helperLoc, helperType, helperWait, helperFee, asOfficial }
  const postDraftRef = useRef(postDraft)
  postDraftRef.current = postDraft
  const submitPost = async e => {
    e.preventDefault()
    if (busy || postWrite.current) return
    const bLen = newBody.trim().length
    if (bLen < 4) {
      setMsg(communityText(lang,'اكتب تفاصيل واضحة للمشاركة (4 أحرف على الأقل — الحالي {n}).',{n:bLen}))
      return
    }
    if (PRIVATE_DIGITS.test(newBody + ' ' + newTitle)) {
      setMsg(communityText(lang,PRIVATE_DIGITS_MSG))
      return
    }
    const operation = { scope: savedState.current, draft: postDraft }
    postWrite.current = operation
    setBusy(true); setMsg('')
    const clearSentDraft = () => {
      if (JSON.stringify(postDraftRef.current) !== JSON.stringify(operation.draft)) return
      setNewTitle(''); setNewBody(''); setHelperLoc(''); setHelperType(''); setHelperWait(''); setHelperFee(''); setShowNew(false)
    }
    try {
      const res = await withRequestDeadline(signal => callApi({ action: 'create_post', room, tag: newTag, title: newTitle.trim(), body: newBody.trim(), asOfficialRafeeq: isAdminUser && asOfficial }, signal))
      if (savedState.current !== operation.scope || postWrite.current !== operation) return
      if (res?.reviewRequired) { setMsg(res.code ? serverErrorText(lang, res.code) : res.message); clearSentDraft() }
      if (res?.post) {
        haptic(12); playPostSound()
        setPosts(p => mergeSavedPosts([res.post], p))
        clearSentDraft()
        setProfile(pr => pr ? { ...pr, points: res.points, badges: res.badges } : pr)
      }
    } catch {
      if (savedState.current === operation.scope && postWrite.current === operation) setMsg(communityText(lang,'إرسال المشاركة ما اتأكدش. مسودتك محفوظة. راجع المشاركات قبل ما تبعتها تاني عشان ما تتكررش.'))
    } finally {
      if (postWrite.current === operation) { postWrite.current = null; setBusy(false) }
    }
  }

  const saveOwnEdit = async () => {
    if (!editingPost || busy) return
    const draft=editingPost
    setBusy(true)
    try {
      const res = await callApi({ action: 'edit_own_post', postId: draft.id, title: draft.title, body: draft.body, tag: draft.tag, expectedBody:draft.expectedBody, expectedTitle:draft.expectedTitle })
      if (res?.reviewRequired) {setMsg(res.code ? serverErrorText(lang, res.code) : res.message);setEditingPost(null);return}
      if (res?.ok) {
        changePosts(p => p.map(x => x.id === draft.id ? { ...x, title: res.title, body: res.body, tag:res.tag, editedAt: res.editedAt } : x))
        setEditingPost(null)
        if(res.supersededReview)setMsg(communityText(lang,'اتحفظ التعديل، واتقفل طلب المراجعة الأقدم من غير نشره.'))
      }
    } catch {setMsg(communityText(lang,'التعديل ما اتأكدش حفظه. نصك لسه موجود، راجع الاتصال وجرّب تاني.'))}
    finally {setBusy(false)}
  }

  const hydrateProfiles = async (items = []) => {
    const scope = savedState.current
    const wanted = [...new Set(items.filter(x => x?.uid && !x.isOfficialRafeeq).map(x => x.uid))].slice(0, 20)
    if (!wanted.length) return
    // Authors already read in the last few hours come from the device copy; only the rest cost a read.
    const cached = readCachedProfiles(wanted)
    const fromCache = Object.entries(cached).filter(([uid]) => !liveProfiles[uid])
    if (fromCache.length && savedState.current === scope) setLiveProfiles(prev => ({ ...prev, ...Object.fromEntries(fromCache) }))
    const uids = wanted.filter(uid => !liveProfiles[uid] && !cached[uid])
    if (!uids.length) return
    const entries = []
    for (let at = 0; at < uids.length; at += 10) {
      try {
        const snapshot = await getDocs(query(collection(db, 'communityProfiles'), where(documentId(), 'in', uids.slice(at, at + 10))))
        for (const row of snapshot.docs) entries.push([row.id, row.data()])
      } catch {}
    }
    const valid = entries.filter(Boolean)
    if (valid.length) writeCachedProfiles(Object.fromEntries(valid))
    if (valid.length && savedState.current === scope) setLiveProfiles(prev => ({ ...prev, ...Object.fromEntries(valid) }))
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
      // A row posted as the official رفيق persona carries no points, so nothing downstream can print one next to the
      // app's own name.
      authorPoints: item.isOfficialRafeeq ? undefined : (lp.points ?? item.authorPoints)
    }
  }

  const toggleComments = postId => {
    if (openPostId === postId) { setOpenPostId(null); return }
    setOpenPostId(postId)
    if (!commentReads[postId]?.loaded) loadComments(postId)
  }

  const submitComment = async (postId, parentId = '', replyToUsername = '') => {
    const key = parentId ? `reply_${parentId}` : postId
    const original = commentDraft[key] || '', body = original.trim()
    if (body.length < 2) { setMsg(communityText(lang,'اكتب تعليقاً لا يقل عن حرفين.')); return }
    if (PRIVATE_DIGITS.test(body)) { setMsg(communityText(lang,PRIVATE_DIGITS_MSG)); return }
    if (busy || commentWrite.current) return
    const operation = { scope: savedState.current }
    commentWrite.current = operation
    setBusy(true); setMsg('')
    const clearSentDraft = () => setCommentDraft(d => d[key] === original ? { ...d, [key]: '' } : d)
    try {
      const res = await withRequestDeadline(signal => callApi({ action: 'create_comment', postId, body, parentCommentId: parentId, replyToUsername, asOfficialRafeeq: isAdminUser && commentOfficial }, signal))
      if (savedState.current !== operation.scope || commentWrite.current !== operation) return
      if (res?.reviewRequired) { setMsg(res.code ? serverErrorText(lang, res.code) : res.message); clearSentDraft(); if (parentId) setReplyTarget(null) }
      if (res?.comment) {
        haptic(10); playReplySound()
        setCommentsByPost(p => ({ ...p, [postId]: mergeSavedPosts(p[postId] || [], [res.comment]) }))
        changePosts(p => p.map(x => x.id === postId ? { ...x, commentsCount: (x.commentsCount || 0) + 1 } : x))
        clearSentDraft()
        if (parentId) setReplyTarget(null)
        setProfile(pr => pr ? { ...pr, points: res.points, badges: res.badges } : pr)
      }
    } catch {
      if (savedState.current === operation.scope && commentWrite.current === operation) setMsg(communityText(lang,'إرسال التعليق ما اتأكدش. نصك محفوظ. راجع التعليقات قبل ما تبعته تاني عشان ما يتكررش.'))
    } finally {
      if (commentWrite.current === operation) { commentWrite.current = null; setBusy(false) }
    }
  }

  const handleVote = async (targetType, postId, commentId, vote) => {
    const key = `${targetType}_${commentId || postId}`
    if (interactionWrites.current.has(key)) return
    const scope = savedState.current
    interactionWrites.current.add(key)
    try {
    const res = await withRequestDeadline(signal => callApi({ action: 'vote', targetType, postId, commentId, vote }, signal))
    if (!res || savedState.current !== scope) return
    haptic(6); playLikeSound()
    setMyVotes(v => ({ ...v, [key]: res.myVote }))
    if (targetType === 'post') {
      changePosts(p => p.map(x => x.id === postId ? { ...x, likesCount: res.likesCount, dislikesCount: res.dislikesCount } : x))
    } else {
      setCommentsByPost(p => ({
        ...p,
        [postId]: (p[postId] || []).map(c => c.id === commentId ? { ...c, likesCount: res.likesCount, dislikesCount: res.dislikesCount } : c)
      }))
    }
    } catch { if (savedState.current === scope) setMsg(communityText(lang,'حالة التصويت ما اتأكدتش. حدّث قبل ما تحاول تاني.')) }
    finally { interactionWrites.current.delete(key) }
  }

  const markBest = async (postId, commentId, unselect = false) => {
    const key = `best_${postId}`, scope = savedState.current
    if (interactionWrites.current.has(key)) return
    interactionWrites.current.add(key)
    try {
    const res = await withRequestDeadline(signal => callApi({ action: 'best_answer', postId, commentId, ...(unselect ? { unselect: true } : {}) }, signal))
    if (!res || savedState.current !== scope) return
    haptic(12); playPostSound()
    changePosts(p => p.map(x => x.id === postId ? { ...x, acceptedCommentId: res.acceptedCommentId } : x))
    setCommentsByPost(p => ({
      ...p,
      [postId]: (p[postId] || []).map(c => ({ ...c, isAccepted: c.id === res.acceptedCommentId }))
    }))
    } catch { if (savedState.current === scope) setMsg(communityText(lang,'حالة أفضل إجابة ما اتأكدتش. حدّث قبل ما تحاول تاني.')) }
    finally { interactionWrites.current.delete(key) }
  }

  const requestDelete = (targetType, postId, commentId, preview) => {
    if (!auth.currentUser?.email) { setMsg(communityText(lang,'سجّل الدخول بجوجل أولاً.')); return }
    if (deleteFlight.current) return
    setDeleteError('')
    setDeleteTarget({ targetType, postId, commentId, preview, actorUid: auth.currentUser.uid })
  }
  const cancelDelete = () => { if (!deleteFlight.current) { setDeleteTarget(null); setDeleteError('') } }
  const confirmDelete = async () => {
    if (!deleteTarget || deleteFlight.current) return
    if (!auth.currentUser?.email || auth.currentUser.uid !== deleteTarget.actorUid) { setDeleteError(communityText(lang,'الحساب اتغيّر. اقفل التأكيد واختار المشاركة من جديد.')); return }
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
      // The row leaves the list only when the server says the write landed. A 200 that does not carry that
      // confirmation is not a delete: the API used to answer ok:true without ever reading its own commit.
      if (r.status !== 404 && (!r.ok || !j.ok || j.deleted !== true)) { setDeleteError(j.error || communityText(lang,'تعذر الحذف. جرّب تاني.')); return }
      if (targetType === 'post') changePosts(p => p.filter(x => x.id !== postId))
      else setCommentsByPost(p => ({ ...p, [postId]: (p[postId] || []).filter(c => c.id !== commentId) }))
      setDeleteTarget(null)
      setMsg(communityText(lang, r.status === 404 ? 'المشاركة مش موجودة بالفعل، واتشالت من القائمة.' : targetType === 'post' ? 'تم حذف المنشور من العرض.' : 'تم حذف التعليق من العرض.'))
    } catch { setDeleteError(communityText(lang,'تعذر تأكيد الحذف. حدّث القائمة قبل إعادة المحاولة.')) }
    finally { deleteFlight.current = false; setDeleting(false) }
  }

  const sendReport = async () => {
    if (!reportTarget || reportWrite.current) return
    const operation = { scope: savedState.current, target: reportTarget, reason: reportReason }
    reportWrite.current = operation; setReportSending(true); setReportError('')
    try {
      const res = await withRequestDeadline(signal => callApi({ action: 'report', ...operation.target, reason: operation.reason }, signal))
      if (savedState.current !== operation.scope || reportWrite.current !== operation) return
      if (!res?.ok) { setReportError(communityText(lang,'البلاغ ما اتقبلش. المشاركة والسبب اللي اخترتهم محفوظين.')); return }
      setReportTarget(current => current === operation.target ? null : current)
      setMsg(communityText(lang, res.autoHidden ? 'تم إرسال البلاغ وتعليق المحتوى للمراجعة.' : 'تم إرسال البلاغ للإدارة بنجاح.'))
    } catch {
      if (savedState.current === operation.scope && reportWrite.current === operation) setReportError(communityText(lang,'وصول البلاغ ما اتأكدش. المشاركة والسبب محفوظين. متبعتوش تاني فورًا، ممكن يكون وصل بالفعل.'))
    } finally {
      if (reportWrite.current === operation) { reportWrite.current = null; setReportSending(false) }
    }
  }

  const getRoomLabel = r => (lang === 'ar' && remoteCfg?.labels?.['room_' + r.id]?.trim()) || communityText(lang, r.label)
  const similarExistingPosts = (newTitle.trim().length >= 4
    ? posts.filter(p => {
        const words = newTitle.trim().split(/\s+/).filter(w => w.length > 3)
        return words.some(w => `${p.title || ''} ${p.body || ''}`.includes(w))
      }).slice(0, 2)
    : [])

  const visiblePosts = filterPostsByRoom(tagFilter === 'all'
    ? posts
    : tagFilter === 'saved'
      ? savedPosts.filter(p => bookmarkedIds.includes(p.id))
      : tagFilter === 'solved'
        ? posts.filter(p => !!p.acceptedCommentId)
        : posts.filter(p => (p.tag || 'question') === tagFilter), roomFilter)
    .filter(p => !blockedUids.includes(p.uid) && !p.deletedByUser && p.status !== 'deleted_by_user')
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
      <div className="rf-pane-in space-y-3">
        <details open={samplesOpen} data-testid="community-sample-questions-details" className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
          <summary onClick={e => { e.preventDefault(); setSamplesOpen(v => !v) }} className="flex min-h-11 cursor-pointer select-none items-center gap-1.5 text-sm font-extrabold text-nile dark:text-white">{communityText(lang,'أمثلة على أسئلة بيسألها الناس هنا')}<ChevronDown size={16} className={'shrink-0 text-slate-400 transition-transform ' + (samplesOpen ? 'rotate-180' : '')} aria-hidden="true" />
          </summary>
          <section aria-label={communityText(lang,'أمثلة على الأسئلة')} data-testid="community-sample-questions" className="mt-2 space-y-2">
          {/* Ahmed, 9 Dec: as filled pills these three read as buttons a visitor could tap, and nothing
              happened when they did. They are quoted examples, so they are set as quoted text: a start rule,
              no fill, no radius, nothing that looks tappable. */}
          <ul className="space-y-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
            <li className="border-s-2 border-softgray ps-2.5 dark:border-night-line">{communityText(lang,'أسهل طريقة أطلع بدل فاقد للبطاقة من الجيزة؟')}</li>
            <li className="border-s-2 border-softgray ps-2.5 dark:border-night-line">{communityText(lang,'أنهي خط مواصلات أسرع من المعادي للتحرير الصبح؟')}</li>
            <li className="border-s-2 border-softgray ps-2.5 dark:border-night-line">{communityText(lang,'حد جرّب يجدد رخصة العربية من غير ما يروح المرور؟')}</li>
          </ul>
            <p className="text-xs text-slate-500 dark:text-slate-400">{communityText(lang,'أمثلة فقط.')}</p>
          </section>
        </details>
        <div className="rounded-3xl bg-white p-4 text-center shadow-sm dark:bg-night-2 space-y-2.5">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-mint-wash text-brand dark:bg-night">
            <Lock size={22} />
          </div>
          <h2 className="text-sm font-extrabold text-nile dark:text-white">{communityText(lang,'شارك وساعد (الخطوط والخبرات)')}</h2>
          <p className="mx-auto max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">{communityText(lang,'سجّل دخولك بجوجل عشان تسأل وتشارك.')}</p>
          <button onClick={() => signInWithGoogle().catch(e => setMsg(googleErrorText(e)))} className="rf-grad-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-xs font-bold shadow-sm">{communityText(lang,'تسجيل الدخول بجوجل للمتابعة')}</button>
          {msg && <p className="text-xs font-bold text-red-600">{msg}</p>}
        </div>
        {/* 9 Dec, the eye pass: the three-step «إزاي بيمشي» card is gone. The tour sheet a first-time visitor
            already gets on open says the same three things, so the gate screen was explaining itself twice. */}
      </div>
    )
  }

  return (
    <div className="rf-pane-in space-y-3">
            {isAdminUser && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-300/60 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
          <span><ShieldCheck size={14} className="ml-1 inline-block align-[-2px]" aria-hidden="true"/> {communityText(lang,'أنت مشرف في «اسأل مجرب». تقدر تثبّت وتقفل وتحذف، وتنشر بالحساب الرسمي بتاع رفيق.')}</span>
        </div>
      )}
      {offline && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <WifiOff size={15} />{communityText(lang,'أنت بدون إنترنت حالياً — قد لا تظهر المشاركات الجديدة.')}</div>
      )}

      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-nile dark:text-white">{communityText(lang,'اسأل مجرب — مجتمع رفيق')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{communityText(lang,'اسأل، ساعد الناس بتجربتك، واكسب نقاط ورتب')}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setViewMode(v => v === 'feed' ? 'leaderboard' : 'feed')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ' + (viewMode === 'leaderboard' ? 'bg-brass text-nile' : 'bg-paper text-nile dark:bg-night dark:text-white')}>
              <Trophy size={14} />{viewMode === 'leaderboard' ? (communityText(lang,'الرجوع للمشاركات')) : (communityText(lang,'الأكثر مساعدة'))}
            </button>
          </div>
        </div>

        {viewMode === 'feed' && (
          <div className="relative flex items-stretch gap-1.5">
            {/* Four rows of chips above the feed read as a ladder. One row, three segments, each one
                opening the options for that filter and showing the value it holds (Ahmed, 9 Dec). */}
            {openFilter && <div className="fixed inset-0 z-20" onClick={() => setOpenFilter(null)} aria-hidden="true" />}
            <FilterSegment id="room" label={communityText(lang,'القسم')} value={roomFilter === 'all' ? '' : getRoomLabel(COMMUNITY_ROOMS.find(r => r.id === roomFilter) || { id: roomFilter, label: roomFilter })} openId={openFilter} setOpenId={setOpenFilter}>
              <FilterOption active={roomFilter === 'all'} onClick={() => { setRoomFilter('all'); setOpenFilter(null) }}>{communityText(lang,'كل الأقسام')}</FilterOption>
              {COMMUNITY_ROOMS.map(r => (
                <FilterOption key={r.id} active={roomFilter === r.id} onClick={() => { setRoomFilter(r.id); setOpenFilter(null) }}>{getRoomLabel(r)}</FilterOption>
              ))}
            </FilterSegment>
            <FilterSegment id="type" label={communityText(lang,'النوع')} value={communityText(lang,(activeTags.find(tg => tg.id === tagFilter) || {}).label || '')} openId={openFilter} setOpenId={setOpenFilter}>
              <FilterOption active={tagFilter === 'all'} onClick={() => { setTagFilter('all'); setOpenFilter(null) }}>{communityText(lang,'كل الأنواع')}</FilterOption>
              {activeTags.map(tg => (
                <FilterOption key={tg.id} active={tagFilter === tg.id} onClick={() => { setTagFilter(tg.id); setOpenFilter(null) }}>{communityText(lang,tg.label)}</FilterOption>
              ))}
            </FilterSegment>
            <FilterSegment id="status" label={communityText(lang,'الحالة')} value={tagFilter === 'solved' ? (communityText(lang,'تم الحل')) : tagFilter === 'saved' ? (communityText(lang,'المحفوظات')) : ''} openId={openFilter} setOpenId={setOpenFilter}>
              <FilterOption active={tagFilter !== 'solved' && tagFilter !== 'saved'} onClick={() => { setTagFilter('all'); setOpenFilter(null) }}>{communityText(lang,'الكل')}</FilterOption>
              <FilterOption active={tagFilter === 'solved'} onClick={() => { setTagFilter('solved'); setOpenFilter(null) }}>{communityText(lang,'تم الحل')}{(() => { const n = posts.filter(p => !!p.acceptedCommentId).length; return n > 0 ? ` (${n})` : '' })()}</FilterOption>
              <FilterOption active={tagFilter === 'saved'} onClick={() => { setTagFilter('saved'); setOpenFilter(null) }}><SavedTabLabel en={en} count={savedCount}/></FilterOption>
            </FilterSegment>
          </div>
        )}
        {viewMode === 'feed' && (
          <div className="pt-1">
            <div className="rf-field flex items-center gap-2 rounded-xl border border-softgray bg-paper px-3 dark:border-night-line dark:bg-night">
              <Search size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                aria-label={communityText(lang,'ابحث في اسأل مجرب')}
                value={commSearch}
                onChange={e => setCommSearch(e.target.value)}
                placeholder={communityText(lang,'ابحث في اسأل مجرب...')}
                className="min-h-11 w-full min-w-0 bg-transparent text-xs font-semibold outline-none"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 rounded-3xl bg-white p-3 shadow-sm dark:bg-night-2">
        {/* A feed is a wall of pictures, not a slideshow. Ahmed, 9 Dec, pointing at this avatar and the one
            on the post below it: «الصورة شايف الصورة دي ما بتتحركش، شايف دي بتتحرك كاني انزل البوست». Every
            post, comment and reply avatar is already frozen; this one, at the top of the same screen, was
            the only one still breathing and glancing on its own. */}
        <button type="button" aria-label={communityText(lang,'ملفي')} onClick={() => openUserModal(user.uid, profile?.displayName, profile?.avatarId, isPro)} className="shrink-0">
          <AvatarSvg still avatarId={profile?.avatarId || pickDefaultAvatar(user.uid).id} isPro={isPro} />
        </button>
        <button type="button" onClick={() => setShowNew(v => !v)} className="min-h-11 flex-1 rounded-full bg-paper px-4 py-2 text-start text-sm font-semibold text-slate-600 dark:bg-night dark:text-slate-300">
          {showNew ? (communityText(lang,'إلغاء')) : (communityText(lang,'اسأل أو شارك تجربتك...'))}
        </button>
      </div>

      {msg && <div role="status" aria-live="polite" className="sticky top-20 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"><span>{msg}</span><button type="button" onClick={() => setMsg('')} className="shrink-0 rounded-lg p-1 hover:bg-amber-200/50" aria-label={communityText(lang,'إغلاق')}><X size={14} /></button></div>}

      {showNew && (
        <form onSubmit={submitPost} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5">
          <label className="grid gap-1 text-xs font-bold">{communityText(lang,'موضوع المشاركة')}<select value={room} onChange={e=>setRoom(e.target.value)} className="rounded-xl border border-line bg-paper p-2 dark:bg-night">{COMMUNITY_ROOMS.map(row=><option key={row.id} value={row.id}>{getRoomLabel(row)}</option>)}</select></label>
          <p className="text-xs text-slate-600 dark:text-slate-300">{communityText(lang,'حافظ على خصوصية بياناتك وأي معلومات بتعرّف بالأشخاص.')}</p>
          <div className="flex flex-wrap gap-1.5">
            {activeTags.map(tg => (
              <button type="button" key={tg.id} onClick={() => setNewTag(tg.id)} className={'rounded-full px-3 py-1 text-xs font-bold ' + (newTag === tg.id ? 'rf-grad-btn' : 'bg-paper dark:bg-night')}>{communityText(lang,tg.label)}</button>
            ))}
          </div>
          <SimilarPostsHint en={en} posts={similarExistingPosts} onOpen={id => setOpenPostId(id)}/>
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder={communityText(lang,'العنوان (اختياري)')} className="w-full rounded-xl border border-softgray bg-paper px-3 py-2 text-xs font-bold dark:border-night-line dark:bg-night" />
          <textarea rows={3} value={newBody} onChange={e => setNewBody(e.target.value)} placeholder={communityText(lang,'اكتب البوست هنا...')} className="w-full resize-none rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night" />
          {!isPro && <p className="text-xs text-slate-500 dark:text-slate-400">{communityText(lang,'تقدر تعدّل البوست أول 15 دقيقة بعد النشر.')}</p>}
          {isAdminUser && (
            <label className="flex min-h-11 items-center gap-2 text-xs font-bold text-nile dark:text-mint">
              <input type="checkbox" checked={asOfficial} onChange={e => setAsOfficial(e.target.checked)} />{communityText(lang,'النشر كحساب «رفيق» الرسمي الموثّق')}</label>
          )}
          <button type="submit" disabled={busy || !postReady} className="rf-grad-btn w-full rounded-2xl py-2.5 text-xs font-bold disabled:opacity-45">{busy ? (communityText(lang,'جاري النشر...')) : (communityText(lang,'نشر المشاركة'))}</button>
        </form>
      )}

      {viewMode === 'leaderboard' ? (
        <RewardsCenter lang={lang} surface="community"/>
      ) : (
        <div className="w-full min-w-0 space-y-3 pb-16">
          {feedError&&<div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper p-3 text-sm dark:bg-night">{feedError}<button type="button" disabled={loading} onClick={()=>loadFeed(feedRead.current.retryReset)} className="shrink-0 rounded-lg px-3 py-2 font-bold text-brand dark:text-mint">{communityText(lang,'حاول تاني')}</button></div>}
          {loading && !posts.length && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="rf-skeleton h-28 rounded-3xl" />)}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-paper px-3 py-2 text-xs dark:bg-night">
            {/* 174 characters, 4 lines, 80px above the first post, and the same three rules plus a reporting
                instruction and a support address in one sentence. Rules that sit above the content permanently
                are skipped after the first visit, and the address already lives where payments and support are.
                What is left is the three rules and the one thing a reader can act on: the menu on the post.
                Ahmed, 9 Dec. */}
            <span className="w-full text-xs leading-5 text-slate-600 dark:text-slate-300">{communityText(lang,'قواعد اسأل مجرب: احترم غيرك، متشاركش بيانات حد، والتزم بالموضوع. تقدر تبلّغ أو تحظر من زر ⋯ جنب المنشور.')}</span>
            <div className="flex w-full flex-wrap items-center gap-1.5">
              <div role="group" aria-label={communityText(lang,'ترتيب المشاركات')} className="inline-flex items-center gap-1 rounded-xl border border-softgray bg-white p-0.5 dark:border-night-line dark:bg-night-2">
                <button type="button" aria-pressed={sortBy === 'latest'} onClick={() => setSortBy('latest')} className={"inline-flex min-h-11 items-center rounded-lg px-2.5 font-bold " + (sortBy === 'latest' ? 'bg-brand text-white' : 'text-slate-600 dark:text-slate-300')}>{communityText(lang,'الأحدث')}</button>
                <button type="button" aria-pressed={sortBy === 'helpful'} onClick={() => setSortBy('helpful')} className={"inline-flex min-h-11 items-center rounded-lg px-2.5 font-bold " + (sortBy === 'helpful' ? 'bg-brand text-white' : 'text-slate-600 dark:text-slate-300')}>{communityText(lang,'الأكثر فائدة')}</button>
              </div>
              {tagFilter !== 'saved' && <button type="button" disabled={loading || busy} onClick={() => loadFeed(true)} className="ms-auto inline-flex min-h-11 items-center gap-1 rounded-lg px-2 py-0.5 font-bold text-brand dark:text-mint"><RefreshCw size={12} aria-hidden="true" />{communityText(lang,'تحديث')}</button>}
              {blockedUids.length > 0 && <button type="button" onClick={unblockAll} className="inline-flex min-h-11 items-center rounded-lg bg-rose-50 px-2.5 py-0.5 font-bold text-rose-700">{communityText(lang,'إلغاء حظر الجميع ({n})',{n:blockedUids.length})}</button>}
            </div>
          </div>
          {tagFilter === 'saved' && <div className="space-y-2 rounded-xl bg-paper p-3 text-xs dark:bg-night" role="status">

            {savedLoading && <p>{communityText(lang,'جاري تحميل المحفوظات…')}</p>}
            {savedError && <p>{savedError}</p>}
            {(savedMore || savedError) && <button type="button" disabled={savedLoading} className="font-bold text-brand dark:text-mint" onClick={() => loadSaved(false)}>{savedError ? (communityText(lang,'إعادة محاولة المحفوظات')) : (communityText(lang,'تحميل محفوظات أكتر'))}</button>}
          </div>}
          {!(tagFilter === 'saved' ? savedLoading || savedError || savedMore : loading || feedError) && !visiblePosts.length && <div role="status" className="flex flex-col items-center gap-1 rounded-3xl bg-white p-6 text-center dark:bg-night-2"><span className="mb-1 grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand-ink dark:bg-mint/10 dark:text-mint">{tagFilter==='saved'?<Bookmark size={22} />:<MessageSquare size={22} />}</span><p className="text-sm font-extrabold text-ink dark:text-white">{communityText(lang,tagFilter==='saved'?'مفيش محفوظات لسه':'لسه مفيش مشاركات هنا')}</p><p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{communityText(lang,tagFilter==='saved'?'احفظ أي مشاركة بعلامة الحفظ وهتلاقيها هنا.':'ابدأ بأول سؤال أو نصيحة، أو جرّب قسم تاني.')}</p>{tagFilter!=='all'&&<button type="button" onClick={()=>setTagFilter('all')} className="mt-2 min-h-11 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">{communityText(lang,'اعرض كل المشاركات')}</button>}</div>}
          {visiblePosts.map(rawP => { const p = resolveAuthor(rawP)
            const tagObj = activeTags.find(t => t.id === (p.tag || 'question')) || POST_TAGS.find(t => t.id === (p.tag || 'question')) || activeTags[0] || POST_TAGS[0]
            const myV = myVotes[`post_${p.id}`] || 0
            const isOwner = user?.uid === p.uid
            const isSaved = bookmarkedIds.includes(p.id)
            const allCmts = commentsByPost[p.id] || []
            const { roots: topCmts, replies: repliesMap } = commentThreads(allCmts)
            const commentRead = commentReads[p.id] || {}

            return (
              <div id={'rfq-post-' + p.id} key={p.id} className={'rounded-3xl border bg-white p-4 shadow-sm dark:bg-night-2 space-y-2.5 ' + (p.pinned ? 'border-brass' : 'border-softgray dark:border-night-line')}>
                <div className="space-y-1.5">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                    <button onClick={() => openUserModal(p.uid, p.authorName, p.authorAvatar, p.authorIsPro, p.isOfficialRafeeq)} className="flex min-w-0 flex-1 items-start gap-2.5 text-right">
                      <AvatarSvg still avatarId={p.authorAvatar} frameId={p.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,p.authorAvatar,'avatar',p.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,p.authorFrame,'frame',p.authorIsPro)} isOfficial={p.isOfficialRafeeq} isPro={p.authorIsPro} size="sm" />
                      <div className="min-w-0 flex-1">
                        {/* One line for identity: PRO, then the name, then its verified tick. The name is the only
                            thing that gives way. It wraps rather than truncates: a name is an identity, and
                            tests/v2_10_1_regressions.test.mjs guards the name against truncation. Ahmed, 9 Dec:
                            PRO first, name after it, no line of its own for the name. */}
                        <div className="flex items-center gap-x-1.5">
                          {/* The Pro pill shimmers on a loop. In a feed that is one more thing moving beside the
                              name, so the badge keeps its colours and drops the sweep; the profile sheet keeps it. */}
                          {!p.isOfficialRafeeq && p.authorIsPro && <span className={`shrink-0 whitespace-nowrap rounded-full bg-nile font-extrabold text-brass ${badgeCls}`}>PRO</span>}
                          <span className={'min-w-0 max-w-full break-words text-sm font-extrabold hover:underline ' + (p.authorIsPro && p.authorNameColor ? 'rf-glow-name' : '')} style={p.authorIsPro && p.authorNameColor ? { color: p.authorNameColor } : undefined}>{p.authorName}</span>
                          {(p.isOfficialRafeeq || p.authorVerified) && <BadgeCheck size={14} className="shrink-0 fill-sky-500 text-white" aria-label={communityText(lang,'حساب موثّق')} />}
                        </div>
                        {/* One row for the role chip, handle, rank and time. Everything is shrink-0 except the
                            handle, the only item allowed to give way, so the row never becomes a third line.
                            Ahmed, 9 Dec. */}
                        <div className="mt-0.5 flex items-center gap-x-1.5 text-xs text-slate-400">
                          {/* The card shows the first word of the role («مشرف», not «مشرف المجتمع»). The full label
                              needs 105px and the row only has 256: it was pushing @handle down to 67px against the
                              85 it needs, and the handle is the person's identity. The sheet shows it in full.
                              Ahmed, 9 Dec. */}
                          {p.authorCustomTag?.label && (
                            <span className={`shrink-0 whitespace-nowrap rounded-full font-extrabold ${badgeCls}`} style={{ backgroundColor: p.authorCustomTag.bg || '#123F46', color: p.authorCustomTag.text || '#F4B942' }}>
                              {communityText(lang,p.authorCustomTag.label).split(' ')[0]}
                            </span>
                          )}
                          {/* @handle was slate-400 on the card: 2.31:1 at 12px. slate-600 clears 4.5:1 on both card backgrounds. */}
                          {p.authorUsername && <span dir="ltr" className="min-w-0 truncate text-left font-semibold text-slate-600 dark:text-slate-300">@{p.authorUsername}</span>}
                          {/* A new member has no points, and printing «0 نقطة» beside the medal both tells them
                              they are a beginner and costs a whole line of header. The medal alone carries the rank;
                              the count appears once there is a count. Ahmed, 9 Dec. */}
                          {p.pinned && <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-900"><Pin size={9} />{communityText(lang,'مثبت')}</span>}
                          {p.locked && <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-slate-200 px-1.5 py-0.5 text-xs font-bold text-slate-700"><Lock size={9} />{communityText(lang,'مغلق')}</span>}
                          <span className="shrink-0"><CommunityTime row={p} lang={lang}/></span>
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center justify-between gap-1 sm:flex-col sm:items-end">
                      {/* The two tools read as one group at the start edge, 8px apart, with the rest of the row
                          left empty on purpose. Loose in a full-width row they read as stray icons and the empty
                          row itself read as a gap between the header and the post. Ahmed, 9 Dec. */}
                      <div className="flex items-center gap-2">
                      <button onClick={() => toggleBookmark(p.id)} disabled={savedLoading} aria-label={communityText(lang,'حفظ')} className={'flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-lg ' + (isSaved ? 'text-brass' : 'text-slate-400 hover:text-brand')}>
                        <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                      <details className="relative"><summary aria-label={communityText(lang,'المزيد')} className="flex h-11 w-11 min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg text-lg font-extrabold text-slate-500 dark:text-slate-300">⋯</summary><div className="absolute start-0 z-20 mt-1 flex gap-1 rounded-xl border border-line bg-white p-1 shadow-lg dark:border-night-line dark:bg-night-2">
                      {isOwner && !isPro && !postEditAllowed(p.createdAt, isPro) && <span className="self-center px-1 text-xs text-slate-500 dark:text-slate-400">{communityText(lang,'التعديل متاح أول 15 دقيقة')}</span>}
                      {isOwner && postEditAllowed(p.createdAt, isPro) && <button disabled={busy} onClick={() => setEditingPost({ id: p.id, title: p.title || '', body: p.body || '', tag: p.tag || 'question', expectedBody:p.body || '', expectedTitle:p.title || '' })} aria-label={communityText(lang,'تعديل')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-brand"><Edit3 size={14} /></button>}
                      {(isOwner || isAdminUser) && <button onClick={() => requestDelete('post', p.id, undefined, p.title || p.body)} aria-label={communityText(lang,'حذف المنشور')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-red-500"><Trash2 size={14} /></button>}
                      <button onClick={() => setReportTarget({ targetType: 'post', postId: p.id, targetUid: p.uid })} aria-label={communityText(lang,'إبلاغ')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:text-amber-600"><Flag size={14} /></button>
                      </div></details>
                      </div>
                    </div>
                  </div>
                </div>

                {editingPost?.id === p.id ? (
                  <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                    <input aria-label={communityText(lang,'عنوان تعديل منشوري')} maxLength={120} disabled={busy} value={editingPost.title} onChange={e => setEditingPost(x => ({ ...x, title: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs font-bold dark:border-night-line dark:bg-night-2" />
                    <textarea aria-label={communityText(lang,'نص تعديل منشوري')} maxLength={1500} disabled={busy} rows={3} value={editingPost.body} onChange={e => setEditingPost(x => ({ ...x, body: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs dark:border-night-line dark:bg-night-2" />
                    <div className="flex gap-2">
                      <button onClick={saveOwnEdit} disabled={busy} className="rf-grad-btn inline-flex min-h-11 items-center rounded-xl px-3 py-1.5 text-xs font-bold">{communityText(lang,'حفظ')}</button>
                      <button disabled={busy} onClick={() => setEditingPost(null)} className="inline-flex min-h-11 items-center rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">{communityText(lang,'إلغاء')}</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {p.title && <h4 className="break-words [overflow-wrap:anywhere] text-sm font-extrabold text-nile dark:text-white">{p.title}</h4>}
                    <p className="mt-1 break-words [overflow-wrap:anywhere] text-[13px] leading-[1.75] text-slate-600 dark:text-slate-300 whitespace-pre-line">{renderMentionText(p.body, openUserByUsername)}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="inline-flex items-center overflow-hidden rounded-full bg-paper dark:bg-night">
                  <button aria-label={communityText(lang,'إعجاب')} onClick={() => handleVote('post', p.id, null, 1)} className={'inline-flex min-h-11 items-center gap-1 px-3 font-bold active:scale-95 ' + (myV === 1 ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300')}>
                    <ThumbsUp size={13} />{p.likesCount > 0 && p.likesCount}
                  </button>
                  {/* A question is a request for help, so it gets no dislike. The vote carries no point penalty
                      (api/community.js:183 — authorPointsDelta ignores the dislike), which leaves its only effect a
                      public negative count on the person who asked. A wrong answer is still disliked below, and a
                      bad question is reported, not voted on. Ahmed, 9 Dec. */}
                  {tagObj.id !== 'question' && (
                    <button aria-label={communityText(lang,'عدم إعجاب')} onClick={() => handleVote('post', p.id, null, -1)} className={'inline-flex min-h-11 items-center gap-1 px-3 font-bold active:scale-95 ' + (myV === -1 ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-300')}>
                      <ThumbsDown size={13} />{p.dislikesCount > 0 && p.dislikesCount}
                    </button>
                  )}
                  </span>
                  <button onClick={() => toggleComments(p.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-paper px-3.5 font-bold text-nile dark:bg-night dark:text-white">
                    <MessageSquare size={13} />{(p.commentsCount || 0) > 0 ? (en ? communityText(lang,'{n} تعليق',{n:p.commentsCount}) : arabicCount(p.commentsCount, COMMENT_COUNT)) : communityText(lang,'اكتب أول تعليق')}
                  </button>
                  {/* The tag says what the post is about, not who wrote it, so it sits with the post's own counters
                      instead of in the author's tools column, where it inherited that row's height and rendered as a
                      block. As a chip it is one line of 12px text. It is still a button, so the ::before keeps a 44px
                      touch target under a 28px chip. Ahmed, 9 Dec. */}
                  <button type="button" onClick={() => setTagFilter(tagFilter === tagObj.id ? 'all' : tagObj.id)} className={`relative inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold leading-5 transition before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] hover:opacity-80 ${tagObj.color}`}>#{communityText(lang,tagObj.label)}</button>
                  {p.acceptedCommentId && <span className="inline-flex items-center gap-1 rounded-full bg-emerald/15 px-2.5 py-1 text-xs font-bold text-brand-ink"><Award size={12} />{communityText(lang,'محلولة ✓')}</span>}
                </div>

                {/* Moderation tools used to sit between the header and the title, styled like the post's own
                    status pills: «مراجعة» beside «قفل» read as "this post is held and locked", and they pushed
                    the title a third of the way down the card. They are tools, so they live at the foot of the
                    card, under a hairline, with a label that says so. */}
                {isAdminUser && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-softgray pt-2 text-xs dark:border-night-line">
                    <span className="font-bold text-slate-500 dark:text-slate-400">{communityText(lang,'أدوات الإشراف:')}</span>
                    <button onClick={() => moderatePost(p.id, 'admin_pin_lock', { pinned: !p.pinned })} title={communityText(lang, p.pinned ? 'إلغاء التثبيت' : 'تثبيت')} className={'inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-bold ' + (p.pinned ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{communityText(lang, p.pinned ? 'مثبّت' : 'تثبيت')}</button>
                    <button onClick={() => moderatePost(p.id, 'admin_pin_lock', { locked: !p.locked })} title={communityText(lang, p.locked ? 'فتح التعليقات' : 'قفل التعليقات')} className={'inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-bold ' + (p.locked ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{communityText(lang, p.locked ? 'مقفول' : 'قفل')}</button>
                    <button onClick={() => moderatePost(p.id, 'admin_moderate', { status: 'hold' })} title={communityText(lang,'إخفاء للمراجعة')} className="inline-flex min-h-11 items-center rounded-lg bg-amber-50 px-2.5 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{communityText(lang,'مراجعة')}</button>
                  </div>
                )}

                {openPostId === p.id && (
                  <div className="mt-2 space-y-2 border-t border-softgray pt-3 dark:border-night-line">
                    <div role="status" className="space-y-2 text-xs leading-5">

                      <button type="button" disabled={commentRead.loading || busy} className="inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-brand dark:text-mint" onClick={() => loadComments(p.id, true)}>{communityText(lang,'تحديث التعليقات من البداية')}</button>
                      {commentRead.loading && <p>{communityText(lang,'جاري تحميل التعليقات…')}</p>}
                      {commentRead.error && <p>{commentRead.error}</p>}
                      {(commentRead.more || commentRead.error) && <button type="button" disabled={commentRead.loading} className="font-bold text-brand dark:text-mint" onClick={() => loadComments(p.id)}>{commentRead.error ? (communityText(lang,'إعادة محاولة التعليقات')) : (communityText(lang,'تحميل 25 تعليق تالي'))}</button>}
                      {commentRead.loaded && !commentRead.more && !commentRead.error && <p>{communityText(lang,'دي نهاية القراءة الحالية.')}</p>}
                    </div>
                    {topCmts.map(rawC => { const c = resolveAuthor(rawC)
                      const cVote = myVotes[`comment_${c.id}`] || 0
                      const isBest = p.acceptedCommentId === c.id || c.isAccepted
                      const children = repliesMap[c.id] || []
                      const replyKey = `reply_${c.id}`
                      const isReplying = replyTarget?.postId === p.id && replyTarget?.parentId === c.id
                      return (
                        <div id={'rfq-cmt-' + c.id} key={c.id} className="space-y-1.5 rounded-2xl transition-all">
                          <div className={'mr-2 rounded-2xl border-r-2 p-2.5 text-xs space-y-1 ' + (isBest ? 'border-brand bg-emerald/10' : 'border-[var(--rf-emerald)]/45 bg-[#EFF5F2] dark:bg-[#081D21]')}>
                            <div className="flex items-center justify-between gap-2">
                              <button onClick={() => openUserModal(c.uid, c.authorName, c.authorAvatar, c.authorIsPro, c.isOfficialRafeeq)} className="flex items-center gap-1.5 text-right">
                                <AvatarSvg still avatarId={c.authorAvatar} frameId={c.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,c.authorAvatar,'avatar',c.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,c.authorFrame,'frame',c.authorIsPro)} isOfficial={c.isOfficialRafeeq} isPro={c.authorIsPro} size="sm" />
                                <span className={'font-bold hover:underline ' + (c.authorIsPro && c.authorNameColor ? 'rf-glow-name' : '')} style={c.authorIsPro && c.authorNameColor ? { color: c.authorNameColor } : undefined}>{c.authorName}</span>
                                {(c.isOfficialRafeeq || c.authorVerified) && <BadgeCheck size={13} className="fill-sky-500 text-white" aria-label={communityText(lang,'حساب موثّق')} />}
                                {c.authorUsername && <span className="max-w-full break-all text-xs text-slate-400" dir="ltr">@{c.authorUsername}</span>}
                                {!c.isOfficialRafeeq && c.authorIsPro && <span className={`rounded-full bg-nile font-bold text-brass ${badgeCls}`}>PRO</span>}
                                {c.authorCustomTag?.label && (
                                  <span className="rounded-full px-1.5 py-0.5 text-xs font-bold" style={{ backgroundColor: c.authorCustomTag.bg || '#123F46', color: c.authorCustomTag.text || '#F4B942' }}>
                                    {communityText(lang,c.authorCustomTag.label)}
                                  </span>
                                )}
                                {isBest && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{communityText(lang,'أفضل إجابة ✓')}</span>}
                              </button>
                              <div className="flex items-center gap-1">
                                {(user?.uid === c.uid || isAdminUser) && <button aria-label={communityText(lang,'حذف التعليق')} onClick={() => requestDelete('comment', p.id, c.id, c.body)} className="text-red-500"><Trash2 size={12} /></button>}
                                <button onClick={() => setReportTarget({ targetType: 'comment', postId: p.id, commentId: c.id, targetUid: c.uid })} className="text-slate-400"><Flag size={12} /></button>
                              </div>
                            </div>

                            <CommunityTime row={c} lang={lang}/>
                            <p className="break-words [overflow-wrap:anywhere] leading-5 text-slate-700 dark:text-slate-200">{renderMentionText(c.body, openUserByUsername)}</p>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              <button aria-label={communityText(lang,'إعجاب')} onClick={() => handleVote('comment', p.id, c.id, 1)} className={'inline-flex items-center gap-1 min-h-11 rounded-lg px-2.5 py-1 text-xs font-bold ' + (cVote === 1 ? 'rf-grad-btn' : 'bg-white dark:bg-night-2')}>
                                <ThumbsUp size={10} />{c.likesCount || 0}
                              </button>
                              <button aria-label={communityText(lang,'عدم إعجاب')} onClick={() => handleVote('comment', p.id, c.id, -1)} className={'inline-flex items-center gap-1 min-h-11 rounded-lg px-2.5 py-1 text-xs font-bold ' + (cVote === -1 ? 'bg-red-600 text-white' : 'bg-white dark:bg-night-2')}>
                                <ThumbsDown size={10} />{c.dislikesCount || 0}
                              </button>
                              {!p.locked && (
                                <button
                                  onClick={() => {
                                    const uname = c.authorUsername || c.authorName
                                    setReplyTarget(isReplying ? null : { postId: p.id, parentId: c.id, username: uname })
                                    if (!isReplying && c.authorUsername) setCommentDraft(d => ({ ...d, [replyKey]: `@${c.authorUsername} ` }))
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-brand dark:bg-night-2"
                                >
                                  <CornerDownLeft size={10} />{communityText(lang,'رد')}</button>
                              )}
                              {(isOwner || isAdminUser) && (
                                <button onClick={() => markBest(p.id, c.id, isBest)} aria-pressed={isBest} className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{communityText(lang, isBest ? 'إزالة اختيار أفضل إجابة' : 'اختيار أفضل إجابة')}</button>
                              )}
                            </div>
                          </div>

                          {/* Nested Replies */}
                          {children.map(rawRc => { const rc = resolveAuthor(rawRc)
                            const rVote = myVotes[`comment_${rc.id}`] || 0
                            return (
                              <div id={'rfq-cmt-' + rc.id} key={rc.id} className="mr-7 rounded-2xl border-r-2 transition-all border-amber-400/60 bg-white/80 p-2 text-xs shadow-sm dark:bg-[#0D2A2F] space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <button onClick={() => openUserModal(rc.uid, rc.authorName, rc.authorAvatar, rc.authorIsPro, rc.isOfficialRafeeq)} className="flex items-center gap-1.5 text-right">
                                    <AvatarSvg still avatarId={rc.authorAvatar} frameId={rc.authorFrame} studioAvatar={visibleProfileAsset(studioAssets,rc.authorAvatar,'avatar',rc.authorIsPro)} studioFrame={visibleProfileAsset(studioAssets,rc.authorFrame,'frame',rc.authorIsPro)} isOfficial={rc.isOfficialRafeeq} isPro={rc.authorIsPro} size="sm" />
                                    <span className={'font-bold hover:underline ' + (rc.authorIsPro && rc.authorNameColor ? 'rf-glow-name' : '')} style={rc.authorIsPro && rc.authorNameColor ? { color: rc.authorNameColor } : undefined}>{rc.authorName}</span>
                                    {(rc.isOfficialRafeeq || rc.authorVerified) && <BadgeCheck size={12} className="fill-sky-500 text-white" />}
                                    {rc.authorUsername && <span className="max-w-full break-all text-xs text-slate-400" dir="ltr">@{rc.authorUsername}</span>}
                                  </button>
                                  <div className="flex items-center gap-1">
                                    {(user?.uid === rc.uid || isAdminUser) && <button aria-label={communityText(lang,'حذف الرد')} onClick={() => requestDelete('comment', p.id, rc.id, rc.body)} className="text-red-500"><Trash2 size={11} /></button>}
                                    <button onClick={() => setReportTarget({ targetType: 'comment', postId: p.id, commentId: rc.id, targetUid: rc.uid })} className="text-slate-400"><Flag size={11} /></button>
                                  </div>
                                </div>
                                {rc.replyToUsername && <p className="text-xs font-bold text-brand dark:text-mint">{communityText(lang,'↩ رداً على @{username}',{username:rc.replyToUsername})}</p>}
                                <CommunityTime row={rc} lang={lang}/>
                            <p className="break-words [overflow-wrap:anywhere] leading-5 text-slate-700 dark:text-slate-200">{renderMentionText(rc.replyToUsername ? String(rc.body || '').replace(new RegExp(`(^|\\s)@${rc.replyToUsername}\\b`, 'gi'), '').trim() : rc.body, openUserByUsername)}</p>
                                <div className="flex items-center gap-2">
                                  <button aria-label={communityText(lang,'إعجاب')} onClick={() => handleVote('comment', p.id, rc.id, 1)} className={'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-bold ' + (rVote === 1 ? 'rf-grad-btn' : 'bg-paper dark:bg-night-2')}>
                                    <ThumbsUp size={10} />{rc.likesCount || 0}
                                  </button>
                                  <button aria-label={communityText(lang,'عدم إعجاب')} onClick={() => handleVote('comment', p.id, rc.id, -1)} className={'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-bold ' + (rVote === -1 ? 'bg-red-600 text-white' : 'bg-paper dark:bg-night-2')}>
                                    <ThumbsDown size={10} />{rc.dislikesCount || 0}
                                  </button>
                                  {!p.locked && (
                                    <button
                                      onClick={() => {
                                        const uname = rc.authorUsername || rc.authorName
                                        setReplyTarget({ postId: p.id, parentId: c.id, username: uname })
                                        if (rc.authorUsername) setCommentDraft(d => ({ ...d, [replyKey]: `@${rc.authorUsername} ` }))
                                      }}
                                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-bold bg-paper text-brand dark:bg-night-2"
                                    >
                                      <CornerDownLeft size={10} />{communityText(lang,'رد')}</button>
                                  )}
                                </div>
                              </div>
                            )
                          })}

                          {isReplying && (
                            <div className="mr-7 space-y-1.5">
                              {isAdminUser && (
                                <label className="flex min-h-11 items-center gap-1.5 text-xs font-bold text-nile dark:text-mint">
                                  <input type="checkbox" checked={commentOfficial} onChange={e => setCommentOfficial(e.target.checked)} />{communityText(lang,'الرد كـ رفيق الرسمي ✓')}</label>
                              )}
                              <div className="flex gap-1.5">
                                <input
                                  value={commentDraft[replyKey] || ''}
                                  onChange={e => setCommentDraft(d => ({ ...d, [replyKey]: e.target.value }))}
                                  placeholder={communityText(lang,'رد على {username}...',{username:replyTarget.username})}
                                  className="min-h-11 flex-1 rounded-xl border border-softgray bg-paper px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night"
                                />
                                <button onClick={() => submitComment(p.id, c.id, replyTarget?.username || c.authorUsername || '')} disabled={busy} className="rf-grad-btn inline-flex min-h-11 items-center rounded-xl px-3 py-1.5 text-xs font-bold">{communityText(lang,'رد')}</button>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {!p.locked && (
                      <div className="space-y-1.5 pt-1">
                        {isAdminUser && (
                          <label className="flex min-h-11 items-center gap-2 text-xs font-bold text-nile dark:text-mint">
                            <input type="checkbox" checked={commentOfficial} onChange={e => setCommentOfficial(e.target.checked)} />{communityText(lang,'الرد كحساب «رفيق» الرسمي الموثّق')}</label>
                        )}
                        <div className="flex gap-2">
                          <input value={commentDraft[p.id] || ''} onChange={e => setCommentDraft(d => ({ ...d, [p.id]: e.target.value }))} placeholder={communityText(lang,'اكتب تعليقك...')} className="min-h-11 min-w-0 flex-1 rounded-xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night" />
                          <button onClick={() => submitComment(p.id)} disabled={busy} className="rf-grad-btn inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap"><Send size={13} />{communityText(lang,'رد')}</button>
                        </div>
                      </div>
                    )}
                    {p.locked && <p className="text-xs font-bold text-slate-500">{communityText(lang,'تم إغلاق التعليقات على هذه المشاركة.')}</p>}
                  </div>
                )}
              </div>
            )
          })}
          {tagFilter !== 'saved' && hasMore && <button disabled={loading} onClick={() => loadFeed(false)} className="w-full rounded-2xl bg-white py-3 text-xs font-bold text-brand shadow-sm dark:bg-night-2">{communityText(lang,'تحميل مشاركات أقدم')}</button>}
        </div>
      )}

      {shownModal && createPortal(
        <div ref={profilePanelRef} role="dialog" aria-modal="true" aria-label={communityText(lang,'الملف الشخصي')} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onClick={closeProfileModal}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <AvatarSvg still avatarId={shownModal.avatarId} frameId={shownModal.frameId} studioAvatar={visibleProfileAsset(studioAssets,shownModal.avatarId,'avatar',shownModal.isPro)} studioFrame={visibleProfileAsset(studioAssets,shownModal.frameId,'frame',shownModal.isPro)} isOfficial={shownModal.isOfficial} isPro={shownModal.isPro} size="lg" />
                <div>
                  <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                    <span className={shownModal.isPro && shownModal.nameColor ? 'rf-glow-name' : ''} style={shownModal.isPro && shownModal.nameColor ? { color: shownModal.nameColor } : undefined}>{shownModal.displayName || communityText(lang,'مستخدم رفيق')}</span>
                    {shownModal.isPro && <span className={`rf-pro-shimmer rounded bg-nile text-brass ${badgeCls}`}>PRO</span>}
                  </h3>
                  {shownModal.username && <p className="break-all text-xs text-slate-400" dir="ltr">@{shownModal.username}</p>}
                  {(() => { const tr = getTierForPoints(shownModal.points || 0); return <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full font-bold ${badgeCls} ${tr.bg} ${tr.text}`}><RankInsignia rankId={tr.id} size={28}/>{communityText(lang,tr.label)} · {formatPoints(shownModal.points || 0)}</span> })()}
                </div>
              </div>
              <button onClick={closeProfileModal} aria-label={communityText(lang,'إغلاق')}><X size={17} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-3 text-center text-xs dark:bg-night">
              <div><div className="font-extrabold text-brand">{shownModal.postsCount || 0}</div><div className="text-xs text-slate-500">{communityText(lang,'مشاركات')}</div></div>
              <div><div className="font-extrabold text-brand">{shownModal.commentsCount || 0}</div><div className="text-xs text-slate-500">{communityText(lang,'تعليقات')}</div></div>
              <div><div className="font-extrabold text-brass">{shownModal.bestAnswersCount || 0}</div><div className="text-xs text-slate-500">{communityText(lang,'أفضل إجابة')}</div></div>
            </div>
            {(() => {
              // The same rule as the member's own card: an award is what computeEarnedBadges grants from the stats on
              // this doc, not whatever ids the doc carries, so a badge the app never gave does not appear on someone
              // else's screen either. رفيق Pro is a subscription and not an award: it is dropped from this row, and the
              // header already shows it through publicAppearance, which stops showing it once the recorded expiry has
              // passed. The subscription doc itself is not readable for another member, so that expiry is the source.
              const earned = computeEarnedBadges(shownModal).filter(b => b !== 'pro_supporter' && BADGE_DEFS[b])
              if (!earned.length) return null
              return <div className="flex flex-wrap gap-1.5">{earned.map(b => <span key={b} className={`rounded-full px-2.5 py-1 text-xs font-bold ${BADGE_DEFS[b].color}`}>{communityText(lang,BADGE_DEFS[b].label)}</span>)}</div>
            })()}
            {!!shownModal.posts?.length && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold">{communityText(lang,'آخر المشاركات:')}</p>
                {shownModal.posts.map(up => (
                  <div key={up.id} className="rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                    <p className="font-bold truncate">{up.title || String(up.body || '').slice(0, 80) || communityText(lang,'مشاركة')}</p>
                    <p className="text-slate-500">{communityText(lang,'{likes} إعجاب · {comments} تعليق',{likes:up.likesCount||0,comments:up.commentsCount||0})}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      , document.body)}

      {reportTarget && createPortal(
        <div ref={reportPanelRef} role="dialog" aria-modal="true" aria-label={communityText(lang,'الإبلاغ عن مشاركة')} tabIndex={-1} className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-amber-600" />{communityText(lang,'إبلاغ عن مخالفة')}</h3>
            <div role="radiogroup" aria-label={communityText(lang,'سبب البلاغ')} className="space-y-1.5">
              {REPORT_REASONS.map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={reportReason === k} disabled={reportSending} onClick={() => setReportReason(k)} className={"flex min-h-11 w-full items-center gap-2.5 rounded-xl border px-3 text-start text-xs font-semibold " + (reportReason === k ? 'border-brand bg-brand/10 text-nile dark:text-white' : 'border-softgray bg-paper text-slate-700 dark:border-night-line dark:bg-night dark:text-slate-200')}><span aria-hidden="true" className={"grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 " + (reportReason === k ? 'border-brand' : 'border-slate-400')}>{reportReason === k && <span className="h-2 w-2 rounded-full bg-brand" />}</span>{l}</button>)}
            </div>
            {reportError && <p role="alert" className="text-xs leading-6 text-red-700 dark:text-red-300">{reportError}</p>}
            <button disabled={reportSending} onClick={sendReport} className="min-h-11 w-full rounded-xl bg-red-600 py-2 text-xs font-bold text-white disabled:opacity-60">{communityText(lang,'إرسال البلاغ')}</button>
            <div className="flex gap-2">
              {reportTarget?.targetUid && <button type="button" disabled={reportSending} onClick={() => { blockUser(reportTarget.targetUid); setReportTarget(null) }} className="min-h-11 flex-1 rounded-xl border border-rose-300 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:text-rose-300">{communityText(lang,'حظر المستخدم')}</button>}
              <button disabled={reportSending} onClick={() => setReportTarget(null)} className="min-h-11 flex-1 rounded-xl bg-slate-100 py-2 text-xs font-bold dark:bg-slate-700">{communityText(lang,'إلغاء')}</button>
            </div>
          </div>
        </div>
      , document.body)}
      <ConfirmModal open={!!deleteTarget} {...(deleteTarget ? communityDeletePrompt(deleteTarget.targetType, deleteTarget.preview) : {})} danger confirmText={deleting ? communityText(lang,'جاري الحذف…') : deleteTarget ? communityDeletePrompt(deleteTarget.targetType).confirmText : communityText(lang,'حذف')} confirmDisabled={deleting} cancelDisabled={deleting} error={deleteError} onCancel={cancelDelete} onConfirm={confirmDelete}/>
    </div>
  )
  }
