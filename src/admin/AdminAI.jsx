import { arDateTime } from '../utils/dateFormat.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addDoc, collection, getDocsFromServer, documentId, limit, orderBy, query, serverTimestamp, startAfter, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { storedConversationMetrics, loadedConversationMetrics, mergeConversationPages } from '../utils/conversationMetrics'
import { ArrowRight, Bot, Copy, Download, MessageSquare, RefreshCw, Search, ShieldCheck, User, X } from 'lucide-react'
import { BarList, Badge, Button, Card, ColumnChart, Empty, Field, PageHeader, Segmented, Stat, Toggle, cx, fmtNum, inputCls } from './ui'
import { dailySeries, pct, providerOf, toDate } from './analytics'
import { summarizeAiWindow, validAiUsageSummary } from './aiUsageMetrics'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { filingFailures } from './aiFilingFailures'
import { PAGE_SIZE, pageFootText } from './pagedSources'
import FootLine from './FootLine'
import { useMetricClock } from './useMetricClock'
import { adminApi } from './api'
import { ASSISTANT_MODELS, ASSISTANT_MODEL_NOTES } from '../data/assistantInfo'
import linksReport from '../data/sourceLinksReport.json'
import { arDate } from '../utils/dateFormat'
import { failureText } from '../utils/failureText'
import { adminDir, adminText } from './adminI18n'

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

const ago = (v, lang = 'ar') => {
  const d = toDate(v); if (!d) return ''
  const m = (Date.now() - d.getTime()) / 6e4
  if (m < 1) return adminText(lang, 'دلوقتي')
  if (m < 60) return adminText(lang, '{n} د', { n: Math.round(m) })
  if (m < 1440) return adminText(lang, '{n} س', { n: Math.round(m / 60) })
  if (m < 10080) return adminText(lang, '{n} يوم', { n: Math.round(m / 1440) })
  return arDateTime(d,{time:false, lang})
}

