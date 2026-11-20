import { useEffect, useRef, useState } from 'react'
import { useModal } from '../utils/useModal'
import { Check, Copy, History, Plus, RotateCw, Send, Sparkles, Trash2, X } from 'lucide-react'
import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { BUILTIN, EMERGENCY } from '../data/services'
import { METRO_STATIONS, MICROBUS_HUBS, PUBLIC_BUSES, INTERCITY_BUSES } from '../data/transit'
import { SCHOOLS } from '../data/schools'
import { PARENTING_QA } from '../data/family'

function normalizeAr(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ًٌٍَُِّْ]/g, '')
}

export function localSmartAnswer(q) {
  const s = String(q || '').trim()
  if (!s) return 'اكتب سؤالك وهساعدك فوراً.'
  const nq = normalizeAr(s)

  // 1. Common Egyptian alias shortcuts (e.g., بطاقتي ضاعت, رمسيس, فيش, باسبور, توكيل)
  if (/بطاقتي|بطاقه|رقم قومي|سجل مدني/.test(nq)) {
    const idSvc = BUILTIN.find(x => x.id === 'national-id') || BUILTIN[0]
    if (idSvc) {
      return `📌 ${idSvc.name} (بدل فاقد / تجديد / أول مرة):\n• أونلاين: متاح عبر بوابة مصر الرقمية (${idSvc.online})\n• الأوراق المطلوبة: ${(idSvc.docs || []).slice(0, 4).join('، ')}\n• نصيحة: لو بطاقتك ضاعت، تقدر تطلب بدل فاقد فوراً من بوابة مصر الرقمية أو أقرب سجل مدني مميكن (موجود في قسم «ورقك»).`
    }
  }
  if (/رمسيس|محطه مصر|الشهداء/.test(nq)) {
    return '🚇 أقرب محطة مترو لميدان رمسيس ومحطة مصر للقطارات هي محطة «الشهداء» (محطة تبادلية بين الخط الأول المرج–حلوان والخط الثاني شبرا–المنيب). تقدر تحسب سعر التذكرة والمسار من قسم «المواصلات».'
  }
  if (/باسبور|جواز سفر|جوازات/.test(nq)) {
    const pSvc = BUILTIN.find(x => x.id === 'passport' || normalizeAr(x.name).includes('جواز'))
    if (pSvc) {
      return `🛂 ${pSvc.name}:\n• الأوراق: ${(pSvc.docs || []).slice(0, 4).join('، ')}\n• الجهة: الإدارة العامة للجوازات بالعباسية أو فروع الجوازات بالمحافظات (راجع أقرب فرع في قسم «ورقك»).`
    }
  }
  if (/فيش|صحيفه الحاله|تشبيه/.test(nq)) {
    const cSvc = BUILTIN.find(x => x.id === 'criminal-record' || normalizeAr(x.name).includes('فيش'))
    if (cSvc) {
      return `📄 ${cSvc.name}:\n• أونلاين: متاح عبر بوابة وزارة الداخلية ومصر الرقمية بشرط سبق تسجيل البصمات.\n• الأوراق: ${(cSvc.docs || []).slice(0, 3).join('، ')}.`
    }
  }
  if (/توكيل|شهر عقاري/.test(nq)) {
    const nSvc = BUILTIN.find(x => x.id === 'notary' || normalizeAr(x.name).includes('شهر عقاري'))
    if (nSvc) {
      return `⚖️ ${nSvc.name}:\n• احجز موعدك مسبقاً عبر تطبيق «أرغب في عمل توكيل» أو بوابة مصر الرقمية.\n• الأوراق: ${(nSvc.docs || []).slice(0, 3).join('، ')}.`
    }
  }
  if (/طوارئ|اسعاف|نجده|مطافي|حريق|سموم/.test(nq)) {
    return '🚨 أهم أرقام الطوارئ في مصر:\n' + EMERGENCY.slice(0, 5).map(([n, p]) => `• ${n}: ${p}`).join('\n')
  }

  // 2. Match across all 29+ Government Services
  const svc = BUILTIN.find(x => {
    const nx = normalizeAr(x.name)
    return nx.split(' ').some(w => w.length > 2 && nq.includes(w)) ||
      (x.docs || []).some(d => normalizeAr(d).split(' ').some(w => w.length > 3 && nq.includes(w)))
  })
  if (svc) {
    return `📌 ${svc.name}\n• أونلاين: ${svc.online}\n• الأوراق: ${(svc.docs || []).slice(0, 4).join('، ')}\n• افتح قسم «ورقك» لمعرفة أقرب مكتب ومواعيد العمل.`
  }

  // 3. Match Metro Stations, Microbus Hubs, SuperJet & Buses
  const st = METRO_STATIONS.find(m => nq.includes(normalizeAr(m.name)))
  if (st) {
    return `🚇 محطة مترو «${st.name}» تقع على ${st.lines.join(' و ')}. افتح قسم «المواصلات» لحساب سعر التذكرة وأسرع مسار.`
  }
  const hub = MICROBUS_HUBS.find(h => nq.includes(normalizeAr(h.hub.split(' ')[1] || h.hub)) || (h.routes || []).some(r => nq.includes(normalizeAr(r))))
  if (hub) {
    return `🚐 ${hub.hub} (${hub.gov}): خطوط متاحة نحو ${(hub.routes || []).slice(0, 4).join('، ')}.`
  }
  const ic = INTERCITY_BUSES.find(b => nq.includes(normalizeAr(b.company.split(' ')[0])) || /سوبر جيت|جو باص|بلو باص|سفر/.test(nq))
  if (ic) return `🚌 ${ic.company}: ${ic.route} · السعر التقريبي: ${ic.fare} · ${ic.schedule}`
  const bus = PUBLIC_BUSES.find(b => s.includes(b.no) || nq.includes(normalizeAr(b.route)))
  if (bus) {
    return `🚌 أتوبيس نقل عام رقم ${bus.no}: من ${bus.from} إلى ${bus.to}.`
  }

  // 4. Match Schools & Family Health
  const sch = SCHOOLS.find(sc => nq.includes(normalizeAr((sc.name || '').split(' ')[0])) || (sc.area && nq.includes(normalizeAr(sc.area))))
  if (sch) return `🏫 ${sch.name} (${sch.gov}${sch.area ? ' - ' + sch.area : ''}) · ${sch.type || ''} · المصروفات: ${sch.fees || 'راجع المدرسة للتأكيد'}`
  const qWords = nq.split(' ').filter(w => w.length > 3)
  const qa = PARENTING_QA.find(qItem => qItem.q && qWords.filter(w => normalizeAr(qItem.q).split(' ').includes(w)).length >= 2)
  if (qa) return `👶 ${qa.q}\n${qa.a}`

  return 'تقدر تسألني عن أي مصلحة حكومية (بطاقة، جواز سفر، فيش، شهر عقاري، رخصة)، أو أي محطة مترو وقطار وسوبر جيت، أو مصروفات المدارس وصحة الأسرة!'
}

