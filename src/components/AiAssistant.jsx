import { createPortal } from 'react-dom'
import { arDate, arDateTime } from '../utils/dateFormat'
import { HEALTH_FEATURES } from '../utils/features'
import { useEffect, useRef, useState } from 'react'
import { useModal } from '../utils/useModal'
import { BookOpen, Check, Copy, History, Plus, RotateCw, Send, Sparkles, Trash2, X } from 'lucide-react'
import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { localSmartAnswer, maskPrivateQuestion } from '../utils/assistantGuidance'
import { buildServiceAnswer, matchService, servicePromptContext } from '../utils/assistantService'
import { tidyAnswer } from '../utils/assistantText'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap } from '../utils/uiText'

const WELCOME_EN = (HEALTH_FEATURES?"Hi, I'm Rafeeq. Ask me about government services, metro and transit routes, or family care.":"Hi, I'm Rafeeq. Ask me about government services, metro and transit routes.")
export const CLIENT_TIMEOUT_MS = 25000
// A smart answer that has not landed by now is not worth making someone stare at: show the saved directory answer instead.
export const SOFT_WAIT_MS = 9000
const STORE_KEY = 'rfq_ai_chats_v1'
const MAX_LOCAL_CHATS = 15

const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const loadChats = () => { try { const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
const saveChats = list => { try { localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, MAX_LOCAL_CHATS))) } catch {} }

// Turns the last turns into the compact history the server expects (no welcome text, no errors).
export function historyForServer(messages) {
  return messages.filter(m => (m.role === 'user' || (m.role === 'assistant' && m.mode === 'ai')) && m.text).slice(-12).map(m => ({ role: m.role, text: m.text }))
}

// What the screen says while it works. Every line is true of the step actually running.
const WAIT_STEPS = {
  ar: [[0, 'ai-thinking-guide'], [1400, 'ai-thinking-services'], [3200, 'ai-thinking-ai']],
  en: [[0, 'Searching Rafeeq’s directory'], [1400, 'Checking services and transit'], [3200, 'Asking the smart assistant']]
}
// The Arabic entries are نصوص keys and resolve through the component's tx, so a dashboard edit shows
// while the answer is being worked out. The English entries are the fallback copy and stay as written.
const waitLabel = (lang, elapsed, tx) => {
  const steps = WAIT_STEPS[lang] || WAIT_STEPS.ar
  let label = steps[0][1]
  for (const [at, text] of steps) if (elapsed >= at) label = text
  return lang === 'en' ? label : tx(label)
}

function Avatar({ size = 28 }) {
  return <img src="/icon.svg" alt="" width={size} height={size} className="shrink-0 rounded-full ring-2 ring-white dark:ring-night-2" style={{ width: size, height: size }} />
}

// The renderer prints plain text, so bold markers that survive the server are shown as bold instead of asterisks.
function RichText({ text }) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g)
  return <>{parts.map((part, i) => (part.startsWith('**') && part.endsWith('**') && part.length > 4
    ? <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>
    : <span key={i}>{part}</span>))}</>
}

// An answer built from the app's own service data: the service's steps, papers, fee and office, plus the way in.
function ServiceAnswer({ data, isEn, onOpen }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  return (
    <div>
      <p className="text-[13px] font-bold text-nile dark:text-white">{data.name}</p>
      <div className="mt-1 whitespace-pre-line text-[14px] leading-6"><RichText text={data.text} /></div>
      {data.facts?.length > 0 && <dl className="mt-2 space-y-1.5 border-t border-line pt-2 dark:border-night-line">
        {data.facts.map(fact => <div key={fact.label} className="flex gap-1.5 text-[12px] leading-5">
          <dt className="shrink-0 font-bold text-slate-500 dark:text-slate-400">{fact.label}</dt>
          <dd className="min-w-0 text-ink dark:text-slate-100">{fact.value}</dd>
        </div>)}
      </dl>}
      {data.checkedAt && <p className="mt-2 text-xs leading-4 text-slate-400">
        {isEn ? 'Last checked ' : 'آخر مراجعة '}{arDate(data.checkedAt)}{data.sourceTitle ? ' · ' + data.sourceTitle : ''}
      </p>}
      <button type="button" onClick={onOpen} className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white transition active:scale-95">
        <BookOpen size={13} />{isEn ? 'Open the service in Rafeeq' : tx('ai-open-service')}
      </button>
    </div>
  )
}

