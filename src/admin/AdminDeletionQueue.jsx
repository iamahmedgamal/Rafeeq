import { useEffect, useMemo, useState } from 'react'
import { collection, documentId, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { BarList, Button, Card, Empty, PageHeader, Skeleton } from './ui'

// A name is a read, and the queue can hold hundreds of rows, so names are resolved here rather than on the server:
// only for rows drawn on screen, once per account, and remembered for the session. Firestore bills per document, so
// the batch is about round trips; the cache is what keeps the second look free. The queue itself is what the request
// recorded, so this is the only read this screen adds.
const NAME_CACHE_KEY = 'rfq_deletion_names'
const NAME_BATCH = 30
const nameCache = new Map((() => { try { return JSON.parse(sessionStorage.getItem(NAME_CACHE_KEY) || '[]') } catch { return [] } })())
function rememberNames(entries) {
  for (const [uid, name] of entries) nameCache.set(uid, name)
  try { sessionStorage.setItem(NAME_CACHE_KEY, JSON.stringify([...nameCache])) } catch {}
}
// Reads spent by this screen since the page loaded. Exposed in development so the cost can be measured rather than
// guessed: it is the number a quota complaint is answered with.
let reads = 0
if (typeof window !== 'undefined') window.__rfqDeletionReads = () => reads

const STATE_AR = { requested: 'مستني التنفيذ', executing: 'بيتنفذ دلوقتي', executed: 'اتنفذ', cancelled: 'اتلغى', failed: 'فشل — محتاج تدخل' }
// One date shape for the whole queue, and western digits: a raw ISO string reads as machine output and its
// day/month order is ambiguous. A missing date prints a dash, never today.
const dayAr = value => {
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return '—'
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(ms)
}
// A request is a person, not an identifier. The name (or the email when that is all there is) is the heading; the
// uid stays available for diagnosis, folded away, because it is the only thing that identifies an account with no
// email and no name yet.
const personLine = (row, names) => row.name || names?.get(row.uid) || (row.email ? row.email.split('@')[0] : 'بدون اسم')

// Account-deletion queue: requests land here from the app/website, execute automatically after
// 7 days, and staff may only cancel sooner (a failed execution may be retried). There is no approval step — the request is
// the confirmation. Failed rows stay visible until a person resolves them.
export default function AdminDeletionQueue({ setMsg }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [names, setNames] = useState(() => new Map(nameCache))
  const [namesPending, setNamesPending] = useState(0)
  const load = async () => {
    const r = await adminApi('/api/account', { action: 'admin_list_deletions' })
    if (r.ok) { setRows(r.requests || []); setError('') }
    else { setRows(null); setError(r.error || 'تعذر تحميل طابور الحذف') }
  }
  useEffect(() => { load() }, [])
  // Resolve the names of the rows on screen that have no name yet and are not already remembered. One read per
  // account, ever, per session; a second visit to this screen reads nothing.
  const wanted = useMemo(() => (rows || []).filter(r => !r.name && !r.email && !names.has(r.uid)).map(r => r.uid), [rows, names])
  const resolveNames = async (limit = NAME_BATCH) => {
    const batch = wanted.filter(uid => !nameCache.has(uid)).slice(0, limit)
    if (!batch.length) return
    for (let i = 0; i < batch.length; i += NAME_BATCH) {
      const chunk = batch.slice(i, i + NAME_BATCH)
      const snapshot = await getDocs(query(collection(db, 'users'), where(documentId(), 'in', chunk)))
      reads += snapshot.size
      const found = []
      for (const doc of snapshot.docs) {
        const name = String(doc.data()?.name || '').trim().slice(0, 80)
        if (name) found.push([doc.id, name])
      }
      rememberNames(found)
      // An account with no name still has to be remembered as looked up, or it is read again on the next render.
      rememberNames(chunk.filter(uid => !found.some(([id]) => id === uid)).map(uid => [uid, '']))
    }
    setNames(new Map(nameCache))
  }
  useEffect(() => {
    if (!wanted.length) return
    setNamesPending(wanted.length)
    resolveNames().finally(() => setNamesPending(0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted.length])
  const act = async (action, uid, label) => {
    if (!window.confirm(action === 'admin_execute_deletion' ? 'تنفيذ حذف الحساب دلوقتي؟ الخطوة دي مش بتتراجع.' : 'إلغاء طلب الحذف؟ الحساب هيفضل زي ما هو.')) return
    setBusy(uid + action)
    const r = await adminApi('/api/account', { action, uid })
    setBusy('')
    setMsg?.(r.ok ? label : (r.error || 'الطلب ما اتنفذش'))
    load()
  }
  const remaining = iso => {
    const ms = Date.parse(iso) - Date.now()
    if (!Number.isFinite(ms)) return ''
    if (ms <= 0) return 'معاده جه'
    const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000)
    return d > 0 ? `باقي ${d} يوم و${h} ساعة` : `باقي ${h} ساعة`
  }
  return (
    <div className="space-y-4">
      <PageHeader title="طلبات حذف الحساب" subtitle="الطلب بيتنفذ أوتوماتيك بعد 7 أيام من تسجيله. تقدر تلغي قبل كده، ومفيش تنفيذ مبكر ولا خطوة موافقة لأن الطلب نفسه هو التأكيد." actions={<Button onClick={load}>تحديث من السيرفر</Button>} />
      {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">طابور الحذف ما اتقراش: {error} <Button size="sm" onClick={load}>حاول تاني</Button></div>}
      {rows === null && !error && <Skeleton className="h-32 w-full" />}
      {rows?.length > 0 && <Card title="الطلبات حسب الحالة" subtitle="من قراءة السيرفر الحالية"><BarList items={Object.entries(STATE_AR).map(([state, label]) => ({ label, value: rows.filter(r => r.state === state).length })).filter(r => r.value > 0)} total={rows.length} scaleToTotal /></Card>}
      {rows?.length === 0 && <Empty title="مفيش طلبات حذف مسجلة" />}
      {rows?.map(r => (
        <div key={r.uid} className="rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words text-sm font-extrabold text-nile dark:text-mint">{personLine(r, names)}</p>
              {r.email && <p className="break-all text-xs text-slate-500 dark:text-slate-400" dir="ltr">{r.email}</p>}
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.state === 'failed' ? 'bg-rose-100 text-rose-700' : 'bg-brand/10 text-brand'}`}>{STATE_AR[r.state] || r.state}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            اتطلب <bdi>{dayAr(r.requestedAt)}</bdi> من {r.source === 'website' ? 'الموقع' : 'التطبيق'} · التنفيذ <bdi>{dayAr(r.scheduledFor)}</bdi> ({remaining(r.scheduledFor)}) · الخزنة على درايف: {r.vaultDecision === 'delete' ? 'امسح المجلد' : 'سيبه'}
            {r.attempts > 0 && ` · محاولات: ${r.attempts}`}
            {r.state === 'failed' && r.lastError && ` · آخر خطأ: ${r.lastError}`}
          </p>
          <details className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            <summary className="cursor-pointer select-none font-bold">معرّف الحساب (UID) للتشخيص</summary>
            <bdi className="mt-1 block break-all" dir="ltr">{r.uid}</bdi>
          </details>
          {['requested', 'failed'].includes(r.state) && (
            <div className="mt-3 flex gap-2">
              {r.state === 'failed' && <Button disabled={!!busy} onClick={() => act('admin_execute_deletion', r.uid, 'اتنفذ حذف الحساب')}>إعادة تنفيذ الحذف</Button>}
              <Button disabled={!!busy} onClick={() => act('admin_cancel_deletion', r.uid, 'اتلغى طلب الحذف')}>إلغاء الطلب</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
