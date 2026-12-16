import { arDateTime } from '../utils/dateFormat.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addDoc, collection, getDocsFromServer, documentId, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { storedConversationMetrics, loadedConversationMetrics, mergeConversationPages } from '../utils/conversationMetrics'
import { ArrowRight, Bot, Copy, Download, MessageSquare, RefreshCw, Search, ShieldCheck, User, X } from 'lucide-react'
import { BarList, Badge, Button, Card, ColumnChart, Empty, Field, PageHeader, Segmented, Stat, Toggle, cx, fmtNum, inputCls } from './ui'
import { dailySeries, pct, providerOf, toDate } from './analytics'
import { summarizeAiWindow, validAiUsageSummary } from './aiUsageMetrics'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { PAGE_SIZE, pageFootText } from './pagedSources'
import FootLine from './FootLine'
import { useMetricClock } from './useMetricClock'
import { adminApi } from './api'
import { ASSISTANT_MODELS, ASSISTANT_MODEL_NOTES } from '../data/assistantInfo'
import linksReport from '../data/sourceLinksReport.json'
import { dmy } from '../utils/dateFormat'
import { failureText } from '../utils/failureText'

const REASON_LABELS = { daily_limit: 'وصل للحد اليومي', no_key: 'مفتاح Gemini غير مضبوط', deadline: 'تجاوز المهلة', api_error: 'خطأ من Gemini', cache: 'من الكاش' }

// Same shape as the server's conversationSummary(), for when the dashboard reads Firestore directly.
export function summarizeConversation(c) {
  return { ...c, ...storedConversationMetrics(c) }
}
// One page of conversations for every read path: the server call, the direct fallback, a single user's history
// and a search. The list grows with the person's own «شوف المزيد», never by loading a hundred rows up front.
export const CONV_PAGE = 20
export function matchesConversation(c, q) {
  const n = String(q || '').toLowerCase()
  if (!n) return true
  return [c.uid, c.title, ...(c.messages || []).map(m => m?.text)].some(t => String(t || '').toLowerCase().includes(n))
}

const ago = v => {
  const d = toDate(v); if (!d) return ''
  const m = (Date.now() - d.getTime()) / 6e4
  if (m < 1) return 'دلوقتي'
  if (m < 60) return `${Math.round(m)} د`
  if (m < 1440) return `${Math.round(m / 60)} س`
  if (m < 10080) return `${Math.round(m / 1440)} يوم`
  return arDateTime(d,{time:false})
}

