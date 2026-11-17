import { apiUrl } from './utils/apiBase'
import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { BUILTIN } from './data/services'
import { buildRadarChangeRecord, RADAR_CATEGORIES, RADAR_REVIEW_STATUSES } from './data/radarSchema'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'

export default function AdminRadar() {
  const [section, setSection] = useState('gov') // gov | schools | family
  const [rss, setRss] = useState({ loading: false, items: [], checkedAt: '' })
  const [queue, setQueue] = useState([])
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

  const loadAll = async () => {
    try {
      const s = await getDocs(query(collection(db, 'radarChanges'), orderBy('detectedAt', 'desc'), limit(40)))
      setStaged(s.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const q = await getDocs(query(collection(db, 'radarQueue'), orderBy('createdAt', 'desc'), limit(60)))
      setQueue(q.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { loadAll() }, [])

  const scanOnline = async () => {
    setRss(r => ({ ...r, loading: true }))
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch(apiUrl(`/api/radar?mode=${section}`), { headers: { Authorization: 'Bearer ' + tok } })
      const j = await r.json()
      const items = j.items || []
      setRss({ loading: false, items, checkedAt: j.checkedAt || '' })
      // Stage top 5 fresh items into radarQueue for admin review (never auto-published)
      let added = 0
      for (const item of items.slice(0, 5)) {
        if (queue.some(q => q.title === item.title)) continue
        await addDoc(collection(db, 'radarQueue'), {
          mode: section,
          title: item.title,
          description: item.catAr || '',
          ageGroup: item.ageGroup || '',
          sourceUrl: item.link || '',
          sourceName: item.source || '',
          isVerifiedSource: !!item.isVerifiedSource,
          status: 'pending',
          createdAt: serverTimestamp()
        })
        added++
      }
      if (added) {
        setMsg(`تم جلب ${items.length} نتيجة وإضافة ${added} عنصر لقائمة المراجعة (لن تظهر في التطبيق قبل موافقتك).`)
        loadAll()
      } else {
        setMsg(`تم فحص ${items.length} نتيجة — كلها موجودة مسبقاً أو جاهزة تحت.`)
      }
    } catch {
      setRss(r => ({ ...r, loading: false }))
      setMsg('تعذر الفحص الأونلاين حالياً.')
    }
  }

  const approveQueueItem = async (item) => {
    try {
      if (item.mode === 'schools') {
        await addDoc(collection(db, 'schools'), {
          name: item.title,
          area: item.area || 'القاهرة الكبرى',
          type: item.type || 'لغات / حكومي',
          sourceUrl: item.sourceUrl || '',
          verifiedAt: new Date().toISOString().slice(0, 10),
          createdAt: serverTimestamp()
        })
      } else if (item.mode === 'family') {
        await addDoc(collection(db, 'familyTips'), {
          title: item.title,
          description: item.description || item.title,
          ageGroup: item.ageGroup || '0-3 شهور',
          sourceUrl: item.sourceUrl || '',
          createdAt: serverTimestamp()
        })
      } else {
        await addDoc(collection(db, 'services'), {
          name: item.title,
          online: 'راجع الرابط الرسمي',
          docs: [item.description || 'البطاقة الشخصية'],
          steps: ['مراجعة التفاصيل من المصدر الرسمي'],
          fees: ['تحدد حسب المصلحة'],
          link: item.sourceUrl || 'https://digital.gov.eg',
          source: item.sourceName || 'رادار رفيق',
          verifiedAt: new Date().toISOString().slice(0, 10)
        })
      }
      await updateDoc(doc(db, 'radarQueue', item.id), { status: 'published', publishedAt: serverTimestamp() })
      await audit('radar_queue_publish', `${item.mode}: ${item.title}{item.summary&&<p className="mt-1 text-xs font-normal leading-5 text-slate-600 dark:text-slate-300">{item.summary}</p>}`)
      setMsg('تمت الإضافة للتطبيق مباشرة بدون أي تعديل في الكود!')
      loadAll()
    } catch (e) {
      setMsg('تعذر النشر: ' + e.message)
    }
  }

  const removeQueueItem = async (id) => {
    await deleteDoc(doc(db, 'radarQueue', id))
    loadAll()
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
    loadAll()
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
    loadAll()
  }

  const visibleQueue = queue.filter(q => q.mode === section && q.status !== 'published')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[['gov', 'مصالح حكومية'], ['schools', 'مدارس'], ['family', 'الأسرة والطفل (حسب العمر)']].map(([k, l]) => (
          <button key={k} onClick={() => setSection(k)} className={'rounded-xl px-4 py-2 text-xs font-bold ' + (section === k ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{l}</button>
        ))}
      </div>

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">الرادار الذكي — {section === 'gov' ? 'المصالح الحكومية' : section === 'schools' ? 'المدارس والتنسيق' : 'معلومات الأسرة والطفل'}</h2>
            <p className="text-xs text-slate-500">ابحث أونلاين بضغطة زر؛ كل النتائج بتتحط في قائمة الانتظار هنا ومبتتنشرش للتطبيق غير لما تدوس «اعتماد وإضافة للتطبيق».</p>
          </div>
          <button onClick={scanOnline} disabled={rss.loading} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
            {rss.loading ? 'جاري البحث أونلاين...' : 'بحث وجلب بيانات جديدة الآن'}
          </button>
        </div>

        {msg && <p className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy dark:bg-night dark:text-mint">{msg}</p>}

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-500">قائمة الانتظار للمراجعة ({visibleQueue.length})</h3>
          {visibleQueue.map(item => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-night-line">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{item.title}</p>
                <p className="text-[11px] text-slate-500">{item.ageGroup ? `الفئة: ${item.ageGroup} · ` : ''}{item.sourceName} · {item.isVerifiedSource ? 'مصدر موثق' : 'مراجعة يدوية'}</p>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => approveQueueItem(item)} className="rounded-lg bg-brand px-3 py-1 font-bold text-white">اعتماد وإضافة للتطبيق</button>
                {section === 'gov' && <button onClick={() => setForm(f => ({ ...f, newInfo: item.title || f.newInfo, officialSourceUrl: item.url || f.officialSourceUrl, sourceAuthority: item.sourceName || f.sourceAuthority }))} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-nile dark:bg-night dark:text-slate-200">تعبئة في المسودة</button>}
                <button onClick={() => removeQueueItem(item.id)} className="rounded-lg bg-rose-50 px-2.5 py-1 font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">تجاهل</button>
              </div>
            </div>
          ))}
          {!visibleQueue.length && <p className="text-xs text-slate-400">اضغط «بحث وجلب بيانات جديدة الآن» لسحب أحدث البيانات في هذا القسم.</p>}
        </div>
      </div>

      {section === 'gov' && (
        <>
          <form onSubmit={stageChange} className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">تسجيل تحديث يدوي على مصلحة قائمة</h3>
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
            <button type="submit" className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white">إضافة لقائمة المراجعة</button>
          </form>

          <div className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">قائمة التغييرات المسجلة ({staged.length})</h3>
            {staged.map(item => (
              <div key={item.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{item.serviceName} · {RADAR_CATEGORIES.find(c => c.id === item.category)?.label}</span>
                  <span className="font-bold">{RADAR_REVIEW_STATUSES[item.reviewStatus]?.label || item.reviewStatus}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">السابق: {item.previousInfo || '—'} | الجديد: <strong>{item.newInfo}</strong></p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button onClick={() => decide(item, 'approved')} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد ونشر</button>
                  <button onClick={() => decide(item, 'needs_verification')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">طلب تحقق</button>
                  <button onClick={() => decide(item, 'rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
