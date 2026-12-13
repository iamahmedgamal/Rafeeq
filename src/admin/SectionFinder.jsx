import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { findSections } from './sectionSearch.js'

export default function SectionFinder({ tabs, recent, current, onChoose, onClose }) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const rows = findSections(tabs, query, recent)
  const index = Math.min(cursor, rows.length - 1)
  const list = useRef(null)
  useEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' })
  }, [index, query])
  function navigate(event) {
    if (!rows.length || event.nativeEvent.isComposing) return
    if (event.key === 'Enter') onChoose(rows[index].id)
    else if (event.key === 'ArrowDown') setCursor((index + 1) % rows.length)
    else if (event.key === 'ArrowUp') setCursor((index + rows.length - 1) % rows.length)
    else return
    event.preventDefault()
  }
  return <>
    <div className="flex items-center gap-2">
      <Search size={18} aria-hidden="true"/>
      <input data-modal-initial-focus type="search" role="combobox" aria-expanded="true"
        aria-controls="section-results" aria-autocomplete="list" autoComplete="off"
        aria-activedescendant={rows[index] ? 'section-' + rows[index].id : undefined}
        dir="auto" aria-label="ابحث عن قسم" value={query} onKeyDown={navigate}
        className="min-w-0 flex-1 rounded-xl border border-line bg-transparent px-3 py-3 text-base focus:ring-2 focus:ring-brand"
        onChange={e=>{setQuery(e.target.value);setCursor(0)}} placeholder="ابحث عن قسم أو مهمة"/>
      <button type="button" onClick={onClose} aria-label="إغلاق البحث" className="grid h-11 w-11 place-items-center"><X size={18}/></button>
    </div>
    <p role="status" className="text-xs text-slate-600 dark:text-slate-300">
      {!rows.length ? 'مفيش نتيجة. جرّب كلمة زي «تذاكر» أو «تحديث».' : query.trim() ? `عدد النتائج ${rows.length}` : recent.length ? 'آخر الأقسام اللي فتحتها في الأول' : 'اختار قسم أو استخدم الأسهم واضغط Enter'}
    </p>
    <div id="section-results" role="listbox" aria-label="الأقسام المتاحة" ref={list}
      className="max-h-[50dvh] overflow-y-auto overscroll-contain space-y-1">
      {rows.map(({id,label},i)=><button key={id} type="button" id={'section-'+id} role="option"
        aria-selected={i===index} tabIndex={-1} onClick={()=>onChoose(id)}
        className={'flex w-full min-h-11 items-center justify-between rounded-xl px-3 text-start text-sm font-semibold '+(i===index?'bg-nile text-white dark:bg-mint dark:text-nile':'hover:bg-paper dark:hover:bg-night')}>
        {label}<span className="text-xs">{current===id?'القسم الحالي':i===index?'فتح ←':''}</span>
      </button>)}
    </div>
  </>
}
