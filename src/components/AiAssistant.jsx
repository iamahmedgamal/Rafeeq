import { createPortal } from 'react-dom'
import { HEALTH_FEATURES } from '../utils/features'
import { useEffect, useRef, useState } from 'react'
import { useModal } from '../utils/useModal'
import { Check, Copy, History, Plus, RotateCw, Send, Sparkles, Trash2, X } from 'lucide-react'
import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { localSmartAnswer, maskPrivateQuestion } from '../utils/assistantGuidance'

const WELCOME_AR = (HEALTH_FEATURES?'أهلاً! أنا رفيق. اسألني عن أي مصلحة حكومية، مشوار مترو أو مواصلات، أو حاجة تخص الأسرة والأطفال.':'أهلاً! أنا رفيق. اسألني عن أي مصلحة حكومية، مشوار مترو أو مواصلات.')
const WELCOME_EN = (HEALTH_FEATURES?"Hi, I'm Rafeeq. Ask me about government services, metro and transit routes, or family care.":"Hi, I'm Rafeeq. Ask me about government services, metro and transit routes.")
export const CLIENT_TIMEOUT_MS = 25000
const STORE_KEY = 'rfq_ai_chats_v1'
const MAX_LOCAL_CHATS = 15

const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const loadChats = () => { try { const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
const saveChats = list => { try { localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, MAX_LOCAL_CHATS))) } catch {} }

// Turns the last turns into the compact history the server expects (no welcome text, no errors).
export function historyForServer(messages) {
  return messages.filter(m => (m.role === 'user' || (m.role === 'assistant' && m.mode === 'ai')) && m.text).slice(-12).map(m => ({ role: m.role, text: m.text }))
}

function Avatar({ size = 28 }) {
  return <img src="/icon.svg" alt="" width={size} height={size} className="shrink-0 rounded-full ring-2 ring-white dark:ring-night-2" style={{ width: size, height: size }} />
}

