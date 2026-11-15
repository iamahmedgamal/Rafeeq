import { useEffect, useState } from 'react'
import { addDoc, collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { BUILTIN } from './data/services'
import { buildRadarChangeRecord, RADAR_CATEGORIES, RADAR_REVIEW_STATUSES } from './data/radarSchema'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-[#1E4D54] dark:bg-[#0B2529] dark:text-[#E9EEE9]'

export default function AdminRadar() {
  const [rss, setRss] = useState({ loading: false, items: [], checkedAt: '' })
  const [staged, setStaged] = useState([])
  const [form, setForm] = useState({
    serviceId: BUILTIN[0].id,
    category: 'fees',
    previousInfo: '',
    newInfo: '',
    officialSourceUrl: '',
    sourceAuthority: '',
    sourceType: 'official',
    effectiveDate: '',
    confidence: 'high',
    userExplanation: ''
  })
  const [msg, setMsg] = useState('')

  const loadStaged = async () => {
    try {
      const s = await getDocs(query(collection(db, 'radarChanges'), orderBy('detectedAt', 'desc'), limit(40)))
      setStaged(s.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { loadStaged() }, [])

  const scanRss = async () => {
    setRss(r => ({ ...r, loading: true }))
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch('/api/radar', { headers: { Authorization: 'Bearer ' + tok } })
      const j = await r.json()
      setRss({ loading: false, items: j.items || [], checkedAt: j.checkedAt || '' })
    } catch {
      setRss(r => ({ ...r, loading: false }))
    }
  }

  const stageChange = async e => {
    e.preventDefault()
    if (!form.newInfo.trim()) return
    const svc = BUILTIN.find(x => x.id === form.serviceId)
    const rec = buildRadarChangeRecord({ ...form, serviceName: svc?.name || form.serviceId })
    await addDoc(collection(db, 'radarChanges'), rec)
    await audit('radar_stage', `${rec.serviceName}: ${rec.category}`)
    setForm(f => ({ ...f, previousInfo: '', newInfo: '', userExplanation: '' }))
    setMsg('تم حفظ التغيير في قائمة المراجعة (لن يُنشر للمستخدمين قبل الاعتماد).')
    loadStaged()
  }

  const decide = async (item, status) => {
    const by = auth.currentUser?.email || ''
    const history = [...(item.approvalHistory || []), { status, by, at: new Date().toISOString() }]
    await updateDoc(doc(db, 'radarChanges', item.id), {
      reviewStatus: status,
      lastVerified: new Date().toISOString().slice(0, 10),
      approvalHistory: history
    })
    if (status === 'approved' && item.serviceId) {
      const svc = BUILTIN.find(x => x.id === item.serviceId)
      if (svc) {
        await addDoc(collection(db, 'serviceVersions'), { serviceId: svc.id, snapshot: svc, archivedAt: serverTimestamp(), by })
        await setDoc(doc(db, 'services', svc.id), {
          ...svc,
          verifiedAt: new Date().toISOString().slice(0, 10),
          source: item.sourceAuthority || svc.source,
          link: item.officialSourceUrl || svc.link,
          lastChangeNote: item.userExplanation || item.newInfo
        }, { merge: true })
      }
    }
    await audit('radar_decide', `${item.id} -> ${status}`)
    loadStaged()
  }

  return (
    <div className="space-y-4">
      <div className={card + ' space-y-2'}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">رادار التغييرات الحكومية (12 فئة)</h2>
            <p className="text-xs text-slate-500">لا يتم نشر أي تغيير تلقائياً قبل مراجعة الإدارة والتحقق من المصدر.</p>
          </div>
          <button onClick={scanRss} disabled={rss.loading} className="rounded-xl bg-[#168B78] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
            {rss.loading ? 'بيفحص...' : 'فحص الأخبار الآن'}
          </button>
        </div>
        {rss.items.map((x, i) => (
          <div key={i} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1E4D54] p-2 text-xs">
            <div>
              <span className="font-bold">[{x.catAr}]</span> {x.title}
              <span className={"mr-2 rounded px-1.5 py-0.5 text-[10px] font-bold " + (x.isVerifiedSource ? "bg-emerald/15 text-[#168B78]" : "bg-amber-100 text-amber-900")}>{x.isVerifiedSource ? 'نطاق رسمي موثق' : 'يحتاج مراجعة يدوية'}</span>
            </div>
            <button onClick={() => setForm(f => ({ ...f, category: x.cat, newInfo: x.title, officialSourceUrl: x.link, sourceAuthority: x.source, sourceType: x.sourceType }))} className="shrink-0 rounded-lg bg-navy px-2.5 py-1 font-bold text-white">تجهيز للمراجعة</button>
          </div>
        ))}
      </div>

      {msg && <p className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy">{msg}</p>}

      <form onSubmit={stageChange} className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">تسجيل تغيير للمراجعة</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select className={inp} value={form.serviceId} onChange={e => setForm({ ...form, serviceId: e.target.value })}>
            {BUILTIN.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className={inp} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
            {RADAR_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <textarea className={inp} rows={2} placeholder="المعلومة السابقة" value={form.previousInfo} onChange={e => setForm({ ...form, previousInfo: e.target.value })} />
          <textarea className={inp} rows={2} placeholder="المعلومة الجديدة المرصودة" value={form.newInfo} onChange={e => setForm({ ...form, newInfo: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input className={inp} dir="ltr" placeholder="رابط المصدر الرسمي" value={form.officialSourceUrl} onChange={e => setForm({ ...form, officialSourceUrl: e.target.value })} />
          <input className={inp} placeholder="الجهة المصدرة" value={form.sourceAuthority} onChange={e => setForm({ ...form, sourceAuthority: e.target.value })} />
          <select className={inp} value={form.sourceType} onChange={e => setForm({ ...form, sourceType: e.target.value })}>
            <option value="official">إعلان رسمي</option>
            <option value="third_party">تقرير طرف ثالث</option>
          </select>
        </div>
        <input className={inp} placeholder="شرح مبسط للمستخدم (ما الذي تغير؟)" value={form.userExplanation} onChange={e => setForm({ ...form, userExplanation: e.target.value })} />
        <button type="submit" className="rounded-xl bg-[#168B78] px-5 py-2 text-xs font-bold text-white">إضافة لقائمة المراجعة</button>
      </form>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">قائمة التغييرات ({staged.length})</h3>
        {staged.map(item => (
          <div key={item.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-[#1E4D54] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{item.serviceName} · {RADAR_CATEGORIES.find(c => c.id === item.category)?.label}</span>
              <span className="font-bold">{RADAR_REVIEW_STATUSES[item.reviewStatus]?.label || item.reviewStatus}</span>
            </div>
            <p className="text-slate-600">السابق: {item.previousInfo || '—'} | الجديد: <strong>{item.newInfo}</strong></p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button onClick={() => decide(item, 'approved')} className="rounded-lg bg-[#168B78] px-2.5 py-1 font-bold text-white">اعتماد ونشر</button>
              <button onClick={() => decide(item, 'needs_verification')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">طلب تحقق</button>
              <button onClick={() => decide(item, 'rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
