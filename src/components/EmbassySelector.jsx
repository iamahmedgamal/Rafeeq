import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { trEn } from '../utils/i18nContent'
const key = value => String(value || '').normalize('NFKC').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[\u064b-\u065f]/g, '').toLowerCase().trim()
export default function EmbassySelector({ embassies, selected, onSelect, lang = 'ar' }) {
  const en = lang === 'en'
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [active, setActive] = useState(0)
  const root = useRef(null), trigger = useRef(null), search = useRef(null), options = useRef([])
  const filtered = embassies.map((row, index) => ({ row, index })).filter(({ row }) => key(`${row.country} ${row.cityEn} ${row.name}`).includes(key(query)))
  useEffect(() => { if (open) search.current?.focus({ preventScroll: true }) }, [open])
  useEffect(() => { if (!open) return; const option = options.current[active], list = option?.parentElement; if (!option || !list) return; const r = option.getBoundingClientRect(), l = list.getBoundingClientRect(); if (r.top < l.top || r.bottom > l.bottom) list.scrollTop += r.top - l.top - l.height / 2 }, [open, active, query])
  useEffect(() => { if (!open) return; const close = event => { if (!root.current?.contains(event.target)) setOpen(false) }; document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close) }, [open])
  const choose = index => { onSelect(index); setOpen(false); setQuery(''); trigger.current?.focus({ preventScroll: true }) }
  const navigate = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus({ preventScroll: true }); return }
    if (event.key === 'Enter' && filtered[active]) { event.preventDefault(); choose(filtered[active].index); return }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? filtered.length - 1 : active + (event.key === 'ArrowDown' ? 1 : -1)
    const bounded = Math.max(0, Math.min(filtered.length - 1, next)); setActive(bounded)
  }
  return <div ref={root} className="mb-4 min-w-0 space-y-2" data-testid="embassy-selector" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <label id="embassy-select-label" className="block text-xs font-bold text-slate-600 dark:text-slate-300">{trEn('اختار السفارة أو القنصلية', lang)}</label>
    <button ref={trigger} id="embassy-selection" type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls="embassy-options" aria-labelledby="embassy-select-label embassy-selection" onClick={() => { setQuery(''); setActive(Math.max(0, selected)); setOpen(value => !value) }} onKeyDown={event => { if (['ArrowDown','ArrowUp'].includes(event.key)) { event.preventDefault(); setOpen(true); setActive(selected) } }} className="flex w-full min-w-0 items-center justify-between gap-2 rounded-2xl border border-brand/30 bg-paper px-3 py-3 text-start dark:bg-night"><span className="min-w-0"><span className="block text-xs font-extrabold text-brand dark:text-mint">{embassies[selected]?.country}</span><span className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">{embassies[selected]?.name}</span></span><ChevronDown size={18} className={'shrink-0 text-brand transition-transform '+(open?'rotate-180':'')}/></button>
    {open && <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-sm dark:border-night-line dark:bg-night" onKeyDown={navigate}>
      <label className="rf-field m-2 flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 dark:border-night-line dark:bg-night-2"><Search size={14} className="shrink-0 text-slate-400"/><input ref={search} type="search" role="combobox" aria-label={trEn('ابحث عن دولة أو مدينة البعثة', lang)} aria-expanded="true" aria-controls="embassy-options" aria-autocomplete="list" aria-activedescendant={filtered[active]?`embassy-option-${filtered[active].index}`:undefined} placeholder={trEn('ابحث عن دولة أو مدينة', lang)} value={query} onChange={event => { setQuery(event.target.value); setActive(0) }} className="min-w-0 w-full bg-transparent text-xs outline-none"/></label>
      <div id="embassy-options" role="listbox" aria-label={trEn('السفارات والقنصليات', lang)} className="max-h-60 overflow-y-auto overscroll-contain p-2 pt-0">
        {filtered.map(({ row, index }, position) => <button ref={node => { options.current[position] = node }} key={row.cityEn} id={`embassy-option-${index}`} type="button" role="option" aria-selected={selected === index} onFocus={() => setActive(position)} onClick={() => choose(index)} className={'flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start '+(position===active?'border-brand/40 ':'border-transparent ')+(selected===index?'bg-brand/10 text-brand dark:text-mint':'text-nile dark:text-slate-200')}><span className="min-w-0"><span className="block text-xs font-extrabold">{row.country}</span><span className="mt-0.5 block text-xs leading-4 text-slate-500 dark:text-slate-400">{row.name}</span></span>{selected===index&&<Check size={15} className="shrink-0"/>}</button>)}
      </div>
      <p role="status" className="px-3 pb-3 text-xs text-slate-500">{filtered.length?`${filtered.length} بعثة. اختار من القائمة.`:trEn('مفيش نتيجة. جرّب الدولة أو المدينة، والاختيار الحالي لسه محفوظ.', lang)}</p>
    </div>}
  </div>
}

