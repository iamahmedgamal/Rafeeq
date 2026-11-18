import { apiUrl } from '../utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import { addDoc, collection, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { Flag, Plus, ThumbsUp, Bus } from 'lucide-react'
import { db, ensureAuth } from '../firebase'
import { canSubmitTransitAction, REPORT_REASONS, ROUTE_STATUSES } from '../utils/transitModeration'
import { EmptyState, StatusBadge } from './ui/StateViews'

export default function CommunityTransit({ openSignal = 0 }) {
  const [routes, setRoutes] = useState([])
  const [showForm, setShowForm] = useState(false)
  const formRef = useRef(null)
  // Opened from the "suggest a route" button at the top of the transit page
  useEffect(() => {
    if (!openSignal) return
    setShowForm(true)
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
  }, [openSignal])
  const [reportId, setReportId] = useState(null)
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0].id)
  const [reportNote, setReportNote] = useState('')
  const [lastActionMs, setLastActionMs] = useState(0)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({ name: '', origin: '', destination: '', stops: '', fare: '', schedule: '', description: '' })

  useEffect(() => {
    const q = query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'))
    return onSnapshot(q, snap => setRoutes(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => {})
  }, [])

  const submitRoute = async e => {
    e.preventDefault()
    if (!form.name.trim() || !form.origin.trim() || !form.destination.trim()) {
      setMsg('اكتب اسم الخط ونقطة البداية والنهاية')
      return
    }
    if (!canSubmitTransitAction(lastActionMs, 30000)) {
      setMsg('انتظر 30 ثانية قبل إرسال خط جديد')
      return
    }
    try {
      const u = await ensureAuth()
      if (u.isAnonymous) {
        setMsg('سجّل الدخول بحساب جوجل الأول عشان تضيف خط جديد.')
        return
      }
      await addDoc(collection(db, 'transitRoutes'), {
        name: form.name.trim(),
        description: form.description.trim(),
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        stops: form.stops.split('،').map(s => s.trim()).filter(Boolean),
        fare: form.fare.trim(),
        schedule: form.schedule.trim(),
        status: 'unconfirmed',
        version: 1,
        confirmCount: 0,
        reportCount: 0,
        history: [],
        createdBy: u.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      setLastActionMs(Date.now())
      setForm({ name: '', origin: '', destination: '', stops: '', fare: '', schedule: '', description: '' })
      setShowForm(false)
      setMsg('تمت إضافة الخط بحالة "غير مؤكد" لحين تأكيد المجتمع أو مراجعة الإدارة.')
    } catch {
      setMsg('تعذر حفظ الخط، تأكد من الاتصال بالإنترنت.')
    }
  }

  const confirmRoute = async r => {
    if (!canSubmitTransitAction(lastActionMs, 5000)) return
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch(apiUrl('/api/transit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ action: 'vote', routeId: r.id })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        setMsg(data.error || 'تعذر الاتصال بالسيرفر، جرّب تاني.')
        return
      }
      setLastActionMs(Date.now())
      setMsg('تم تسجيل تأكيدك للخط.')
    } catch {
      setMsg('تعذر الاتصال بالخادم لتسجيل التأكيد.')
    }
  }

  const sendReport = async r => {
    if (!canSubmitTransitAction(lastActionMs, 10000)) {
      setMsg('انتظر قليلاً قبل إرسال بلاغ آخر')
      return
    }
    try {
      const u = await ensureAuth()
      const token = await u.getIdToken()
      const res = await fetch(apiUrl('/api/transit'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'report',
          routeId: r.id,
          reason: reportReason,
          note: reportNote.trim()
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        setMsg(data.error || 'تعذر إرسال البلاغ.')
        return
      }
      setLastActionMs(Date.now())
      setReportId(null)
      setReportNote('')
      setMsg('تم إرسال البلاغ للمراجعة دون حذف البيانات السابقة.')
    } catch {
      setMsg('تعذر الاتصال بالخادم لإرسال البلاغ.')
    }
  }

  const inp = 'w-full rounded-xl border border-softgray bg-cream px-3 py-2 text-xs outline-none focus:border-emerald dark:border-night-line dark:bg-night'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold"><Bus size={17} className="text-lavender" />خطوط المواصلات المجتمعية</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">شارك خط ميكروباص أو أتوبيس أو أبلغ عن تغيير الأجرة والمحطات.</p>
        </div>
        <button onClick={() => setShowForm(v => !v)} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">
          <Plus size={14} />{showForm ? 'إلغاء' : 'أضف خط'}
        </button>
      </div>

      {msg && <div className="rounded-2xl bg-mint/50 px-3.5 py-2 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">{msg}</div>}

      {showForm && (
        <form ref={formRef} onSubmit={submitRoute} className="scroll-mt-20 space-y-2.5 rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2">
          <input className={inp} placeholder="اسم الخط (مثال: ميكروباص رمسيس - التجمع)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={inp} placeholder="نقطة البداية" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} />
            <input className={inp} placeholder="نقطة النهاية" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} />
          </div>
          <input className={inp} placeholder="المحطات الوسيطة (افصل بفاصلة ،)" value={form.stops} onChange={e => setForm({ ...form, stops: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={inp} placeholder="الأجرة التقديرية (اختياري)" value={form.fare} onChange={e => setForm({ ...form, fare: e.target.value })} />
            <input className={inp} placeholder="مواعيد العمل (اختياري)" value={form.schedule} onChange={e => setForm({ ...form, schedule: e.target.value })} />
          </div>
          <textarea className={inp} rows={2} placeholder="وصف أو ملاحظات للركاب" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="w-full rounded-xl bg-brand py-2.5 text-xs font-bold text-white">نشر الخط (غير مؤكد)</button>
        </form>
      )}

      {routes.filter(r => r.status !== 'rejected').map(r => {
        const st = ROUTE_STATUSES[r.status] || ROUTE_STATUSES.unconfirmed
        return (
          <div key={r.id} className="space-y-2 rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-ink dark:text-softgray">{r.name}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{r.origin} ← {r.destination}</p>
              </div>
              <StatusBadge label={st.label} tone={st.tone} />
            </div>
            {!!r.stops?.length && <p className="text-[11px] text-slate-600 dark:text-slate-300">المحطات: {r.stops.join(' · ')}</p>}
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
              {r.fare && <span>الأجرة: <strong>{r.fare}</strong></span>}
              {r.schedule && <span>المواعيد: <strong>{r.schedule}</strong></span>}
              <span>تأكيدات: <strong>{r.confirmCount || 0}</strong></span>
              <span>إبلاغات: <strong>{r.reportCount || 0}</strong></span>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => confirmRoute(r)} className="inline-flex items-center gap-1 rounded-xl bg-mint/40 px-3 py-1.5 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">
                <ThumbsUp size={13} /> تأكيد المعلومة
              </button>
              <button onClick={() => setReportId(reportId === r.id ? null : r.id)} className="inline-flex items-center gap-1 rounded-xl bg-softgray px-3 py-1.5 text-xs font-semibold text-ink dark:bg-night-line dark:text-softgray">
                <Flag size={13} /> إبلاغ عن تغيير
              </button>
            </div>
            {reportId === r.id && (
              <div className="space-y-2 rounded-2xl border border-softgray bg-cream p-3 dark:border-night-line dark:bg-night">
                <select className={inp} value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  {REPORT_REASONS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
                <input className={inp} placeholder="تفاصيل التغيير (اختياري)" value={reportNote} onChange={e => setReportNote(e.target.value)} />
                <button onClick={() => sendReport(r)} className="rounded-xl bg-coral px-4 py-1.5 text-xs font-bold text-white">إرسال البلاغ</button>
              </div>
            )}
          </div>
        )
      })}

      {!routes.length && <EmptyState title="لا توجد خطوط مجتمعية مضافة بعد" description="كن أول من يضيف خط مواصلات ليساعد غيره." />}
    </div>
  )
}
