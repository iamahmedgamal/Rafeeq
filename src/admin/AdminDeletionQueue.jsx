import { useEffect, useState } from 'react'
import { adminApi } from './api'
import { BarList, Button, Card, Empty, PageHeader, Skeleton } from './ui'

const STATE_AR = { requested: 'مستني التنفيذ', executing: 'بيتنفذ دلوقتي', executed: 'اتنفذ', cancelled: 'اتلغى', failed: 'فشل — محتاج تدخل' }

// Account-deletion queue: requests land here from the app/website, execute automatically after
// 7 days, and staff may only cancel sooner (a failed execution may be retried). There is no approval step — the request is
// the confirmation. Failed rows stay visible until a person resolves them.
export default function AdminDeletionQueue({ setMsg }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const load = async () => {
    const r = await adminApi('/api/account', { action: 'admin_list_deletions' })
    if (r.ok) { setRows(r.requests || []); setError('') }
    else { setRows(null); setError(r.error || 'تعذر تحميل طابور الحذف') }
  }
  useEffect(() => { load() }, [])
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-nile dark:text-mint" dir="ltr">{r.email || r.uid}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.state === 'failed' ? 'bg-rose-100 text-rose-700' : 'bg-brand/10 text-brand'}`}>{STATE_AR[r.state] || r.state}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            اتطلب {r.requestedAt?.slice(0, 10)} من {r.source === 'website' ? 'الموقع' : 'التطبيق'} · التنفيذ {r.scheduledFor?.slice(0, 10)} ({remaining(r.scheduledFor)}) · الخزنة على درايف: {r.vaultDecision === 'delete' ? 'امسح المجلد' : 'سيبه'}
            {r.attempts > 0 && ` · محاولات: ${r.attempts}`}
            {r.state === 'failed' && r.lastError && ` · آخر خطأ: ${r.lastError}`}
          </p>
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
