import { useEffect, useRef, useState } from 'react'
import { Sparkles, X, Send, RotateCcw } from 'lucide-react'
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

const WELCOME_AR = 'أهلاً بيك في مساعد رفيق! اسألني عن أي مصلحة حكومية، مشوار مترو أو ميكروباص، أو نصيحة للأسرة والأطفال.'
const WELCOME_EN = 'Welcome to Rafeeq Assistant! Ask me about government services, metro/transit routes, or family care.'

export default function AiAssistant({ remoteCfg = {}, lang = 'ar', tab = 'home' }) {
  const isEn = lang === 'en'
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [meta, setMeta] = useState(null)
  const [messages, setMessages] = useState([{ role: 'assistant', text: isEn ? WELCOME_EN : WELCOME_AR }])
  const listRef = useRef(null)

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [open, messages, busy])

  if (remoteCfg?.aiEnabled === false || tab === 'vault' || tab === 'worship') return null

  const ask = async (textOverride) => {
    const query = (textOverride ?? q).trim()
    if (!query || busy) return
    setQ('')
    setMessages(prev => [...prev, { role: 'user', text: query }])
    setBusy(true)
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      const r = await fetch(apiUrl('/api/ai'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ action: 'ask', question: query, context: (c => (c && !c.startsWith('تقدر تسألني') ? c : ''))(localSmartAnswer(query)) })
      })
      const j = await r.json().catch(() => ({}))
      if (j?.remaining !== undefined) setMeta({ remaining: j.remaining, limit: j.limit })
      const isAi = !!j?.answer
      const why = j?.reason === 'daily_limit' ? 'وصلت للحد اليومي للأسئلة الذكية' : j?.reason === 'no_key' ? 'الذكاء الاصطناعي غير مفعّل على السيرفر بعد (مفتاح Gemini غير مضبوط)' : j?.reason ? 'تعذر الاتصال بالذكاء الاصطناعي الآن (' + j.reason + ')' : ''
      const reply = j?.answer || localSmartAnswer(query) + (why ? '\n\n⚠️ ' + why + '، وده رد من بيانات التطبيق المحلية.' : '')
      setMessages(prev => [...prev, { role: 'assistant', text: reply, mode: isAi ? 'ai' : 'local' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: localSmartAnswer(query), mode: 'local' }])
    } finally {
      setBusy(false)
    }
  }

  const resetChat = () => {
    setMessages([{ role: 'assistant', text: isEn ? WELCOME_EN : WELCOME_AR }])
  }

  const chips = isEn
    ? ['Lost National ID steps?', 'Nearest metro to Ramses', 'Emergency numbers']
    : ['بطاقتي ضاعت أعمل إيه؟', 'أقرب مترو لرمسيس', 'أرقام الطوارئ']

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={isEn ? 'Ask Rafeeq AI' : 'اسأل رفيق الذكي'}
        className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-brand px-4 py-2.5 text-xs font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-95"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-200 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
        </span>
        <Sparkles size={15} />
        <span>{isEn ? 'Ask Rafeeq' : 'اسأل رفيق'}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 p-0 backdrop-blur-[2px] sm:items-end sm:justify-start sm:bg-transparent sm:p-5 sm:backdrop-blur-none sm:pointer-events-none"
          onClick={() => setOpen(false)}
        >
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            onClick={e => e.stopPropagation()}
            className="pointer-events-auto flex h-[80vh] max-h-[580px] w-full flex-col overflow-hidden rounded-t-3xl border border-softgray bg-white shadow-2xl dark:border-night-line dark:bg-night-2 sm:h-[540px] sm:w-[390px] sm:rounded-3xl"
          >
            {/* Messenger-style Top Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-l from-nile to-brand px-4 py-3 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Sparkles size={18} className="text-mint" />
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-nile bg-emerald-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold leading-tight">
                    {isEn ? 'Rafeeq Smart Assistant' : 'مساعد رفيق الذكي'}
                  </h3>
                  <p className="text-[10px] font-semibold text-white/80">
                    {meta
                      ? (isEn ? `${meta.remaining}/${meta.limit} left today` : `متبقي ${meta.remaining}/${meta.limit} اليوم`)
                      : (isEn ? 'Online · Instant guide' : 'متصل الآن · رد فوري')}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={resetChat}
                  title={isEn ? 'New chat' : 'محادثة جديدة'}
                  className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title={isEn ? 'Close' : 'إغلاق'}
                  className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Scrollable Messages Area */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-paper p-3.5 dark:bg-night">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">
                      <Sparkles size={12} />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-6 shadow-sm ${
                      m.role === 'user'
                        ? 'rounded-br-sm bg-brand font-semibold text-white'
                        : 'rounded-bl-sm border border-softgray bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-100'
                    }`}
                  >
                    {m.text}{m.role==='assistant'&&m.mode&&<span className="mt-1 block text-[9px] font-bold opacity-60">{m.mode==='ai'?'✨ Gemini AI':'⚡ رد محلي سريع'}</span>}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex items-end gap-2 justify-start">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">
                    <Sparkles size={12} />
                  </div>
                  <div className="rounded-2xl rounded-bl-sm border border-softgray bg-white px-4 py-2.5 text-xs font-bold text-slate-400 shadow-sm dark:border-night-line dark:bg-night-2">
                    <span className="animate-pulse">•••</span>
                  </div>
                </div>
              )}

              {messages.length <= 1 && !busy && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {chips.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => ask(chip)}
                      className="rounded-full border border-brand/25 bg-white px-3 py-1.5 text-[11px] font-bold text-brand shadow-sm transition hover:bg-brand/5 dark:border-night-line dark:bg-night-2 dark:text-mint"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Composer Bar */}
            <div className="shrink-0 border-t border-softgray bg-white px-3 py-2.5 dark:border-night-line dark:bg-night-2">
              <form
                onSubmit={e => {
                  e.preventDefault()
                  ask()
                }}
                className="flex items-center gap-2"
              >
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder={isEn ? 'Write a message...' : 'اكتب سؤالك هنا...'}
                  className="min-w-0 flex-1 rounded-full border border-softgray bg-paper px-4 py-2 text-xs text-nile outline-none focus:border-brand dark:border-night-line dark:bg-night dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy || !q.trim()}
                  aria-label={isEn ? 'Send' : 'إرسال'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-sm transition hover:opacity-95 disabled:opacity-45"
                >
                  <Send size={15} />
                </button>
              </form>
              <p className="mt-1.5 text-center text-[10px] text-slate-400">
                {isEn
                  ? 'Powered by Google Gemini · Avoid sharing personal IDs.'
                  : 'يُعالج عبر Google Gemini · لا تكتب الرقم القومي أو بيانات شخصية.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