function Thread({ conv, who, onClose, onUser, onAllForUser, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [copied, setCopied] = useState('')
  const endRef = useRef(null)
  useEffect(() => { const el = endRef.current; if (el) el.scrollTop = el.scrollHeight }, [conv])
  if (!conv) return <div className="hidden h-full flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-600 lg:flex"><MessageSquare size={30} className="opacity-50" />{at('اختار محادثة من القائمة')}</div>
  const asText = () => [`${conv.title || at('محادثة')} — ${who.name} (${conv.uid})`, ...(conv.messages || []).map(m => `[${toDate(m.ts)?.toLocaleString('en-GB') || ''}] ${m.role === 'user' ? at('المستخدم') : at('رفيق')}: ${m.text}`)].join('\n\n')
  const download = () => { const b = new Blob([asText()], { type: 'text/plain;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `rafeeq-chat-${conv.docId}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3 dark:border-night-line">
        <button type="button" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 hover:bg-paper sm:min-h-9 sm:min-w-9 lg:hidden dark:hover:bg-night" aria-label={at('رجوع')}><ArrowRight size={18} aria-hidden="true" className="ltr:rotate-180" /></button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint-wash text-sm font-bold text-brand dark:bg-brand/15">{who.initial}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-nile dark:text-white">{who.name}</p>
          <p className="truncate text-xs text-slate-500" dir="ltr" style={{ textAlign: 'start' }}>{who.email || conv.uid}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={onAllForUser} title={at('كل محادثات المستخدم ده')}>{at('كل محادثاته')}</Button>
        {who.known && <Button size="sm" variant="ghost" onClick={onUser}><User size={13} />{at('الملف')}</Button>}
        <Button size="sm" variant="ghost" onClick={async () => { try { await navigator.clipboard.writeText(asText()); setCopied(at('اتنسخت')) } catch { setCopied(at('النسخ ما تمش، جرّب التحميل')) } }} aria-label={at('نسخ المحادثة')}><Copy size={13} aria-hidden="true" /></Button>{copied && <span role="status" className="text-xs font-bold text-slate-500">{copied}</span>}
        <Button size="sm" variant="ghost" onClick={download} aria-label={at('تحميل المحادثة')}><Download size={13} aria-hidden="true" /></Button>
      </header>
      <div ref={endRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper p-4 dark:bg-night">
        <p className="text-center text-xs text-slate-600">{arDateTime(toDate(conv.createdAt), { lang }) || ''} · {at('{n} رسالة', { n: (conv.messages || []).length })}</p>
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

export default function AdminAI({ users = [], profiles = [], openUser360 = () => {}, exportCsv, aiOn, setAiOn, aiFreeLim, setAiFreeLim, aiProLim, setAiProLim, onSave, runDiagnostic, aiDiag, settingsReady = false, reloadSettings = () => {}, aiLogs = null, aiLogsState = 'loading', aiPage = {}, onLoadMore, paging, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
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
    const name = p?.name || (p?.username ? '@' + p.username : '') || (c?.anonymous || String(c?.uid || '').startsWith('guest_') ? at('زائر') : at('مستخدم'))
    return { name, email: p?.email || '', initial: name.replace('@', '').trim().charAt(0) || at('؟'), known: !!p }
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
    if(scope==='all'){convReadLock.current=true;setBusy(true);setConvErr('');const revision=++convReadRevision.current;try{const snapshot=await getDocsFromServer(query(collection(db,'aiConversations'),...(uid?[where('uid','==',uid)]:[]),orderBy(documentId()),...(more&&allCursor?[startAfter(allCursor)]:[]),limit(CONV_PAGE+1))),page=snapshot.docs.slice(0,CONV_PAGE);if(revision!==convReadRevision.current)return;setConvs(previous=>[...new Map([...(more?previous||[]:[]),...page.map(row=>summarizeConversation({...row.data(),docId:row.id}))].map(row=>[row.docId,row])).values()]);setAllCursor(page.at(-1)||null);setAllMore(snapshot.size>CONV_PAGE);setNext('');setDirect(true);setForUid(uid);setOpened(null);convScopeRef.current=scope;setConvScope(scope)}catch(error){setConvErr(at('دفعة المحادثات ما اتأكدتش. النطاق والنتائج والمؤشر السابق محفوظين. {code}', { code: error?.code || '' }))}finally{convReadLock.current=false;setBusy(false)}return}
    convReadLock.current=true;const revision=++convReadRevision.current;setBusy(true); setConvErr('')
    try{
    let rows, nextBefore
    const r = direct && !retry && convScopeRef.current==='recent' ? { ok: false } : await adminApi('/api/ai', { action: 'admin_list_conversations', limit: CONV_PAGE, uid, q: search, before: more ? next : '' }, 30000)
    if (r.ok && Array.isArray(r.conversations)) { rows = r.conversations; nextBefore = r.nextBefore || ''; setDirect(false) }
    else {
      try { ({ rows, nextBefore } = await loadDirect({ more, uid, search })); setDirect(true) }
      catch (e) { if(revision!==convReadRevision.current)return;setConvErr(r.error || failureText(e, lang, at('تعذر التحميل'))); return }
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
      addDoc(collection(db, 'auditLog'), { action: 'ai_conversation_read', detail: `${c.docId} — عرض من لوحة التحكم`, targetUid: c.uid || '', by, ts: serverTimestamp() }).catch(() => {})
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
  const convCount = field => conversationCounts == null ? at('لسه') : conversationCounts[field] == null ? at('مفيش') : fmtNum(conversationCounts[field], lang)
  const convCountFoot = (field, normal) => conversationCounts == null ? at('لسه ما اتقرأش من الخادم') : conversationCounts[field] == null ? at('مفيش عدّاد مؤكد في السجل المحمّل') : normal

  const usage = useMemo(() => stats || (logs ? { ...summarizeAiWindow(logs, metricNow), source: 'browser-sample', sampleLimit: PAGE_SIZE, partial: logs.length >= PAGE_SIZE } : null), [stats, logs, metricNow])
  const perDay = useMemo(() => dailySeries(logs || [], row => row.ts, 14, metricNow), [logs, metricNow])
  // A filing Firestore refused is counted here: a failure that is only in a log is a failure nobody sees.
  const filing = useMemo(() => filingFailures(logs, metricNow), [logs, metricNow])
  // Three different states used to print the same dash: the stats never arrived, the window has no requests at all,
  // and a real percentage. Each one now says which it is.
  const usageRate = count => usage == null ? at('مش مقروء') : !(usage.total > 0) ? at('مفيش طلبات في الفترة') : `${pct(count, usage.total)}%`
  // The median, not the average: a few very slow answers from an older model moved the average by thousands of
  // milliseconds while a normal request stayed where it was. The share above 9 seconds is the part a person feels.
  const latencyValue = usage == null ? at('مش مقروء') : usage.medianMs == null ? at('مفيش قياس صالح') : `${fmtNum(usage.medianMs, lang)}ms`
  const usageLoading = statsState === 'loading' || logsState === 'loading'
  const usageSource = stats ? at('سجلات الخادم بصيغة ISO، بحد أقصى {limit} سجل', { limit: stats.sampleLimit }) : statsState === 'loading' ? at('عينة المتصفح {foot}؛ إحصاءات الخادم لسه بتتحمّل', { foot: pageFootText({ loaded: (logs || []).length, total: null, hasMore: !aiPage.done }, lang) }) : at('عينة المتصفح {foot}؛ إحصائيات الخادم مش متاحة: {msg}', { foot: pageFootText({ loaded: (logs || []).length, total: null, hasMore: !aiPage.done }, lang), msg: at(sourceMessage(statsState) || 'غير مؤكدة') })

  const exportList = () => exportCsv?.(`rafeeq-ai-usage-${new Date().toISOString().slice(0, 10)}.csv`, [at('زائر'), at('عدد الرسائل'), at('عدد الردود الاحتياطية')],
    shown.map(c => [c.anonymous ? at('نعم') : at('لا'), Number.isSafeInteger(c.messageCount) ? c.messageCount : '', Number.isSafeInteger(c.fallbacks) ? c.fallbacks : '']))

  return (
    <div dir={adminDir(lang)}>
      <PageHeader title={at('المساعد الذكي')} subtitle={at('المحادثات المحمّلة ورسائلها المحفوظة، واستخدام Gemini، والإعدادات.')}
        actions={<Segmented value={view} onChange={setView} options={[['chats', at('المحادثات')], ['usage', at('الاستخدام')], ['settings', at('الإعدادات')]]} />} />

      {view === 'chats' && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat lang={lang} label={at('محادثات محمّلة')} value={convCount('conversations')} icon={MessageSquare} foot={convCountFoot('conversations', at('العينة المحمّلة فقط، مش إجمالي السجل'))} />
          <Stat lang={lang} label={at('معرّفات في العينة')} value={convCount('identifiers')} icon={User} foot={convCountFoot('identifiers', at('معرّفات مختلفة، مش أشخاص فريدين'))} />
          <Stat lang={lang} label={at('رسائل مستخدم محفوظة')} value={convCount('questions')} icon={Bot} foot={convCountFoot('questions', conversationCounts?.unknownQuestions ? at('مجموع المتاح؛ {n} محادثة من غير عدّاد مؤكد', { n: conversationCounts.unknownQuestions }) : at('من نافذة الرسائل المحفوظة، من غير تقدير'))} />
          <Stat lang={lang} label={at('محادثات باحتياطي مسجّل')} value={convCount('fallbackConversations')} tone="warn" foot={convCountFoot('fallbackConversations', conversationCounts?.unknownFallbacks ? at('{n} محادثة من غير عدّاد مؤكد', { n: conversationCounts.unknownFallbacks }) : at('السبب مش مؤكد من العدّاد وحده'))} />
        </div>
        <p className="mt-3 rounded-xl border border-line p-3 text-xs leading-6" role="status" title={at('{scope} كل محادثة بتحتفظ بآخر 60 رسالة فقط، مش كل تاريخها.', { scope: convScope === 'all' ? at('نطاق كل السجلات بالهوية، يشمل اللي بدون تاريخ تحديث. 20 في الدفعة. البحث في المحمّل فقط لما الخادم مش متاح. تصفية المعرّف ليها دفعات مستقلة.') : at('القائمة بترجع 20 محادثة في الصفحة. البحث الشامل على الخادم؛ في القراءة المباشرة بيفحص 20 محادثة كل دفعة.') })}>{convs === null ? at('المصدر غير مؤكد؛ الأرقام مش صفر.') : convScope === 'all' ? at('المصدر: قراءة مؤكدة مباشرة من قاعدة البيانات.') : direct ? at('المصدر: قراءة مؤكدة من قاعدة البيانات بعد تعذر الخادم.') : at('المصدر: استجابة الخادم.')} {conversationCounts?.unknownIdentity > 0 ? at('{n} محادثة نوع الحساب فيها غير معروف، ومش محسوبة كمسجلين أو زوار.', { n: conversationCounts.unknownIdentity }) : ''}</p>
        {convErr && <p className="mt-2 rounded-xl border border-amber-300 p-3 text-xs" role="alert">{at('تعذر تأكيد آخر قراءة: {err}. أي أرقام باقية هي من العينة المحمّلة قبل المحاولة.', { err: convErr })}<button type="button" disabled={busy} onClick={()=>convRetry.current&&loadConvs(convRetry.current)} className="ms-2 inline-flex min-h-11 items-center underline">{at('إعادة محاولة المحادثات')}</button></p>}
        <Card className="mt-4 overflow-hidden" pad={false}>
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 dark:border-night-line">
            <label className="w-full text-xs font-bold">{at('نطاق سجل المحادثات')}<select aria-label={at('نطاق سجل المحادثات')} disabled={busy} value={convScope} onChange={e=>loadConvs({scope:e.target.value})} className={inputCls}><option value="recent">{at('الأحدث بالتاريخ')}</option><option value="all">{at('كل السجلات بالهوية')}</option></select></label>
            <form onSubmit={runSearch} className="relative min-w-[220px] flex-1">
              <Search size={15} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-600 [inset-inline-start:12px]" />
              <input aria-label={at('بحث في المحادثات المحملة')} value={q} onChange={e => setQ(e.target.value)} placeholder={at('ابحث في نص المحادثات (اضغط Enter)')} className={inputCls + ' ps-9'} />
            </form>
            <div className="w-full [&>div]:flex-wrap [&_button]:whitespace-nowrap"><Segmented value={seg} onChange={setSeg} options={[['all', at('الكل')], ['members', at('مسجلين')], ['guests', at('زوار')], ['fallback', at('رد احتياطي')]]} /></div>
            <Button onClick={retryConversations} disabled={busy}><RefreshCw size={14} className={busy ? 'animate-spin' : ''} />{at('تحديث')}</Button>
            <Button onClick={exportList} disabled={!shown.length}><Download size={14} />{`CSV${shown.length ? ` (${fmtNum(shown.length, lang)})` : ''}`}</Button>
          </div>
          {(forUid || activeQ) && <div className="flex flex-wrap items-center gap-2 border-b border-line bg-mint-wash/40 px-3 py-2 text-xs dark:border-night-line dark:bg-brand/10">
            {forUid && <Badge tone="brand">{at('مستخدم: {name}', { name: whoOf({ uid: forUid }).name })}<button type="button" onClick={() => filterUser('')} aria-label={at('إزالة فلتر المستخدم')} className="ms-1 inline-grid min-h-11 min-w-11 place-items-center"><X size={11} /></button></Badge>}
            {activeQ && <Badge tone="brand">{at('بحث: {q}', { q: activeQ })}<button type="button" onClick={() => { setQ(''); setActiveQ(''); loadConvs({ search: '' }) }} aria-label={at('إزالة فلتر البحث')} className="ms-1 inline-grid min-h-11 min-w-11 place-items-center"><X size={11} /></button></Badge>}
          </div>}
          <div className="grid h-[68vh] min-h-[480px] grid-cols-1 lg:grid-cols-[minmax(300px,380px)_1fr]">
            <div className={cx('min-h-0 overflow-y-auto border-line dark:border-night-line lg:border-e', opened && 'hidden lg:block')}>
              {convErr && !shown.length ? <Empty title={at('تعذر تحميل المحادثات')} body={convErr} />
                : convs === null ? <div className="p-5 text-sm text-slate-500">{at('جاري التحميل…')}</div>
                : !shown.length ? <Empty title={activeQ ? at('مفيش نتايج') : at('لسه مفيش محادثات')} body={activeQ ? (convScope === 'all' || direct ? at('البحث هنا في {n} محادثة محمّلة بس، مش السجل كله. جرّب كلمة تانية.', { n: fmtNum((convs || []).length, lang) }) : at('جرّب كلمة تانية.')) : at('كل محادثة جديدة مع المساعد هتظهر هنا تلقائياً، للمسجلين والزوار.')} />
                : <ul>
                  {shown.map(c => { const w = whoOf(c); const on = opened?.docId === c.docId; return (
                    <li key={c.docId}>
                      <button type="button" onClick={() => open(c)} className={cx('flex w-full items-start gap-3 border-b border-line px-3.5 py-3 text-start transition-colors dark:border-night-line', on ? 'bg-mint-wash/60 dark:bg-brand/15' : 'hover:bg-paper dark:hover:bg-night')}>
                        <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold', c.anonymous ? 'bg-slate-100 text-slate-500 dark:bg-night dark:text-slate-400' : 'bg-mint-wash text-brand dark:bg-brand/15')}>{w.initial}</span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2"><span className="truncate text-[13px] font-bold text-nile dark:text-white">{w.name}</span><span className="ms-auto shrink-0 text-xs text-slate-600">{openingId === c.docId ? '…' : ago(c.updatedAt, lang)}</span></span>
                          <span className="mt-0.5 block truncate text-[12px] text-slate-600 dark:text-slate-300">{c.match || c.lastQuestion || c.title || at('محادثة')}</span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-slate-600"><span className="rf-num">{Number.isSafeInteger(c.questions) && c.questions >= 0 ? at('{n} رسالة مستخدم محفوظة', { n: fmtNum(c.questions, lang) }) : at('عدد رسائلها مش مسجل')}</span>{c.fallbacks > 0 && <Badge tone="warn">{at('احتياطي {n}', { n: c.fallbacks })}</Badge>}{c.anonymous && <span>{at('· زائر')}</span>}</span>
                        </span>
                      </button>
                    </li>) })}
                  {convScope==='all'&&allMore&&<li className="p-3"><Button className="w-full" disabled={busy} onClick={()=>loadConvs({more:true})}>{at('شوف المزيد')}</Button></li>}
                  {convScope==='recent'&&next && !activeQ && !forUid && <li className="p-3"><Button className="w-full" disabled={busy} onClick={() => loadConvs({ more: true })}>{busy ? at('جاري التحميل…') : at('تحميل محادثات أقدم')}</Button></li>}
                </ul>}
            </div>
            <div className={cx('min-h-0', !opened && 'hidden lg:block')}>
              <Thread conv={opened} who={whoOf(opened)} lang={lang} onClose={() => setOpened(null)} onUser={() => openUser360(opened?.uid)} onAllForUser={() => filterUser(opened?.uid)} />
            </div>
          </div>
          {convScope==='all'&&allMore&&!shown.length&&<Button disabled={busy} onClick={()=>loadConvs({more:true})}>{at('شوف المزيد')}</Button>}
        </Card>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><ShieldCheck size={12} />{at('فتح أي محادثة بيتسجل في سجل التدقيق باسمك. المستخدمين متبلّغين في سياسة الخصوصية وجوه المساعد إن المحادثات بتتحفظ.')}</p>
      </>}

      {view === 'usage' && <>
        <div className="mb-3 rounded-xl border border-line p-3 text-xs leading-6" role={usage || usageLoading ? 'status' : 'alert'}>
          <p>{usage ? at('{source}. {partial}الفترة: 7 × 24 ساعة حتى {date} بتوقيت القاهرة. غير مصنف: {n} سجل.', { source: usageSource, partial: usage.partial ? at('عينة محدودة، مش إجمالي كل الطلبات. ') : '', date: arDateTime(new Date(usage.asOf), { lang }), n: fmtNum(usage.unknownOutcome, lang) }) : at('{state} الخادم: {server}. سجل المتصفح: {browser}.', { state: usageLoading ? at('جاري التحقق من المصادر، مش أرقام صفر.') : at('الأرقام غير متاحة، مش صفر.'), server: at(sourceMessage(statsState)), browser: at(sourceMessage(logsState)) })}</p>
          <div className="mt-2"><Button disabled={usageLoading} onClick={retryStats}>{at('تحديث إحصائيات المساعد')}</Button></div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat lang={lang} label={at('طلبات مسجلة خلال 7 أيام')} value={usage == null ? at('لسه ما اتقرأش') : fmtNum(usage.total, lang)} foot={usage == null ? at('العدد لسه ما اتقرأش') : at('في مصدر البيانات الموضح، مش كل تاريخ الأشخاص')} />
          <Stat lang={lang} label={at('ردود Gemini المؤكدة')} value={usageRate(usage?.geminiCount)} foot={usage == null ? at('العدد لسه ما اتقرأش') : at('{n} سجل، ويشمل ردود الكاش', { n: fmtNum(usage.geminiCount, lang) })} />
          <Stat lang={lang} label={at('ردود احتياطية مسجلة')} value={usageRate(usage?.fallback)} tone={pct(usage?.fallback, usage?.total) > 30 ? 'bad' : 'brand'} foot={at('الردود اللي رجعت للرد البديل في السجلات المحمّلة')} />
          <Stat lang={lang} label={at('كتابات اقتراحات فشلت (24 ساعة)')} value={filing.count == null ? '\u2014' : fmtNum(filing.count, lang)} tone={filing.count > 0 ? 'bad' : 'brand'} foot={filing.count == null ? at('السجلات لسه ما اتحمّلتش') : filing.count > 0 ? at('آخر فشل: {when} · الصف مش اتكتب، والرد رجع لصاحبه عادي', { when: filing.lastAt ? new Date(filing.lastAt).toLocaleString('ar-EG-u-nu-latn') : at('وقت غير معروف') }) : at('مفيش فشل مسجّل في السجلات المحمّلة')} />
          <Stat lang={lang} label={at('وسيط زمن مسجّل صالح · آخر 7 أيام')} value={latencyValue} foot={usage == null ? at('القياس والكاش لسه ما اتقرأوش') : at('{samples} قياس صالح · {slow} · {cache} من الكاش', { samples: fmtNum(usage.latencySamples, lang), slow: usage.latencySamples > 0 ? at('{pct}% فوق 9 ثواني', { pct: pct(usage.slow, usage.latencySamples) }) : at('مفيش قياس فوق 9 ثواني'), cache: fmtNum(usage.cache, lang) })} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2" title={at('طلبات مسجلة يومياً')} subtitle={at('آخر 14 يوم بتوقيت القاهرة، من السجلات المحمّلة بس')}>{logs === null ? <Empty title={at(sourceMessage(logsState))} /> : <><ColumnChart lang={lang} data={perDay} label={at('طلبات مسجلة يومياً')} valueLabel={at('طلب مسجّل')} /><div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-xs dark:border-night-line"><FootLine at={aiPage.at} lang={lang} label={at('سجلات الاستخدام')} foot={{ loaded: (logs || []).length, total: null, hasMore: !aiPage.done, done: aiPage.done }} />{!aiPage.done && <Button onClick={() => onLoadMore && onLoadMore('ai')} disabled={!onLoadMore || !!paging || !aiPage.cursor}>{paging === 'ai' ? at('بيتحمّل…') : at('حمّل 50 كمان')}</Button>}</div></>}</Card>
          <Card title={at('أسباب الردود الاحتياطية المسجلة')}>{usage ? <BarList lang={lang} items={Object.entries(usage.reasons).map(([key, value]) => ({ label: REASON_LABELS[key] ? at(REASON_LABELS[key]) : key, value }))} emptyText={at('مفيش أسباب احتياطية مسجلة في العينة')} /> : <Empty title={at('مصدر الإحصائيات غير متاح')} />}</Card>
        </div>
      </>}

      {view === 'settings' && <Card title={at('إعدادات المساعد')} actions={<Button variant="primary" disabled={!settingsReady} onClick={onSave}>{at('حفظ')}</Button>}>
        {!settingsReady&&<p role="alert" className="mb-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm font-bold text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{at('إعدادات المساعد ما اتقرتش من الخادم، فالأرقام تحت مش القيم الحالية. الخانات مقفولة والحفظ متوقف.')} <Button size="sm" onClick={reloadSettings}>{at('إعادة القراءة')}</Button></p>}
        <fieldset disabled={!settingsReady} className="min-w-0">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="md:col-span-3"><Toggle checked={aiOn} onChange={setAiOn} label={at('تشغيل المساعد الذكي')} hint={at('لو اتقفل، زرار «اسأل رفيق» بيختفي من التطبيق.')} /></div>
          <Field label={at('حد الأسئلة اليومي (مجاني)')}><input className={inputCls} type="number" min="1" value={aiFreeLim} onChange={e => setAiFreeLim(e.target.value)} /></Field>
          <Field label={at('حد الأسئلة اليومي (Pro)')}><input className={inputCls} type="number" min="1" value={aiProLim} onChange={e => setAiProLim(e.target.value)} /></Field>
        </div>
        </fieldset>
        <div className="mt-3"><Field label={at('فحص الاتصال بـ Gemini')} hint={aiDiag || at('بيجرب سؤال حقيقي ويعرض الموديل والزمن أو سبب الفشل.')}><Button onClick={runDiagnostic} className="w-full">{at('تشغيل الفحص')}</Button></Field></div>
      </Card>}
      {view === 'settings' && <Card title={at('النماذج وفحص المصادر (للقراءة فقط)')}>
        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
          <div>
            <p className="font-bold">{at('نماذج المساعد بالترتيب (كلها في الفئة المجانية)')}</p>
            <ol className="mt-1 list-decimal ps-5 text-xs" dir="ltr">{ASSISTANT_MODELS.map(m => <li key={m}>{m}{ASSISTANT_MODEL_NOTES.retires[m] ? ' (retires ' + ASSISTANT_MODEL_NOTES.retires[m] + ')' : ''}</li>)}</ol>
            <p className="mt-2 text-xs text-slate-500">{at('راجعتها يوم {date} من', { date: arDate(ASSISTANT_MODEL_NOTES.checkedAt, { lang }) })} <a className="inline-flex min-h-11 items-center underline" href={ASSISTANT_MODEL_NOTES.pricing} target="_blank" rel="noreferrer">{at('صفحة الأسعار')}</a> {at('و')} <a className="inline-flex min-h-11 items-center underline" href={ASSISTANT_MODEL_NOTES.deprecations} target="_blank" rel="noreferrer">{at('صفحة الإيقاف')}</a>{at('. القايمة ثابتة في الكود ومش بتتعدل من هنا عشان ما يتختارش نموذج مدفوع. في الفئة المجانية جوجل ممكن تستخدم المحتوى لتحسين منتجاتها، والشروط ممكن تتغير.')}</p>
          </div>
          <div>
            <p className="font-bold">{at('آخر تقرير لفحص روابط المصادر')}</p>
            <p className="mt-1 text-xs">{at('{date}: {total} رابط، ميت {dead}، غير متحقق منه {unverified}.', { date: arDate(linksReport.checkedAt.slice(0, 10), { lang }), total: linksReport.total, dead: linksReport.dead.length, unverified: linksReport.unverified.length })}</p>
            <p className="mt-2 text-xs text-slate-500">{at('التقرير ده مضمّن في النسخة وقت التجهيز مش حي. «غير متحقق منه» يعني مفيش رد أو رفض من الموقع (مواقع .gov.eg كتير بتمنع الاتصال من الخارج)، مش إنه ميت. الفحص اليومي جاهز في المصدر لكنه مش شغال: مش منشور ولا مفعّل.')}</p>
          </div>
        </div>
      </Card>}
    </div>
  )
}
