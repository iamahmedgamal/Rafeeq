import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Search } from 'lucide-react'
const key = value => String(value || '').normalize('NFKC').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[\u064b-\u065f]/g, '').toLowerCase().trim()
export default function EmbassySelector({ embassies, selected, onSelect }) {
  const rail = useRef(null), buttons = useRef([]), [query, setQuery] = useState('')
  const filtered = embassies.map((row, index) => ({ row, index })).filter(({ row }) => key(`${row.country} ${row.cityEn} ${row.name}`).includes(key(query)))
  useEffect(() => { const button = buttons.current[selected], container = rail.current; if (!button || !container) return; const c = container.getBoundingClientRect(), b = button.getBoundingClientRect(); if (b.left < c.left || b.right > c.right) container.scrollBy({ left: b.left + b.width / 2 - c.left - c.width / 2, behavior: 'auto' }) }, [selected, query])
  const move = offset => { const index = Math.max(0, Math.min(embassies.length - 1, selected + offset)); setQuery(''); onSelect(index) }
  const navigate = (event, position) => {
    const delta = event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowRight' ? -1 : 0
    let next = event.key === 'Home' ? 0 : event.key === 'End' ? filtered.length - 1 : position + delta
    if (!delta && !['Home', 'End'].includes(event.key)) return
    event.preventDefault(); next = Math.max(0, Math.min(filtered.length - 1, next)); const entry = filtered[next]; if (entry) { onSelect(entry.index); buttons.current[entry.index]?.focus({ preventScroll: true }) }
  }
  return <div className="mb-4 min-w-0 space-y-2" data-testid="embassy-selector">
    <div className="flex items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night"><Search size={14} className="shrink-0 text-slate-400"/><input type="search" aria-label="ابحث عن دولة أو مدينة البعثة" placeholder="ابحث عن دولة أو مدينة" value={query} onChange={event => setQuery(event.target.value)} className="min-w-0 w-full bg-transparent text-xs outline-none"/></label><div className="flex shrink-0 gap-1"><button type="button" aria-label="البعثة السابقة" disabled={selected === 0} onClick={() => move(-1)} className="grid h-10 w-9 place-items-center rounded-xl border border-line text-brand disabled:opacity-30 dark:border-night-line"><ChevronRight size={17}/></button><button type="button" aria-label="البعثة التالية" disabled={selected === embassies.length - 1} onClick={() => move(1)} className="grid h-10 w-9 place-items-center rounded-xl border border-line text-brand disabled:opacity-30 dark:border-night-line"><ChevronLeft size={17}/></button></div></div>
    <div ref={rail} role="tablist" aria-label="اختيار السفارة أو القنصلية" dir="rtl" className="flex gap-2 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]" style={{ scrollSnapType: 'x proximity' }}>
      {filtered.map(({ row, index }, position) => <button key={row.cityEn} ref={node => { buttons.current[index] = node }} type="button" role="tab" aria-selected={selected === index} aria-controls="selected-embassy" id={`embassy-tab-${index}`} tabIndex={selected === index || !filtered.some(item => item.index === selected) && position === 0 ? 0 : -1} onClick={() => onSelect(index)} onKeyDown={event => navigate(event, position)} className={'min-w-[142px] max-w-[180px] shrink-0 snap-start rounded-2xl border px-3 py-3 text-start transition-colors ' + (selected === index ? 'border-brand bg-brand text-white' : 'border-line bg-white text-nile dark:border-night-line dark:bg-night dark:text-slate-200')}><span className="flex items-center gap-1.5 text-xs font-extrabold"><MapPin size={13} className="shrink-0"/>{row.country}</span><span className={'mt-1 block text-[10px] leading-4 ' + (selected === index ? 'text-white/80' : 'text-slate-500 dark:text-slate-400')}>{row.name}</span></button>)}
    </div>
    <p className="text-[10px] text-slate-500" aria-live="polite">{filtered.length ? query ? `${filtered.length} نتيجة. الاختيار الحالي: ${embassies[selected]?.country}` : `اسحب لاختيار البعثة · ${selected + 1} من ${embassies.length}` : 'مفيش نتيجة بالاسم ده. جرّب الدولة أو المدينة، والاختيار الحالي لسه محفوظ.'}</p>
  </div>
}
