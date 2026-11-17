import { useState } from 'react'
import { Sparkles, X, Send } from 'lucide-react'
import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { BUILTIN, EMERGENCY } from '../data/services'
import { METRO_STATIONS, MICROBUS_HUBS, PUBLIC_BUSES, INTERCITY_BUSES } from '../data/transit'

function localSmartAnswer(q) {
  const s = String(q || '').trim()
  if (!s) return 'اكتب سؤالك وهساعدك فوراً.'
  const svc = BUILTIN.find(x => s.includes(x.name.split(' ')[0]) || (x.docs || []).some(d => s.includes(d.split(' ')[0])))
  if (svc) {
    return `📌 ${svc.name}\n• أونلاين: ${svc.online}\n• الأوراق: ${(svc.docs || []).slice(0, 3).join('، ')}\n• افتح قسم «ورقك» للتفاصيل والرسوم كاملة.`
  }
  const st = METRO_STATIONS.find(m => s.includes(m.name))
  if (st) {
    return `🚇 محطة مترو ${st.name} موجودة في ${st.lines.join(' و ')}. افتح قسم «المواصلات» لمعرفة أرخص وأسرع مسار وتكلفة التذكرة.`
  }
  const hub = MICROBUS_HUBS.find(h => s.includes(h.hub.split(' ')[1] || h.hub) || (h.routes || []).some(r => s.includes(r)))
  if (hub) {
    return `🚐 ${hub.hub} (${hub.gov}): خطوط متاحة نحو ${(hub.routes || []).slice(0, 4).join('، ')}.`
  }
  const ic = INTERCITY_BUSES.find(b => s.includes(b.company.split(' ')[0]) || s.includes('سوبر جيت') || s.includes('جو باص') || s.includes('بلو باص'))
  if (ic) return `🚌 ${ic.company}: ${ic.route} · السعر: ${ic.fare} · ${ic.schedule}`
  const bus = PUBLIC_BUSES.find(b => s.includes(b.no) || s.includes(b.route))
  if (bus) {
    return `🚌 أتوبيس نقل عام رقم ${bus.no}: من ${bus.from} إلى ${bus.to}.`
  }
  if (/طوارئ|اسعاف|نجدة|مطافي|حريق/.test(s)) {
    return `🚨 أهم أرقام الطوارئ:\n` + EMERGENCY.slice(0, 4).map(([n, p]) => `• ${n}: ${p}`).join('\n')
  }
  return 'تقدر تبحث باسم المصلحة في «ورقك»، أو تكتب محطة البداية والوصول في «أروح إزاي؟»، أو تسأل الناس في «المجتمع»!'
}

export default function AiAssistant({ remoteCfg = {}, lang = 'ar', tab = 'home' }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [ans, setAns] = useState('')
  const [meta, setMeta] = useState(null)

  if (remoteCfg?.aiEnabled === false || tab === 'vault' || tab === 'worship') return null

  const ask = async (textOverride) => {
    const query = (textOverride ?? q).trim()
    if (!query || busy) return
    setBusy(true)
    try {
      const tok = auth.currentUser ? await auth.currentUser.getIdToken().catch(() => '') : ''
      const r = await fetch(apiUrl('/api/ai'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ action: 'ask', question: query, context: localSmartAnswer(query) })
      })
      const j = await r.json().catch(() => ({}))
      if (j?.remaining !== undefined) setMeta({ remaining: j.remaining, limit: j.limit })
      if (j?.answer) setAns(j.answer)
      else setAns(localSmartAnswer(query))
    } catch {
      setAns(localSmartAnswer(query))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={lang === 'en' ? 'Ask Rafeeq AI' : 'اسأل رفيق الذكي'}
        className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3.5 py-2.5 text-xs font-extrabold text-white shadow-lg transition-transform active:scale-95"
      >
        <Sparkles size={15} />
        <span>{lang === 'en' ? 'Ask Rafeeq' : 'اسأل رفيق'}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-line bg-white shadow-2xl dark:border-night-line dark:bg-night-2" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between gap-2 bg-gradient-to-l from-nile to-brand px-5 py-3.5 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-brand" />
                <h3 className="text-sm font-extrabold text-nile dark:text-white">{lang === 'en' ? 'Rafeeq Smart Assistant' : 'مساعد رفيق الذكي'}</h3>
              </div>
              <div className="flex items-center gap-2">
                {meta && <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-night">متبقي {meta.remaining}/{meta.limit}</span>}
                <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-night"><X size={16} /></button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['بطاقتي ضاعت أعمل إيه؟', 'أقرب مترو لرمسيس', 'أرقام الطوارئ'].map(chip => (
                <button key={chip} type="button" onClick={() => { setQ(chip); ask(chip) }} className="whitespace-nowrap rounded-full bg-paper px-2.5 py-1 text-[11px] font-bold text-nile dark:bg-night dark:text-slate-200">{chip}</button>
              ))}
            </div>

            {ans && (
              <div className="whitespace-pre-line rounded-2xl bg-paper p-3 text-xs leading-6 text-nile dark:bg-night dark:text-slate-100">
                {ans}
              </div>
            )}

            <form onSubmit={e => { e.preventDefault(); ask() }} className="flex gap-2">
              <input value={q} onChange={e => setQ(e.target.value)} placeholder={lang === 'en' ? 'Ask about services, transit, or family...' : 'اسأل عن أي مصلحة، مترو، أو مستند...'} className="flex-1 rounded-2xl border border-softgray bg-paper px-3 py-2 text-xs dark:border-night-line dark:bg-night" />
              <button type="submit" disabled={busy} className="rf-grad-btn inline-flex items-center gap-1 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-bold">
                <Send size={13} />{busy ? '...' : (lang === 'en' ? 'Ask' : 'اسأل')}
              </button>
            </form>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">{lang === 'en' ? 'Questions are processed via Google Gemini. Do not enter national IDs or personal data.' : 'تُعالج الأسئلة عبر Google Gemini للمساعدة — لا تكتب رقمك القومي أو أي بيانات شخصية.'}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