// Ahmed, 9 Dec: «الـR اللي في الهيدر هو نفسه يبقى زرار المساعد - 44×44، بحلقة ومظهر مميز عن لوجو ساكت،
// وaria-label «اسأل رفيق»». The entry lives with the assistant, so its label comes from the same editable key the
// assistant already reads, and the bar carries one mark instead of a quiet logo with a second button beside it.
export const ASK_HINT_KEY = 'rfq_ask_hint_done'
// Read once, at module load, before onboarding can write it: a device that was already onboarded is an existing
// user and never sees the hint, however long the app has been open.
const HAD_SESSION = (() => { try { return !!localStorage.getItem('rfq_perms_done') } catch { return true } })()
export function AskEntry({ onOpen, mark = 28 }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  // Ahmed, 9 Dec: a new user has to find this button, once. The hint sits under the button, never blocks a tap, and
  // leaves on the first tap anywhere, on a screen change, or after nine seconds - whichever comes first. It waits
  // for onboarding to finish, because a hint drawn under the intro is a hint nobody reads.
  const [hint, setHint] = useState(false)
  // The pill lives in the header row, not under the button. Under the button it hung 6dp past a 44dp target into a
  // header that leaves 8dp before the first card, so it sat on the card's top edge (9 Dec: 17dp of a 169dp card
  // covered, and a taller font would cover more). The row has 195dp free between the bell and the title at 360dp,
  // so the pill is anchored to the row's own start edge: it cannot reach the title, the button or the card at any
  // font size, because nothing about its position depends on their widths.
  const [hintBar, setHintBar] = useState(null)
  const [hintOff, setHintOff] = useState(false)
  const rootRef = useRef(null)
  const clear = () => { setHint(false); try { localStorage.setItem(ASK_HINT_KEY, '1') } catch {} }
  useEffect(() => {
    if (HAD_SESSION) return
    const ready = () => { try { return !!localStorage.getItem('rfq_perms_done') && !localStorage.getItem(ASK_HINT_KEY) } catch { return false } }
    if (ready()) { setHint(true); return }
    const id = setInterval(() => { if (ready()) { setHint(true); clearInterval(id) } }, 1000)
    const stop = setTimeout(() => clearInterval(id), 120000)
    return () => { clearInterval(id); clearTimeout(stop) }
  }, [])
  useEffect(() => {
    if (!hint) return
    const t = setTimeout(clear, 9000)
    addEventListener('pointerdown', clear, { once: true })
    addEventListener('keydown', clear, { once: true })
    return () => { clearTimeout(t); removeEventListener('pointerdown', clear); removeEventListener('keydown', clear); try { localStorage.setItem(ASK_HINT_KEY, '1') } catch {} }
  }, [hint])
  useEffect(() => {
    if (!hint) { setHintBar(null); return }
    // 9 Dec, second pass: the pill is only drawn where the header row has free space - the home header, whose title
    // is one short word beside the mark. A sub-screen header fills its row (back arrow, title, mark), so the caller
    // marks it with data-ask-hint="off" and the pill is skipped there. The decision rides on the DOM, not on a new
    // prop, so the entry's signature and its call sites stay exactly what they were.
    try { setHintOff(!!rootRef.current?.closest('[data-ask-hint="off"]')) } catch {}
    const find = () => { try { return document.querySelector('.rf-appbar') } catch { return null } }
    const bar = find()
    if (bar) { setHintBar(bar); return }
    const id = setTimeout(() => setHintBar(find()), 60)
    return () => clearTimeout(id)
  }, [hint])
  return <span ref={rootRef} className="relative shrink-0">
    {/* 9 Dec: the disc was the 44dp button itself with a 2dp ring at 30% - twice the height of the 15dp title beside it and
        the darkest thing in a header that is only a title and two hairlines. The disc is 36dp with a 1.5dp ring at 20%,
        drawn inside the button, and the button keeps its 44x44 tap target in its own box. The 4dp the title needed came
        from the row's gap, not from a negative margin on the button: a -4dp margin put the button's hit area over the
        last 4dp of the title, so pressing the end of «صلاتك ومصحفك» opened the assistant (9 Dec, validator). */}
    <button type="button" onClick={onOpen} aria-label={tx('ai-ask')} data-testid="assistant-header-entry" className="grid h-11 w-11 shrink-0 place-items-center rounded-full"><span className="grid h-9 w-9 place-items-center rounded-full ring-[1.5px] ring-brand/20 dark:ring-mint/20"><img src="/icon.svg" alt="" width={mark} height={mark} className="rounded-[28%]"/></span></button>
    {/* 9 Dec, the eye pass: centred in the row, the pill printed «اسألني من هنا» across «صلاتك ومصحفك» on any tab with a
        long title. Moving it under the row put it on the hero's date line instead - measured at 390: the pill spans
        64-96dp while the bar ends at 61dp, so it covered the first 32dp of the intro card. The row itself has the free
        space, but only on the home header, where the title is one short word beside the mark: the sub-screen header
        fills its row with a back arrow, the title and the mark. So the geometry stays in the row - 4.25rem from the
        row's end edge, centred on it, which is empty space on home at every font size - and the pill is simply not
        drawn on the sub-screen header, where a first-run user never starts anyway. */}
      {hint&&!hintOff&&hintBar&&createPortal(<span role="status" data-testid="assistant-entry-hint" style={{insetInlineEnd:'4.25rem'}} className="pointer-events-none absolute top-1/2 z-40 w-max max-w-[10rem] -translate-y-1/2 rounded-xl bg-nile px-2.5 py-1.5 text-[12px] font-bold leading-5 text-white shadow-lg dark:bg-brand dark:text-white">اسألني من هنا</span>,hintBar)}
  </span>
}