const WELCOME_AR = 'أهلاً! أنا رفيق. اسألني عن أي مصلحة حكومية، مشوار مترو أو مواصلات، أو حاجة تخص الأسرة والأطفال.'
const WELCOME_EN = "Hi, I'm Rafeeq. Ask me about government services, metro and transit routes, or family care."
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
  useEffect(() => { if (autoOpen && remoteCfg.aiEnabled !== false) setOpen(true) }, [autoOpen, remoteCfg.aiEnabled])
  const panelRef = useModal(open, () => setOpen(false))
  // While the chat is open the page behind it must not scroll (the bug where swiping in the chat moved the app).
  useEffect(() => {
    if (!open) return
    const html = document.documentElement, body = document.body
    const prev = [html.style.overflow, body.style.overflow, body.style.overscrollBehavior]
    html.style.overflow = 'hidden'; body.style.overflow = 'hidden'; body.style.overscrollBehavior = 'none'
    return () => { [html.style.overflow, body.style.overflow, body.style.overscrollBehavior] = prev }
  }, [open])
  useEffect(() => () => abortRef.current?.abort(), [])

  if (remoteCfg?.aiEnabled === false || tab === 'vault' || tab === 'worship') return null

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
    const query = (textOverride ?? q).trim()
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
      const local = localSmartAnswer(query)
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
        next = [...base, { role: 'assistant', text: local, mode: 'local', note: why + (isEn ? ' This answer is from Rafeeq’s own data.' : ' الرد ده من بيانات رفيق نفسها.') }]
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
  const copy = async (text, i) => { try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(-1), 1500) } catch {} }

  const chips = isEn ? ['Lost National ID steps?', 'Nearest metro to Ramses', 'Emergency numbers'] : ['بطاقتي ضاعت أعمل إيه؟', 'أقرب مترو لرمسيس', 'أرقام الطوارئ']

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={isEn ? 'Ask Rafeeq' : 'اسأل رفيق'}
        className="rf-ai-fab fixed bottom-[calc(env(safe-area-inset-bottom,0px)+78px)] z-40 inline-flex items-center gap-2 rounded-full bg-nile py-1.5 pe-4 ps-1.5 text-[13px] font-bold text-white shadow-lg transition-transform active:scale-95 dark:bg-brand" style={{ insetInlineEnd: 16 }}>
        <Avatar size={30} /><span>{isEn ? 'Ask Rafeeq' : 'اسأل رفيق'}</span>
      </button>

      {open && (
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
                {chats.length ? <ul className="divide-y divide-line dark:divide-night-line">{chats.map(c => <li key={c.id}><button onClick={() => openChat(c)} className="w-full px-4 py-3 text-start hover:bg-paper dark:hover:bg-night"><p className="truncate text-[13px] font-semibold text-nile dark:text-white">{c.title || (isEn ? 'Conversation' : 'محادثة')}</p><p className="mt-0.5 text-xs text-slate-500">{new Date(c.updatedAt).toLocaleString(isEn ? 'en-GB' : 'ar-EG', { dateStyle: 'medium', timeStyle: 'short' })} · {c.messages.length} {isEn ? 'messages' : 'رسالة'}</p></button></li>)}</ul>
                  : <p className="px-4 py-10 text-center text-[13px] text-slate-500">{isEn ? 'No saved conversations yet.' : 'لسه مفيش محادثات محفوظة.'}</p>}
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
                      </div>}
                    </div>
                  </div>
                ))}
                {busy && <div className="flex items-end gap-2"><Avatar size={28} /><div className="rounded-[20px] rounded-es-md bg-white px-4 py-3 dark:bg-night-2" aria-label={isEn ? 'Typing' : 'بيكتب'}><span className="rf-typing"><i /><i /><i /></span></div></div>}
                {messages.length <= 1 && !busy && <div className="flex flex-wrap gap-2 pt-1">{chips.map(chip => <button key={chip} type="button" onClick={() => ask(chip)} className="rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-nile hover:border-brand/40 dark:border-night-line dark:bg-night-2 dark:text-slate-100">{chip}</button>)}</div>}
              </div>
            )}

            <div className="shrink-0 border-t border-line bg-white px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2.5 dark:border-night-line dark:bg-night-2">
              <form onSubmit={e => { e.preventDefault(); if (view !== 'chat') setView('chat'); ask() }} className="flex items-end gap-2">
                <textarea ref={inputRef} rows={1} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }}
                  placeholder={isEn ? 'Message Rafeeq' : 'اكتب سؤالك'} maxLength={400}
                  className="max-h-28 min-h-[42px] min-w-0 flex-1 resize-none rounded-[21px] border border-line bg-paper px-4 py-2.5 text-[14px] leading-6 text-ink outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-white" />
                <button type="submit" disabled={busy || !q.trim()} aria-label={isEn ? 'Send' : 'إرسال'} className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40"><Send size={17} className={isEn ? '' : '-scale-x-100'} /></button>
              </form>
              <p className="mt-1.5 text-center text-[11px] text-slate-400">{isEn ? "Chats are saved to improve Rafeeq. Don't share ID numbers or private data." : 'المحادثات بتتحفظ لتحسين رفيق. متكتبش الرقم القومي أو أي بيانات خاصة.'}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
