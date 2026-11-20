import { useModal } from './utils/useModal'
import { apiUrl } from './utils/apiBase'
import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { AVATAR_FRAMES, AVATARS, BADGE_DEFS, getTierForPoints, PRO_NAME_COLORS, SPECIAL_EMOTES, STAFF_TAG_SUGGESTIONS } from './utils/communityProfile'
import { DEFAULT_BLOCKED_WORDS } from './utils/profanityFilter'
import AvatarSvg from './components/AvatarSvg'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-navy dark:border-night-line dark:bg-night dark:text-line'

export default function AdminCommunity({ onInspectUser }) {
  const [sub, setSub] = useState('posts')
  const [posts, setPosts] = useState([])
  const [reports, setReports] = useState([])
  const [profiles, setProfiles] = useState([])
  const [modLogs, setModLogs] = useState([])
  const [blockedText, setBlockedText] = useState(DEFAULT_BLOCKED_WORDS.join(', '))
  const [whitelistText, setWhitelistText] = useState('')
  const [reservedText, setReservedText] = useState('rafeeq, admin, support, owner, staff, mod, moderator, official')
  const [usersMap, setUsersMap] = useState({})
  const [q, setQ] = useState('')
  const [editId, setEditId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [selectedUid, setSelectedUid] = useState('')
  const [postFilter, setPostFilter] = useState('all')
  const [editUser, setEditUser] = useState(null) // { uid, displayName, username, avatarId, points, manualBadges, customTag, nameColor }
  const [dmTarget, setDmTarget] = useState(null) // { uid, email, name, body }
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
        if (Array.isArray(md.reservedUsernames)) setReservedText(md.reservedUsernames.join(', '))
      }
      setModLogs(mlSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useModal(!!editUser,()=>setEditUser(null))
  useModal(!!dmTarget,()=>setDmTarget(null))
  useEffect(() => {
    getDocs(query(collection(db, 'userReports'), orderBy('createdAt', 'desc'), limit(30))).then(s => setReports(s.docs.map(d => ({ id: d.id, ...d.data() })))).catch(() => {});
    loadAll() }, [])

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
    const reservedUsernames = reservedText.split(/[,\n،]+/).map(x => x.trim()).filter(Boolean)
    if (await callAdmin({ action: 'admin_update_moderation', blockedWords, whitelistWords, reservedUsernames })) {
      setMsg('تم حفظ الكلمات المحظورة، القائمة البيضاء، واليوزرات المحجوزة.')
    }
  }

  const saveUserEdit = async () => {
    if (!editUser) return
    const ok = await callAdmin({
      action: 'admin_update_user',
      targetUid: editUser.uid,
      displayName: editUser.displayName,
      username: editUser.username,
      avatarId: editUser.avatarId,
      points: Number(editUser.points) || 0,
      manualBadges: editUser.manualBadges || [],
      customTag: editUser.customTag?.label ? editUser.customTag : null,
      nameColor: editUser.nameColor || ''
    })
    if (ok) { setEditUser(null); setMsg('تم تحديث بيانات العضو ومنشوراته بنجاح.') }
  }

  const sendDirectDm = async () => {
    if (!dmTarget || !dmTarget.body?.trim()) return
    const ok = await callAdmin({
      action: 'admin_dm_user',
      targetUid: dmTarget.uid,
      targetEmail: dmTarget.email,
      targetName: dmTarget.name,
      body: dmTarget.body
    })
    if (ok) { setDmTarget(null); setMsg('تم إرسال الرسالة المباشرة للمستخدم بنجاح.') }
  }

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
    <div className="space-y-4">
      <div className={card + ' flex flex-wrap items-center justify-between gap-2'}>
        <div>
          <h2 className="font-bold">إدارة المجتمع وقاعدة بيانات الأعضاء</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">تحكم كامل في البوستات، اليوزرنيم، البادجات، التاجات المخصصة، أفاتارات VIP، ومراسلة الأعضاء.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['posts', `البوستات (${posts.length})`],
            ['reports', `البلاغات (${reports.filter(r => r.status === 'open').length})`],
            ['users', `الأعضاء (${profiles.length})`],
            ['moderation', `الفلاتر والمحجوز (${modLogs.length})`]
          ].map(([k, l]) => (
            <button key={k} onClick={() => setSub(k)} className={'rounded-xl px-3 py-1.5 text-xs font-bold ' + (sub === k ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-night')}>{l}</button>
          ))}
        </div>
      </div>

      {sub !== 'moderation' && (
        <div className="flex gap-2">
          <input className={inp} placeholder="ابحث بالاسم، @username، البريد، UID، أو محتوى البوست..." value={q} onChange={e => setQ(e.target.value)} />
          {selectedUid && <button onClick={() => setSelectedUid('')} className="shrink-0 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">إلغاء فلتر العضو</button>}
        </div>
      )}

      {msg && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{msg}</p>}

      {sub === 'posts' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[['all', 'كل البوستات'], ['hold', 'معلّق للمراجعة (' + posts.filter(p => p.status === 'hold').length + ')'], ['active', 'منشور'], ['hidden', 'مخفي']].map(([fk, fl]) => (
              <button key={fk} onClick={() => setPostFilter(fk)} className={'rounded-xl px-2.5 py-1 text-[11px] font-bold ' + (postFilter === fk ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{fl}</button>
            ))}
          </div>
          {filteredPosts.map(p => (
            <div key={p.id} className={card + ' space-y-2 text-xs'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <button type="button" onClick={() => onInspectUser?.(p.uid)} className="font-bold text-brand hover:underline">{p.authorName}</button> {p.authorUsername && <span className="text-slate-400" dir="ltr">@{p.authorUsername}</span>} · <span className="text-slate-500">{p.room}</span> · <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-night">{p.status}</span>
                  {p.pinned && <span className="mr-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">مثبت</span>}
                  {p.locked && <span className="mr-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">مغلق</span>}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button onClick={() => callAdmin({ action: 'admin_pin_lock', postId: p.id, pinned: !p.pinned })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">{p.pinned ? 'إلغاء التثبيت' : 'تثبيت'}</button>
                  <button onClick={() => callAdmin({ action: 'admin_pin_lock', postId: p.id, locked: !p.locked })} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">{p.locked ? 'فتح التعليقات' : 'قفل التعليقات'}</button>
                  {p.status==='active'&&<button type="button" onClick={async()=>{
                    if(await callAdmin({action:'points_knowledge_stage',reference:p.id}))setMsg('المرجع وصل لرادار الأسرة للمراجعة، من غير نشر نص المشاركة.')
                  }} className="rounded-lg bg-mint-wash px-2.5 py-1 font-bold text-brand dark:bg-brand/20 dark:text-mint">ترشيح للرادار</button>}
                  <button onClick={() => { setEditId(p.id); setEditTitle(p.title); setEditBody(p.body) }} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">تعديل</button>
                  {p.status==='active'&&!p.qualifiedAt&&<button type="button" onClick={()=>{if(window.confirm('اعتماد المنشور كمساهمة مفيدة؟'))callAdmin({action:'points_post_award',reference:p.id})}} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد مساهمة</button>}
                  {p.status !== 'active' && <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'active' })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">إظهار</button>}
                  {p.status === 'active' && <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'hidden' })} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">إخفاء</button>}
                  <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: 'post', postId: p.id, status: 'deleted' })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حذف</button>
                </div>
              </div>
              {editId === p.id ? (
                <div className="space-y-2 pt-1">
                  <input className={inp} value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                  <textarea className={inp} rows={3} value={editBody} onChange={e => setEditBody(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={async () => { if (await callAdmin({ action: 'admin_edit', targetType: 'post', postId: p.id, title: editTitle, body: editBody })) setEditId(null) }} className="rounded-xl bg-brand px-3 py-1.5 font-bold text-white">حفظ التعديل</button>
                    <button onClick={() => setEditId(null)} className="rounded-xl bg-slate-100 px-3 py-1.5 font-bold dark:bg-night">إلغاء</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold text-sm">{p.deletedByUser && <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">حذفه المستخدم ({String(p.deletedAt||"").slice(0,10)})</span>}{p.title}</p>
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
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] dark:bg-night">{r.status}</span>
              </div>
              <p className="rounded-xl bg-slate-50 p-2 dark:bg-night">{r.preview}</p>
              <div className="flex flex-wrap gap-1.5">
                {r.reason==='misleading'&&r.status==='open'&&<button type="button" onClick={()=>{if(window.confirm('تأكيد إن البلاغ كشف معلومة غلط؟'))callAdmin({action:'points_report_award',reference:r.id})}} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد البلاغ</button>}
                <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: r.targetType, postId: r.postId, commentId: r.commentId, status: 'deleted', reportId: r.id })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حذف المحتوى</button>
                <button onClick={() => callAdmin({ action: 'admin_moderate', targetType: r.targetType, postId: r.postId, commentId: r.commentId, status: 'active', reportId: r.id })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">تجاهل البلاغ وإظهار</button>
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
                      <p className="font-bold">
                        {pr.displayName || u.name || 'مستخدم'} {pr.username && <span className="text-slate-400 font-normal" dir="ltr">@{pr.username}</span>} {pr.isPro && <span className="rounded bg-nile px-1.5 py-0.5 text-[9px] text-brass">PRO</span>}
                        {pr.customTag?.label && <span className="mr-1 rounded-full px-2 py-0.5 text-[9px]" style={{ backgroundColor: pr.customTag.bg, color: pr.customTag.text }}>{pr.customTag.label}</span>}
                        {' · '}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] ${tr.bg} ${tr.text}`}>{tr.label} ({pr.points || 0} ن)</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">{u.email || uid} · انضم: {u.firstSeen ? u.firstSeen.slice(0, 10) : (pr.createdAt ? pr.createdAt.slice(0, 10) : '—')}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button onClick={() => setEditUser({ uid, displayName: pr.displayName || '', username: pr.username || '', avatarId: pr.avatarId || 'av_1', points: pr.points || 0, manualBadges: pr.manualBadges || [], customTag: pr.customTag || { label: '', bg: '#123F46', text: '#F4B942' }, nameColor: pr.nameColor || '' })} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">تعديل كامل / VIP</button>
                    <button onClick={() => callAdmin({ action: 'admin_grant_pro', targetUid: uid, days: 30 })} className="rounded-lg bg-nile px-2.5 py-1 font-bold text-brass">تفعيل Pro 30ي</button>
                    <button onClick={() => setDmTarget({ uid, email: u.email || '', name: pr.displayName || '', body: '' })} className="rounded-lg bg-sky-100 px-2.5 py-1 font-bold text-sky-900 dark:bg-sky-900/40 dark:text-sky-200">رسالة للعضو</button>
                    <button onClick={() => { setSelectedUid(uid); setSub('posts') }} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night">مشاركاته ({pr.postsCount || 0})</button>
                    {pr.banned || pr.mutedUntil ? (
                      <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: uid, mode: 'unban' })} className="rounded-lg bg-emerald/15 px-2.5 py-1 font-bold text-brand">فك الحظر</button>
                    ) : (
                      <button onClick={() => callAdmin({ action: 'admin_ban', targetUid: uid, mode: 'ban', reason: 'مخالفة قواعد المجتمع' })} className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white">حظر</button>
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
            <textarea rows={3} className={inp} value={blockedText} onChange={e => setBlockedText(e.target.value)} />
            <h3 className="font-bold text-sm">القائمة البيضاء / الاستثناءات (White List)</h3>
            <textarea rows={2} className={inp} placeholder="كلمات مسموحة حتى لو تشابهت..." value={whitelistText} onChange={e => setWhitelistText(e.target.value)} />
            <h3 className="font-bold text-sm">اليوزرات المحجوزة للإدارة فقط (Reserved Usernames)</h3>
            <textarea rows={2} className={inp} dir="ltr" placeholder="rafeeq, admin, support, jimmy..." value={reservedText} onChange={e => setReservedText(e.target.value)} />
            <button onClick={saveModerationWords} className="rounded-xl bg-brand px-4 py-2 font-bold text-white">حفظ القوائم</button>
          </div>
          <div className={card + ' space-y-2 text-xs'}>
            <h3 className="font-bold text-sm">محاولات النشر المرفوضة تلقائياً ({modLogs.length})</h3>
            {modLogs.map(ml => (
              <div key={ml.id} className="rounded-xl bg-slate-50 p-2.5 dark:bg-night">
                <p className="font-bold text-red-600">كلمة مطابقة: {ml.matchedWord} · ({ml.type})</p>
                <p className="text-slate-600 dark:text-slate-300">{ml.preview}</p>
                <p className="text-[10px] text-slate-400" dir="ltr">{ml.email} · {ml.ts}</p>
              </div>
            ))}
            {!modLogs.length && <p className="text-slate-500">لا توجد محاولات مرفوضة مسجلة.</p>}
          </div>
        </div>
      )}

      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3 text-xs">
            <h3 className="text-sm font-bold">تحكم كامل في العضو ({editUser.displayName || editUser.uid})</h3>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="mb-1 block font-bold">الاسم الظاهر</label><input className={inp} value={editUser.displayName} onChange={e => setEditUser(x => ({ ...x, displayName: e.target.value }))} /></div>
              <div><label className="mb-1 block font-bold">اليوزرنيم (@username)</label><input className={inp} dir="ltr" value={editUser.username} onChange={e => setEditUser(x => ({ ...x, username: e.target.value }))} /></div>
              <div><label className="mb-1 block font-bold">النقاط</label><input type="number" className={inp} value={editUser.points} onChange={e => setEditUser(x => ({ ...x, points: e.target.value }))} /></div>
              <div>
                <label className="mb-1 block font-bold">لون الاسم المتوهج</label>
                <select className={inp} value={editUser.nameColor} onChange={e => setEditUser(x => ({ ...x, nameColor: e.target.value }))}>
                  {PRO_NAME_COLORS.map(c => <option key={c.id} value={c.hex}>{c.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <p className="mb-1 font-bold">تاج مخصص (بألوان مثل رتب ديسكورد):</p>
              <div className="mb-1.5 flex flex-wrap gap-1">
                {STAFF_TAG_SUGGESTIONS.map(tg => (
                  <button key={tg.label} type="button" onClick={() => setEditUser(x => ({ ...x, customTag: { ...tg } }))} className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: tg.bg, color: tg.text }}>{tg.label}</button>
                ))}
                <button type="button" onClick={() => setEditUser(x => ({ ...x, customTag: { label: '', bg: '#123F46', text: '#F4B942' } }))} className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold dark:bg-slate-700">مسح التاج</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input className={inp} placeholder="نص التاج (مثلاً: فريق رفيق)" value={editUser.customTag?.label || ''} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), label: e.target.value } }))} />
                <input type="color" className="h-9 w-full rounded-xl" value={editUser.customTag?.bg || '#123F46'} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), bg: e.target.value } }))} title="لون الخلفية" />
                <input type="color" className="h-9 w-full rounded-xl" value={editUser.customTag?.text || '#F4B942'} onChange={e => setEditUser(x => ({ ...x, customTag: { ...(x.customTag || {}), text: e.target.value } }))} title="لون الخط" />
              </div>
            </div>

            <div>
              <p className="mb-1 font-bold">البادجات اليدوية:</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(BADGE_DEFS).map(b => {
                  const has = (editUser.manualBadges || []).includes(b.id)
                  return (
                    <button key={b.id} type="button" onClick={() => setEditUser(x => ({ ...x, manualBadges: has ? x.manualBadges.filter(i => i !== b.id) : [...(x.manualBadges || []), b.id] }))} className={'rounded-full px-2.5 py-1 text-[10px] font-bold border ' + (has ? 'border-brand ring-2 ring-brand/40 ' + b.color : 'border-slate-300 opacity-60')}>
                      {has ? '✓ ' : '+ '}{b.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="mb-1 font-bold">اختيار أي أفاتار (يشمل أفاتارات VIP المخفية):</p>
              <div className="grid max-h-36 grid-cols-6 gap-1.5 overflow-y-auto p-1">
                {AVATARS.map(a => (
                  <button key={a.id} type="button" onClick={() => setEditUser(x => ({ ...x, avatarId: a.id }))} className={'flex flex-col items-center rounded-xl p-1 ' + (editUser.avatarId === a.id ? 'ring-2 ring-brand bg-emerald/10' : '')}>
                    <AvatarSvg avatarId={a.id} isPro={a.proOnly} size="sm" />
                    {a.vipOnly && <span className="mt-0.5 rounded bg-fuchsia-700 px-1 text-[8px] font-bold text-white">VIP</span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={saveUserEdit} className="flex-1 rounded-xl bg-brand py-2 font-bold text-white">حفظ التعديلات</button>
              <button onClick={() => setEditUser(null)} className="flex-1 rounded-xl bg-slate-200 py-2 font-bold dark:bg-slate-700">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {dmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-night-2 space-y-3 text-xs">
            <h3 className="text-sm font-bold">إرسال رسالة مباشرة إلى {dmTarget.name || dmTarget.email}</h3>
            <textarea rows={4} className={inp} placeholder="اكتب رسالتك (هتوصله في تذاكر الدعم ويقدر يرد عليك)..." value={dmTarget.body} onChange={e => setDmTarget(d => ({ ...d, body: e.target.value }))} />
            <div className="flex gap-2">
              <button onClick={sendDirectDm} className="flex-1 rounded-xl bg-brand py-2 font-bold text-white">إرسال</button>
              <button onClick={() => setDmTarget(null)} className="flex-1 rounded-xl bg-slate-200 py-2 font-bold dark:bg-slate-700">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
