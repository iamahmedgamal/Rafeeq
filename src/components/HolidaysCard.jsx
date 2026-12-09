import { useState } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { arDate } from '../utils/dateFormat'
import {usePublishedHolidays} from '../utils/publishedAreas'
import { fixHamza } from '../utils/arabicHamza'

const DAYS = {
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
}
const utc = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))
const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

export default function HolidaysCard({ lang = 'ar' }) {
  const en = lang === 'en'
  const [open, setOpen] = useState(false)
  const {holidays,holidaysLeftOut} = usePublishedHolidays()
  const today = cairoToday()
  const all = [...holidays].sort((a, b) => a.date.localeCompare(b.date))
  const upcoming = all.filter(h => h.date >= today)
  if (!upcoming.length) return null
  const next = upcoming[0]
  const left = Math.round((utc(next.date) - utc(today)) / 86400000)
  const dayName = iso => DAYS[en ? 'en' : 'ar'][new Date(utc(iso)).getUTCDay()]
  // The badge is about the day off, which a cabinet decree still has to set. Standing bare next to a fixed date it read as "the date is wrong".
  const closesLabel = h => h.closes === 'confirmed'
    ? (en ? 'Holiday confirmed by decree' : 'الإجازة مؤكدة بقرار')
    : (en ? 'Holiday not confirmed by decree' : 'الإجازة لسه مش مؤكدة بقرار')
  const when = left === 0 ? (en ? 'Today' : 'النهارده') : left === 1 ? (en ? 'Tomorrow' : 'بكرة')
    : en ? `In ${left} days` : left === 2 ? 'بعد يومين' : left <= 10 ? `بعد ${left} أيام` : `بعد ${left} يوم`
  return <div className="rounded-2xl border border-line bg-white px-3 py-1 shadow-sm dark:border-night-line dark:bg-night-2" data-testid="holidays-card">
    <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex min-h-11 w-full items-start gap-2 py-1 text-right">
      <CalendarDays size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-brand dark:text-mint" />
      <span className="min-w-0 flex-1">
        {/* Ahmed, 9 Dec, item 19: the name was clipped to an ellipsis beside the date, and the date sat alone on the
            next line with nothing tying it to the holiday. The name now gets the full width and the date, with how
            far off it is, sits directly under it. */}
        <span className="block text-xs font-bold leading-5 text-nile dark:text-white">{next.name}</span>
        <span className="rf-num block text-xs font-semibold leading-5 text-slate-600 dark:text-slate-300">{arDate(next.date)} · {when}</span>
        <span className="block text-xs leading-5 text-slate-500 dark:text-slate-400">{closesLabel(next)}</span>
      </span>
      <ChevronDown size={16} aria-hidden="true" className={'mt-0.5 shrink-0 text-slate-400 transition-transform ' + (open ? 'rotate-180' : '')} />
    </button>
    <p data-testid="holidays-why" className="pb-2 ps-7 text-xs leading-5 text-slate-500 dark:text-slate-400">{en?'The offices where these papers are filed close on public holidays.':'المكاتب اللي بتخلّص فيها الورق بتقفل في الإجازات الرسمية.'}</p>
    {open && <div className="mt-3 space-y-2 border-t border-line pt-3 dark:border-night-line">
      <ul className="space-y-1.5">
        {upcoming.map(h => <li key={h.date} className="flex items-start justify-between gap-2 text-xs">
          <span className="min-w-0 font-bold text-nile dark:text-slate-100">{fixHamza(h.name)} · {closesLabel(h)}{h.note && <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{h.note}</span>}{h.contentSource&&<a href={h.contentSource.url} target="_blank" rel="noreferrer" className="block font-normal text-brand underline">مصدر التعديل · <bdi>{arDate(h.contentSource.date)}</bdi></a>}</span>
          <span className="rf-num shrink-0 font-semibold text-slate-600 dark:text-slate-300">{dayName(h.date)} {arDate(h.date)}</span>
        </li>)}
      </ul>
      {!!holidaysLeftOut.length && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en?'Not announced yet: ':'تاريخها لسه ما اتعلنش: '}{holidaysLeftOut.join(en?', ':'، ')}.</p>}
      <p className="rounded-xl bg-paper px-3 py-2 text-xs leading-5 text-slate-600 dark:bg-night dark:text-slate-300">{en?'These dates follow the official holiday list. The actual day off and any closure are confirmed by a cabinet decree shortly before, and the day can move to a Thursday. Follow the official announcement.':'التواريخ دي حسب قائمة الإجازات الرسمية. يوم الإجازة الفعلي والتعطيل بيتأكدوا بقرار رسمي من مجلس الوزراء قبلها بوقت قصير، وممكن يتنقل لخميس. اتبع الإعلان الرسمي.'}</p>
    </div>}
  </div>
}
