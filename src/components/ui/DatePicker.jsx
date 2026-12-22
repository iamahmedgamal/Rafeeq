import { englishUiText } from '../../utils/englishUiText.js'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { arDate } from '../../utils/dateFormat'
import { monthKey, monthCells, shiftMonth } from '../../utils/monthGrid'

// A real picker instead of a keyboard: tapping the day opens a month grid, and the field never asks anyone to
// type 09/12/2026 with a numeric keypad. The app still writes the day as dd/mm/yyyy and keeps yyyy-mm-dd as the
// value, so nothing downstream changes.
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
// The week starts on Saturday in Egypt.
const WEEKDAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج']
// 17 Dec: the picker already took lang for its placeholder, but the month and weekday headers were Arabic-only
// and the chosen value was formatted without lang, so an English form showed «ديسمبر» over an English field.
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const EN_WEEKDAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] // monthCells starts on Saturday in both locales.

export default function DatePicker({ value = '', onChange, min = '', max = '', lang = 'ar', label = 'التاريخ', className = '', disabled = false, id, title, required = false }) {
  const months = lang === 'en' ? EN_MONTHS : MONTHS
  const weekdays = lang === 'en' ? EN_WEEKDAYS : WEEKDAYS
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => monthKey(value) || monthKey(min) || monthKey(new Date().toISOString()))
  const cells = useMemo(() => monthCells(view), [view])
  const [year, month] = view.split('-').map(Number)
  const pick = iso => { onChange?.(iso); setOpen(false) }
  // «النهارده» means today, so it picks today. It used to call pick(min), which is the earliest allowed day: on a form
  // whose floor is the start of the month or thirty days back, the button labelled "today" chose a different day.
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  // A day outside what the caller allows is shown but cannot be chosen, so the grid never hides a day that exists.
  const outOfRange = iso => (Boolean(min) && iso < min) || (Boolean(max) && iso > max)
  return <>
    <button type="button" id={id} title={title} disabled={disabled} aria-required={required || undefined} onClick={() => { setView(monthKey(value) || view); setOpen(true) }} aria-label={label} data-testid="date-picker-open" data-empty={value ? undefined : 'true'} className={`inline-flex min-h-11 items-center justify-center gap-1.5 ${className}`}>
      <CalendarDays size={14} aria-hidden="true" />
      <bdi dir="auto" className="font-extrabold">{value ? arDate(value, lang) : (lang === 'en' ? 'dd/mm/yyyy' : 'يوم/شهر/سنة')}</bdi>
    </button>
    {/* The sheet goes to the body, not into the page: the page wrapper carries a filled page-enter animation,
        and a filled transform (even the identity matrix) makes that wrapper the containing block for a
        position:fixed child. Inline, the sheet was drawn at the bottom of the whole document, thousands of
        pixels below the screen, so tapping the day looked like nothing happened. */}
    {open && createPortal(<div onClick={() => setOpen(false)} className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={label} data-testid="date-picker" onClick={event => event.stopPropagation()} className="w-full max-w-sm rounded-t-3xl bg-white p-4 dark:bg-night-2 sm:rounded-3xl">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => setView(shiftMonth(view, -1))} aria-label={englishUiText("الشهر اللي فات", lang)} className="min-h-11 min-w-11 rounded-xl border border-line text-sm font-bold dark:border-night-line">‹</button>
          <p className="text-sm font-extrabold text-nile dark:text-white">{months[month - 1]} <bdi dir="ltr">{year}</bdi></p>
          <button type="button" onClick={() => setView(shiftMonth(view, 1))} aria-label={englishUiText("الشهر الجاي", lang)} className="min-h-11 min-w-11 rounded-xl border border-line text-sm font-bold dark:border-night-line">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {weekdays.map((day, i) => <span key={i} className="pb-1 text-xs font-bold text-slate-400">{day}</span>)}
          {cells.map((cell, index) => cell === null
            ? <span key={`blank-${index}`} />
            : <button key={cell.iso} type="button" onClick={() => pick(cell.iso)} disabled={outOfRange(cell.iso)} aria-pressed={cell.iso === value} className={`min-h-11 min-w-11 rounded-xl text-xs font-bold ${cell.iso === value ? 'bg-brand text-white' : outOfRange(cell.iso) ? 'text-slate-300 dark:text-slate-600' : 'text-nile hover:bg-paper dark:text-slate-100 dark:hover:bg-night'}`}>{cell.day}</button>)}
        </div>
        <div className="mt-3 flex items-center gap-2">
          {min && <button type="button" onClick={() => pick(outOfRange(todayIso()) ? min : todayIso())} className="min-h-11 flex-1 rounded-xl border border-line text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300">{englishUiText("النهارده", lang)}</button>}
          <button type="button" onClick={() => setOpen(false)} className="min-h-11 flex-1 rounded-xl bg-nile text-sm font-bold text-white dark:bg-brand">{englishUiText("إغلاق", lang)}</button>
        </div>
      </div>
    </div>, document.body)}
  </>
}
