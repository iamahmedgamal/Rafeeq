import { useEffect, useState } from 'react'
import { addDoc, arrayRemove, collection, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore'
import { Users, UserPlus, ShieldAlert, Pill, Trash2, Copy, Check, Crown } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { canManageFamily, checkDuplicateAdministration, FAMILY_ROLES } from '../utils/familySafety'

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  for (const b of bytes) out += chars[b % chars.length]
  return out
}

export default function FamilyHousehold({ activeChild, meds = [], isPro = false, onNotice }) {
  const [familyId, setFamilyId] = useState(() => { try { return localStorage.getItem('rfq_family_id') || '' } catch { return '' } })
  const [family, setFamily] = useState(null)
  const [medLogs, setMedLogs] = useState([])
  const [myUid, setMyUid] = useState('')
  const [myRole, setMyRole] = useState('husband')
  const [joinCode, setJoinCode] = useState('')
  const [inviteRole, setInviteRole] = useState('wife')
  const [generatedInvite, setGeneratedInvite] = useState('')
  const [copied, setCopied] = useState(false)

  const [selectedMedId, setSelectedMedId] = useState('')
  const [actualDose, setActualDose] = useState('')
  const [doseNote, setDoseNote] = useState('')
  const [dupWarning, setDupWarning] = useState(null)

  useEffect(() => {
    ensureAuth().then(u => setMyUid(u.uid)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!familyId) { setFamily(null); setMedLogs([]); return }
    const u1 = onSnapshot(doc(db, 'families', familyId), snap => {
      if (snap.exists()) setFamily({ id: snap.id, ...snap.data() })
      else {
        setFamily(null); setFamilyId('')
        try { localStorage.removeItem('rfq_family_id') } catch {}
        window.dispatchEvent(new Event('rfq_family_changed'))
      }
    }, () => {})
    const u2 = onSnapshot(query(collection(db, 'families', familyId, 'medLogs'), orderBy('administeredAt', 'desc')), snap => {
      setMedLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    }, () => {})
    return () => { u1(); u2() }
  }, [familyId])

  const myMemberRole = family?.members?.[myUid]?.role || null
  const isAdmin = canManageFamily(myMemberRole)

  const createFamily = async () => {
    try {
      const u = await ensureAuth()
      if (!u.email || u.isAnonymous) {
        onNotice?.('سجّل الدخول بحساب Google أولاً لإنشاء أسرة مشتركة.')
        return
      }
      const token = await u.getIdToken()
      const res = await fetch('/api/family', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'create_family', role: myRole })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        onNotice?.(data.error || 'تعذر إنشاء الأسرة — تأكد من تسجيل الدخول بجوجل واتصالك بالإنترنت.')
        return
      }
      setFamilyId(data.familyId)
      try { localStorage.setItem('rfq_family_id', data.familyId) } catch {}
      window.dispatchEvent(new Event('rfq_family_changed'))
      onNotice?.('تم إنشاء الأسرة المشتركة بنجاح. يمكنك الآن إنشاء كود دعوة لشريكك.')
    } catch {
      onNotice?.('تعذر إنشاء الأسرة — تأكد من اتصالك بالإنترنت.')
    }
  }

  const createInvite = async () => {
    if (!familyId || !isAdmin) return
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const code = genInviteCode()
      const res = await fetch('/api/family', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'create_invite', familyId, role: inviteRole, code })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        onNotice?.(data.error || 'تعذر إنشاء كود الدعوة.')
        return
      }
      setGeneratedInvite(data.code || code)
    } catch {
      onNotice?.('تعذر إنشاء كود الدعوة.')
    }
  }

  const acceptInvite = async e => {
    e.preventDefault()
    const code = joinCode.trim().toUpperCase()
    if (code.length < 6) return
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch('/api/family', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'accept_invite', code })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        onNotice?.(data.error || 'تعذر قبول الدعوة.')
        return
      }
      setFamilyId(data.familyId)
      setJoinCode('')
      try { localStorage.setItem('rfq_family_id', data.familyId) } catch {}
      window.dispatchEvent(new Event('rfq_family_changed'))
      onNotice?.(data.alreadyMember ? 'أنت عضو في هذه الأسرة بالفعل.' : 'تم الانضمام للأسرة المشتركة بنجاح.')
    } catch {
      onNotice?.('تعذر قبول الدعوة — تأكد من اتصالك بالإنترنت.')
    }
  }

  const revokeMember = async uid => {
    if (!isAdmin || uid === family?.ownerUid) return
    try {
      await updateDoc(doc(db, 'families', familyId), {
        memberUids: arrayRemove(uid)
      })
      await addDoc(collection(db, 'families', familyId, 'audit'), { action: 'member_revoked', targetUid: uid, by: myUid, ts: new Date().toISOString() })
      onNotice?.('تم إلغاء صلاحية العضو.')
    } catch {
      onNotice?.('تعذر إزالة العضو.')
    }
  }

  const logDose = async (force = false) => {
    const med = meds.find(m => m.id === selectedMedId) || meds[0]
    if (!med || !activeChild || !familyId) return
    const minInterval = Math.max(60, Math.round((Number(med.hrs) || 8) * 60 * 0.5))
    const dup = checkDuplicateAdministration(medLogs, activeChild.id, med.id, minInterval)
    if (dup.duplicate && !force) {
      setDupWarning(dup)
      return
    }
    setDupWarning(null)
    try {
      await addDoc(collection(db, 'families', familyId, 'medLogs'), {
        childId: activeChild.id,
        childName: activeChild.name,
        medId: med.id,
        medName: med.name,
        prescribedDose: med.dose || '',
        actualDose: actualDose.trim() || med.dose || '',
        administeredAt: new Date().toISOString(),
        administeredByUid: myUid,
        administeredByRole: FAMILY_ROLES[myMemberRole]?.label || 'ولي أمر',
        notes: doseNote.trim()
      })
      setActualDose(''); setDoseNote('')
      onNotice?.(`تم تسجيل جرعة ${med.name} لـ ${activeChild.name} وإشعار الأسرة.`)
    } catch {
      onNotice?.('تعذر تسجيل الجرعة في السجل المشترك.')
    }
  }

  return (
    <div className="space-y-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#123F46] dark:text-white">
          <Users size={17} className="text-[#168B78]" /> مشاركة العائلة (Family Pro)
        </h3>
        <div className="flex items-center gap-1.5">
          {isPro && <span className="inline-flex items-center gap-1 rounded-full bg-[#F4B942]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#123F46] dark:text-[#F4B942]"><Crown size={11} /> Pro عائلي</span>}
          {family && <span className="rounded-full bg-[#168B78]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#168B78] dark:text-[#BDE5D9]">{FAMILY_ROLES[myMemberRole]?.label || 'عضو'}</span>}
        </div>
      </div>

      <p className="rounded-2xl bg-[#F7F8F4] px-3 py-2 text-[11px] leading-5 text-slate-600 dark:bg-[#0B1215] dark:text-slate-300">
        ١. اضغط إنشاء كود دعوة وابعته لشريكك — ٢. شريكك يفتح «بيتك» ويدخل الكود — ٣. اشتراك Pro لفرد واحد فيكم بيفتح مزايا البرو للعائلة كلها تلقائياً.
      </p>

      {!family ? (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <select value={myRole} onChange={e => setMyRole(e.target.value)} className="rounded-xl border border-slate-200 bg-[#F7F8F4] px-3 py-2 dark:border-[#1E4D54] dark:bg-[#0B1215]">
              <option value="husband">دوري: الزوج</option>
              <option value="wife">دوري: الزوجة</option>
              <option value="parent">دوري: ولي أمر</option>
            </select>
            <button onClick={createFamily} className="rounded-xl bg-[#168B78] px-4 py-2 font-bold text-white">إنشاء أسرة مشتركة</button>
          </div>
          <form onSubmit={acceptInvite} className="flex gap-2">
            <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="أو أدخل كود الدعوة (8 حروف)" dir="ltr" className="flex-1 rounded-xl border border-slate-200 bg-[#F7F8F4] px-3 py-2 uppercase dark:border-[#1E4D54] dark:bg-[#0B1215]" />
            <button type="submit" className="rounded-xl bg-[#123F46] px-4 py-2 font-bold text-white">انضمام</button>
          </form>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {isAdmin && (
            <div className="rounded-2xl border border-slate-200/70 bg-[#F7F8F4] p-3 dark:border-[#1E4D54] dark:bg-[#0B1215]">
              <div className="flex flex-wrap items-center gap-2">
                <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 dark:border-[#1E4D54] dark:bg-[#111C21]">
                  {Object.entries(FAMILY_ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button onClick={createInvite} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-1.5 font-bold text-white">
                  <UserPlus size={13} /> إنشاء كود دعوة (24 ساعة)
                </button>
              </div>
              {generatedInvite && (
                <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-3 py-2 dark:bg-[#111C21]">
                  <span className="font-bold tracking-wider" dir="ltr">{generatedInvite}</span>
                  <button onClick={() => { navigator.clipboard?.writeText(generatedInvite); setCopied(true) }} className="inline-flex items-center gap-1 text-[#168B78] font-bold">
                    {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'اتنسخ' : 'نسخ'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1">
            <p className="font-bold">الأعضاء ({family.memberUids?.length || 0})</p>
            {(family.memberUids || []).map(uid => (
              <div key={uid} className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-1.5 dark:border-[#1E4D54]">
                <span>{family.members?.[uid]?.label || 'عضو'} {uid === myUid ? '(أنت)' : ''}</span>
                {isAdmin && uid !== family.ownerUid && (
                  <button onClick={() => revokeMember(uid)} className="text-coral" aria-label="إزالة"><Trash2 size={13} /></button>
                )}
              </div>
            ))}
          </div>

          {!!meds.length && activeChild && (
            <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-[#F7F8F4] p-3 dark:border-[#1E4D54] dark:bg-[#0B1215]">
              <p className="flex items-center gap-1.5 font-bold"><Pill size={14} className="text-coral" /> تسجيل إعطاء جرعة مشتركة لـ {activeChild.name}</p>
              <select value={selectedMedId || meds[0]?.id} onChange={e => setSelectedMedId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#111C21]">
                {meds.map(m => <option key={m.id} value={m.id}>{m.name} (المقررة: {m.dose || '—'})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input value={actualDose} onChange={e => setActualDose(e.target.value)} placeholder="الجرعة المعطاة فعلياً" className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#111C21]" />
                <input value={doseNote} onChange={e => setDoseNote(e.target.value)} placeholder="ملاحظة (اختياري)" className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#111C21]" />
              </div>
              {dupWarning && (
                <div className="rounded-xl border border-coral/50 bg-coral/15 p-2.5 text-[11px]">
                  <p className="flex items-center gap-1 font-bold text-coral"><ShieldAlert size={14} /> تنبيه تكرار الجرعة!</p>
                  <p className="mt-1">تم إعطاء هذا الدواء منذ {dupWarning.minutesAgo} دقيقة بواسطة ({dupWarning.lastLog?.administeredByRole}).</p>
                  <button onClick={() => logDose(true)} className="mt-1.5 rounded-lg bg-coral px-3 py-1 font-bold text-white">تأكيد التسجيل رغم ذلك</button>
                </div>
              )}
              <button onClick={() => logDose(false)} className="w-full rounded-xl bg-[#168B78] py-2 font-bold text-white">تسجيل الجرعة الآن</button>
            </div>
          )}

          {!!medLogs.length && (
            <div className="space-y-1.5">
              <p className="font-bold">الخط الزمني المشترك للجرعات</p>
              {medLogs.slice(0, 6).map(l => (
                <div key={l.id} className="rounded-xl border border-slate-200/70 px-3 py-2 dark:border-[#1E4D54]">
                  <p className="font-bold">{l.childName} — {l.medName} ({l.actualDose || l.prescribedDose})</p>
                  <p className="text-[11px] text-slate-500">بواسطة: {l.administeredByRole} · {new Date(l.administeredAt).toLocaleString('ar-EG')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
