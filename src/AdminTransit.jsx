import { useEffect, useState } from 'react'
import { collection, doc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { ROUTE_STATUSES } from './utils/transitModeration'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]'

export default function AdminTransit() {
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])

  const load = async () => {
    try {
      const r = await getDocs(query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(50)))
      setRoutes(r.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const p = await getDocs(query(collection(db, 'transitReports'), orderBy('ts', 'desc'), limit(40)))
      setReports(p.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { load() }, [])

  const setStatus = async (r, status) => {
    const history = [...(r.history || []), { prevStatus: r.status, nextStatus: status, at: new Date().toISOString() }]
    await updateDoc(doc(db, 'transitRoutes', r.id), { status, history })
    await audit('transit_moderate', `${r.id} -> ${status}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold">إدارة خطوط المواصلات المجتمعية ({routes.length})</h2>
        {routes.map(r => (
          <div key={r.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-[#1E4D54] p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.name} ({r.origin} ← {r.destination})</span>
              <span className="font-bold">{ROUTE_STATUSES[r.status]?.label || r.status}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">تأكيدات: {r.confirmCount || 0} · إبلاغات: {r.reportCount || 0}</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setStatus(r, 'verified')} className="rounded-lg bg-[#168B78] px-2.5 py-1 font-bold text-white">توثيق رسمي</button>
              <button onClick={() => setStatus(r, 'community_confirmed')} className="rounded-lg bg-slate-100 dark:bg-[#0B2529] dark:text-[#E9EEE9] px-2.5 py-1 font-bold">مؤكد مجتمعياً</button>
              <button onClick={() => setStatus(r, 'stale')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">قديم</button>
              <button onClick={() => setStatus(r, 'rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
          </div>
        ))}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">البلاغات الواردة ({reports.length})</h3>
        {reports.map(p => (
          <div key={p.id} className="rounded-xl border border-slate-200 dark:border-[#1E4D54] p-2.5 text-xs">
            <p className="font-bold">{p.routeName} · {p.reason}</p>
            {p.note && <p className="text-slate-600">{p.note}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
