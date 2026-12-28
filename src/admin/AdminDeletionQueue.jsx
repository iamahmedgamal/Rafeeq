import { useEffect, useMemo, useState } from 'react'
import { collection, documentId, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { serverErrorText } from './serverErrorText'
import { adminApi } from './api'
import { BarList, Button, Card, Empty, PageHeader, Skeleton } from './ui'
import { adminDir, adminText } from './adminI18n.js'
import { arDate } from '../utils/dateFormat.js'
import { confirmAction } from './confirmAction'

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
// day/month order is ambiguous. A missing date is named as missing, never today and never a dash.
const dayAr = (value, lang='ar') => {
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) return adminText(lang,'تاريخ مش مسجل')
  // One date shape for the whole dashboard, from the one helper that writes it (21 Dec 2026: this screen had its own
  // Intl formatter, which agreed with arDate today and could drift tomorrow).
  return arDate(new Date(ms).toISOString().slice(0, 10), lang) || adminText(lang,'تاريخ مش مسجل')
}
// A request is a person, not an identifier. The name (or the email when that is all there is) is the heading; the
// uid stays available for diagnosis, folded away, because it is the only thing that identifies an account with no
// email and no name yet.
// Four fallbacks, narrowest to broadest: the name, a name read for this account, the email's local part, then the
// first eight characters of the uid. «بدون اسم» on an admin card tells the person handling a deletion nothing, so it
// is the last resort rather than the second one (Ahmed, 17 Dec 2026).
const personLine = (row, names, lang='ar') => row.name || names?.get(row.uid) || (row.email ? row.email.split('@')[0] : (row.uid ? String(row.uid).slice(0, 8) : adminText(lang,'بدون اسم')))

