import { useEffect, useState } from 'react'
import { collection, doc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-[#1E4D54] dark:bg-[#0B2529] dark:text-[#E9EEE9]'
const lbl = 'mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300'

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
  const [searchQ, setSearchQ] = useState('')
  const [msg, setMsg] = useState('')

  const load = async () => {
    try {
      const cSnap = await getDocs(query(collection(db, 'promoCodes'), orderBy('createdAt', 'desc'), limit(60)))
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

  const nq = searchQ.trim().toLowerCase()
  const filteredCodes = codes.filter(c => !nq || `${c.code || ''} ${c.packageName || ''}`.toLowerCase().includes(nq))

  return (
    <div className="space-y-4">
      {msg && <p className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-[#BDE5D9]">{msg}</p>}

      <form onSubmit={generate} className={card + ' space-y-3'}>
        <h2 className="font-bold">توليد أكواد البرومو والاشتراكات</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={lbl}>اسم الباقة</label>
            <input className={inp} value={pkg} onChange={e => setPkg(e.target.value)} placeholder="Rafeeq Pro" />
          </div>
          <div>
            <label className={lbl}>مدة الاشتراك (أيام)</label>
            <input className={inp} type="number" min="1" value={days} onChange={e => setDays(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>أقصى عدد استخدامات</label>
            <input className={inp} type="number" min="1" value={maxUses} onChange={e => setMaxUses(e.target.value)} />
          </div>
          <div>
            <label className={lbl}>عدد الأكواد (1-50)</label>
            <input className={inp} type="number" min="1" max="50" value={count} onChange={e => setCount(Number(e.target.value))} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {count === 1 && (
            <div>
              <label className={lbl}>كود مخصص (اختياري)</label>
              <input className={inp} dir="ltr" value={customCode} onChange={e => setCustomCode(e.target.value)} placeholder="اتركه فارغاً للتوليد التلقائي" />
            </div>
          )}
          <div>
            <label className={lbl}>تاريخ انتهاء صلاحية الكود (اختياري)</label>
            <input className={inp} type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-[#168B78] px-5 py-2 text-sm font-bold text-white">إنشاء الأكواد</button>
      </form>

      <form onSubmit={extendSub} className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">تمديد اشتراك مستخدم (UID)</h3>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[200px]">
            <label className={lbl}>معرّف المستخدم (UID)</label>
            <input className={inp} dir="ltr" value={extendUid} onChange={e => setExtendUid(e.target.value)} placeholder="User UID" />
          </div>
          <div className="w-28">
            <label className={lbl}>أيام إضافية</label>
            <input className={inp} type="number" min="1" value={extendDays} onChange={e => setExtendDays(e.target.value)} />
          </div>
          <button type="submit" className="rounded-xl bg-[#123F46] px-4 py-2.5 text-xs font-bold text-white dark:bg-[#168B78]">تمديد</button>
        </div>
      </form>

      <div className={card + ' space-y-2.5'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">الأكواد الحالية ({filteredCodes.length})</h3>
          <input className={inp + ' max-w-xs'} placeholder="بحث بالكود أو الباقة..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
        </div>
        {filteredCodes.map(c => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
            <div>
              <span className="font-bold" dir="ltr">{c.code}</span>
              <span className="mr-2 text-slate-500 dark:text-slate-400">{c.packageName} · {c.durationDays} يوم · استخدام {c.usedCount || 0}/{c.maxUses}</span>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => toggleFlag(c, 'paused')} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-[#103238] dark:text-[#E9EEE9]">{c.paused ? 'تشغيل' : 'إيقاف مؤقت'}</button>
              <button onClick={() => toggleFlag(c, 'revoked')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">{c.revoked ? 'ملغى' : 'إلغاء'}</button>
            </div>
          </div>
        ))}
        {!filteredCodes.length && <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد أكواد مطابقة.</p>}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">سجل التفعيلات ({redemptions.length})</h3>
        {redemptions.map(r => (
          <div key={r.id} className="flex justify-between rounded-xl border border-slate-200 p-2 text-xs dark:border-[#1E4D54] dark:bg-[#0B2529]">
            <span dir="ltr">{r.code} · {r.email || r.uid}</span>
            <span className="text-slate-500 dark:text-slate-400">{(r.redeemedAt || '').slice(0, 10)}</span>
          </div>
        ))}
        {!redemptions.length && <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد تفعيلات مسجلة بعد.</p>}
      </div>
    </div>
  )
}