export default function AiAssistant({ remoteCfg = {}, lang = 'ar', tab = 'home', autoOpen = false }) {
  const isEn = lang === 'en'
  const welcome = { role: 'assistant', text: isEn ? WELCOME_EN : WELCOME_AR, welcome: true }
  const [open, setOpen] = useState(false)
  const [scrolling, setScrolling] = useState(false)
  const [view, setView] = useState('chat')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [meta, setMeta] = useState(null)
  const [chats, setChats] = useState(loadChats)
  const [chatId, setChatId] = useState(() => newId())
  const [messages, setMessages] = useState([welcome])
  const [copied, setCopied] = useState(-1)
  const listRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => { if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight }, [open, messages, busy, view])

  const available = remoteCfg.aiEnabled !== false && tab !== 'vault' && tab !== 'worship'
  const visible = open && available
  useEffect(() => { if (autoOpen && available) setOpen(true) }, [autoOpen, available])
  useEffect(() => { if (!available) setOpen(false) }, [available])
  const panelRef = useModal(visible, () => setOpen(false))
  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    let timer
    const onScroll=()=>{setScrolling(true);clearTimeout(timer);timer=setTimeout(()=>setScrolling(false),500)}
    window.addEventListener('scroll',onScroll,{passive:true,capture:true})
    return()=>{window.removeEventListener('scroll',onScroll,true);clearTimeout(timer)}
  },[])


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
    setBusy(true)
    const ctrl = new AbortController(); abortRef.current = ctrl
    const timer = setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS)
    let next
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      const local = localSmartAnswer(query,lang)
      const r = await fetch(apiUrl('/api/ai'), {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ action: 'ask', question: query, conversationId: chatId, history: historyForServer(base.slice(0, -1)) })
      })
      const j = await r.json().catch(() => ({}))
      if (j?.remaining !== undefined) setMeta({ remaining: j.remaining, limit: j.limit })
      if(j?.reason==='section_disabled')next=[...base,{role:'assistant',text:isEn?'The assistant is unavailable right now.':'المساعد غير متاح حاليًا.'}]
      else if (j?.answer) next = [...base, { role: 'assistant', text: j.answer, mode: 'ai' }]
      else {
        const why = j?.reason === 'daily_limit' ? (isEn ? 'Daily limit reached.' : 'وصلت للحد اليومي للأسئلة الذكية.') : j?.reason === 'no_key' ? (isEn ? 'Smart answers are not enabled yet.' : 'الإجابات الذكية مش مفعّلة لسه.') : j?.error || (isEn ? 'Smart answers are unavailable right now.' : 'الإجابات الذكية مش متاحة دلوقتي.')
        next = [...base, { role: 'assistant', text: local, mode: 'local', note: why + (isEn ? ' The guidance below uses Rafeeq’s saved directory.' : ' الإرشاد ده من دليل رفيق المحفوظ.') }]
      }
    } catch (e) {
      const timedOut = e?.name === 'AbortError'
      next = [...base, { role: 'assistant', error: true, retryText: query, text: timedOut ? (isEn ? 'The answer took too long.' : 'الرد اتأخر أكتر من اللازم.') : (isEn ? 'Could not reach the server. Check your connection.' : 'مقدرتش أوصل للسيرفر. اتأكد من النت.') }]
    } finally {
      clearTimeout(timer); abortRef.current = null
      setBusy(false)
    }
    setMessages(next)
    persist(chatId, next)
  }

  const startNew = () => { abortRef.current?.abort(); setChatId(newId()); setMessages([welcome]); setView('chat'); setTimeout(() => inputRef.current?.focus(), 50) }
  const openChat = c => { setChatId(c.id); setMessages([welcome, ...c.messages]); setView('chat') }
  const clearHistory = async () => {
    if (!confirm(isEn ? 'Delete all saved conversations?' : 'تمسح كل المحادثات المحفوظة؟')) return
    saveChats([]); setChats([]); startNew()
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      if (tok) await fetch(apiUrl('/api/ai'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: JSON.stringify({ action: 'delete_conversations' }) })
    } catch {}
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
  const copy = async (text, i) => { try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(-1), 1500) } catch {} }

  const chips = isEn ? ['Lost National ID steps?', 'Nearest metro to Ramses', 'Emergency numbers'] : ['بطاقتي ضاعت أعمل إيه؟', 'أقرب مترو لرمسيس', 'أرقام الطوارئ']

  return (
    <>
      {!visible&&createPortal(<button type="button" data-testid="assistant-floating-entry" onClick={() => setOpen(true)} aria-label={isEn ? 'Ask Rafeeq' : 'اسأل رفيق'}
        style={{position:'fixed',right:'max(12px, env(safe-area-inset-right, 0px))',bottom:'calc(78px + env(safe-area-inset-bottom, 0px))',zIndex:40,opacity:scrolling?0:1,pointerEvents:scrolling?'none':'auto'}}
        className="rf-ai-fab inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-nile px-2.5 py-1.5 text-[12px] font-bold text-white shadow-lg ring-2 ring-white/70 transition-opacity hover:!opacity-100 focus:!opacity-100 active:scale-95 dark:bg-brand dark:ring-night">
        <Avatar size={20} /><span>{isEn ? 'Ask Rafeeq' : 'اسأل رفيق'}</span>
      </button>,document.body)}

      {visible && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-night/45 backdrop-blur-[2px] p-2.5 sm:items-center sm:p-6" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label={isEn ? 'Rafeeq assistant' : 'مساعد رفيق'}>
          <div ref={panelRef} tabIndex={-1} dir={isEn ? 'ltr' : 'rtl'} onClick={e => e.stopPropagation()}
            className="rf-sheet-up flex h-[76dvh] max-h-[600px] w-full max-w-[440px] flex-col overflow-hidden rounded-[28px] border border-line/80 bg-white shadow-2xl sm:h-[580px] dark:border-night-line dark:bg-night-2">
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-200 dark:bg-night-line" />
            <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-2.5 dark:border-night-line">
              <div className="relative"><Avatar size={38} /><span className="absolute bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-night-2" style={{ insetInlineEnd: 0 }} /></div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-bold text-nile dark:text-white">{isEn ? 'Rafeeq' : 'رفيق'}</h3>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{busy ? (isEn ? 'Typing…' : 'بيكتب…') : meta ? (isEn ? `${meta.remaining} of ${meta.limit} smart answers left today` : `فاضل ${meta.remaining} من ${meta.limit} إجابة ذكية النهارده`) : (isEn ? 'Smart assistant' : 'المساعد الذكي')}</p>
              </div>
              <button type="button" onClick={() => setView(v => (v === 'history' ? 'chat' : 'history'))} className="rf-icon-btn" aria-label={isEn ? 'Conversations' : 'المحادثات'}><History size={18} /></button>
              <button type="button" onClick={startNew} className="rf-icon-btn" aria-label={isEn ? 'New chat' : 'محادثة جديدة'}><Plus size={19} /></button>
              <button type="button" onClick={() => setOpen(false)} className="rf-icon-btn" aria-label={isEn ? 'Close' : 'إغلاق'}><X size={19} /></button>
            </header>

            {view === 'history' ? (
              <div className="flex-1 overflow-y-auto overscroll-contain">
                <div className="flex items-center justify-between px-4 pb-1 pt-4"><p className="text-[13px] font-bold text-nile dark:text-white">{isEn ? 'Your conversations' : 'محادثاتك'}</p>{chats.length > 0 && <button onClick={clearHistory} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"><Trash2 size={13} />{isEn ? 'Delete all' : 'مسح الكل'}</button>}</div>
                {chats.length ? <ul className="divide-y divide-line dark:divide-night-line">{chats.map(c => <li key={c.id}><button onClick={() => openChat(c)} className="w-full px-4 py-3 text-start hover:bg-paper dark:hover:bg-night"><p className="truncate text-[13px] font-semibold text-nile dark:text-white">{c.title || (isEn ? 'Conversation' : 'محادثة')}</p><p className="mt-0.5 text-xs text-slate-500">{new Date(c.updatedAt).toLocaleString(isEn ? 'en-GB' : 'ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })} · {c.messages.length} {isEn ? 'messages' : 'رسالة'}</p></button></li>)}</ul>
                  : <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                    <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-2xl bg-paper text-brand dark:bg-night dark:text-mint"><History size={20}/></span>
                    <p className="text-[13px] font-bold text-nile dark:text-white">{isEn ? 'No saved conversations yet.' : 'لسه مفيش محادثات محفوظة.'}</p>
                    <p className="max-w-[34ch] text-[11px] leading-5 text-slate-500 dark:text-slate-400">{isEn ? 'Anything you ask here is kept so you can pick it up later.' : 'أي سؤال بتسأله هنا بيتحفظ عشان ترجعله بعدين.'}</p>
                  </div>}
                <p className="px-4 pb-5 pt-2 text-[11px] leading-5 text-slate-400">{isEn ? 'Conversations are kept on this device. If you are signed in with Google they are also saved to your account so you can continue later; you can delete them anytime.' : 'المحادثات بتتحفظ على جهازك. لو داخل بحساب جوجل بتتحفظ كمان في حسابك عشان تكمّل بعدين، وتقدر تمسحها في أي وقت.'}</p>
              </div>
            ) : (
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper px-3.5 py-4 dark:bg-night" style={{ WebkitOverflowScrolling: 'touch' }}>
                {messages.map((m, idx) => m.role === 'user' ? (
                  <div key={idx} className="flex justify-end"><div className="max-w-[82%] whitespace-pre-line rounded-[20px] rounded-ee-md bg-brand px-3.5 py-2.5 text-[14px] leading-6 text-white">{m.text}</div></div>
                ) : (
                  <div key={idx} className="flex items-end gap-2">
                    <Avatar size={28} />
                    <div className="max-w-[82%]">
                      <div className={'whitespace-pre-line rounded-[20px] rounded-es-md px-3.5 py-2.5 text-[14px] leading-6 ' + (m.error ? 'border border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200' : 'bg-white text-ink dark:bg-night-2 dark:text-slate-100')}>
                        {m.text}
                        {m.note && <span className="mt-1.5 block border-t border-line pt-1.5 text-xs text-slate-500 dark:border-night-line dark:text-slate-400">{m.note}</span>}
                      </div>
                      {!m.welcome && <div className="mt-1 flex items-center gap-3 px-1 text-[11px] text-slate-400">
                        {m.error ? <button onClick={() => ask(m.retryText, { retry: true })} className="inline-flex items-center gap-1 font-semibold text-brand"><RotateCw size={12} />{isEn ? 'Try again' : 'حاول تاني'}</button>
                          : <button onClick={() => copy(m.text, idx)} className="inline-flex items-center gap-1 hover:text-nile dark:hover:text-white">{copied === idx ? <Check size={12} /> : <Copy size={12} />}{copied === idx ? (isEn ? 'Copied' : 'اتنسخ') : (isEn ? 'Copy' : 'نسخ')}</button>}
                        {m.mode === 'ai' && <span className="inline-flex items-center gap-1"><Sparkles size={11} />{isEn ? 'Smart answer' : 'إجابة ذكية'}</span>}
                        {m.mode === 'ai' && (reported[idx] === 'sent'
                          ? <span className="inline-flex items-center gap-1 text-brand"><Check size={12} />{isEn ? 'Reported, thank you' : 'اتبلّغ، شكرًا'}</span>
                          : reportIdx === idx
                            ? <span className="inline-flex flex-wrap items-center gap-1.5">{[['wrong', isEn ? 'Wrong' : 'غلط'], ['harmful', isEn ? 'Harmful' : 'مؤذي'], ['private', isEn ? 'Private data' : 'بيانات خاصة'], ['other', isEn ? 'Other' : 'غير ذلك']].map(([k, label]) => <button key={k} type="button" disabled={reported[idx] === 'busy'} onClick={() => reportAnswer(idx, m.text, k)} className="rounded-full border border-line px-2 py-0.5 font-semibold hover:text-rose-600 dark:border-night-line">{label}</button>)}{reported[idx] === 'error' && <span className="text-rose-600">{isEn ? 'Not sent, try again' : 'ما اتبعتش، جرّب تاني'}</span>}</span>
                            : <button type="button" onClick={() => setReportIdx(idx)} className="inline-flex items-center gap-1 hover:text-rose-600">{isEn ? 'Report this answer' : 'إبلاغ عن الإجابة'}</button>)}
                      </div>}
                    </div>
                  </div>
                ))}
                {busy && <div className="flex items-end gap-2"><Avatar size={28} /><div className="rounded-[20px] rounded-es-md bg-white px-4 py-3 dark:bg-night-2" aria-label={isEn ? 'Typing' : 'بيكتب'}><span className="rf-typing"><i /><i /><i /></span></div></div>}
                {messages.length <= 1 && !busy && <div className="flex flex-wrap gap-2 pt-1">{chips.map(chip => <button key={chip} type="button" onClick={() => ask(chip)} className="rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile hover:border-brand/40 dark:border-night-line dark:bg-night-2 dark:text-slate-100">{chip}</button>)}</div>}
              </div>
            )}

            <div className="shrink-0 border-t border-line bg-white px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2.5 dark:border-night-line dark:bg-night-2">
              <p className="mb-1.5 px-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400">{isEn ? 'Smart answers are AI-generated guidance and can be wrong. They do not replace a doctor or a lawyer.' : 'إجابات المساعد الذكي مولّدة بالذكاء الاصطناعي، للإرشاد فقط وقد تكون غير دقيقة. مش بديل عن طبيب أو محامي.'}</p>
              <form onSubmit={e => { e.preventDefault(); if (view !== 'chat') setView('chat'); ask() }} className="flex items-end gap-2">
                <textarea ref={inputRef} rows={1} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }}
                  placeholder={isEn ? 'Message Rafeeq' : 'اكتب سؤالك'} maxLength={400}
                  className="max-h-28 min-h-[42px] min-w-0 flex-1 resize-none rounded-[21px] border border-line bg-paper px-4 py-2.5 text-[14px] leading-6 text-ink outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-white" />
                <button type="submit" disabled={busy || !q.trim()} aria-label={isEn ? 'Send' : 'إرسال'} className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40"><Send size={17} className={isEn ? '' : '-scale-x-100'} /></button>
              </form>
              <p className="mt-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">{isEn ? "Chats are saved to improve Rafeeq. Don't share ID numbers or private data." : 'المحادثات بتتحفظ لتحسين رفيق. متكتبش الرقم القومي أو أي بيانات خاصة.'}</p>
            </div>
          </div>
        </div>
      , document.body)}
    </>
  )
}