function Thread({ conv, who, onClose, onUser, onAllForUser }) {
  const endRef = useRef(null)
  useEffect(() => { const el = endRef.current; if (el) el.scrollTop = el.scrollHeight }, [conv])
  if (!conv) return <div className="hidden h-full flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-600 lg:flex"><MessageSquare size={30} className="opacity-50" />اختار محادثة من القائمة</div>
  const asText = () => [`${conv.title || 'محادثة'} — ${who.name} (${conv.uid})`, ...(conv.messages || []).map(m => `[${toDate(m.ts)?.toLocaleString('en-GB') || ''}] ${m.role === 'user' ? 'المستخدم' : 'رفيق'}: ${m.text}`)].join('\n\n')
  const download = () => { const b = new Blob([asText()], { type: 'text/plain;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `rafeeq-chat-${conv.docId}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3 dark:border-night-line">
        <button onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 hover:bg-paper sm:min-h-9 sm:min-w-9 lg:hidden dark:hover:bg-night" aria-label="رجوع"><ArrowRight size={18} /></button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint-wash text-sm font-bold text-brand dark:bg-brand/15">{who.initial}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-nile dark:text-white">{who.name}</p>
          <p className="truncate text-xs text-slate-500" dir="ltr" style={{ textAlign: 'start' }}>{who.email || conv.uid}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={onAllForUser} title="كل محادثات المستخدم ده">كل محادثاته</Button>
        {who.known && <Button size="sm" variant="ghost" onClick={onUser}><User size={13} />الملف</Button>}
        <Button size="sm" variant="ghost" onClick={() => navigator.clipboard?.writeText(asText())} aria-label="نسخ"><Copy size={13} /></Button>
        <Button size="sm" variant="ghost" onClick={download} aria-label="تحميل"><Download size={13} /></Button>
      </header>
      <div ref={endRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper p-4 dark:bg-night">
        <p className="text-center text-xs text-slate-600">{arDateTime(toDate(conv.createdAt)) || ''} · {(conv.messages || []).length} رسالة</p>
        {(conv.messages || []).map((m, i) => {
          const fb = String(m.model || '').startsWith('fallback')
          return (
            <div key={i} className={cx('flex items-end gap-2', m.role === 'user' ? 'justify-start' : 'justify-end')}>
              {m.role === 'assistant' && <img src="/icon.svg" alt="" className="order-2 h-7 w-7 shrink-0 rounded-full" />}
              <div className={cx('max-w-[82%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13px] leading-6', m.role === 'user' ? 'rounded-es-md bg-white text-nile shadow-sm dark:bg-night-2 dark:text-slate-100' : fb ? 'rounded-ee-md bg-amber-100 text-amber-950 dark:bg-amber-900/40 dark:text-amber-100' : 'rounded-ee-md bg-brand text-white')}>
                {m.text}
                <span className="mt-1 block text-xs opacity-60 rf-num" dir="ltr">{toDate(m.ts)?.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) || ''}{m.model ? ` · ${m.model}` : ''}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function AdminAI({ users = [], profiles = [], openUser360 = () => {}, exportCsv, aiOn, setAiOn, aiFreeLim, setAiFreeLim, aiProLim, setAiProLim, onSave, runDiagnostic, aiDiag, settingsReady = false, reloadSettings = () => {}, aiLogs = null, aiLogsState = 'loading', aiPage = {}, onLoadMore, paging }) {
  const metricNow = useMetricClock()
  const statsRevision = useRef(0)
  const [statsState, setStatsState] = useState('loading')
  const [view, setView] = useState('chats')
  const [stats, setStats] = useState(null)
  // The usage log is a paged source owned by the panel, not a private 1,000-row read inside this screen: one page,
  // one cache, one «محمّل N من أصل M» line.
  const logs = aiLogs
  const logsState = aiLogsState
  const [convs, setConvs] = useState(null)
  const [convErr, setConvErr] = useState('')
  const [next, setNext] = useState('')
  const [q, setQ] = useState('')
  const [activeQ, setActiveQ] = useState('')
  const [forUid, setForUid] = useState('')
  const [seg, setSeg] = useState('all')
  const [opened, setOpened] = useState(null)
  const [openingId, setOpeningId] = useState('')
  const [busy, setBusy] = useState(false)

  const people = useMemo(() => {
    const m = new Map()
    for (const u of users) m.set(u.uid, { name: u.name || '', email: u.email || '', provider: providerOf(u) })
    for (const p of profiles) { const cur = m.get(p.uid) || {}; m.set(p.uid, { ...cur, name: p.displayName || cur.name || '', username: p.username || '' }) }
    return m
  }, [users, profiles])
  const whoOf = c => {
    const p = people.get(c?.uid)
    const name = p?.name || (p?.username ? '@' + p.username : '') || (c?.anonymous || String(c?.uid || '').startsWith('guest_') ? 'زائر' : 'مستخدم')
    return { name, email: p?.email || '', initial: name.replace('@', '').trim().charAt(0) || '؟', known: !!p }
  }

  const [direct, setDirect] = useState(false)
  const [convScope,setConvScope]=useState('recent'),[allCursor,setAllCursor]=useState(null),[allMore,setAllMore]=useState(false)
  const convScopeRef=useRef('recent'),convReadLock=useRef(false),convReadRevision=useRef(0),convRetry=useRef(null)
  // Direct Firestore read (rules allow staff with the AI permission). Used when /api/ai is unreachable.
  const loadDirect = async ({ more, uid, search }) => {
    const base = collection(db, 'aiConversations')
    const qy = uid ? query(base, where('uid', '==', uid), limit(CONV_PAGE))
      : more && next ? query(base, orderBy('updatedAt', 'desc'), startAfter(next), limit(CONV_PAGE))
      : query(base, orderBy('updatedAt', 'desc'), limit(CONV_PAGE))
    const rows = (await getDocsFromServer(qy)).docs.map(x => summarizeConversation({ ...x.data(), docId: x.id }))
      .filter(c => matchesConversation(c, search))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    return { rows, nextBefore: !uid && !search && rows.length >= CONV_PAGE ? rows[rows.length - 1].updatedAt : '' }
  }
  const loadConvs = async ({ more = false, uid = forUid, search = activeQ, retry = false, scope=convScopeRef.current } = {}) => {
    if(convReadLock.current)return
    convRetry.current={more,uid,search,retry,scope}
    if(scope==='all'){convReadLock.current=true;setBusy(true);setConvErr('');const revision=++convReadRevision.current;try{const snapshot=await getDocsFromServer(query(collection(db,'aiConversations'),...(uid?[where('uid','==',uid)]:[]),orderBy(documentId()),...(more&&allCursor?[startAfter(allCursor)]:[]),limit(CONV_PAGE+1))),page=snapshot.docs.slice(0,CONV_PAGE);if(revision!==convReadRevision.current)return;setConvs(previous=>[...new Map([...(more?previous||[]:[]),...page.map(row=>summarizeConversation({...row.data(),docId:row.id}))].map(row=>[row.docId,row])).values()]);setAllCursor(page.at(-1)||null);setAllMore(snapshot.size>CONV_PAGE);setNext('');setDirect(true);setForUid(uid);setOpened(null);convScopeRef.current=scope;setConvScope(scope)}catch(error){setConvErr('دفعة المحادثات ما اتأكدتش. النطاق والنتائج والمؤشر السابق محفوظين. '+(error?.code||''))}finally{convReadLock.current=false;setBusy(false)}return}
    convReadLock.current=true;const revision=++convReadRevision.current;setBusy(true); setConvErr('')
    try{
    let rows, nextBefore
    const r = direct && !retry && convScopeRef.current==='recent' ? { ok: false } : await adminApi('/api/ai', { action: 'admin_list_conversations', limit: CONV_PAGE, uid, q: search, before: more ? next : '' }, 30000)
    if (r.ok && Array.isArray(r.conversations)) { rows = r.conversations; nextBefore = r.nextBefore || ''; setDirect(false) }
    else {
      try { ({ rows, nextBefore } = await loadDirect({ more, uid, search })); setDirect(true) }
      catch (e) { if(revision!==convReadRevision.current)return;setConvErr(r.error || failureText(e, 'ar', 'تعذر التحميل')); return }
    }
    if(revision!==convReadRevision.current)return
    setForUid(uid);setOpened(null);setConvs(prev => mergeConversationPages(more ? prev : [], rows))
    setNext(nextBefore);convScopeRef.current=scope;setConvScope(scope)
    }finally{convReadLock.current=false;if(revision===convReadRevision.current)setBusy(false)}
  }
  const retryConversations = async () => {
    if (convReadLock.current) return
    setBusy(true)
    loadConvs({ retry: true })
  }
  const loadStats = () => {
    const revision = ++statsRevision.current
    setStats(null); setStatsState('loading')
    readAdminSource(async () => {
      const result = await adminApi('/api/ai', { action: 'admin_ai_stats' })
      if (!result.ok) throw result
      if (!validAiUsageSummary(result)) throw { code: 'invalid-response' }
      return result
    }).then(result => { if (revision === statsRevision.current) { setStats(result.value); setStatsState(result.state) } })
  }
  const retryStats = async () => {
    setStats(null);setStatsState('loading')
    loadStats()
  }
  useEffect(() => { loadConvs(); loadStats();return()=>{convReadRevision.current++;statsRevision.current++} }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const open = async c => {
    if(busy)return
    if (direct && Array.isArray(c.messages)) {
      setOpened(c)
      const by = auth.currentUser?.email || ''
      addDoc(collection(db, 'auditLog'), { action: 'ai_conversation_read', detail: `${c.docId} — عرض من لوحة التحكم`, targetUid: c.uid || '', by, ts: new Date().toISOString() }).catch(() => {})
      return
    }
    const revision=convReadRevision.current
    setOpeningId(c.docId)
    const r = await adminApi('/api/ai', { action: 'admin_read_conversation', docId: c.docId })
    if(revision!==convReadRevision.current)return
    setOpeningId('')
    if (r.ok) setOpened(r.conversation); else setConvErr(r.error)
  }
  const filterUser = uid => { if(busy)return;loadConvs({ uid }) }
  const runSearch = e => { e?.preventDefault();if(busy)return; setActiveQ(q.trim()); if(convScope!=='all')loadConvs({ search: q.trim() }) }

  const shown = (convs || []).filter(c => (convScope!=='all'||matchesConversation(c,activeQ))&&(seg === 'all' || (seg === 'members' && c.anonymous === false) || (seg === 'guests' && c.anonymous === true) || (seg === 'fallback' && c.fallbacks > 0)))
  const conversationCounts = loadedConversationMetrics(convs)
  // Three states again: the list was never read, it was read and no row carries a confirmed counter, or a number.
  // A dash in a value slot reads as zero. Until the counts land the cell says so; once they do it prints the number,
  // or names the cell that has no confirmed counter.
  // A stat value is a number or a short state word; a sentence does not fit the cell and, on a 390px screen, pushes
  // the card and the page sideways. The reason for a missing counter goes in the foot, where the screen already
  // explains its numbers.
  const convCount = field => conversationCounts == null ? 'لسه' : conversationCounts[field] == null ? 'مفيش' : fmtNum(conversationCounts[field])
  const convCountFoot = (field, normal) => conversationCounts == null ? 'لسه ما اتقرأش من الخادم' : conversationCounts[field] == null ? 'مفيش عدّاد مؤكد في السجل المحمّل' : normal

  const usage = useMemo(() => stats || (logs ? { ...summarizeAiWindow(logs, metricNow), source: 'browser-sample', sampleLimit: PAGE_SIZE, partial: logs.length >= PAGE_SIZE } : null), [stats, logs, metricNow])
  const perDay = useMemo(() => dailySeries(logs || [], row => row.ts, 14, metricNow), [logs, metricNow])
  // Three different states used to print the same dash: the stats never arrived, the window has no requests at all,
  // and a real percentage. Each one now says which it is.
  const usageRate = count => usage == null ? 'مش مقروء' : !(usage.total > 0) ? 'مفيش طلبات في الفترة' : `${pct(count, usage.total)}%`
  // The median, not the average: a few very slow answers from an older model moved the average by thousands of
  // milliseconds while a normal request stayed where it was. The share above 9 seconds is the part a person feels.
  const latencyValue = usage == null ? 'مش مقروء' : usage.medianMs == null ? 'مفيش قياس صالح' : `${fmtNum(usage.medianMs)}ms`
  const usageLoading = statsState === 'loading' || logsState === 'loading'
  const usageSource = stats ? `سجلات الخادم بصيغة ISO، بحد أقصى ${stats.sampleLimit} سجل` : statsState === 'loading' ? `عينة المتصفح ${pageFootText({ loaded: (logs || []).length, total: null, hasMore: !aiPage.done })}؛ إحصاءات الخادم لسه بتتحمّل` : `عينة المتصفح ${pageFootText({ loaded: (logs || []).length, total: null, hasMore: !aiPage.done })}؛ إحصائيات الخادم مش متاحة: ${sourceMessage(statsState) || 'غير مؤكدة'}`

  const exportList = () => exportCsv?.(`rafeeq-ai-usage-${new Date().toISOString().slice(0, 10)}.csv`, ['زائر', 'عدد الرسائل', 'عدد الردود الاحتياطية'],
    shown.map(c => [c.anonymous ? 'نعم' : 'لا', Number.isSafeInteger(c.messageCount) ? c.messageCount : '', Number.isSafeInteger(c.fallbacks) ? c.fallbacks : '']))

  return (
    <div>
      <PageHeader title="المساعد الذكي" subtitle="المحادثات المحمّلة ورسائلها المحفوظة، واستخدام Gemini، والإعدادات."
        actions={<Segmented value={view} onChange={setView} options={[['chats', 'المحادثات'], ['usage', 'الاستخدام'], ['settings', 'الإعدادات']]} />} />

      {view === 'chats' && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="محادثات محمّلة" value={convCount('conversations')} icon={MessageSquare} foot={convCountFoot('conversations', 'العينة المحمّلة فقط، مش إجمالي السجل')} />
          <Stat label="معرّفات في العينة" value={convCount('identifiers')} icon={User} foot={convCountFoot('identifiers', 'معرّفات مختلفة، مش أشخاص فريدين')} />
          <Stat label="رسائل مستخدم محفوظة" value={convCount('questions')} icon={Bot} foot={convCountFoot('questions', conversationCounts?.unknownQuestions ? `مجموع المتاح؛ ${conversationCounts.unknownQuestions} محادثة من غير عدّاد مؤكد` : 'من نافذة الرسائل المحفوظة، من غير تقدير')} />
          <Stat label="محادثات باحتياطي مسجّل" value={convCount('fallbackConversations')} tone="warn" foot={convCountFoot('fallbackConversations', conversationCounts?.unknownFallbacks ? `${conversationCounts.unknownFallbacks} محادثة من غير عدّاد مؤكد` : 'السبب مش مؤكد من العدّاد وحده')} />
        </div>
        <p className="mt-3 rounded-xl border border-line p-3 text-xs leading-6" role="status" title={`${convScope==='all'?'نطاق كل السجلات بالهوية، يشمل اللي بدون تاريخ تحديث. 20 في الدفعة. البحث في المحمّل فقط لما الخادم مش متاح. تصفية المعرّف ليها دفعات مستقلة.':'القائمة بترجع 20 محادثة في الصفحة. البحث الشامل على الخادم؛ في القراءة المباشرة بيفحص 20 محادثة كل دفعة.'} كل محادثة بتحتفظ بآخر 60 رسالة فقط، مش كل تاريخها.`}>{convs === null ? 'المصدر غير مؤكد؛ الأرقام مش صفر.' : convScope==='all'?'المصدر: قراءة مؤكدة مباشرة من قاعدة البيانات.':direct ? 'المصدر: قراءة مؤكدة من قاعدة البيانات بعد تعذر الخادم.' : 'المصدر: استجابة الخادم.'} {conversationCounts?.unknownIdentity > 0 ? `${conversationCounts.unknownIdentity} محادثة نوع الحساب فيها غير معروف، ومش محسوبة كمسجلين أو زوار.` : ''}</p>
        {convErr && <p className="mt-2 rounded-xl border border-amber-300 p-3 text-xs" role="alert">تعذر تأكيد آخر قراءة: {convErr}. أي أرقام باقية هي من العينة المحمّلة قبل المحاولة.<button type="button" disabled={busy} onClick={()=>convRetry.current&&loadConvs(convRetry.current)} className="ms-2 underline">إعادة محاولة المحادثات</button></p>}
        <Card className="mt-4 overflow-hidden" pad={false}>
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 dark:border-night-line">
            <label className="w-full text-xs font-bold">نطاق سجل المحادثات<select aria-label="نطاق سجل المحادثات" disabled={busy} value={convScope} onChange={e=>loadConvs({scope:e.target.value})} className={inputCls}><option value="recent">الأحدث بالتاريخ</option><option value="all">كل السجلات بالهوية</option></select></label>
            <form onSubmit={runSearch} className="relative min-w-[220px] flex-1">
              <Search size={15} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-600 [inset-inline-start:12px]" />
              <input aria-label="بحث في المحادثات المحملة" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث في نص المحادثات (اضغط Enter)" className={inputCls + ' ps-9'} />
            </form>
            <div className="w-full [&>div]:flex-wrap [&_button]:whitespace-nowrap"><Segmented value={seg} onChange={setSeg} options={[['all', 'الكل'], ['members', 'مسجلين'], ['guests', 'زوار'], ['fallback', 'رد احتياطي']]} /></div>
            <Button onClick={retryConversations} disabled={busy}><RefreshCw size={14} className={busy ? 'animate-spin' : ''} />تحديث</Button>
            <Button onClick={exportList} disabled={!shown.length}><Download size={14} />{`CSV${shown.length ? ` (${fmtNum(shown.length)})` : ''}`}</Button>
          </div>
          {(forUid || activeQ) && <div className="flex flex-wrap items-center gap-2 border-b border-line bg-mint-wash/40 px-3 py-2 text-xs dark:border-night-line dark:bg-brand/10">
            {forUid && <Badge tone="brand">مستخدم: {whoOf({ uid: forUid }).name}<button onClick={() => filterUser('')} aria-label="إزالة" className="ms-1"><X size={11} /></button></Badge>}
            {activeQ && <Badge tone="brand">بحث: {activeQ}<button onClick={() => { setQ(''); setActiveQ(''); loadConvs({ search: '' }) }} aria-label="إزالة" className="ms-1"><X size={11} /></button></Badge>}
          </div>}
          <div className="grid h-[68vh] min-h-[480px] grid-cols-1 lg:grid-cols-[minmax(300px,380px)_1fr]">
            <div className={cx('min-h-0 overflow-y-auto border-line dark:border-night-line lg:border-e', opened && 'hidden lg:block')}>
              {convErr && !shown.length ? <Empty title="تعذر تحميل المحادثات" body={convErr} />
                : convs === null ? <div className="p-5 text-sm text-slate-500">جاري التحميل…</div>
                : !shown.length ? <Empty title={activeQ ? 'مفيش نتايج' : 'لسه مفيش محادثات'} body={activeQ ? (convScope === 'all' || direct ? `البحث هنا في ${fmtNum((convs || []).length)} محادثة محمّلة بس، مش السجل كله. جرّب كلمة تانية.` : 'جرّب كلمة تانية.') : 'كل محادثة جديدة مع المساعد هتظهر هنا تلقائياً، للمسجلين والزوار.'} />
                : <ul>
                  {shown.map(c => { const w = whoOf(c); const on = opened?.docId === c.docId; return (
                    <li key={c.docId}>
                      <button onClick={() => open(c)} className={cx('flex w-full items-start gap-3 border-b border-line px-3.5 py-3 text-start transition-colors dark:border-night-line', on ? 'bg-mint-wash/60 dark:bg-brand/15' : 'hover:bg-paper dark:hover:bg-night')}>
                        <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold', c.anonymous ? 'bg-slate-100 text-slate-500 dark:bg-night dark:text-slate-400' : 'bg-mint-wash text-brand dark:bg-brand/15')}>{w.initial}</span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2"><span className="truncate text-[13px] font-bold text-nile dark:text-white">{w.name}</span><span className="ms-auto shrink-0 text-xs text-slate-600">{openingId === c.docId ? '…' : ago(c.updatedAt)}</span></span>
                          <span className="mt-0.5 block truncate text-[12px] text-slate-600 dark:text-slate-300">{c.match || c.lastQuestion || c.title}</span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-600"><span className="rf-num">{Number.isSafeInteger(c.questions) && c.questions >= 0 ? `${fmtNum(c.questions)} رسالة مستخدم محفوظة` : 'عدد رسائلها مش مسجل'}</span>{c.fallbacks > 0 && <Badge tone="warn">احتياطي {c.fallbacks}</Badge>}{c.anonymous && <span>· زائر</span>}</span>
                        </span>
                      </button>
                    </li>) })}
                  {convScope==='all'&&allMore&&<li className="p-3"><Button className="w-full" disabled={busy} onClick={()=>loadConvs({more:true})}>شوف المزيد</Button></li>}
                  {convScope==='recent'&&next && !activeQ && !forUid && <li className="p-3"><Button className="w-full" disabled={busy} onClick={() => loadConvs({ more: true })}>{busy ? 'جاري التحميل…' : 'تحميل محادثات أقدم'}</Button></li>}
                </ul>}
            </div>
            <div className={cx('min-h-0', !opened && 'hidden lg:block')}>
              <Thread conv={opened} who={whoOf(opened)} onClose={() => setOpened(null)} onUser={() => openUser360(opened?.uid)} onAllForUser={() => filterUser(opened?.uid)} />
            </div>
          </div>
          {convScope==='all'&&allMore&&!shown.length&&<Button disabled={busy} onClick={()=>loadConvs({more:true})}>شوف المزيد</Button>}
        </Card>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><ShieldCheck size={12} />فتح أي محادثة بيتسجل في سجل التدقيق باسمك. المستخدمين متبلّغين في سياسة الخصوصية وجوه المساعد إن المحادثات بتتحفظ.</p>
      </>}

      {view === 'usage' && <>
        <div className="mb-3 rounded-xl border border-line p-3 text-xs leading-6" role={usage || usageLoading ? 'status' : 'alert'}>
          <p>{usage ? <>{usageSource}. {usage.partial?'عينة محدودة، مش إجمالي كل الطلبات. ':''}الفترة: 7 × 24 ساعة حتى {arDateTime(new Date(usage.asOf))} بتوقيت القاهرة. غير مصنف: {fmtNum(usage.unknownOutcome)} سجل.</> : <>{usageLoading?'جاري التحقق من المصادر، مش أرقام صفر.':'الأرقام غير متاحة، مش صفر.'} الخادم: {sourceMessage(statsState)}. سجل المتصفح: {sourceMessage(logsState)}.</>}</p>
          <div className="mt-2"><Button disabled={usageLoading} onClick={retryStats}>تحديث إحصائيات المساعد</Button></div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="طلبات مسجلة خلال 7 أيام" value={usage == null ? 'لسه ما اتقرأش' : fmtNum(usage.total)} foot={usage == null ? 'العدد لسه ما اتقرأش' : 'في مصدر البيانات الموضح، مش كل تاريخ الأشخاص'} />
          <Stat label="ردود Gemini المؤكدة" value={usageRate(usage?.geminiCount)} foot={usage == null ? 'العدد لسه ما اتقرأش' : `${fmtNum(usage.geminiCount)} سجل، ويشمل ردود الكاش`} />
          <Stat label="ردود احتياطية مسجلة" value={usageRate(usage?.fallback)} tone={pct(usage?.fallback, usage?.total) > 30 ? 'bad' : 'brand'} foot="الردود اللي رجعت للرد البديل في السجلات المحمّلة" />
          <Stat label="وسيط زمن مسجّل صالح · آخر 7 أيام" value={latencyValue} foot={usage == null ? 'القياس والكاش لسه ما اتقرأوش' : `${fmtNum(usage.latencySamples)} قياس صالح · ${usage.latencySamples > 0 ? `${pct(usage.slow, usage.latencySamples)}% فوق 9 ثواني` : 'مفيش قياس فوق 9 ثواني'} · ${fmtNum(usage.cache)} من الكاش`} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2" title="طلبات مسجلة يومياً" subtitle="آخر 14 يوم بتوقيت القاهرة، من السجلات المحمّلة بس">{logs === null ? <Empty title={sourceMessage(logsState)} /> : <><ColumnChart data={perDay} label="طلبات مسجلة يومياً" valueLabel="طلب مسجّل" /><div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-xs dark:border-night-line"><FootLine at={aiPage.at} label="سجلات الاستخدام" foot={{ loaded: (logs || []).length, total: null, hasMore: !aiPage.done, done: aiPage.done }} />{!aiPage.done && <Button onClick={() => onLoadMore && onLoadMore('ai')} disabled={!onLoadMore || !!paging || !aiPage.cursor}>{paging === 'ai' ? 'بيتحمّل…' : 'حمّل 50 كمان'}</Button>}</div></>}</Card>
          <Card title="أسباب الردود الاحتياطية المسجلة">{usage ? <BarList items={Object.entries(usage.reasons).map(([key, value]) => ({ label: REASON_LABELS[key] || key, value }))} emptyText="مفيش أسباب احتياطية مسجلة في العينة" /> : <Empty title="مصدر الإحصائيات غير متاح" />}</Card>
        </div>
      </>}

      {view === 'settings' && <Card title="إعدادات المساعد" actions={<Button variant="primary" disabled={!settingsReady} onClick={onSave}>حفظ</Button>}>
        {!settingsReady&&<p role="alert" className="mb-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm font-bold text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">إعدادات المساعد ما اتقرتش من الخادم، فالأرقام تحت مش القيم الحالية. الخانات مقفولة والحفظ متوقف. <Button size="sm" onClick={reloadSettings}>إعادة القراءة</Button></p>}
        <fieldset disabled={!settingsReady} className="min-w-0">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="md:col-span-3"><Toggle checked={aiOn} onChange={setAiOn} label="تشغيل المساعد الذكي" hint="لو اتقفل، زرار «اسأل رفيق» بيختفي من التطبيق." /></div>
          <Field label="حد الأسئلة اليومي (مجاني)"><input className={inputCls} type="number" min="1" value={aiFreeLim} onChange={e => setAiFreeLim(e.target.value)} /></Field>
          <Field label="حد الأسئلة اليومي (Pro)"><input className={inputCls} type="number" min="1" value={aiProLim} onChange={e => setAiProLim(e.target.value)} /></Field>
        </div>
        </fieldset>
        <div className="mt-3"><Field label="فحص الاتصال بـ Gemini" hint={aiDiag || 'بيجرب سؤال حقيقي ويعرض الموديل والزمن أو سبب الفشل.'}><Button onClick={runDiagnostic} className="w-full">تشغيل الفحص</Button></Field></div>
      </Card>}
      {view === 'settings' && <Card title="النماذج وفحص المصادر (للقراءة فقط)">
        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
          <div>
            <p className="font-bold">نماذج المساعد بالترتيب (كلها في الفئة المجانية)</p>
            <ol className="mt-1 list-decimal ps-5 text-xs" dir="ltr">{ASSISTANT_MODELS.map(m => <li key={m}>{m}{ASSISTANT_MODEL_NOTES.retires[m] ? ' (retires ' + ASSISTANT_MODEL_NOTES.retires[m] + ')' : ''}</li>)}</ol>
            <p className="mt-2 text-xs text-slate-500">راجعتها يوم {dmy(ASSISTANT_MODEL_NOTES.checkedAt)} من <a className="underline" href={ASSISTANT_MODEL_NOTES.pricing} target="_blank" rel="noreferrer">صفحة الأسعار</a> و<a className="underline" href={ASSISTANT_MODEL_NOTES.deprecations} target="_blank" rel="noreferrer">صفحة الإيقاف</a>. القايمة ثابتة في الكود ومش بتتعدل من هنا عشان ما يتختارش نموذج مدفوع. في الفئة المجانية جوجل ممكن تستخدم المحتوى لتحسين منتجاتها، والشروط ممكن تتغير.</p>
          </div>
          <div>
            <p className="font-bold">آخر تقرير لفحص روابط المصادر</p>
            <p className="mt-1 text-xs">{dmy(linksReport.checkedAt.slice(0, 10))}: {linksReport.total} رابط، ميت {linksReport.dead.length}، غير متحقق منه {linksReport.unverified.length}.</p>
            <p className="mt-2 text-xs text-slate-500">التقرير ده مضمّن في النسخة وقت التجهيز مش حي. «غير متحقق منه» يعني مفيش رد أو رفض من الموقع (مواقع .gov.eg كتير بتمنع الاتصال من الخارج)، مش إنه ميت. الفحص اليومي جاهز في المصدر لكنه مش شغال: مش منشور ولا مفعّل.</p>
          </div>
        </div>
      </Card>}
    </div>
  )
}
