import { apiUrl } from '../utils/apiBase'
import { arDateTime } from '../utils/dateFormat.js'
import { useEffect, useRef, useState } from 'react'
import { addDoc, arrayRemove, collection, doc, getDocs, limit, onSnapshot, orderBy, query, updateDoc, where } from 'firebase/firestore'
import { Users, UserPlus, ShieldAlert, Pill, Trash2, Copy, Check, Crown } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { canManageFamily, checkDuplicateAdministration, FAMILY_ROLES } from '../utils/familySafety'
import { syncFamilyPro } from '../utils/pro'
import { revokeFamilyMember } from '../utils/familyRevoke.js'
import { openProLocked } from './ProUpsell'
import { usePageVisible } from '../utils/usePageVisible'
import { readDocumentNow } from '../utils/confirmedWrite'

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  for (const b of bytes) out += chars[b % chars.length]
  return out
}

export default function FamilyHousehold({ activeChild, meds = [], isPro = false, hasFamilyPro = false, onNotice }) {
  const [familyId, setFamilyId] = useState(() => { try { return localStorage.getItem('rfq_family_id') || '' } catch { return '' } })
  const [family, setFamily] = useState(null)
  const [medLogs, setMedLogs] = useState([])
  const [myUid, setMyUid] = useState('')
  const [myRole, setMyRole] = useState('husband')
  const [joinCode, setJoinCode] = useState('')
  const [proOpen, setProOpen] = useState(false)
  const [inviteRole, setInviteRole] = useState('wife')
  const [generatedInvite, setGeneratedInvite] = useState(() => { try { const j = JSON.parse(localStorage.getItem('rfq_family_invite') || 'null'); return (j && j.code && j.expiresAt > Date.now()) ? j.code : '' } catch { return '' } })
  const [syncErr, setSyncErr] = useState(false)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [localMsg, setLocalMsg] = useState('')

  const [selectedMedId, setSelectedMedId] = useState('')
  const [actualDose, setActualDose] = useState('')
  const [doseNote, setDoseNote] = useState('')
  const [dupWarning, setDupWarning] = useState(null)
  const [logsState, setLogsState] = useState('loading')
  const [familyCurrent, setFamilyCurrent] = useState(false)
  // The owner's Pro reaches the family through a server call that can fail (api/family.js sync_pro).
  // A failed one is retried once per visit, which is what makes the promo screen's sentence true:
  // «هنحاول تاني لما تفتح صفحة الأسرة».
  const proSyncedOnce = useRef(false)
  useEffect(() => {
    if (!familyId || !family || proSyncedOnce.current) return
    proSyncedOnce.current = true
    syncFamilyPro(familyId).catch(() => {})
  }, [familyId, family])
  const [logsRetry, setLogsRetry] = useState(0)
  const [doseBusy, setDoseBusy] = useState(false)
  const doseLock = useRef(false)
  const confirmedLogs = useRef(new Map())
  const uncertainFamilies = useRef(new Set())
  const reconcileFamily = useRef(null)
  const [, refreshDoseState] = useState(0)
  const familyRef = useRef(familyId)
  familyRef.current = familyId
  const uncertainWrite = uncertainFamilies.current.has(familyId)
  const reloadLogs = () => { reconcileFamily.current = familyId; setLogsRetry(n => n + 1) }
  const scopeRef = useRef('')
  const doseScope = JSON.stringify([familyId, myUid, activeChild?.id, selectedMedId || meds[0]?.id, activeChild?.name, meds, actualDose, doseNote, hasFamilyPro])
  scopeRef.current = doseScope
  useEffect(() => { setDupWarning(null) }, [doseScope])

  useEffect(() => {
    ensureAuth().then(async u => {
      setMyUid(u.uid)
      if (!familyId && u?.uid && !u.isAnonymous) {
        try {
          const snap = await getDocs(query(collection(db, 'families'), where('memberUids', 'array-contains', u.uid), limit(1)))
          if (!snap.empty) {
            const fid = snap.docs[0].id
            setFamilyId(fid)
            try { localStorage.setItem('rfq_family_id', fid) } catch {}
          }
        } catch {}
      }
    }).catch(() => {})
  }, [])

  const pageVisible = usePageVisible()
  const liveKeyRef = useRef(null)
  useEffect(() => {
    let alive = true
    if (!familyId) {
      liveKeyRef.current = null
      setFamily(null); setFamilyCurrent(false); setMedLogs([]); setLogsState('loading'); setDupWarning(null)
      return
    }
    // A hidden page drops both listeners and keeps the family and the log rows it last showed; becoming visible
    // re-attaches them, so a family screen left open in the background costs no reads. Rows already on screen stay
    // until the first snapshot of the new listener arrives, and a different family or an explicit retry starts empty.
    if (!pageVisible) return
    const liveKey = familyId + '|' + logsRetry
    if (liveKeyRef.current !== liveKey) {
      liveKeyRef.current = liveKey
      setFamily(null); setFamilyCurrent(false); setMedLogs([]); setLogsState('loading'); setDupWarning(null)
    }
    const u1 = onSnapshot(doc(db, 'families', familyId), { includeMetadataChanges: true }, snap => {
      if (!alive) return
      setSyncErr(!snap.exists()); setFamilyCurrent(snap.exists() && !snap.metadata?.fromCache && !snap.metadata?.hasPendingWrites)
      setFamily(snap.exists() ? { ...snap.data(), id: snap.id } : null)
    }, () => { if (alive) { setFamily(null); setFamilyCurrent(false); setSyncErr(true) } })
    const u2 = onSnapshot(query(collection(db, 'families', familyId, 'medLogs'), orderBy('administeredAt', 'desc'), limit(20)), { includeMetadataChanges: true }, snap => {
      if (!alive) return
      const rows = snap.docs.map(d => ({ ...d.data(), id: d.id }))
      const current = !snap.metadata?.fromCache && !snap.metadata?.hasPendingWrites
      const own = confirmedLogs.current.get(familyId) || new Map()
      if (current) for (const row of rows) own.delete(row.id)
      confirmedLogs.current.set(familyId, own)
      setMedLogs([...own.values(), ...rows.filter(row => !own.has(row.id))])
      if (current && reconcileFamily.current === familyId) {
        uncertainFamilies.current.delete(familyId); reconcileFamily.current = null
      }
      setLogsState(current ? 'ready' : 'cached')
    }, () => { if (alive) { setLogsState('error'); setDupWarning(null) } })
    return () => { alive = false; u1(); u2() }
  }, [familyId, logsRetry, pageVisible])

  const myMemberRole = family?.members?.[myUid]?.role || null
  const isAdmin = canManageFamily(myMemberRole)

  const notifyMsg = txt => { setLocalMsg(txt); onNotice?.(txt) }

  const createFamily = async () => {
    if (busy || !isPro) return
    setBusy(true); setLocalMsg('')
    try {
      const u = await ensureAuth()
      if (!u.email || u.isAnonymous) {
        notifyMsg('سجّل الدخول بحساب Google أولاً لإنشاء أسرة مشتركة.')
        return
      }
      const token = await u.getIdToken()
      const code = genInviteCode()
      const res = await fetch(apiUrl('/api/family'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'create_family', role: myRole, inviteRole, code })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        notifyMsg(data.error || `تعذر إنشاء الأسرة (${res.status})`)
        return
      }
      setSyncErr(false)
      setFamilyId(data.familyId)
      if (data.family) setFamily({ id: data.familyId, ...data.family })
      const finalCode = data.inviteCode || code
      setGeneratedInvite(finalCode)
      try {
        localStorage.setItem('rfq_family_id', data.familyId)
        localStorage.setItem('rfq_family_invite', JSON.stringify({ code: finalCode, expiresAt: Date.now() + 24 * 3600 * 1000 }))
      } catch {}
      window.dispatchEvent(new Event('rfq_family_changed'))
      notifyMsg('تم إنشاء الأسرة المشتركة وكود الدعوة بنجاح.')
    } catch {
      notifyMsg('تعذر إنشاء الأسرة — تأكد من اتصالك بالإنترنت.')
    } finally {
      setBusy(false)
    }
  }

  const createInvite = async () => {
    if (busy || !isPro || family?.ownerUid!==myUid) return
    if (!familyId) { notifyMsg('أنشئ أسرة مشتركة أولاً ثم أنشئ كود الدعوة.'); return }
    if (!isAdmin) { notifyMsg('إنشاء كود الدعوة متاح لمنشئ الأسرة أو ولي الأمر فقط.'); return }
    setBusy(true); setLocalMsg('')
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const code = genInviteCode()
      const res = await fetch(apiUrl('/api/family'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'create_invite', familyId, role: inviteRole, code })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        if (res.status === 404 || String(data.error || '').includes('غير موجودة')) {
          setFamily(null); setFamilyId('')
          try { localStorage.removeItem('rfq_family_id') } catch {}
          window.dispatchEvent(new Event('rfq_family_changed'))
          notifyMsg('بيانات الأسرة السابقة لم تعد موجودة — اضغط «إنشاء أسرة مشتركة» الآن.')
        } else {
          notifyMsg(data.error || 'تعذر إنشاء كود الدعوة.')
        }
        return
      }
      const c = data.code || code; setGeneratedInvite(c); try { localStorage.setItem('rfq_family_invite', JSON.stringify({ code: c, expiresAt: Date.now() + 24 * 3600 * 1000 })) } catch {}
      notifyMsg('تم إنشاء كود الدعوة بنجاح.')
    } catch {
      notifyMsg('تعذر إنشاء كود الدعوة — تأكد من اتصالك بالإنترنت.')
    } finally {
      setBusy(false)
    }
  }

  const acceptInvite = async e => {
    e.preventDefault()
    const code = joinCode.trim().toUpperCase()
    if (busy) return
    if (!/^[A-Z2-9]{8,10}$/.test(code)) { notifyMsg('أدخل كود الدعوة المكوّن من 8 إلى 10 حروف وأرقام.'); return }
    setBusy(true); setLocalMsg('')
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch(apiUrl('/api/family'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'accept_invite', code })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        notifyMsg(data.error || 'تعذر قبول الدعوة.')
        return
      }
      setSyncErr(false)
      setFamilyId(data.familyId)
      setGeneratedInvite(''); setCopied(false)
      try { localStorage.removeItem('rfq_family_invite') } catch {}
      setJoinCode('')
      try { localStorage.setItem('rfq_family_id', data.familyId) } catch {}
      window.dispatchEvent(new Event('rfq_family_changed'))
      notifyMsg(data.alreadyMember ? 'أنت عضو في هذه الأسرة بالفعل.' : 'تم الانضمام للأسرة المشتركة بنجاح.')
    } catch {
      notifyMsg('تعذر قبول الدعوة — تأكد من اتصالك بالإنترنت.')
    } finally { setBusy(false) }
  }

  const revokeMember = async uid => {
    if (!isAdmin || uid === family?.ownerUid) return
    // The owner is told the member is out only after the server's own copy says so: a queued write
    // resolves on this device while the member still has access (familyRevoke.js explains why).
    try {
      await revokeFamilyMember({ db, familyId, uid, myUid })
      onNotice?.('تم إلغاء صلاحية العضو.')
    } catch (error) {
      onNotice?.(error?.message || 'تعذر إزالة العضو.')
    }
  }

  const logDose = async (force = false) => {
    if (doseLock.current || logsState !== 'ready' || uncertainWrite || !familyCurrent || !family || family.id !== familyId || !family.memberUids?.includes(myUid)) return
    const med = meds.find(m => m.id === (selectedMedId || meds[0]?.id))
    if (!med || !activeChild || !familyId || !hasFamilyPro) return
    const capturedScope = doseScope
    const minInterval = Math.max(60, Math.round((Number(med.hrs) || 8) * 60 * 0.5))
    const dup = checkDuplicateAdministration(medLogs, activeChild.id, med.id, minInterval)
    const lastId = dup.lastLog?.id || null
    if (dup.duplicate && (!force || dupWarning?.scope !== capturedScope || dupWarning?.lastId !== lastId)) {
      setDupWarning({ ...dup, scope: capturedScope, lastId, childName: activeChild.name, medName: med.name })
      return
    }
    setDupWarning(null); doseLock.current = true; setDoseBusy(true)
    const administeredAt = new Date().toISOString()
    try {
      const saved = await addDoc(collection(db, 'families', familyId, 'medLogs'), {
        childId: activeChild.id,
        childName: activeChild.name,
        medId: med.id,
        medName: med.name,
        prescribedDose: med.dose || '',
        actualDose: actualDose.trim() || med.dose || '',
        administeredAt,
        administeredByUid: myUid,
        administeredByRole: FAMILY_ROLES[myMemberRole]?.label || 'ولي أمر',
        notes: doseNote.trim()
      })
      const own = confirmedLogs.current.get(familyId) || new Map()
      const confirmed = { id: saved.id, childId: activeChild.id, medId: med.id, childName: activeChild.name, medName: med.name, actualDose: actualDose.trim() || med.dose || '', administeredAt, administeredByRole: FAMILY_ROLES[myMemberRole]?.label || 'ولي أمر' }
      // addDoc resolves when the write is queued on this phone. A dose in a shared medical log is only
      // recorded once the server holds the entry, so the sentence below waits for that read; the catch
      // already says the save is unconfirmed and marks the family uncertain.
      if (!(await readDocumentNow(doc(db, 'families', familyId, 'medLogs', saved.id)))) throw new Error('dose-not-confirmed')
      own.set(saved.id, confirmed); confirmedLogs.current.set(familyId, own)
      if (familyRef.current === familyId) setMedLogs(rows => [confirmed, ...rows.filter(row => row.id !== saved.id)])
      if (scopeRef.current !== capturedScope) return
      setActualDose(''); setDoseNote('')
      onNotice?.(`تم حفظ تسجيل جرعة ${med.name} لـ ${activeChild.name} في السجل المشترك. ده تأكيد حفظ، مش تأكيد وصول إشعار لأفراد الأسرة.`)
    } catch {
      uncertainFamilies.current.add(familyId); refreshDoseState(n => n + 1)
      if (scopeRef.current === capturedScope) {
        setLogsState('error')
        onNotice?.('تعذر تأكيد حفظ الجرعة. راجع السجل بعد إعادة تحميله قبل أي تسجيل جديد لتجنب التكرار. مسودتك محفوظة هنا.')
      }
    } finally { doseLock.current = false; setDoseBusy(false) }
  }

  return (
    <section data-testid="family-pro-card" className="space-y-3 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      {/* A disclosure the keyboard and a screen reader both announce: the header is a real button carrying its own
          expanded state, not a summary whose role depends on the user agent. The body stays mounted and is hidden. */}
      <h3 className="text-sm font-bold text-nile dark:text-white">
        <button type="button" aria-expanded={proOpen} aria-controls="family-pro-body" onClick={() => setProOpen(open => !open)} className="flex w-full items-center justify-between gap-2 text-start">
          <span className="flex items-center gap-2">
            <Users size={17} className="text-brand" /> مشاركة العائلة (Pro) <span aria-hidden="true" className={'transition-transform ' + (proOpen ? 'rotate-180' : '')}>⌄</span>
          </span>
          <span className="flex items-center gap-1.5">
            {isPro && <span className="inline-flex items-center gap-1 rounded-full bg-brass/20 px-2.5 py-0.5 text-xs font-bold text-nile dark:text-brass"><Crown size={11} /> مشاركة العائلة</span>}
            {family && <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-bold text-brand-ink dark:text-mint">{FAMILY_ROLES[myMemberRole]?.label || 'عضو'}</span>}
          </span>
        </button>
      </h3>
      <div id="family-pro-body" className="space-y-3" hidden={!proOpen}>

      <details className="rounded-2xl bg-paper px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-night dark:text-slate-300">
        <summary className="cursor-pointer select-none font-bold">إزاي بتشتغل؟</summary>
        <p className="mt-1">1. اضغط «إنشاء أسرة مشتركة»، وبعدها «إنشاء كود دعوة (24 ساعة)» وابعته لشريكك — 2. شريكك يفتح «بيتك» ويدخل الكود — 3. اشتراك Pro لصاحب الأسرة بيفتح مزايا البرو للعائلة كلها تلقائياً.</p>
      </details>

      {!hasFamilyPro&&family&&<p role="status" className="rounded-xl bg-paper p-3 text-xs dark:bg-night">الأسرة المشتركة محفوظة للقراءة. تسجيل الجرعات المشتركة والدعوات يحتاجوا اشتراك صاحب الأسرة.</p>}
      {syncErr && <p role="status" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100">تعذرت مزامنة الأسرة. تحقق من الاتصال والحساب المستخدم؛ بياناتك المحفوظة لم تُحذف.</p>}
      {localMsg && <p role="status" className="rounded-xl bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand-ink dark:text-mint">{localMsg}</p>}
      {!family ? (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <select value={myRole} onChange={e => setMyRole(e.target.value)} className="rounded-xl border border-slate-200 bg-paper px-3 py-2 dark:border-night-line dark:bg-night">
              <option value="husband">دوري: الزوج</option>
              <option value="wife">دوري: الزوجة</option>
              <option value="parent">دوري: ولي أمر</option>
            </select>
            <button type="button" data-pro-locked="family-sharing" disabled={busy} onClick={()=>{if(!isPro){openProLocked('مشاركة الأسرة');return}createFamily()}} className="rounded-xl bg-brand px-4 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{busy ? 'جاري الإنشاء...' : 'إنشاء أسرة مشتركة'}{!isPro&&' · للبرو'}</button>
          </div>
          <form onSubmit={acceptInvite} className="flex gap-2">
            <input aria-label="كود دعوة الأسرة" maxLength={10} autoCapitalize="characters" autoComplete="off" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} placeholder="أو أدخل كود الدعوة (8 أو 10 حروف)" dir="ltr" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-paper px-3 py-2 uppercase dark:border-night-line dark:bg-night" />
            <button type="submit" disabled={busy} className="shrink-0 whitespace-nowrap rounded-xl bg-nile px-4 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{busy ? 'جاري الانضمام…' : 'انضمام'}</button>
          </form>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {isAdmin && (
            <div className="rounded-2xl border border-slate-200/70 bg-paper p-3 dark:border-night-line dark:bg-night">
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="دور الدعوة" value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="min-w-0 w-full max-w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 dark:border-night-line dark:bg-night-2">
                  {Object.entries(FAMILY_ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button type="button" disabled={busy} onClick={createInvite} className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">
                  <UserPlus size={13} /> إنشاء كود دعوة (24 ساعة)
                </button>
              </div>
              {generatedInvite && (
                <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-3 py-2 dark:bg-night-2">
                  <span className="font-bold tracking-wider" dir="ltr">{generatedInvite}</span>
                  <button onClick={() => { navigator.clipboard?.writeText(generatedInvite).then(() => setCopied(true)).catch(() => notifyMsg('تعذر النسخ؛ يمكنك تحديد الكود ونسخه يدوياً.')) }} className="inline-flex items-center gap-1 text-brand font-bold">
                    {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'اتنسخ' : 'نسخ'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1">
            <p className="font-bold">الأعضاء ({family.memberUids?.length || 0})</p>
            {(family.memberUids || []).map(uid => (
              <div key={uid} className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-1.5 dark:border-night-line">
                <span>{family.members?.[uid]?.label || 'عضو'} {uid === myUid ? '(أنت)' : ''}</span>
                {isAdmin && uid !== family.ownerUid && (
                  <button onClick={() => revokeMember(uid)} className="text-coral" aria-label="إزالة"><Trash2 size={13} /></button>
                )}
              </div>
            ))}
          </div>

          {!!meds.length && activeChild && (
            <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-paper p-3 dark:border-night-line dark:bg-night">
              <p className="flex items-center gap-1.5 font-bold"><Pill size={14} className="text-coral" /> تسجيل إعطاء جرعة مشتركة لـ {activeChild.name}</p>
              <select disabled={doseBusy} aria-label="الدواء للتسجيل المشترك" value={selectedMedId || meds[0]?.id} onChange={e => setSelectedMedId(e.target.value)} className="min-w-0 w-full max-w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-night-line dark:bg-night-2">
                {meds.map(m => <option key={m.id} value={m.id}>{m.name} (المقررة: {m.dose || '—'})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input disabled={doseBusy} aria-label="الجرعة المعطاة فعلياً" value={actualDose} onChange={e => setActualDose(e.target.value)} placeholder="الجرعة المعطاة فعلياً" className="min-w-0 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-night-line dark:bg-night-2" />
                <input disabled={doseBusy} aria-label="ملاحظة تسجيل الجرعة" maxLength={500} value={doseNote} onChange={e => setDoseNote(e.target.value)} placeholder="ملاحظة (اختياري)" className="min-w-0 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-night-line dark:bg-night-2" />
              </div>
              {(logsState !== 'ready' || !familyCurrent || uncertainWrite) && <p role="status" className="text-xs leading-6 text-amber-800 dark:text-amber-200">{uncertainWrite ? 'نتيجة آخر تسجيل غير مؤكدة. أعد تحميل السجل وراجعه قبل أي تسجيل جديد.' : logsState === 'loading' ? 'بنحمّل سجل الجرعات قبل السماح بتسجيل جديد.' : logsState === 'cached' || !familyCurrent ? 'المعروض نسخة محفوظة، لازم اتصال بالسجل الحالي قبل تسجيل جرعة جديدة.' : 'تعذر تأكيد سجل الجرعات الحالي. راجع السجل بعد إعادة التحميل قبل التسجيل.'} <button type="button" disabled={doseBusy} onClick={reloadLogs} className="font-bold underline">إعادة تحميل السجل</button></p>}
              <p className="text-xs leading-6">تنبيه التكرار بيعتمد على السجل اللي وصل للتطبيق، مش ضمان ضد تسجيل متزامن من جهاز تاني ولا نصيحة طبية.</p>
              {dupWarning && dupWarning.scope === doseScope && (
                <div className="rounded-xl border border-coral/50 bg-coral/15 p-2.5 text-xs">
                  <p className="flex items-center gap-1 font-bold text-coral"><ShieldAlert size={14} /> تنبيه تكرار الجرعة!</p>
                  <p className="mt-1">سجل {dupWarning.childName} للدواء {dupWarning.medName}: تم تسجيل جرعة منذ {dupWarning.minutesAgo} دقيقة بواسطة ({dupWarning.lastLog?.administeredByRole}).</p>
                  <button disabled={doseBusy || uncertainWrite || logsState !== 'ready' || !familyCurrent} onClick={() => logDose(true)} className="mt-1.5 rounded-lg bg-coral px-3 py-1 font-bold text-white">تأكيد التسجيل رغم ذلك</button>
                </div>
              )}
              <button disabled={doseBusy || uncertainWrite || logsState !== 'ready' || !familyCurrent || !hasFamilyPro} onClick={() => logDose(false)} className="w-full disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400 rounded-xl bg-brand py-2 font-bold text-white">{doseBusy ? 'جاري حفظ التسجيل…' : 'تسجيل الجرعة الآن'}</button>
            </div>
          )}

          {!!medLogs.length && (
            <div className="space-y-1.5">
              <p className="font-bold">الخط الزمني المشترك للجرعات</p>
              {medLogs.slice(0, 6).map(l => (
                <div key={l.id} className="rounded-xl border border-slate-200/70 px-3 py-2 dark:border-night-line">
                  <p className="font-bold">{l.childName} — {l.medName} ({l.actualDose || l.prescribedDose})</p>
                  <p className="text-xs text-slate-500">بواسطة: {l.administeredByRole} · {arDateTime(l.administeredAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>
    </section>
  )
}
