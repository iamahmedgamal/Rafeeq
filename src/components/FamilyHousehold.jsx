import { useEffect, useState } from 'react'
import { addDoc, arrayRemove, arrayUnion, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { Users, UserPlus, ShieldAlert, Pill, Trash2, Copy, Check } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { canManageFamily, checkDuplicateAdministration, FAMILY_ROLES, isInviteValid } from '../utils/familySafety'

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export default function FamilyHousehold({ activeChild, meds = [], onNotice }) {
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
      else { setFamily(null); setFamilyId(''); try { localStorage.removeItem('rfq_family_id') } catch {} }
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
      const fid = 'fam_' + Date.now()
      await setDoc(doc(db, 'families', fid), {
        ownerUid: u.uid,
        memberUids: [u.uid],
        members: { [u.uid]: { role: myRole, label: FAMILY_ROLES[myRole]?.label || 'ولي أمر', joinedAt: new Date().toISOString() } },
        createdAt: serverTimestamp()
      })
      setFamilyId(fid)
      try { localStorage.setItem('rfq_family_id', fid) } catch {}
      onNotice?.('تم إنشاء الأسرة المشتركة بنجاح.')
    } catch {
      onNotice?.('تعذر إنشاء الأسرة — تأكد من تفعيل اشتراك Pro واتصالك بالإنترنت.')
    }
  }

  const createInvite = async () => {
    if (!familyId || !isAdmin) return
    try {
      const u = await ensureAuth()
      const code = genInviteCode()
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
      await setDoc(doc(db, 'familyInvites', code), {
        familyId,
        role: inviteRole,
        createdBy: u.uid,
        expiresAt,
        used: false,
        revoked: false
      })
      setGeneratedInvite(code)
      await addDoc(collection(db, 'families', familyId, 'audit'), { action: 'invite_created', role: inviteRole, by: u.uid, ts: serverTimestamp() })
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
      const invRef = doc(db, 'familyInvites', code)
      const invSnap = await getDoc(invRef)
      if (!invSnap.exists()) { onNotice?.('كود الدعوة غير موجود.'); return }
      const inv = invSnap.data()
      const check = isInviteValid(inv)
      if (!check.ok) { onNotice?.(check.reason); return }
      await updateDoc(doc(db, 'families', inv.familyId), {
        memberUids: arrayUnion(u.uid),
        [`members.${u.uid}`]: { role: inv.role, label: FAMILY_ROLES[inv.role]?.label || inv.role, joinedAt: new Date().toISOString() }
      })
      await updateDoc(invRef, { used: true, usedBy: u.uid, usedAt: new Date().toISOString() })
      setFamilyId(inv.familyId)
      setJoinCode('')
      try { localStorage.setItem('rfq_family_id', inv.familyId) } catch {}
      onNotice?.('تم الانضمام للأسرة المشتركة بنجاح.')
    } catch {
      onNotice?.('تعذر قبول الدعوة.')
    }
  }

  const revokeMember = async uid => {
    if (!isAdmin || uid === family?.ownerUid) return
    try {
      await updateDoc(doc(db, 'families', familyId), {
        memberUids: arrayRemove(uid)
      })
      await addDoc(collection(db, 'families', familyId, 'audit'), { action: 'member_revoked', targetUid: uid, by: myUid, ts: serverTimestamp() })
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
    <div className="space-y-3 rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink dark:text-softgray">
          <Users size={17} className="text-coral" /> الأسرة المشتركة (Family Pro)
        </h3>
        {family && <span className="rounded-full bg-mint/50 px-2.5 py-0.5 text-[10px] font-bold text-navy">{FAMILY_ROLES[myMemberRole]?.label || 'عضو'}</span>}
      </div>

      {!family ? (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <select value={myRole} onChange={e => setMyRole(e.target.value)} className="rounded-xl border border-softgray bg-cream px-3 py-2 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <option value="husband">دوري: الزوج</option>
              <option value="wife">دوري: الزوجة</option>
              <option value="parent">دوري: ولي أمر</option>
            </select>
            <button onClick={createFamily} className="rounded-xl bg-[#168B78] px-4 py-2 font-bold text-white">إنشاء أسرة مشتركة</button>
          </div>
          <form onSubmit={acceptInvite} className="flex gap-2">
            <input value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="أو أدخل كود الدعوة (8 حروف)" dir="ltr" className="flex-1 rounded-xl border border-softgray bg-cream px-3 py-2 uppercase dark:border-[#1E4D54] dark:bg-[#0B2529]" />
            <button type="submit" className="rounded-xl bg-navy px-4 py-2 font-bold text-white">انضمام</button>
          </form>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {isAdmin && (
            <div className="rounded-2xl border border-softgray bg-cream p-3 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <div className="flex flex-wrap items-center gap-2">
                <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="rounded-xl border border-softgray bg-white px-2.5 py-1.5 dark:border-[#1E4D54] dark:bg-[#103238]">
                  {Object.entries(FAMILY_ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button onClick={createInvite} className="inline-flex items-center gap-1 rounded-xl bg-[#168B78] px-3 py-1.5 font-bold text-white">
                  <UserPlus size={13} /> دعوة (تنتهي خلال 24 ساعة)
                </button>
              </div>
              {generatedInvite && (
                <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-3 py-2 dark:bg-[#103238]">
                  <span className="font-bold tracking-wider" dir="ltr">{generatedInvite}</span>
                  <button onClick={() => { navigator.clipboard?.writeText(generatedInvite); setCopied(true) }} className="inline-flex items-center gap-1 text-emerald font-bold">
                    {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'اتنسخ' : 'نسخ'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1">
            <p className="font-bold">الأعضاء ({family.memberUids?.length || 0})</p>
            {(family.memberUids || []).map(uid => (
              <div key={uid} className="flex items-center justify-between rounded-xl border border-softgray px-3 py-1.5 dark:border-[#1E4D54]">
                <span>{family.members?.[uid]?.label || 'عضو'} {uid === myUid ? '(أنت)' : ''}</span>
                {isAdmin && uid !== family.ownerUid && (
                  <button onClick={() => revokeMember(uid)} className="text-coral" aria-label="إزالة"><Trash2 size={13} /></button>
                )}
              </div>
            ))}
          </div>

          {!!meds.length && activeChild && (
            <div className="space-y-2 rounded-2xl border border-softgray bg-cream p-3 dark:border-[#1E4D54] dark:bg-[#0B2529]">
              <p className="flex items-center gap-1.5 font-bold"><Pill size={14} className="text-coral" /> تسجيل إعطاء جرعة مشتركة لـ {activeChild.name}</p>
              <select value={selectedMedId || meds[0]?.id} onChange={e => setSelectedMedId(e.target.value)} className="w-full rounded-xl border border-softgray bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#103238]">
                {meds.map(m => <option key={m.id} value={m.id}>{m.name} (المقررة: {m.dose || '—'})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input value={actualDose} onChange={e => setActualDose(e.target.value)} placeholder="الجرعة المعطاة فعلياً" className="rounded-xl border border-softgray bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#103238]" />
                <input value={doseNote} onChange={e => setDoseNote(e.target.value)} placeholder="ملاحظة (اختياري)" className="rounded-xl border border-softgray bg-white px-2.5 py-2 dark:border-[#1E4D54] dark:bg-[#103238]" />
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
                <div key={l.id} className="rounded-xl border border-softgray px-3 py-2 dark:border-[#1E4D54]">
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