// Account-deletion queue: requests land here from the app/website, execute automatically after
// 7 days, and staff may only cancel sooner (a failed execution may be retried). There is no approval step — the request is
// the confirmation. Failed rows stay visible until a person resolves them.
export default function AdminDeletionQueue({ setMsg, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [names, setNames] = useState(() => new Map(nameCache))
  const [namesPending, setNamesPending] = useState(0)
  const [namesFailed, setNamesFailed] = useState(false)
  const load = async () => {
    if (loading) return
    setLoading(true)
    try {
      const r = await adminApi('/api/account', { action: 'admin_list_deletions' })
      if (r.ok) { setRows(Array.isArray(r.requests) ? r.requests : []); setError('') }
      else { setError(r.code ? serverErrorText(lang, r.code, r.error) : at('تعذر تحميل طابور الحذف')) }
    } catch { setError(at('تعذر تحميل طابور الحذف')) }
    finally { setLoading(false) }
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
    resolveNames().then(() => setNamesFailed(false)).catch(() => setNamesFailed(true)).finally(() => setNamesPending(0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted.length])
  const act = async (action, row, label) => {
    const who = personLine(row, names, lang) + (row.email ? ' · ' + row.email : ' · ' + row.uid)
    if (!(await confirmAction({message: (action === 'admin_execute_deletion' ? at('تنفيذ حذف الحساب دلوقتي؟ الخطوة دي مش بتتراجع.') : at('إلغاء طلب الحذف؟ الحساب هيفضل زي ما هو.')) + '\n' + who}))) return
    setBusy(row.uid + action)
    try {
      const r = await adminApi('/api/account', { action, uid: row.uid })
      setMsg?.(r.ok ? label : (r.code ? serverErrorText(lang, r.code, r.error) : at('الطلب ما اتنفذش')))
    } catch { setMsg?.(at('الطلب ما اتنفذش')) }
    finally { setBusy('') }
    load()
  }
  const remaining = iso => {
    const ms = Date.parse(iso) - Date.now()
    if (!Number.isFinite(ms)) return ''
    if (ms <= 0) return at('معاده جه')
    const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000)
    return d > 0 ? at('باقي {d} يوم و{h} ساعة',{d,h}) : h > 0 ? at('باقي {h} ساعة',{h}) : at('بعد {m} دقيقة',{m:Math.max(1,Math.ceil(ms/60000))})
  }
  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader title={at('طلبات حذف الحساب')} subtitle={at('الطلب بيتنفّذ في ميعاده بعد 7 أيام من تسجيله. تقدر تلغي قبل كده، ومفيش تنفيذ مبكر ولا خطوة موافقة لأن الطلب نفسه هو التأكيد. اللي بيفضل من السجلات المالية بعد التنفيذ: المبلغ والتاريخ والمنتج بس — من غير رقم إيصال ومن غير أي معرّف للحساب.')} actions={<Button onClick={load} disabled={loading||!!busy}>{at(loading?'بيتحمّل…':'تحديث من السيرفر')}</Button>} />
      {error && <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center"><div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold leading-6 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">{error}</div><Button size="sm" onClick={load} disabled={loading}>{at('حاول تاني')}</Button></div>}
      {rows === null && !error && <Skeleton className="h-32 w-full" />}
      {rows?.length > 0 && <Card title={at('الطلبات حسب الحالة')} subtitle={at('من قراءة السيرفر الحالية')}><BarList items={[...Object.entries(STATE_AR).map(([state, label]) => ({ label: at(label), value: rows.filter(r => r.state === state).length })), { label: at('حالة غير معروفة'), value: rows.filter(r => !STATE_AR[r.state]).length }].filter(r => r.value > 0)} total={rows.length} scaleToTotal /></Card>}
      {rows?.length === 0 && <Empty title={at('مفيش طلبات حذف مسجلة')} body={at('الطلب بيتنفّذ في ميعاده بعد 7 أيام من تسجيله. تقدر تلغي قبل كده، ومفيش تنفيذ مبكر ولا خطوة موافقة لأن الطلب نفسه هو التأكيد.')} />}
      {namesPending > 0 && <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{at('بيتقرأ اسم صاحب الطلب…')}</p>}
      {namesFailed && <p role="alert" className="text-xs font-bold text-amber-800 dark:text-amber-200">{at('أسماء أصحاب الطلبات ما اتقرأتش، فاللي ظاهر «بدون اسم» مش معناه إن الحساب مالوش اسم. حدّث القائمة.')}</p>}
      {rows?.map(r => (
        <div key={r.uid} className="rounded-2xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words text-sm font-extrabold text-nile dark:text-mint">{personLine(r, names, lang)}</p>
              {r.email && <p className="break-all text-xs text-slate-500 dark:text-slate-400" dir="ltr">{r.email}</p>}
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.state === 'failed' ? 'bg-rose-100 text-rose-700' : 'bg-brand/10 text-brand'}`}>{STATE_AR[r.state] ? at(STATE_AR[r.state]) : at('حالة غير معروفة')}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {at('اتطلب')} <bdi>{dayAr(r.requestedAt,lang)}</bdi> {at('من المصدر')} {r.source === 'website' ? at('الموقع') : r.source === 'app' ? at('التطبيق') : at('مش معروف')} · {at('التنفيذ')} <bdi>{dayAr(r.scheduledFor,lang)}</bdi>{remaining(r.scheduledFor) ? ` (${remaining(r.scheduledFor)})` : ''}
            {r.attempts > 0 && at(' · محاولات: {n}',{n:r.attempts})}
            {r.state === 'failed' && r.lastError && at(' · آخر خطأ: {error}',{error:r.lastError})}
          </p>
          <details className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {/* 17 Dec 2026 (Ahmed): the eight characters belong in the summary, not only inside the folded body. A
                closed row that promises a value and shows none reads like a card with a missing field. */}
            <summary className="flex min-h-11 cursor-pointer select-none items-center font-bold sm:min-h-9">{at('معرّف الحساب (UID): {short}',{short:r.uid ? String(r.uid).slice(0, 8) : '—'})}</summary>
            <bdi className="mt-1 block break-all" dir="ltr">{r.uid}</bdi>
          </details>
          {['requested', 'failed'].includes(r.state) && (
            <div className="mt-3 flex gap-2">
              {r.state === 'failed' && <Button disabled={!!busy} title={busy&&busy!==r.uid+'admin_execute_deletion'?at('جاري التنفيذ...'):undefined} onClick={() => act('admin_execute_deletion', r, at('اتنفذ حذف الحساب'))}>{at(busy===r.uid+'admin_execute_deletion'?'جاري التنفيذ...':'إعادة تنفيذ الحذف')}</Button>}
              <Button disabled={!!busy} title={busy&&busy!==r.uid+'admin_cancel_deletion'?at('جاري التنفيذ...'):undefined} onClick={() => act('admin_cancel_deletion', r, at('اتلغى طلب الحذف'))}>{at(busy===r.uid+'admin_cancel_deletion'?'جاري التنفيذ...':'إلغاء الطلب')}</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
