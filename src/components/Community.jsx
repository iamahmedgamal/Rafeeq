import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { Award, BadgeCheck, Edit3, Flag, Lock, MessageSquare, Pin, Plus, Send, ShieldCheck, ThumbsDown, ThumbsUp, Trash2, Trophy, Volume2, VolumeX, X } from 'lucide-react'
import { auth, db } from '../firebase'
import { OWNER_EMAIL } from '../config'
import { signInWithGoogle, googleErrorText } from '../utils/googleAuth'
import { useSubscription } from '../utils/pro'
import { AVATARS, BADGE_DEFS, COMMUNITY_ROOMS, GENDERS, getTierForPoints, pickDefaultAvatar, POST_TAGS } from '../utils/communityProfile'
import { isSoundMuted, playLikeSound, playPostSound, playReplySound, setSoundMuted } from '../utils/soundFx'
import { haptic } from '../utils/haptics'
import AvatarSvg from './AvatarSvg'

const REPORT_REASONS = [
  ['spam', 'إعلان أو سبام'],
  ['abuse', 'ألفاظ غير لائقة أو إساءة'],
  ['misleading', 'معلومة مضللة أو غير صحيحة'],
  ['personal_info', 'نشر أرقام هواتف أو بيانات شخصية']
]

export default function Community({ initialRoom = 'services' }) {
  const { isPro } = useSubscription()
  const [user, setUser] = useState(auth.currentUser)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [profile, setProfile] = useState(null)
  const [room, setRoom] = useState(initialRoom || 'services')
  const [tagFilter, setTagFilter] = useState('all')
  const [viewMode, setViewMode] = useState('feed')
  const [posts, setPosts] = useState([])
  const [leaders, setLeaders] = useState([])
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [muted, setMuted] = useState(() => isSoundMuted())
  const [msg, setMsg] = useState('')

  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [newTag, setNewTag] = useState('question')
  const [asOfficial, setAsOfficial] = useState(false)
  const [busy, setBusy] = useState(false)

  const [editingPost, setEditingPost] = useState(null)
  const [openPostId, setOpenPostId] = useState(null)
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDraft, setCommentDraft] = useState({})
  const [myVotes, setMyVotes] = useState({})
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('spam')

  const [profileModal, setProfileModal] = useState(null)
  const [setupOpen, setSetupOpen] = useState(false)
  const [setupName, setSetupName] = useState('')
  const [setupAvatar, setSetupAvatar] = useState('av_1')
  const [setupGender, setSetupGender] = useState('unspecified')

  useEffect(() => onAuthStateChanged(auth, u => setUser(u)), [])

  useEffect(() => {
    if (!user || !user.email) { setProfile(null); setIsAdminUser(false); return }
    const em = user.email.toLowerCase()
    if (em === OWNER_EMAIL) setIsAdminUser(true)
    else getDoc(doc(db, 'admins', em)).then(s => setIsAdminUser(s.exists())).catch(() => setIsAdminUser(false))

    getDoc(doc(db, 'communityProfiles', user.uid)).then(s => {
      if (s.exists()) {
        const d = s.data()
        setProfile(d)
        setSetupName(d.displayName || user.displayName || '')
        setSetupAvatar(d.avatarId || pickDefaultAvatar(user.uid).id)
        setSetupGender(d.gender || 'unspecified')
      } else {
        const defAv = pickDefaultAvatar(user.uid)
        setSetupName(user.displayName || user.email.split('@')[0])
        setSetupAvatar(defAv.id)
        setSetupGender('unspecified')
        setSetupOpen(true)
      }
    }).catch(() => {})
  }, [user])

  const loadFeed = async (reset = true) => {
    setLoading(true)
    try {
      const q = reset || !lastDoc
        ? query(collection(db, 'communityPosts'), where('room', '==', room), where('status', '==', 'active'), orderBy('pinned', 'desc'), orderBy('createdAt', 'desc'), limit(15))
        : query(collection(db, 'communityPosts'), where('room', '==', room), where('status', '==', 'active'), orderBy('pinned', 'desc'), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(15))
      const snap = await getDocs(q)
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setPosts(prev => reset ? list : [...prev, ...list])
      setLastDoc(snap.docs[snap.docs.length - 1] || null)
      setHasMore(snap.docs.length === 15)
    } catch {
      try {
        const snap = await getDocs(query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(50)))
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
          .filter(p => p.room === room && p.status === 'active')
          .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
        setPosts(list)
        setHasMore(false)
      } catch {}
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (viewMode === 'feed') loadFeed(true)
    else {
      getDocs(query(collection(db, 'communityProfiles'), orderBy('points', 'desc'), limit(20)))
        .then(s => setLeaders(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !x.banned)))
        .catch(() => {})
    }
  }, [room, viewMode])

  const openUserModal = async (uid, fallbackName = '', fallbackAvatar = 'av_1', fallbackIsPro = false) => {
    if (!uid) return
    setProfileModal({ loading: true, uid, displayName: fallbackName, avatarId: fallbackAvatar, isPro: fallbackIsPro, posts: [] })
    try {
      const [pSnap, uPostsSnap] = await Promise.all([
        getDoc(doc(db, 'communityProfiles', uid)),
        getDocs(query(collection(db, 'communityPosts'), where('uid', '==', uid), limit(10)))
      ])
      const prof = pSnap.exists() ? pSnap.data() : { uid, displayName: fallbackName, avatarId: fallbackAvatar, isPro: fallbackIsPro, points: 0, badges: [] }
      const userPosts = uPostsSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.status === 'active').slice(0, 5)
      setProfileModal({ loading: false, ...prof, posts: userPosts })
    } catch {
      setProfileModal(m => m ? { ...m, loading: false } : null)
    }
  }

  const callApi = async payload => {
    if (!auth.currentUser || !auth.currentUser.email) {
      setMsg('سجّل الدخول بجوجل أولاً للمشاركة والتفاعل.')
      return null
    }
    const token = await auth.currentUser.getIdToken()
    const r = await fetch('/api/community', {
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

  const saveProfileSetup = async e => {
    e.preventDefault()
    setBusy(true); setMsg('')
    const res = await callApi({ action: 'update_profile', displayName: setupName, avatarId: setupAvatar, gender: setupGender })
    setBusy(false)
    if (res?.profile) {
      setProfile(res.profile)
      setSetupOpen(false)
      setMsg('تم حفظ ملفك الشخصي في الكوميونيتي.')
    }
  }

  const submitPost = async e => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setMsg('')
    const res = await callApi({ action: 'create_post', room, tag: newTag, title: newTitle, body: newBody, asOfficialRafeeq: isAdminUser && asOfficial })
    setBusy(false)
    if (res?.post) {
      haptic(12); playPostSound()
      setPosts(p => [res.post, ...p])
      setNewTitle(''); setNewBody(''); setShowNew(false)
      setProfile(pr => pr ? { ...pr, points: res.points, badges: res.badges } : pr)
    }
  }

  const saveOwnEdit = async () => {
    if (!editingPost) return
    setBusy(true)
    const res = await callApi({ action: 'edit_own_post', postId: editingPost.id, title: editingPost.title, body: editingPost.body, tag: editingPost.tag })
    setBusy(false)
    if (res?.ok) {
      setPosts(p => p.map(x => x.id === editingPost.id ? { ...x, title: res.title, body: res.body } : x))
      setEditingPost(null)
    }
  }

  const toggleComments = async postId => {
    if (openPostId === postId) { setOpenPostId(null); return }
    setOpenPostId(postId)
    try {
      const snap = await getDocs(query(collection(db, 'communityPosts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(50)))
      setCommentsByPost(p => ({ ...p, [postId]: snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.status === 'active') }))
    } catch {}
  }

  const submitComment = async postId => {
    const body = (commentDraft[postId] || '').trim()
    if (!body || busy) return
    setBusy(true); setMsg('')
    const res = await callApi({ action: 'create_comment', postId, body, asOfficialRafeeq: isAdminUser && asOfficial })
    setBusy(false)
    if (res?.comment) {
      haptic(10); playReplySound()
      setCommentsByPost(p => ({ ...p, [postId]: [...(p[postId] || []), res.comment] }))
      setPosts(p => p.map(x => x.id === postId ? { ...x, commentsCount: (x.commentsCount || 0) + 1 } : x))
      setCommentDraft(d => ({ ...d, [postId]: '' }))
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

  const markBest = async (postId, commentId) => {
    const res = await callApi({ action: 'best_answer', postId, commentId })
    if (!res) return
    haptic(12); playPostSound()
    setPosts(p => p.map(x => x.id === postId ? { ...x, acceptedCommentId: commentId } : x))
    setCommentsByPost(p => ({
      ...p,
      [postId]: (p[postId] || []).map(c => ({ ...c, isAccepted: c.id === commentId }))
    }))
  }

  const deleteItem = async (targetType, postId, commentId) => {
    const res = await callApi({ action: 'delete_item', targetType, postId, commentId })
    if (!res) return
    if (targetType === 'post') setPosts(p => p.filter(x => x.id !== postId))
    else setCommentsByPost(p => ({ ...p, [postId]: (p[postId] || []).filter(c => c.id !== commentId) }))
  }

  const sendReport = async () => {
    if (!reportTarget) return
    const res = await callApi({ action: 'report', ...reportTarget, reason: reportReason })
    setReportTarget(null)
    if (res?.ok) setMsg(res.autoHidden ? 'تم إرسال البلاغ وإخفاء المحتوى مؤقتاً للمراجعة.' : 'تم إرسال البلاغ للإدارة بنجاح.')
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    setSoundMuted(next)
  }

  const curRoomObj = COMMUNITY_ROOMS.find(r => r.id === room) || COMMUNITY_ROOMS[0]
  const visiblePosts = tagFilter === 'all' ? posts : posts.filter(p => (p.tag || 'question') === tagFilter)

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#123F46] dark:text-white">مجتمع رفيق</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">اسأل، ساعد الناس بتجربتك، واكسب نقاط ورتب</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={toggleMute} aria-label="كتم الصوت" className="rounded-xl bg-[#F7F8F4] p-2 text-slate-600 dark:bg-[#0B2529] dark:text-slate-300">
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} className="text-[#168B78]" />}
            </button>
            <button onClick={() => setViewMode(v => v === 'feed' ? 'leaderboard' : 'feed')} className={'inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ' + (viewMode === 'leaderboard' ? 'bg-[#F4B942] text-[#123F46]' : 'bg-[#F7F8F4] text-[#123F46] dark:bg-[#0B2529] dark:text-white')}>
              <Trophy size={14} />{viewMode === 'leaderboard' ? 'الرجوع للغرف' : 'الأكثر مساعدة'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {COMMUNITY_ROOMS.map(r => (
            <button key={r.id} onClick={() => { setRoom(r.id); setViewMode('feed') }} className={'rounded-2xl px-2 py-2 text-xs font-bold transition ' + (room === r.id && viewMode === 'feed' ? 'bg-[#168B78] text-white' : 'bg-[#F7F8F4] text-slate-700 dark:bg-[#0B2529] dark:text-slate-300')}>
              {r.label}
            </button>
          ))}
        </div>

        {viewMode === 'feed' && (
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setTagFilter('all')} className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === 'all' ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-[#F7F8F4] text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>الكل</button>
            {POST_TAGS.map(tg => (
              <button key={tg.id} onClick={() => setTagFilter(tg.id)} className={'rounded-full px-2.5 py-1 text-[11px] font-bold ' + (tagFilter === tg.id ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-[#F7F8F4] text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>{tg.label}</button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-slate-500 dark:text-slate-400">{curRoomObj.desc}</p>
      </div>

      {!user?.email ? (
        <div className="rounded-3xl border border-[#168B78]/30 bg-white p-4 text-center shadow-sm dark:bg-[#103238] space-y-2.5">
          <p className="text-xs font-bold text-[#123F46] dark:text-white">التصفح متاح للجميع — سجّل دخول بجوجل لنشر سؤال أو مساعدة غيرك وكسب النقاط</p>
          <button onClick={() => signInWithGoogle().catch(e => setMsg(googleErrorText(e)))} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#168B78] px-5 py-2.5 text-xs font-bold text-white">
            المتابعة بجوجل
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-3.5 shadow-sm dark:bg-[#103238]">
          <button onClick={() => openUserModal(user.uid, profile?.displayName || setupName, profile?.avatarId || setupAvatar, isPro)} className="flex items-center gap-2.5 text-right">
            <AvatarSvg avatarId={profile?.avatarId || setupAvatar} isPro={isPro} />
            <div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs font-bold">{profile?.displayName || setupName}</span>
                {isPro && <span className="rounded-full bg-[#123F46] px-2 py-0.5 text-[9px] font-extrabold text-[#F4B942]">PRO</span>}
                {(() => { const tr = getTierForPoints(profile?.points || 0); return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tr.bg} ${tr.text}`}>{tr.label} · {profile?.points || 0} ن</span> })()}
              </div>
              <span onClick={e => { e.stopPropagation(); setSetupOpen(v => !v) }} className="text-[11px] font-bold text-[#168B78] underline">تعديل الاسم والأفاتار والنوع</span>
            </div>
          </button>
          <button onClick={() => setShowNew(v => !v)} className="inline-flex items-center gap-1 rounded-2xl bg-[#168B78] px-3.5 py-2 text-xs font-bold text-white">
            <Plus size={14} />{showNew ? 'إلغاء' : 'بوست جديد'}
          </button>
        </div>
      )}

      {msg && <div className="rounded-2xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 dark:bg-amber-950/40 dark:text-amber-200">{msg}</div>}

      {setupOpen && user?.email && (
        <form onSubmit={saveProfileSetup} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-3">
          <h3 className="text-sm font-bold">إعداد بروفايلك في المجتمع</h3>
          <input value={setupName} onChange={e => setSetupName(e.target.value)} placeholder="الاسم الظاهر للناس (مثلاً: أحمد جمال)" className="w-full rounded-xl border border-softgray bg-[#F7F8F4] px-3 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]" />
          <div>
            <p className="mb-1.5 text-xs font-bold">النوع:</p>
            <div className="flex flex-wrap gap-1.5">
              {GENDERS.map(g => (
                <button type="button" key={g.id} onClick={() => setSetupGender(g.id)} className={'rounded-xl px-3 py-1.5 text-xs font-bold ' + (setupGender === g.id ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-[#F7F8F4] dark:bg-[#0B2529]')}>{g.label}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold">اختار أفاتارك (12 مجاني + 4 حصرية لبرو):</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {AVATARS.map(a => {
                const locked = a.proOnly && !isPro
                return (
                  <button type="button" key={a.id} disabled={locked} onClick={() => setSetupAvatar(a.id)} className={'relative flex flex-col items-center gap-1 rounded-2xl p-1 transition ' + (setupAvatar === a.id ? 'ring-2 ring-[#168B78] scale-105' : '') + (locked ? ' opacity-45' : '')}>
                    <AvatarSvg avatarId={a.id} isPro={a.proOnly} size="sm" />
                    {a.proOnly && <span className="rounded bg-[#123F46] px-1 text-[8px] font-bold text-[#F4B942]">PRO</span>}
                  </button>
                )
              })}
            </div>
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-2xl bg-[#168B78] py-2.5 text-xs font-bold text-white">حفظ البروفايل</button>
        </form>
      )}

      {showNew && user?.email && (
        <form onSubmit={submitPost} className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {POST_TAGS.map(tg => (
              <button type="button" key={tg.id} onClick={() => setNewTag(tg.id)} className={'rounded-full px-3 py-1 text-[11px] font-bold ' + (newTag === tg.id ? 'bg-[#168B78] text-white' : 'bg-[#F7F8F4] dark:bg-[#0B2529]')}>{tg.label}</button>
            ))}
          </div>
          <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="عنوان واضح (مثال: أروح التجمع الخامس من رمسيس إزاي؟)" className="w-full rounded-xl border border-softgray bg-[#F7F8F4] px-3 py-2 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#0B2529]" />
          <textarea rows={3} value={newBody} onChange={e => setNewBody(e.target.value)} placeholder="اكتب التفاصيل..." className="w-full rounded-xl border border-softgray bg-[#F7F8F4] px-3 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]" />
          {isAdminUser && (
            <label className="flex items-center gap-2 text-xs font-bold text-[#123F46] dark:text-[#BDE5D9]">
              <input type="checkbox" checked={asOfficial} onChange={e => setAsOfficial(e.target.checked)} />
              النشر كحساب «رفيق» الرسمي الموثّق
            </label>
          )}
          <button type="submit" disabled={busy} className="w-full rounded-2xl bg-[#168B78] py-2.5 text-xs font-bold text-white">{busy ? 'جاري النشر...' : 'نشر في الغرفة'}</button>
        </form>
      )}

      {viewMode === 'leaderboard' ? (
        <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-bold"><Trophy size={17} className="text-[#F4B942]" />أبطال المساعدة في رفيق</h3>
          {leaders.map((l, idx) => {
            const tr = getTierForPoints(l.points || 0)
            return (
              <button key={l.id || idx} onClick={() => openUserModal(l.uid || l.id, l.displayName, l.avatarId, l.isPro)} className="flex w-full items-center justify-between gap-2 rounded-2xl bg-[#F7F8F4] px-3 py-2.5 text-right dark:bg-[#0B2529]">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-center text-xs font-extrabold text-[#168B78]">#{idx + 1}</span>
                  <AvatarSvg avatarId={l.avatarId} isPro={l.isPro} size="sm" />
                  <div>
                    <p className="text-xs font-bold">{l.displayName || 'مستخدم رفيق'} {l.isPro && <span className="rounded bg-[#123F46] px-1.5 py-0.5 text-[9px] text-[#F4B942]">PRO</span>}</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tr.bg} ${tr.text}`}>{tr.label}</span>
                      {(l.badges || []).slice(0, 2).map(b => BADGE_DEFS[b] && <span key={b} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${BADGE_DEFS[b].color}`}>{BADGE_DEFS[b].label}</span>)}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#168B78]">{l.points || 0} نقطة</span>
              </button>
            )
          })}
          {!leaders.length && <p className="text-xs text-slate-500">لا توجد نقاط مسجلة بعد — كن أول من يشارك!</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {loading && !posts.length && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="rf-skeleton h-28 rounded-3xl" />)}
            </div>
          )}
          {!loading && !visiblePosts.length && <div className="rounded-3xl bg-white p-6 text-center text-xs text-slate-500 dark:bg-[#103238]">لا توجد مشاركات مطابقة هنا بعد. ابدأ بأول سؤال أو نصيحة!</div>}
          {visiblePosts.map(p => {
            const tr = getTierForPoints(p.authorPoints || 0)
            const tagObj = POST_TAGS.find(t => t.id === (p.tag || 'question')) || POST_TAGS[0]
            const myV = myVotes[`post_${p.id}`] || 0
            const isOwner = user?.uid === p.uid
            const cmts = commentsByPost[p.id] || []
            return (
              <div key={p.id} className={'rounded-3xl border bg-white p-4 shadow-sm dark:bg-[#103238] space-y-2.5 ' + (p.pinned ? 'border-[#F4B942]' : 'border-softgray dark:border-[#1E4D54]')}>
                <div className="flex items-start justify-between gap-2">
                  <button onClick={() => openUserModal(p.uid, p.authorName, p.authorAvatar, p.authorIsPro)} className="flex items-center gap-2.5 text-right">
                    <AvatarSvg avatarId={p.authorAvatar} isOfficial={p.isOfficialRafeeq} isPro={p.authorIsPro} size="sm" />
                    <div>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-xs font-bold hover:underline">{p.authorName}</span>
                        {p.isOfficialRafeeq && <span className="inline-flex items-center gap-0.5 rounded-full bg-[#123F46] px-2 py-0.5 text-[10px] font-bold text-[#F4B942]"><BadgeCheck size={12} />موثّق</span>}
                        {!p.isOfficialRafeeq && p.authorIsPro && <span className="rounded-full bg-[#123F46] px-1.5 py-0.5 text-[9px] font-extrabold text-[#F4B942]">PRO</span>}
                        {!p.isOfficialRafeeq && <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tr.bg} ${tr.text}`}>{tr.label}</span>}
                      </div>
                      <span className="text-[10px] text-slate-400">{p.createdAt ? new Date(p.createdAt).toLocaleString('ar-EG') : ''}</span>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    {p.pinned && <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900"><Pin size={10} />مثبت</span>}
                    {p.locked && <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700"><Lock size={10} />مغلق</span>}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tagObj.color}`}>{tagObj.label}</span>
                    {isOwner && isPro && <button onClick={() => setEditingPost({ id: p.id, title: p.title, body: p.body, tag: p.tag || 'question' })} aria-label="تعديل" className="rounded-lg p-1.5 text-[#168B78]"><Edit3 size={14} /></button>}
                    {(isOwner || isAdminUser) && <button onClick={() => deleteItem('post', p.id)} aria-label="حذف" className="rounded-lg p-1.5 text-red-500"><Trash2 size={14} /></button>}
                    <button onClick={() => setReportTarget({ targetType: 'post', postId: p.id })} aria-label="إبلاغ" className="rounded-lg p-1.5 text-slate-400 hover:text-amber-600"><Flag size={14} /></button>
                  </div>
                </div>

                {editingPost?.id === p.id ? (
                  <div className="space-y-2 rounded-2xl bg-[#F7F8F4] p-3 dark:bg-[#0B2529]">
                    <input value={editingPost.title} onChange={e => setEditingPost(x => ({ ...x, title: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs font-bold dark:border-[#1E4D54] dark:bg-[#103238]" />
                    <textarea rows={3} value={editingPost.body} onChange={e => setEditingPost(x => ({ ...x, body: e.target.value }))} className="w-full rounded-xl border border-softgray bg-white px-3 py-1.5 text-xs dark:border-[#1E4D54] dark:bg-[#103238]" />
                    <div className="flex gap-2">
                      <button onClick={saveOwnEdit} disabled={busy} className="rounded-xl bg-[#168B78] px-3 py-1.5 text-xs font-bold text-white">حفظ</button>
                      <button onClick={() => setEditingPost(null)} className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h4 className="text-sm font-bold text-[#123F46] dark:text-white">{p.title}</h4>
                    <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300 whitespace-pre-line">{p.body}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <button onClick={() => handleVote('post', p.id, null, 1)} className={'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold ' + (myV === 1 ? 'bg-[#168B78] text-white' : 'bg-[#F7F8F4] text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>
                    <ThumbsUp size={13} />{p.likesCount || 0}
                  </button>
                  <button onClick={() => handleVote('post', p.id, null, -1)} className={'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold ' + (myV === -1 ? 'bg-red-600 text-white' : 'bg-[#F7F8F4] text-slate-600 dark:bg-[#0B2529] dark:text-slate-300')}>
                    <ThumbsDown size={13} />{p.dislikesCount || 0}
                  </button>
                  <button onClick={() => toggleComments(p.id)} className="inline-flex items-center gap-1 rounded-xl bg-[#F7F8F4] px-3 py-1.5 font-bold text-[#123F46] dark:bg-[#0B2529] dark:text-white">
                    <MessageSquare size={13} />التعليقات ({p.commentsCount || 0})
                  </button>
                  {p.acceptedCommentId && <span className="inline-flex items-center gap-1 rounded-full bg-emerald/15 px-2.5 py-1 text-[10px] font-bold text-[#168B78]"><Award size={12} />محلولة ✓</span>}
                </div>

                {openPostId === p.id && (
                  <div className="mt-2 space-y-2 border-t border-softgray pt-3 dark:border-[#1E4D54]">
                    {cmts.map(c => {
                      const cVote = myVotes[`comment_${c.id}`] || 0
                      const isBest = p.acceptedCommentId === c.id || c.isAccepted
                      return (
                        <div key={c.id} className={'rounded-2xl p-3 text-xs space-y-1.5 ' + (isBest ? 'border border-[#168B78] bg-emerald/10' : 'bg-[#F7F8F4] dark:bg-[#0B2529]')}>
                          <div className="flex items-center justify-between gap-2">
                            <button onClick={() => openUserModal(c.uid, c.authorName, c.authorAvatar, c.authorIsPro)} className="flex items-center gap-1.5 text-right">
                              <AvatarSvg avatarId={c.authorAvatar} isOfficial={c.isOfficialRafeeq} isPro={c.authorIsPro} size="sm" />
                              <span className="font-bold hover:underline">{c.authorName}</span>
                              {c.isOfficialRafeeq && <span className="inline-flex items-center gap-0.5 rounded-full bg-[#123F46] px-1.5 py-0.5 text-[9px] font-bold text-[#F4B942]"><BadgeCheck size={10} />موثّق</span>}
                              {!c.isOfficialRafeeq && c.authorIsPro && <span className="rounded-full bg-[#123F46] px-1.5 py-0.5 text-[9px] font-bold text-[#F4B942]">PRO</span>}
                              {isBest && <span className="rounded-full bg-[#168B78] px-2 py-0.5 text-[9px] font-bold text-white">أفضل إجابة ✓</span>}
                            </button>
                            <div className="flex items-center gap-1">
                              {(user?.uid === c.uid || isAdminUser) && <button onClick={() => deleteItem('comment', p.id, c.id)} className="text-red-500"><Trash2 size={12} /></button>}
                              <button onClick={() => setReportTarget({ targetType: 'comment', postId: p.id, commentId: c.id })} className="text-slate-400"><Flag size={12} /></button>
                            </div>
                          </div>
                          <p className="leading-6">{c.body}</p>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <button onClick={() => handleVote('comment', p.id, c.id, 1)} className={'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ' + (cVote === 1 ? 'bg-[#168B78] text-white' : 'bg-white dark:bg-[#103238]')}>
                              <ThumbsUp size={11} />{c.likesCount || 0}
                            </button>
                            <button onClick={() => handleVote('comment', p.id, c.id, -1)} className={'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ' + (cVote === -1 ? 'bg-red-600 text-white' : 'bg-white dark:bg-[#103238]')}>
                              <ThumbsDown size={11} />{c.dislikesCount || 0}
                            </button>
                            {(isOwner || isAdminUser) && !isBest && (
                              <button onClick={() => markBest(p.id, c.id)} className="rounded-lg bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900">تعيين كأفضل إجابة (+20 نقطة)</button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    {user?.email && !p.locked && (
                      <div className="flex gap-2">
                        <input value={commentDraft[p.id] || ''} onChange={e => setCommentDraft(d => ({ ...d, [p.id]: e.target.value }))} placeholder="اكتب ردك أو نصيحتك..." className="flex-1 rounded-xl border border-softgray bg-[#F7F8F4] px-3 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]" />
                        <button onClick={() => submitComment(p.id)} disabled={busy} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3.5 py-2 text-xs font-bold text-white"><Send size={13} />رد</button>
                      </div>
                    )}
                    {p.locked && <p className="text-[11px] font-bold text-slate-500">تم إغلاق التعليقات على هذه المشاركة.</p>}
                  </div>
                )}
              </div>
            )
          })}
          {hasMore && <button onClick={() => loadFeed(false)} className="w-full rounded-2xl bg-white py-3 text-xs font-bold text-[#168B78] shadow-sm dark:bg-[#103238]">تحميل مشاركات أقدم</button>}
        </div>
      )}

      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onClick={() => setProfileModal(null)}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-[#103238] space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <AvatarSvg avatarId={profileModal.avatarId} isPro={profileModal.isPro} size="lg" />
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-bold">{profileModal.displayName || 'مستخدم رفيق'} {profileModal.isPro && <span className="rounded bg-[#123F46] px-1.5 py-0.5 text-[9px] text-[#F4B942]">PRO</span>}</h3>
                  {(() => { const tr = getTierForPoints(profileModal.points || 0); return <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tr.bg} ${tr.text}`}>{tr.label} · {profileModal.points || 0} نقطة</span> })()}
                </div>
              </div>
              <button onClick={() => setProfileModal(null)} aria-label="إغلاق"><X size={17} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F7F8F4] p-3 text-center text-xs dark:bg-[#0B2529]">
              <div><div className="font-extrabold text-[#168B78]">{profileModal.postsCount || 0}</div><div className="text-[10px] text-slate-500">مشاركات</div></div>
              <div><div className="font-extrabold text-[#168B78]">{profileModal.commentsCount || 0}</div><div className="text-[10px] text-slate-500">تعليقات</div></div>
              <div><div className="font-extrabold text-[#F4B942]">{profileModal.bestAnswersCount || 0}</div><div className="text-[10px] text-slate-500">أفضل إجابة</div></div>
            </div>
            {!!(profileModal.badges || []).length && (
              <div className="flex flex-wrap gap-1.5">
                {profileModal.badges.map(b => BADGE_DEFS[b] && <span key={b} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${BADGE_DEFS[b].color}`}>{BADGE_DEFS[b].label}</span>)}
              </div>
            )}
            {!!profileModal.posts?.length && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold">آخر المشاركات:</p>
                {profileModal.posts.map(up => (
                  <div key={up.id} className="rounded-xl bg-[#F7F8F4] px-3 py-2 text-[11px] dark:bg-[#0B2529]">
                    <p className="font-bold truncate">{up.title}</p>
                    <p className="text-slate-500">{up.likesCount || 0} إعجاب · {up.commentsCount || 0} تعليق</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-[#103238] space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-amber-600" />إبلاغ عن مخالفة</h3>
            <select value={reportReason} onChange={e => setReportReason(e.target.value)} className="w-full rounded-xl border border-softgray bg-[#F7F8F4] px-3 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
              {REPORT_REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <div className="flex gap-2">
              <button onClick={sendReport} className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white">إرسال البلاغ</button>
              <button onClick={() => setReportTarget(null)} className="flex-1 rounded-xl bg-slate-100 py-2 text-xs font-bold dark:bg-slate-700">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
