import { useEffect, useState } from 'react'
import { collection, doc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { audit } from './audit'

const card = 'rounded-2xl bg-white p-4 shadow-sm'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm'

function randCode(prefix = 'RFQ') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = prefix + '-'
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export default function AdminPromos() {
  const [codes, setCodes] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [pkg, setPkg] = useState('Rafeeq Pro')
  const [days, setDays] = useState(30)
  const [maxUses, setMaxUses] = useState(1)
  const [count, setCount] = useState(1)
  const [customCode, setCustomCode] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [extendUid, setExtendUid] = useState('')
  const [extendDays, setExtendDays] = useState(30)
  const [msg, setMsg] = useState('')

  const load = async () => {
    try {
      const cSnap = await getDocs(query(collection(db, 'promoCodes'), orderBy('createdAt', 'desc'), limit(40)))
      setCodes(cSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const rSnap = await getDocs(query(collection(db, 'promoRedemptions'), orderBy('redeemedAt', 'desc'), limit(40)))
      setRedemptions(rSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { load() }, [])

  const generate = async e => {
    e.preventDefault()
    setMsg('')
    const list = count === 1 && customCode.trim()
      ? [customCode.trim().toUpperCase()]
      : Array.from({ length: Math.min(50, Math.max(1, Number(count) || 1)) }, () => randCode('RFQ'))
    try {
      const tok = await auth.currentUser.getIdToken()
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: 'admin_create', codes: list, packageName: pkg, durationDays: Number(days), maxUses: Number(maxUses), expiresAt })
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'فشل الإنشاء')
      await audit('promo_create', `${j.created} codes (${pkg}, ${days}d)`)
      setCustomCode('')
      setMsg(`تم إنشاء ${j.created} كود بنجاح`)
      load()
    } catch (err) {
      setMsg('خطأ: ' + err.message)
    }
  }

  const toggleFlag = async (c, field) => {
    try {
      const next = !c[field]
      await updateDoc(doc(db, 'promoCodes', c.id), { [field]: next })
      await audit('promo_toggle', `${c.id}: ${field}=${next}`)
      load()
    } catch (e) {
      setMsg('فشل التعديل: ' + e.message)
    }
  }

  const extendSub = async e => {
    e.preventDefault()
    if (!extendUid.trim()) return
    try {
      const tok = await auth.currentUser.getIdToken()
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: 'admin_extend', uid: extendUid.trim(), addDays: Number(extendDays) || 30 })
      })
      const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'فشل التمديد')
      await audit('sub_extend', `${extendUid.trim()} +${extendDays}d`)
      setExtendUid('')
      setMsg(`تم تمديد الاشتراك حتى ${j.expiresAt.slice(0, 10)}`)
    } catch (err) {
      setMsg('خطأ: ' + err.message)
    }
  }

  return (
    <div className="space-y-4">
      {msg && <p className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy">{msg}</p>}

      <form onSubmit={generate} className={card + ' space-y-2.5'}>
        <h2 className="font-bold">توليد أكواد البرومو والاشتراكات</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <input className={inp} value={pkg} onChange={e => setPkg(e.target.value)} placeholder="اسم الباقة" />
          <input className={inp} type="number" min="1" value={days} onChange={e => setDays(e.target.value)} placeholder="المدة بالأيام" />
          <input className={inp} type="number" min="1" value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="أقصى استخدام" />
          <input className={inp} type="number" min="1" max="50" value={count} onChange={e => setCount(Number(e.target.value))} placeholder="العدد (1-50)" />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {count === 1 && <input className={inp} dir="ltr" value={customCode} onChange={e => setCustomCode(e.target.value)} placeholder="كود مخصص (اختياري — اتركه للتوليد التلقائي)" />}
          <input className={inp} type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} aria-label="تاريخ انتهاء الكود" />
        </div>
        <button type="submit" className="rounded-xl bg-[#168B78] px-5 py-2 text-sm font-bold text-white">إنشاء الأكواد</button>
      </form>

      <form onSubmit={extendSub} className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">تمديد اشتراك مستخدم (UID)</h3>
        <div className="flex flex-wrap gap-2">
          <input className={inp + ' flex-1'} dir="ltr" value={extendUid} onChange={e => setExtendUid(e.target.value)} placeholder="User UID" />
          <input className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm" type="number" min="1" value={extendDays} onChange={e => setExtendDays(e.target.value)} />
          <button type="submit" className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white">تمديد</button>
        </div>
      </form>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">الأكواد الحالية ({codes.length})</h3>
        {codes.map(c => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs">
            <div>
              <span className="font-bold" dir="ltr">{c.code}</span>
              <span className="mr-2 text-slate-500">{c.packageName} · {c.durationDays} يوم · استخدام {c.usedCount || 0}/{c.maxUses}</span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => toggleFlag(c, 'paused')} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold">{c.paused ? 'تشغيل' : 'إيقاف مؤقت'}</button>
              <button onClick={() => toggleFlag(c, 'revoked')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">{c.revoked ? 'ملغى' : 'إلغاء'}</button>
            </div>
          </div>
        ))}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">سجل التفعيلات ({redemptions.length})</h3>
        {redemptions.map(r => (
          <div key={r.id} className="flex justify-between rounded-xl border border-slate-200 p-2 text-xs">
            <span dir="ltr">{r.code} · {r.email || r.uid}</span>
            <span className="text-slate-500">{(r.redeemedAt || '').slice(0, 10)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
