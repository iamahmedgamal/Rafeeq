import { useState } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { HOLIDAYS_2026_REST, HOLIDAYS_2027, HOLIDAYS_LEFT_OUT } from '../data/egyptHolidays'
import { isoToDmy } from '../utils/dateFormat'

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربع', 'الخميس', 'الجمعة', 'السبت']
const utc = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

export default function HolidaysCard() {
  const [open, setOpen] = useState(false)
  const today = cairoToday()
  const all = [...HOLIDAYS_2026_REST, ...HOLIDAYS_2027].sort((a, b) => a.date.localeCompare(b.date))
  const upcoming = all.filter(h => h.date >= today)
  if (!upcoming.length) return null
  const next = upcoming[0]
  const left = Math.round((utc(next.date) - utc(today)) / 86400000)
  const dayName = iso => DAYS[new Date(utc(iso)).getUTCDay()]
  const when = left === 0 ? 'النهارده' : left === 1 ? 'بكرة' : `بعد ${left} يوم`
  return <div className="rounded-[20px] border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2" data-testid="holidays-card">
    <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex w-full items-center gap-3 text-right">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/15 dark:text-mint"><CalendarDays size={20} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">الإجازة الرسمية الجاية</span>
        <span className="block truncate text-sm font-extrabold text-nile dark:text-white">{next.name}</span>
        <span className="rf-num block text-[12px] font-semibold text-slate-600 dark:text-slate-300">{dayName(next.date)} {isoToDmy(next.date)} · {when}</span>
      </span>
      <ChevronDown size={18} aria-hidden="true" className={'shrink-0 text-slate-400 transition-transform ' + (open ? 'rotate-180' : '')} />
    </button>
    {open && <div className="mt-3 space-y-2 border-t border-line pt-3 dark:border-night-line">
      <ul className="space-y-1.5">
        {upcoming.map(h => <li key={h.date} className="flex items-start justify-between gap-2 text-xs">
          <span className="min-w-0 font-bold text-nile dark:text-slate-100">{h.name}{h.note && <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">{h.note}</span>}</span>
          <span className="rf-num shrink-0 font-semibold text-slate-600 dark:text-slate-300">{dayName(h.date)} {isoToDmy(h.date)}</span>
        </li>)}
      </ul>
      {!!HOLIDAYS_LEFT_OUT.length && <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">تاريخها لسه ما اتعلنش: {HOLIDAYS_LEFT_OUT.join('، ')}.</p>}
      <p className="rounded-xl bg-paper px-3 py-2 text-[11px] leading-5 text-slate-600 dark:bg-night dark:text-slate-300">التواريخ دي حسب قائمة الإجازات الرسمية. يوم الإجازة الفعلي والتعطيل بيتأكدوا بقرار رسمي من مجلس الوزراء قبلها بوقت قصير، وممكن يتنقل لخميس. اتابع الإعلان الرسمي.</p>
    </div>}
  </div>
}