export default function AiAssistant({ remoteCfg = {}, lang = 'ar', tab = 'home', autoOpen = false, openService = null }) {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  const isEn = lang === 'en'
  const welcome = { role: 'assistant', text: isEn ? WELCOME_EN : (HEALTH_FEATURES ? tx('ai-welcome-family') : tx('ai-welcome')), welcome: true }
  const [open, setOpen] = useState(false)
  const [view, setView] = useState('chat')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [waited, setWaited] = useState(0)
  const [meta, setMeta] = useState(null)
  const [chats, setChats] = useState(loadChats)
  const [chatId, setChatId] = useState(() => newId())
  const [messages, setMessages] = useState([welcome])
  const [copied, setCopied] = useState(-1)
  // 8 Dec: copying and clearing history used to fail in silence. One line says what happened.
  const [notice, setNotice] = useState('')
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => { if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight }, [open, messages, busy, view])

  const available = remoteCfg.aiEnabled !== false
  const visible = open && available
  useEffect(() => { if (autoOpen && available) setOpen(true) }, [autoOpen, available])
  useEffect(() => { if (!available) setOpen(false) }, [available])
  const panelRef = useModal(visible, () => setOpen(false))
  useEffect(() => () => abortRef.current?.abort(), [])

  // A live clock while the assistant works, so the wait is visible instead of frozen.
  useEffect(() => {
    if (!busy) { setWaited(0); return }
    const startedAt = Date.now()
    const timer = setInterval(() => setWaited(Date.now() - startedAt), 300)
    return () => clearInterval(timer)
  }, [busy])


  if (!available) return null

  const persist = (id, msgs) => {
    const real = msgs.filter(m => !m.welcome)
    if (!real.length) return
    setChats(prev => {
      const title = (real.find(m => m.role === 'user')?.text || '').slice(0, 60)
      const next = [{ id, title, updatedAt: Date.now(), messages: real.slice(-40) }, ...prev.filter(c => c.id !== id)]
      saveChats(next); return next
    })
  }

  const ask = async (textOverride, { retry = false } = {}) => {
    const query = maskPrivateQuestion((textOverride ?? q).trim())
    if (!query || busy) return
    setQ('')
    const base = retry ? messages.filter(m => !m.error) : [...messages, { role: 'user', text: query }]
    setMessages(base)

    // 1. Rafeeq's own data first: if the app holds this service, the answer is built from it here,
    //    in the app's dialect, with no model call and no daily quota used.
    const matched = matchService(query)
    const own = matched && !isEn ? buildServiceAnswer(matched, { lang, question: query }) : null
    if (own) {
      const next = [...base, { role: 'assistant', mode: 'data', text: own.text, service: own }]
      setMessages(next); persist(chatId, next)
      return
    }

    // 2. Otherwise the smart assistant, with the local directory answer as the safety net.
    setBusy(true)
    const ctrl = new AbortController(); abortRef.current = ctrl
    const hard = setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS)
    let slow = false
    const soft = setTimeout(() => { slow = true; ctrl.abort() }, SOFT_WAIT_MS)
    let next
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      const local = localSmartAnswer(query,lang)
      const r = await fetch(apiUrl('/api/ai'), {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ action: 'ask', question: query, conversationId: chatId, history: historyForServer(base.slice(0, -1)), service: servicePromptContext(matched) })
      })
      const j = await r.json().catch(() => ({}))
      if (j?.remaining !== undefined) setMeta({ remaining: j.remaining, limit: j.limit })
      if(j?.reason==='section_disabled')next=[...base,{role:'assistant',text:isEn?'The assistant is unavailable right now.':tx('ai-unavailable')}]
      else if (j?.answer) next = [...base, { role: 'assistant', text: tidyAnswer(j.answer), mode: 'ai' }]
      else {
        const why = j?.reason === 'daily_limit' ? (isEn ? 'Daily limit reached.' : 'وصلت للحد اليومي للأسئلة الذكية.') : j?.reason === 'no_key' ? (isEn ? 'Smart answers are not enabled yet.' : tx('ai-not-enabled')) : j?.error || (isEn ? 'Smart answers are unavailable right now.' : tx('ai-not-available'))
        next = [...base, { role: 'assistant', text: local, mode: 'local', note: why + (isEn ? ' The guidance below uses Rafeeq’s saved directory.' : ' الإرشاد ده من دليل رفيق المحفوظ.') }]
      }
    } catch (e) {
      const aborted = e?.name === 'AbortError'
      const local = localSmartAnswer(query,lang)
      if (aborted && slow) {
        // No answer in nine seconds is a wait, not a result: give the saved answer now and say so.
        next = [...base, { role: 'assistant', text: local, mode: 'local', note: isEn ? 'The smart answer was taking too long, so this comes from Rafeeq’s saved directory.' : 'الإجابة الذكية اتأخرت، فده من دليل رفيق المحفوظ.' }]
      } else {
        next = [...base, { role: 'assistant', error: true, retryText: query, text: aborted ? (isEn ? 'The answer took too long.' : tx('ai-slow')) : (isEn ? 'Could not reach the server. Check your connection.' : tx('ai-offline')) }]
      }
    } finally {
      clearTimeout(hard); clearTimeout(soft); abortRef.current = null
      setBusy(false)
    }
    setMessages(next)
    persist(chatId, next)
  }

  const startNew = () => { abortRef.current?.abort(); setChatId(newId()); setMessages([welcome]); setView('chat'); setTimeout(() => inputRef.current?.focus(), 50) }
  const openChat = c => { setChatId(c.id); setMessages([welcome, ...c.messages]); setView('chat') }
  const clearHistory = async () => {
    if (!confirm(isEn ? 'Delete all saved conversations?' : 'تمسح كل المحادثات المحفوظة؟')) return
    setNotice('')
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      if (!tok) throw new Error('no-auth')
      const response = await fetch(apiUrl('/api/ai'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: JSON.stringify({ action: 'delete_conversations' }) })
      if (!response.ok) throw new Error('server')
      const data=await response.json().catch(()=>null)
      if (!data?.ok) throw new Error('not-confirmed')
      saveChats([]); setChats([]); startNew()
      setNotice(isEn ? 'Saved conversations deleted.' : 'اتمسحت المحادثات المحفوظة.')
    } catch {
      setNotice(isEn ? 'Could not delete saved conversations. Your local history was kept.' : 'ماقدرتش أمسح المحادثات من السيرفر. سيبت النسخة المحلية زي ما هي.')
    }
  }
  const [reportIdx, setReportIdx] = useState(-1)
  const [reported, setReported] = useState({})
  const reportAnswer = async (i, text, reason) => {
    setReported(r => ({ ...r, [i]: 'busy' }))
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      const r = await fetch(apiUrl('/api/ai'), { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify({ action: 'report_answer', reason, answer: String(text || '').slice(0, 600) }) })
      setReported(x => ({ ...x, [i]: r.ok ? 'sent' : 'error' }))
    } catch { setReported(x => ({ ...x, [i]: 'error' })) }
  }
  const copy = async (text, i) => { try { setNotice(''); if(!navigator.clipboard?.writeText)throw new Error('clipboard-unavailable'); await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(-1), 1500) } catch { setNotice(isEn ? 'Could not copy this answer. Check clipboard permission and try again.' : 'ماقدرتش أنسخ الإجابة. راجع صلاحية الحافظة وجرب تاني.') } }
  const openServicePage = service => { try { openService?.(service.serviceId) } catch {} setOpen(false) }

  const chips = isEn ? ['Lost National ID steps?', 'Nearest metro to Ramses', 'Emergency numbers'] : [tx('ai-chip-lost-id'), tx('ai-chip-metro'), tx('ai-chip-emergency')]

  return (
    <>
      

      {visible && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-night/45 backdrop-blur-[2px] p-2.5 sm:items-center sm:p-6" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label={isEn ? 'Rafeeq assistant' : tx('ai-title')}>
          <div ref={panelRef} tabIndex={-1} dir={isEn ? 'ltr' : 'rtl'} onClick={e => e.stopPropagation()}
            className="rf-sheet-up flex h-[76dvh] max-h-[600px] w-full max-w-[440px] flex-col overflow-hidden rounded-[28px] border border-line/80 bg-white shadow-2xl sm:h-[580px] dark:border-night-line dark:bg-night-2">
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-200 dark:bg-night-line" />
            <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-2.5 dark:border-night-line">
              <div className="relative"><Avatar size={38} /><span className="absolute bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-night-2" style={{ insetInlineEnd: 0 }} /></div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-bold text-nile dark:text-white">{isEn ? 'Rafeeq' : tx('ai-name')}</h3>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{busy ? waitLabel(lang, waited, tx) : meta ? (isEn ? `${meta.remaining} of ${meta.limit} smart answers left today` : `فاضل ${meta.remaining} من ${meta.limit} إجابة ذكية النهارده`) : (isEn ? 'Smart assistant' : tx('ai-smart-label'))}</p>
              </div>
              <button type="button" onClick={() => setView(v => (v === 'history' ? 'chat' : 'history'))} className="rf-icon-btn" aria-label={isEn ? 'Conversations' : tx('ai-conversations')}><History size={18} /></button>
              <button type="button" onClick={startNew} className="rf-icon-btn" aria-label={isEn ? 'New chat' : tx('ai-new-chat')}><Plus size={19} /></button>
              <button type="button" onClick={() => setOpen(false)} className="rf-icon-btn" aria-label={isEn ? 'Close' : tx('ai-close')}><X size={19} /></button>
            </header>

            {view === 'history' ? (
              <div className="flex-1 overflow-y-auto overscroll-contain">
                {notice&&<p role="status" className="mx-4 mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{notice}</p>}
                <div className="flex items-center justify-between px-4 pb-1 pt-4"><p className="text-[13px] font-bold text-nile dark:text-white">{isEn ? 'Your conversations' : tx('ai-your-chats')}</p>{chats.length > 0 && <button onClick={clearHistory} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"><Trash2 size={13} />{isEn ? 'Delete all' : 'مسح الكل'}</button>}</div>
                {chats.length ? <ul className="divide-y divide-line dark:divide-night-line">{chats.map(c => <li key={c.id}><button onClick={() => openChat(c)} className="w-full px-4 py-3 text-start hover:bg-paper dark:hover:bg-night"><p className="truncate text-[13px] font-semibold text-nile dark:text-white">{c.title || (isEn ? 'Conversation' : tx('ai-chat'))}</p><p className="mt-0.5 text-xs text-slate-500">{arDateTime(c.updatedAt)} · {c.messages.length} {isEn ? 'messages' : tx('ai-message')}</p></button></li>)}</ul>
                  : <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                    <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-2xl bg-paper text-brand dark:bg-night dark:text-mint"><History size={20}/></span>
                    <p className="text-[13px] font-bold text-nile dark:text-white">{isEn ? 'No saved conversations yet.' : tx('ai-no-chats')}</p>
                    <p className="max-w-[34ch] text-xs leading-5 text-slate-500 dark:text-slate-400">{isEn ? 'Anything you ask here is kept so you can pick it up later.' : 'أي سؤال بتسأله هنا بيتحفظ عشان ترجعله بعدين.'}</p>
                  </div>}
                <p className="px-4 pb-5 pt-2 text-xs leading-5 text-slate-400">{isEn ? 'Conversations are kept on this device. If you are signed in with Google they are also saved to your account so you can continue later; you can delete them anytime.' : 'المحادثات بتتحفظ على جهازك. لو داخل بحساب جوجل بتتحفظ كمان في حسابك عشان تكمّل بعدين، وتقدر تمسحها في أي وقت.'}</p>
              </div>
            ) : (
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper px-3.5 py-4 dark:bg-night" style={{ WebkitOverflowScrolling: 'touch' }}>
                {notice && <p role="status" className="mx-auto max-w-[82%] rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{notice}</p>}
                {messages.map((m, idx) => m.role === 'user' ? (
                  <div key={idx} className="flex justify-end"><div className="max-w-[82%] whitespace-pre-line rounded-[20px] rounded-ee-md bg-brand px-3.5 py-2.5 text-[14px] leading-6 text-white">{m.text}</div></div>
                ) : (
                  <div key={idx} className="flex items-end gap-2">
                    <Avatar size={28} />
                    <div className="max-w-[82%]">
                      <div className={'whitespace-pre-line rounded-[20px] rounded-es-md px-3.5 py-2.5 text-[14px] leading-6 ' + (m.error ? 'border border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200' : 'bg-white text-ink dark:bg-night-2 dark:text-slate-100')}>
                        {m.service ? <ServiceAnswer data={m.service} isEn={isEn} onOpen={() => openServicePage(m.service)} /> : <RichText text={m.text} />}
                        {m.note && <span className="mt-1.5 block border-t border-line pt-1.5 text-xs text-slate-500 dark:border-night-line dark:text-slate-400">{m.note}</span>}
                      </div>
                      {!m.welcome && <div className="mt-1 flex items-center gap-3 px-1 text-xs text-slate-400">
                        {m.error ? <button onClick={() => ask(m.retryText, { retry: true })} className="inline-flex items-center gap-1 font-semibold text-brand"><RotateCw size={12} />{isEn ? 'Try again' : tx('ai-retry')}</button>
                          : <button onClick={() => copy(m.service ? `${m.service.name}\n${m.text}` : m.text, idx)} className="inline-flex items-center gap-1 hover:text-nile dark:hover:text-white">{copied === idx ? <Check size={12} /> : <Copy size={12} />}{copied === idx ? (isEn ? 'Copied' : tx('ai-copied')) : (isEn ? 'Copy' : tx('ai-copy'))}</button>}
                        {m.mode === 'data' && <span className="inline-flex items-center gap-1"><BookOpen size={11} />{isEn ? 'From Rafeeq’s data' : 'من بيانات رفيق'}</span>}
                        {m.mode === 'ai' && <span className="inline-flex items-center gap-1"><Sparkles size={11} />{isEn ? 'Smart answer' : tx('ai-smart-answer')}</span>}
                        {m.mode === 'ai' && (reported[idx] === 'sent'
                          ? <span className="inline-flex items-center gap-1 text-brand"><Check size={12} />{isEn ? 'Reported, thank you' : tx('ai-reported')}</span>
                          : reportIdx === idx
                            ? <span className="inline-flex flex-wrap items-center gap-1.5">{[['wrong', isEn ? 'Wrong' : tx('ai-report-wrong')], ['harmful', isEn ? 'Harmful' : tx('ai-report-harmful')], ['private', isEn ? 'Private data' : tx('ai-report-private')], ['other', isEn ? 'Other' : tx('ai-report-other')]].map(([k, label]) => <button key={k} type="button" disabled={reported[idx] === 'busy'} onClick={() => reportAnswer(idx, m.text, k)} className="rounded-full border border-line px-2 py-0.5 font-semibold hover:text-rose-600 dark:border-night-line">{label}</button>)}{reported[idx] === 'error' && <span className="text-rose-600">{isEn ? 'Not sent, try again' : 'ما اتبعتش، جرّب تاني'}</span>}</span>
                            : <button type="button" onClick={() => setReportIdx(idx)} className="inline-flex items-center gap-1 hover:text-rose-600">{isEn ? 'Report this answer' : tx('ai-report-action')}</button>)}
                      </div>}
                    </div>
                  </div>
                ))}
                {busy && <div className="flex items-end gap-2"><Avatar size={28} /><div className="rounded-[20px] rounded-es-md bg-white px-4 py-3 dark:bg-night-2" aria-label={isEn ? 'Typing' : tx('ai-typing')}>
                          <span className="rf-typing"><i /><i /><i /></span>
                          <span className="mt-1.5 block text-xs leading-4 text-slate-400">{waitLabel(lang, waited, tx)}{waited >= 3200 ? (isEn ? ` · ${Math.round(waited / 1000)}s` : ` · ${Math.round(waited / 1000)} ث`) : ''}</span>
                        </div></div>}
                {messages.length <= 1 && !busy && <div className="flex flex-wrap gap-2 pt-1">{chips.map(chip => <button key={chip} type="button" onClick={() => ask(chip)} className="rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile hover:border-brand/40 dark:border-night-line dark:bg-night-2 dark:text-slate-100">{chip}</button>)}</div>}
              </div>
            )}
            <div className="shrink-0 border-t border-line bg-white px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2.5 dark:border-night-line dark:bg-night-2">
              <p className="mb-1.5 px-1 text-xs leading-4 text-slate-500 dark:text-slate-400">{isEn ? 'Smart answers are AI-generated guidance and can be wrong. They do not replace a doctor or a lawyer.' : 'إجابات المساعد الذكي مولّدة بالذكاء الاصطناعي، للإرشاد فقط وقد تكون غير دقيقة. مش بديل عن طبيب أو محامي.'}</p>
              <form onSubmit={e => { e.preventDefault(); if (view !== 'chat') setView('chat'); ask() }} className="flex items-end gap-2">
                <textarea ref={inputRef} rows={1} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }}
                  placeholder={isEn ? 'Message Rafeeq' : tx('ai-input-placeholder')} maxLength={400}
                  className="max-h-28 min-h-[42px] min-w-0 flex-1 resize-none rounded-[21px] border border-line bg-paper px-4 py-2.5 text-[14px] leading-6 text-ink outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-white" />
                <button type="submit" disabled={busy || !q.trim()} aria-label={isEn ? 'Send' : tx('ai-send')} className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-brand text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400"><Send size={17} className={isEn ? '' : '-scale-x-100'} /></button>
              </form>
              <p className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">{isEn ? "Chats are saved to improve Rafeeq. Don't share ID numbers or private data." : 'المحادثات بتتحفظ لتحسين رفيق. متكتبش الرقم القومي أو أي بيانات خاصة.'}</p>
            </div>
          </div>
        </div>
      , document.body)}
    </>
  )
}
