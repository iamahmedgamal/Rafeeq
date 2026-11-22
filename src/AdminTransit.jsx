import { invalidateRefCache } from './utils/refCache'
import { adminApi } from './admin/api'
import { Button, PageHeader } from './admin/ui'
import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, getDocsFromServer, limit, orderBy, query, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { ROUTE_STATUSES } from './utils/transitModeration'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

export default function AdminTransit() {
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])
  const [fareEvidence, setFareEvidence] = useState({})
  const [remoteItems, setRemoteItems] = useState([])
  const [remoteIc, setRemoteIc] = useState([])
  const [jsonTarget, setJsonTarget] = useState('transitData')
  const [jsonType, setJsonType] = useState('train')
  const [jsonText, setJsonText] = useState('')
  const [jsonMsg, setJsonMsg] = useState('')

  const [loadState, setLoadState] = useState('loading')
  const [loadErrors, setLoadErrors] = useState([])
  const [busy, setBusy] = useState(false)
  const [reviewing, setReviewing] = useState('')
  const [reviewMsg, setReviewMsg] = useState('')

  const load = async () => {
    setLoadState('loading')
    const sources = [
      [query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(50)), setRoutes, 'اقتراحات الخطوط'],
      [query(collection(db, 'transitReports'), orderBy('ts', 'desc'), limit(40)), setReports, 'بلاغات الخطوط'],
      [query(collection(db, 'transitData'), limit(100)), setRemoteItems, 'بيانات المواصلات'],
      [query(collection(db, 'intercityData'), limit(100)), setRemoteIc, 'بيانات السفر']
    ]
    const failures = await Promise.all(sources.map(async ([q, setter, label]) => {
      try { setter((await getDocsFromServer(q)).docs.map(item => ({ ...item.data(), id: item.id }))) }
      catch { setter([]);return label }
      return null
    }))
    setLoadErrors(failures.filter(Boolean))
    setLoadState('ready')
  }

  useEffect(() => { load() }, [])

  const importJson = async () => {
    setJsonMsg('')
    setBusy(true)
    try {
      const entries = JSON.parse(jsonText)
      if (!Array.isArray(entries) || !entries.length || entries.length > 200 || entries.some(item=>!item||typeof item!=='object'||Array.isArray(item))) {
        throw new Error('استخدم قائمة JSON من 1 إلى 200 عنصر، وكل عنصر لازم يكون كائن.')
      }
      const batch=writeBatch(db)
      for (const item of entries) {
        const payload=jsonTarget==='transitData'?{...item,type:item.type||jsonType,updatedAt:serverTimestamp()}:{...item,updatedAt:serverTimestamp()}
        batch.set(doc(collection(db,jsonTarget)),payload)
      }
      await batch.commit()
      invalidateRefCache(jsonTarget)
      await audit('transit_json_import', `${jsonTarget}: +${entries.length}`)
      setJsonText('')
      setJsonMsg(`تم استيراد ${entries.length} عنصر.`)
      await load()
    } catch (e) { setJsonMsg('تعذر الاستيراد: ' + e.message) }
    finally { setBusy(false) }
  }

  const reviewFare = async (route, clear) => {
    setReviewing(route.id)
    setReviewMsg('')
    try {
      const result = await adminApi('/api/transit', { action: 'fare_review', routeId: route.id, evidence: fareEvidence[route.id] || '', clear: !!clear })
      if (!result.ok) throw new Error(result.error)
      setReviewMsg(clear ? 'اتشالت مراجعة الأجرة.' : 'اتسجلت مراجعة الأجرة بتاريخها ومصدرها.')
      await load()
    } catch (error) { setReviewMsg(error.message || 'تعذر حفظ مراجعة الأجرة.') }
    finally { setReviewing('') }
  }

  const setStatus = async (route, status) => {
    setReviewing(route.id)
    setReviewMsg('')
    try {
      const result=await adminApi('/api/transit',{ action:'moderate', routeId:route.id, status })
      if(!result.ok)throw new Error(result.error)
      setReviewMsg(result.rewardedPts?`تم تحديث حالة الخط وإضافة ${result.rewardedPts} نقطة.`:'تم تحديث حالة الخط.')
      await load()
    } catch(error) { setReviewMsg(error.message||'تعذر تحديث حالة الخط.') }
    finally { setReviewing('') }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="إدارة المواصلات" subtitle="راجع الخطوط المقترحة والبلاغات واستورد بيانات المواصلات."
        actions={<Button disabled={loadState==='loading'||busy||!!reviewing} onClick={load}>تحديث البيانات</Button>} />
      {loadState==='loading'&&<p role="status" className="text-sm">جاري تحميل البيانات…</p>}
      {!!loadErrors.length&&<p role="status" className="text-sm text-rose-700 dark:text-rose-300">تعذر تحميل: {loadErrors.join('، ')}.</p>}
      {reviewMsg&&<p role="status" className="text-sm font-semibold">{reviewMsg}</p>}
      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">استيراد بيانات المواصلات</h2>
          <span className="text-[11px] font-bold text-slate-500">مواقف/قطارات/باصات: {loadState==='ready'&&!loadErrors.includes('بيانات المواصلات')?remoteItems.length:'—'} · سوبر جيت: {loadState==='ready'&&!loadErrors.includes('بيانات السفر')?remoteIc.length:'—'}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">ارفع ملف JSON أو الصق محتواه لإضافة خطوط ومحطات جديدة.</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <select aria-label="مجموعة البيانات" value={jsonTarget} onChange={e => setJsonTarget(e.target.value)} className="min-h-11 max-w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold dark:border-night-line dark:bg-night">
            <option value="transitData">مواصلات داخلية</option>
            <option value="intercityData">سفر وسوبر جيت</option>
          </select>
          {jsonTarget === 'transitData' && (
            <select aria-label="نوع المواصلة" value={jsonType} onChange={e => setJsonType(e.target.value)} className="min-h-11 max-w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold dark:border-night-line dark:bg-night">
              <option value="train">قطار</option>
              <option value="bus">نقل عام</option>
              <option value="hub">موقف</option>
              <option value="metro">محطة مترو</option>
            </select>
          )}
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-paper px-3 py-1.5 font-bold text-nile focus-within:outline focus-within:outline-2 focus-within:outline-brand dark:bg-night dark:text-mint">
            رفع ملف JSON
            <input type="file" accept=".json,application/json" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setJsonText(String(r.result || '')); r.readAsText(f) }} />
          </label>
        </div>
        <textarea aria-label="محتوى JSON" rows={4} value={jsonText} onChange={e => setJsonText(e.target.value)} dir="ltr" placeholder='[{"no":"990","line":"القاهرة ← المنصورة","dep":"10:00 ص","arr":"12:15 م","price":"حسب الدرجة"}]' className="w-full rounded-xl border border-slate-300 bg-white p-2.5 font-mono text-xs dark:border-night-line dark:bg-night" />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy||!!reviewing||!jsonText.trim()} onClick={importJson} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">استيراد إلى التطبيق</button>
          {jsonMsg && <span role="status" className="text-xs font-bold text-brand dark:text-mint">{jsonMsg}</span>}
        </div>
        {(remoteItems.length > 0 || remoteIc.length > 0) && (
          <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-slate-200 pt-2 dark:border-night-line">
            {[...remoteItems.map(x => ({ ...x, _col: 'transitData' })), ...remoteIc.map(x => ({ ...x, _col: 'intercityData' }))].map(it => (
              <div key={it._col + '_' + it.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                <span className="truncate font-bold">{it.hub || it.line || it.name || it.company || it.no} <span className="text-[10px] font-normal text-slate-500">({it.type || 'intercity'})</span></span>
                <button type="button" onClick={async () => { await deleteDoc(doc(db, it._col, it.id)); invalidateRefCache(it._col); load() }} className="shrink-0 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">حذف</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold">إدارة خطوط المواصلات المجتمعية ({routes.length})</h2>
        {routes.map(r => (
          <div key={r.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.name} ({r.origin} ← {r.destination})</span>
              <span className="font-bold">{ROUTE_STATUSES[r.status]?.label || r.status}{r.fare?` · أجرة مقترحة: ${r.fare}`:''}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">تأكيدات: {r.confirmCount || 0} · إبلاغات: {r.reportCount || 0}</p>
            <div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||busy} onClick={() => setStatus(r, 'verified')} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">توثيق المسار</button>
              <button disabled={!!reviewing||busy} onClick={() => setStatus(r, 'community_confirmed')} className="rounded-lg bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 font-bold">مؤكد مجتمعياً</button>
              <button disabled={!!reviewing||busy} onClick={() => setStatus(r, 'stale')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">قديم</button>
              <button disabled={!!reviewing||busy} onClick={() => setStatus(r, 'rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
            {r.fare && <div className="space-y-1.5 rounded-xl bg-slate-50 p-2 dark:bg-night">
              <p className="font-semibold">الأجرة المقترحة: {r.fare} · {r.fareReview?.verifiedAt && r.fareReview.fare === String(r.fare).trim() ? `اتراجعت ${String(r.fareReview.verifiedAt).slice(0,10)} (${r.fareReview.evidence})` : 'غير مراجعة (مش بتظهر للمستخدمين)'}</p>
              <input aria-label="مصدر مراجعة الأجرة" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder="مصدر مراجعة الأجرة وتاريخه" value={fareEvidence[r.id] || ''} onChange={e => setFareEvidence({ ...fareEvidence, [r.id]: e.target.value })} />
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||busy} onClick={() => reviewFare(r, false)} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">تسجيل مراجعة الأجرة</button>
                {r.fareReview && <button disabled={!!reviewing||busy} onClick={() => reviewFare(r, true)} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night-2">شيل مراجعة الأجرة</button>}
              </div>
            </div>}
          </div>
        ))}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">البلاغات الواردة ({reports.length})</h3>
        {reports.map(p => (
          <div key={p.id} className="rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs">
            <p className="font-bold">{p.routeName} · {p.reason}</p>
            {p.proposed && <p className="font-semibold">المقترح: {p.proposed}</p>}
            {p.note && <p className="text-slate-600">{p.note}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
