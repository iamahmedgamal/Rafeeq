import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { auth, db } from './firebase'
import { BADGE_DEFS, getTierForPoints } from './utils/communityProfile'
import { DEFAULT_BLOCKED_WORDS } from './utils/profanityFilter'
import AvatarSvg from './components/AvatarSvg'

const card = 'rounded-2xl bg-white p-4 shadow-sm dark:bg-[#103238]'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]'

export default function AdminCommunity() {
  const [sub, setSub] = useState('posts')
  const [posts, setPosts] = useState([])
  const [reports, setReports] = useState([])
  const [profiles, setProfiles] = useState([])
  const [modLogs, setModLogs] = useState([])
  const [blockedText, setBlockedText] = useState(DEFAULT_BLOCKED_WORDS.join(', '))
  const [whitelistText, setWhitelistText] = useState('')
  const [usersMap, setUsersMap] = useState({})
  const [q, setQ] = useState('')
  const [editId, setEditId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [selectedUid, setSelectedUid] = useState('')
  const [postFilter, setPostFilter] = useState('all')
  const [msg, setMsg] = useState('')

  const loadAll = async () => {
    try {
      const [pSnap, rSnap, prSnap, uSnap, mSnap, mlSnap] = await Promise.all([
        getDocs(query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(80))),
        getDocs(query(collection(db, 'communityReports'), orderBy('ts', 'desc'), limit(80))),
        getDocs(query(collection(db, 'communityProfiles'), orderBy('points', 'desc'), limit(150))),
        getDocs(query(collection(db, 'users'), limit(150))),
        getDoc(doc(db, 'settings', 'moderation')),
        getDocs(query(collection(db, 'communityModerationLogs'), orderBy('ts', 'desc'), limit(40)))
      ])
      setPosts(pSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setReports(rSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setProfiles(prSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      const um = {}
      uSnap.docs.forEach(d => { um[d.id] = d.data() })
      setUsersMap(um)
      if (mSnap.exists()) {
        const md = mSnap.data()
        if (Array.isArray(md.blockedWords)) setBlockedText(md.blockedWords.join(', '))
        if (Array.isArray(md.whitelistWords)) setWhitelistText(md.whitelistWords.join(', '))
      }
      setModLogs(mlSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { loadAll() }, [])

  const callAdmin = async payload => {
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify(payload)
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setMsg(j.error || 'فشل التنفيذ'); return false }
      await loadAll()
      return true
    } catch (e) {
      setMsg(e.message)
      return false
    }
  }

  const saveModerationWords = async () => {
    const blockedWords = blockedText.split(/[,\n،]+/).map(x => x.trim()).filter(Boolean)
    const whitelistWords = whitelistText.split(/[,\n،]+/).map(x => x.trim()).filter(Boolean)
    if (await callAdmin({ action: 'admin_update_moderation', blockedWords, whitelistWords })) {
      setMsg('تم حفظ قائمة الكلمات المحظورة والقائمة البيضاء بنجاح.')
    }
  }

  const nq = q.trim().toLowerCase()
  const filteredPosts = posts.filter(p =>
    (postFilter === 'all' || p.status === postFilter) &&
    (!selectedUid || p.uid === selectedUid) &&
    (!nq || `${p.title || ''} ${p.body || ''} ${p.authorName || ''} ${p.uid || ''}`.toLowerCase().includes(nq))
  )
  const filteredProfiles = profiles.filter(pr => {
    const u = usersMap[pr.id || pr.uid] || {}
    return !nq || `${pr.displayName || ''} ${u.email || ''} ${pr.id || ''}`.toLowerCase().includes(nq)
  })

  return (
    <div className="space-y-4">
      <div className={card + ' flex flex-wrap items-center justify-between gap-2'}>
        <div>
          <h2 className="font-bold">إدارة المجتمع وقاعدة بيانات الأعضاء</h2>
          <p className="text-xs text-slate-500">تحكم كامل في البوستات، التثبيت/القفل، فلتر الكلمات، والبلاغات.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['posts', `البوستات (${posts.length})`],
            ['reports', `البلاغات (${reports.filter(r => r.status === 'open').length})`],
            ['users', `الأعضاء (${profiles.length})`],
            ['moderation', `فلتر الكلمات (${modLogs.length})`]
          ].map(([k, l]) => (
            <button key={k} onClick={() => setSub(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold ' + (sub === k ? 'bg-[#168B78] text-white' : 'bg-slate-100 dark:bg-[#0B2529]')}>{l}</button>
          ))}
        </div>
      </div>

      {sub !== 'moderation' && (
        <div className="flex gap-2">
          <input className={inp} placeholder="ابحث بالاسم، البريد، UID، أو محتوى البوست..." value={q} onChange={e => setQ(e.target.value)} />
          {selectedUid && <button onClick={() => setSelectedUid('')} className="shrink-0 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">إلغاء فلتر العضو</button>}
        </div>
      )}

      {msg && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">{msg}</p>}

      {sub === 'posts' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[['all', 'كل البوستات'], ['hold', 'معلّق للمراجعة (' + posts.filter(p => p.status === 'hold').length + ')'], ['active', 'منشور'], ['hidden', 'مخفي']].map(([fk, fl]) => (
              <button key={fk} onClick={() => setPostFilter(fk)} className={'rounded-xl px-2.5 py-1 text-[11px] font-bold ' + (postFilter === fk ? 'bg-[#123F46] text-white dark:bg-[#168B78]' : 'bg-white text-slate-600 dark:bg-[#103238] dark:text-slate-300')}>{fl}</button>
            ))}
          </div>
          {filteredPosts.map(p => (
            <div key={p.id} className={card + ' space-y-2 text-xs'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold">{p.authorName}</span> · <span className="text-slate-500">{p.room}</span> · <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-[#0B2529]">{p.status}</span>
                  {p.pinned && <span className="mr-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">مثبت</span>}
                  {p.locked && <span className="mr-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">مغلق</span>}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button onClick={() => callAdmin({ action: 'admin_pin_lock', postId: p.id, pinned: !p.pinned })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">{p.pinned ? 'إلغاء التثبيت' : 'تثبيت'}</button>
                  <button onClick={() => callAdmin({ action: 'admin_pin_lock', postId: p.id, locked: !p.locked })} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-[#0B2529]">{p.locked ? 'فتح التعليقات' : 'قفل التعليقات'}</button>
                  <button onClick={() => { setEditId(p.id); setEditTitle(p.title); setEditBody(p.body) }} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-[#0B2529]">تعديل</button>
                  {p.status !== 'active' && <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'active' })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-[#168B78]">إظهار</button>}
                  {p.status === 'active' && <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'hidden' })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">إخفاء</button>}
                  <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'deleted' })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حذف</button>
                </div>
              </div>
              {editId === p.id ? (
                <div className="space-y-2 pt-1">
                  <input className={inp} value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                  <textarea className={inp} rows={3} value={editBody} onChange={e => setEditBody(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={async () => { if (await callAdmin({ action: 'admin_edit', targetType: 'post', postId: p.id, title: editTitle, body: editBody })) setEditId(null) }} className="rounded-xl bg-[#168B78] px-3 py-1.5 font-bold text-white">حفظ التعديل</button>
                    <button onClick={() => setEditId(null)} className="rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-[#0B2529]">إلغاء</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold text-sm">{p.title}</p>
                  <p className="text-slate-600 dark:text-slate-300">{p.body}</p>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {sub === 'reports' && (
        <div className="space-y-2.5">
          {reports.map(r => (
            <div key={r.id} className={card + ' space-y-2 text-xs'}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-red-600">{r.reason} · ({r.targetType})</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] dark:bg-[#0B2529]">{r.status}</span>
              </div>
              <p className="rounded-xl bg-slate-50 p-2 dark:bg-[#0B2529]">{r.preview}</p>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: r.targetType, postId: r.postId, commentId: r.commentId, status: 'deleted', reportId: r.id })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حذف المحتوى</button>
                <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: r.targetType, postId: r.postId, commentId: r.commentId, status: 'active', reportId: r.id })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-[#168B78]">تجاهل البلاغ وإظهار</button>
                {r.targetAuthorUid && (
                  <>
                    <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: r.targetAuthorUid, mode: 'mute_24h', reason: r.reason })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">كتم 24 ساعة</button>
                    <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: r.targetAuthorUid, mode: 'ban', reason: r.reason })} className="rounded-lg bg-navy px-2.5 py-1 font-bold text-white">حظر نهائي</button>
                  </>
                )}
              </div>
            </div>
          ))}
          {!reports.length && <p className={card + ' text-xs text-slate-500'}>لا توجد بلاغات حالياً.</p>}
        </div>
      )}

      {sub === 'users' && (
        <div className="space-y-2.5">
          {filteredProfiles.map(pr => {
            const uid = pr.id || pr.uid
            const u = usersMap[uid] || {}
            const tr = getTierForPoints(pr.points || 0)
            return (
              <div key={uid} className={card + ' space-y-2 text-xs'}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AvatarSvg avatarId={pr.avatarId} isPro={pr.isPro} size="sm" />
                    <div>
                      <p className="font-bold">{pr.displayName || u.name || 'مستخدم'} {pr.isPro && <span className="rounded bg-[#123F46] px-1.5 py-0.5 text-[9px] text-[#F4B942]">PRO</span>} · <span className={`rounded-full px-2 py-0.5 text-[10px] ${tr.bg} ${tr.text}`}>{tr.label} ({pr.points || 0} ن)</span></p>
                      <p className="text-[11px] text-slate-500" dir="ltr">{u.email || uid} · انضم: {u.firstSeen ? u.firstSeen.slice(0, 10) : (pr.createdAt ? pr.createdAt.slice(0, 10) : '—')}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button onClick={() => { setSelectedUid(uid); setSub('posts') }} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-[#0B2529]">مشاركاته ({pr.postsCount || 0})</button>
                    {pr.banned || pr.mutedUntil ? (
                      <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: uid, mode: 'unban' })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-[#168B78]">فك الحظر</button>
                    ) : (
                      <>
                        <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: uid, mode: 'mute_24h', reason: 'مراجعة الإدارة' })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">كتم 24س</button>
                        <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: uid, mode: 'ban', reason: 'مخالفة قواعد المجتمع' })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حظر</button>
                      </>
                    )}
                  </div>
                </div>
                {!!(pr.badges || []).length && (
                  <div className="flex flex-wrap gap-1">
                    {pr.badges.map(b => BADGE_DEFS[b] && <span key={b} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${BADGE_DEFS[b].color}`}>{BADGE_DEFS[b].label}</span>)}
                  </div>
                )}
              </div>
            )
          })}
          {!filteredProfiles.length && <p className={card + ' text-xs text-slate-500'}>لا يوجد أعضاء مطابقون للبحث.</p>}
        </div>
      )}

      {sub === 'moderation' && (
        <div className="space-y-3">
          <div className={card + ' space-y-2.5 text-xs'}>
            <h3 className="font-bold text-sm">قائمة الكلمات المحظورة (افصل بفاصلة)</h3>
            <textarea rows={4} className={inp} value={blockedText} onChange={e => setBlockedText(e.target.value)} />
            <h3 className="font-bold text-sm">القائمة البيضاء / الاستثناءات (White List)</h3>
            <textarea rows={2} className={inp} placeholder="كلمات مسموحة حتى لو تشابهت..." value={whitelistText} onChange={e => setWhitelistText(e.target.value)} />
            <button onClick={saveModerationWords} className="rounded-xl bg-[#168B78] px-4 py-2 font-bold text-white">حفظ القوائم</button>
          </div>
          <div className={card + ' space-y-2 text-xs'}>
            <h3 className="font-bold text-sm">محاولات النشر المرفوضة تلقائياً ({modLogs.length})</h3>
            {modLogs.map(ml => (
              <div key={ml.id} className="rounded-xl bg-slate-50 p-2.5 dark:bg-[#0B2529]">
                <p className="font-bold text-red-600">كلمة مطابقة: {ml.matchedWord} · ({ml.type})</p>
                <p className="text-slate-600 dark:text-slate-300">{ml.preview}</p>
                <p className="text-[10px] text-slate-400" dir="ltr">{ml.email} · {ml.ts}</p>
              </div>
            ))}
            {!modLogs.length && <p className="text-slate-500">لا توجد محاولات مرفوضة مسجلة.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
