import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'
import { Eye, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { BarList, Badge, Button, Card, ColumnChart, DataTable, Empty, Field, PageHeader, Stat, Toggle, fmtNum, inputCls, textareaCls } from './ui'
import { dailySeries, pct, toDate } from './analytics'
import { adminApi } from './api'

export default function AdminAI({ aiOn, setAiOn, aiFreeLim, setAiFreeLim, aiProLim, setAiProLim, onSave, runDiagnostic, aiDiag }) {
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [convs, setConvs] = useState(null)
  const [convErr, setConvErr] = useState('')
  const [reading, setReading] = useState(null)
  const [reason, setReason] = useState('')
  const [opened, setOpened] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => {
    adminApi('/api/ai', { action: 'admin_ai_stats' }).then(r => r.ok && setStats(r))
    getDocs(query(collection(db, 'aiUsageLogs'), orderBy('ts', 'desc'), limit(1000))).then(s => setLogs(s.docs.map(x => x.data()))).catch(() => {})
    adminApi('/api/ai', { action: 'admin_list_conversations' }).then(r => (r.ok ? setConvs(r.conversations || []) : (setConvs([]), setConvErr(r.error))))
  }
  useEffect(load, [])

  // Prefer the server summary; fall back to the client-readable usage log.
  const view = useMemo(() => {
    if (stats) return stats
    const total = logs.length
    const fallback = logs.filter(x => x.fallbackUsed).length
    const reasons = {}
    for (const l of logs) if (l.fallbackUsed) { const k = String(l.reason || 'unknown').split(':')[0]; reasons[k] = (reasons[k] || 0) + 1 }
    return { total, fallback, ok: total - fallback, cache: logs.filter(x => x.cacheHit).length, avgMs: total ? Math.round(logs.reduce((s, x) => s + Number(x.latencyMs || 0), 0) / total) : 0, reasons }
  }, [stats, logs])
  const perDay = useMemo(() => dailySeries(logs, l => l.ts, 14), [logs])
  const REASON_LABELS = { daily_limit: 'وصل للحد اليومي', no_key: 'مفتاح Gemini غير مضبوط', deadline: 'تجاوز المهلة', api_error: 'خطأ من Gemini', cache: 'من الكاش' }

  const openConversation = async () => {
    setBusy(true)
    const r = await adminApi('/api/ai', { action: 'admin_read_conversation', docId: reading.docId, reason })
    setBusy(false)
    if (r.ok) { setOpened(r.conversation); setReading(null); setReason('') } else alert(r.error)
  }

  return (
    <div>
      <PageHeader title="المساعد الذكي" subtitle="استخدام Gemini، أسباب الفشل، والمحادثات المحفوظة. قراءة أي محادثة بتتسجل في سجل التدقيق باسمك والسبب."
        actions={<Button onClick={load}><RefreshCw size={14} />تحديث</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="أسئلة آخر 7 أيام" value={fmtNum(view.total)} />
        <Stat label="ردود من Gemini" value={`${pct(view.ok, view.total)}%`} foot={`${fmtNum(view.ok)} سؤال`} />
        <Stat label="ردود احتياطية" value={`${pct(view.fallback, view.total)}%`} tone={pct(view.fallback, view.total) > 30 ? 'bad' : 'brand'} foot="رد من بيانات التطبيق بدل Gemini" />
        <Stat label="متوسط زمن الرد" value={`${fmtNum(view.avgMs)}ms`} foot={`${fmtNum(view.cache || 0)} من الكاش`} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="الأسئلة يومياً" subtitle="آخر 14 يوم"><ColumnChart data={perDay} valueLabel="سؤال" /></Card>
        <Card title="ليه الرد كان احتياطي؟"><BarList items={Object.entries(view.reasons || {}).map(([k, v]) => ({ label: REASON_LABELS[k] || k, value: v }))} emptyText="كل الردود جت من Gemini" /></Card>
      </div>

      <Card className="mt-4" title="المحادثات المحفوظة" subtitle="للمستخدمين المسجلين بجوجل فقط. القائمة بتعرض العنوان والتاريخ بس؛ المحتوى محتاج سبب." pad={false}
        actions={<Badge tone="brand"><ShieldCheck size={12} />وصول مُراقَب</Badge>}>
        {convs === null ? <div className="p-5 text-sm text-slate-500">جاري التحميل…</div>
          : convErr ? <Empty title="تعذر تحميل المحادثات" body={convErr} />
          : <DataTable rows={convs} rowKey={r => r.docId} empty={<Empty title="لسه مفيش محادثات محفوظة" body="المحادثات بتتحفظ تلقائياً من النسخة دي للمستخدمين المسجلين." />}
              initialSort={{ key: 'updatedAt', dir: 'desc' }}
              columns={[
                { key: 'title', label: 'أول سؤال', render: r => <span className="line-clamp-1 font-medium">{r.title || '—'}</span> },
                { key: 'uid', label: 'المستخدم', render: r => <span className="text-xs text-slate-500 rf-num" dir="ltr">{String(r.uid).slice(0, 10)}…</span> },
                { key: 'messageCount', label: 'رسائل', align: 'end', render: r => <span className="rf-num">{r.messageCount}</span> },
                { key: 'updatedAt', label: 'آخر رسالة', render: r => <span className="text-xs">{toDate(r.updatedAt)?.toLocaleString('ar-EG') || '—'}</span> },
                { key: 'open', label: '', sortable: false, render: r => <Button size="sm" onClick={e => { e.stopPropagation(); setReading(r) }}><Eye size={13} />عرض</Button> }
              ]} />}
      </Card>

      <Card className="mt-4" title="إعدادات المساعد" actions={<Button variant="primary" onClick={onSave}>حفظ</Button>}>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="md:col-span-3"><Toggle checked={aiOn} onChange={setAiOn} label="تشغيل المساعد الذكي" hint="لو اتقفل، زرار «اسأل رفيق» بيختفي من التطبيق." /></div>
          <Field label="حد الأسئلة اليومي (مجاني)"><input className={inputCls} type="number" min="1" value={aiFreeLim} onChange={e => setAiFreeLim(e.target.value)} /></Field>
          <Field label="حد الأسئلة اليومي (Pro)"><input className={inputCls} type="number" min="1" value={aiProLim} onChange={e => setAiProLim(e.target.value)} /></Field>
          <Field label="فحص الاتصال بـ Gemini" hint={aiDiag || 'بيجرب سؤال حقيقي ويعرض الموديل والزمن أو سبب الفشل.'}><Button onClick={runDiagnostic} className="w-full">تشغيل الفحص</Button></Field>
        </div>
      </Card>

      {reading && <div className="fixed inset-0 z-50 grid place-items-center bg-night/60 p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-md rounded-2xl bg-white p-5 dark:bg-night-2">
          <div className="flex items-center gap-2 text-nile dark:text-white"><Lock size={16} /><h3 className="font-bold">سبب الاطلاع على المحادثة</h3></div>
          <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">هيتسجل اسمك والسبب ووقت الاطلاع في سجل التدقيق. اطّلع فقط عند الحاجة (شكوى، بلاغ، أو مشكلة فنية).</p>
          <textarea rows={3} className={textareaCls + ' mt-3'} value={reason} onChange={e => setReason(e.target.value)} placeholder="مثال: المستخدم بلّغ إن المساعد ادّاله معلومة غلط في تذكرة رقم…" />
          <div className="mt-4 flex justify-end gap-2"><Button onClick={() => { setReading(null); setReason('') }}>إلغاء</Button><Button variant="primary" disabled={busy || reason.trim().length < 5} onClick={openConversation}>{busy ? 'جاري الفتح…' : 'فتح المحادثة'}</Button></div>
        </div>
      </div>}

      {opened && <div className="fixed inset-0 z-50 flex justify-end bg-night/50" onClick={() => setOpened(null)}>
        <aside className="flex h-full w-full max-w-lg flex-col bg-white dark:bg-night-2" onClick={e => e.stopPropagation()}>
          <header className="flex items-center justify-between gap-2 border-b border-line px-5 py-4 dark:border-night-line">
            <div className="min-w-0"><h3 className="truncate font-bold text-nile dark:text-white">{opened.title || 'محادثة'}</h3><p className="text-xs text-slate-500" dir="ltr" style={{ textAlign: 'start' }}>{opened.uid}</p></div>
            <button onClick={() => setOpened(null)} className="rounded-lg p-2 hover:bg-paper dark:hover:bg-night" aria-label="إغلاق"><X size={18} /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper p-4 dark:bg-night">
            {(opened.messages || []).map((m, i) => (
              <div key={i} className={'flex items-end gap-2 ' + (m.role === 'user' ? 'justify-start' : 'justify-end')}>
                {m.role === 'assistant' && <img src="/icon.svg" alt="" className="order-2 h-7 w-7 shrink-0 rounded-full" />}
                <div className={'max-w-[80%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13px] leading-6 ' + (m.role === 'user' ? 'bg-white text-nile dark:bg-night-2 dark:text-slate-100' : 'bg-brand text-white')}>
                  {m.text}<span className="mt-1 block text-[10px] opacity-60 rf-num" dir="ltr">{toDate(m.ts)?.toLocaleString('en-GB') || ''}{m.model ? ` · ${m.model}` : ''}</span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>}
    </div>
  )
}
