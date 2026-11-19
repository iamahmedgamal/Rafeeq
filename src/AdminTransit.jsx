import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { ROUTE_STATUSES } from './utils/transitModeration'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

export default function AdminTransit() {
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])
  const [remoteItems, setRemoteItems] = useState([])
  const [remoteIc, setRemoteIc] = useState([])
  const [jsonTarget, setJsonTarget] = useState('transitData')
  const [jsonType, setJsonType] = useState('train')
  const [jsonText, setJsonText] = useState('')
  const [jsonMsg, setJsonMsg] = useState('')

  const load = async () => {
    try {
      const r = await getDocs(query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(50)))
      setRoutes(r.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const p = await getDocs(query(collection(db, 'transitReports'), orderBy('ts', 'desc'), limit(40)))
      setReports(p.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const td = await getDocs(query(collection(db, 'transitData'), limit(100)))
      setRemoteItems(td.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
    try {
      const ic = await getDocs(query(collection(db, 'intercityData'), limit(100)))
      setRemoteIc(ic.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch {}
  }

  useEffect(() => { load() }, [])

  const importJson = async () => {
    setJsonMsg('')
    try {
      const arr = JSON.parse(jsonText)
      if (!Array.isArray(arr) || !arr.length) throw new Error('لازم الملف يكون JSON Array فيه عناصر')
      let n = 0
      for (const item of arr) {
        const payload = jsonTarget === 'transitData' ? { ...item, type: item.type || jsonType, updatedAt: serverTimestamp() } : { ...item, updatedAt: serverTimestamp() }
        await addDoc(collection(db, jsonTarget), payload)
        n++
      }
      await audit('transit_json_import', `${jsonTarget}: +${n}`)
      setJsonText('')
      setJsonMsg(`تم استيراد ${n} عنصر بنجاح ✓`)
      load()
    } catch (e) { setJsonMsg('خطأ: ' + e.message) }
  }

  const setStatus = async (r, status) => {
    const history = [...(r.history || []), { prevStatus: r.status, nextStatus: status, at: new Date().toISOString() }]
    const alreadyRewarded = !!r.pointsAwarded
    const shouldReward = (status === 'verified' || status === 'community_confirmed') && !alreadyRewarded && !!(r.uid || r.createdBy)
    let rewardPts = 0
    if (shouldReward) {
      try {
        const cfgSnap = await getDoc(doc(db, 'settings', 'app'))
        const cpr = cfgSnap.exists() ? (cfgSnap.data()?.communityPointsRules || {}) : {}
        rewardPts = Math.max(0, Number(cpr.transitApprove ?? 10))
      } catch { rewardPts = 10 }
      const targetUid = r.uid || r.createdBy
      if (rewardPts > 0 && targetUid) {
        await setDoc(doc(db, 'communityProfiles', targetUid), { points: increment(rewardPts), updatedAt: new Date().toISOString() }, { merge: true }).catch(() => {})
        await addDoc(collection(db, 'messages'), {
          title: `مكافأة مساهمة (+${rewardPts} نقطة)`,
          body: `تم اعتماد خط المواصلات المقترح «${r.name || ''}» وإضافة ${rewardPts} نقطة لحسابك!`,
          kind: 'inbox',
          to: 'group',
          toUids: [targetUid],
          targetTab: 'transit',
          from: 'transit_reward',
          ts: serverTimestamp()
        }).catch(() => {})
      }
    }
    await updateDoc(doc(db, 'transitRoutes', r.id), { status, history, ...(shouldReward ? { pointsAwarded: true, rewardedPts: rewardPts } : {}) })
    await audit('transit_moderate', `${r.id} -> ${status}${shouldReward && rewardPts ? ` (+${rewardPts} pts)` : ''}`)
    load()
  }

  return (
    <div className="space-y-4">
      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">استيراد وتعديل بيانات المواصلات عن بُعد (JSON)</h2>
          <span className="text-[11px] font-bold text-slate-500">مواقف/قطارات/باصات: {remoteItems.length} · سوبر جيت: {remoteIc.length}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">ارفع أو الصق JSON لإضافة أو تحديث خطوط القطارات، النقل العام، المواقف، المترو، أو السوبر جيت فوراً بدون تحديث التطبيق.</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <select value={jsonTarget} onChange={e => setJsonTarget(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold dark:border-night-line dark:bg-night">
            <option value="transitData">مواصلات داخلية (transitData)</option>
            <option value="intercityData">سفر وسوبر جيت (intercityData)</option>
          </select>
          {jsonTarget === 'transitData' && (
            <select value={jsonType} onChange={e => setJsonType(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold dark:border-night-line dark:bg-night">
              <option value="train">قطار (train)</option>
              <option value="bus">نقل عام (bus)</option>
              <option value="hub">موقف (hub)</option>
              <option value="metro">محطة مترو (metro)</option>
            </select>
          )}
          <label className="cursor-pointer rounded-xl bg-paper px-3 py-1.5 font-bold text-nile dark:bg-night dark:text-mint">
            رفع ملف JSON
            <input type="file" accept=".json,application/json" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setJsonText(String(r.result || '')); r.readAsText(f) }} />
          </label>
        </div>
        <textarea rows={4} value={jsonText} onChange={e => setJsonText(e.target.value)} dir="ltr" placeholder='[{"no":"990","line":"القاهرة ← المنصورة","dep":"10:00 ص","arr":"12:15 م","price":"حسب الدرجة"}]' className="w-full rounded-xl border border-slate-300 bg-white p-2.5 font-mono text-xs dark:border-night-line dark:bg-night" />
        <div className="flex items-center gap-3">
          <button type="button" onClick={importJson} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">استيراد إلى التطبيق</button>
          {jsonMsg && <span className="text-xs font-bold text-brand dark:text-mint">{jsonMsg}</span>}
        </div>
        {(remoteItems.length > 0 || remoteIc.length > 0) && (
          <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-slate-200 pt-2 dark:border-night-line">
            {[...remoteItems.map(x => ({ ...x, _col: 'transitData' })), ...remoteIc.map(x => ({ ...x, _col: 'intercityData' }))].map(it => (
              <div key={it._col + '_' + it.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                <span className="truncate font-bold">{it.hub || it.line || it.name || it.company || it.no} <span className="text-[10px] font-normal text-slate-500">({it.type || 'intercity'})</span></span>
                <button type="button" onClick={async () => { await deleteDoc(doc(db, it._col, it.id)); load() }} className="shrink-0 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">حذف</button>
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
              <span className="font-bold">{ROUTE_STATUSES[r.status]?.label || r.status}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">تأكيدات: {r.confirmCount || 0} · إبلاغات: {r.reportCount || 0}</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setStatus(r, 'verified')} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">توثيق رسمي</button>
              <button onClick={() => setStatus(r, 'community_confirmed')} className="rounded-lg bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 font-bold">مؤكد مجتمعياً</button>
              <button onClick={() => setStatus(r, 'stale')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">قديم</button>
              <button onClick={() => setStatus(r, 'rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
          </div>
        ))}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">البلاغات الواردة ({reports.length})</h3>
        {reports.map(p => (
          <div key={p.id} className="rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs">
            <p className="font-bold">{p.routeName} · {p.reason}</p>
            {p.note && <p className="text-slate-600">{p.note}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
