import { arDate } from '../utils/dateFormat.js'
import {usePublishedNileBus} from '../utils/publishedAreas'

// A route can publish a class and a price and still carry no departure time or no duration: the operator's own
// card may not print one. The line then says where to look, in the same words the intercity bus row uses, so the
// same missing fact never reads two ways and never leaves a label with nothing after it.
const MISSING = 'راجع الشركة'

export default function NileBusCard() {
  const n = usePublishedNileBus()
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3" data-testid="nile-bus">
      <h3 className="font-bold text-sm text-nile dark:text-white">{n.mode}</h3>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{n.note}</p>
      <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">المراسي: {n.landings.map(l => l.name + (l.detail ? ' (' + l.detail + ')' : '')).join(' · ')}</p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {n.routes.map(r => (
          <div key={r.id} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1 dark:border-night-line dark:bg-night">
            <p className="font-extrabold text-nile dark:text-white">{r.from} ← {r.to}</p>
            <p className="text-xs leading-5">الانطلاق: {r.departs||MISSING}</p>
            {r.returns && <p className="text-xs leading-5">العودة: {r.returns}</p>}
            <p className="text-xs leading-5">المدة: {r.duration||MISSING}</p>
            <div className="flex flex-wrap gap-x-3 text-xs">{r.sources.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر {i + 1}</a>)}</div>
            {r.contentSource&&<p className="text-slate-500"><a href={r.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر التعديل</a> · <bdi>{arDate(r.contentSource.date)}</bdi></p>}
          </div>
        ))}
      </div>
      <p className="text-xs leading-5 text-amber-800 dark:text-amber-200">{n.caveats}</p>
      {n.contentSource?<p className="text-xs text-slate-500"><a href={n.contentSource.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر تعديل الملاحظة</a> · <bdi>{arDate(n.contentSource.date)}</bdi></p>:null}
      <p className="text-xs text-slate-500">مراجعة البيانات الأصلية <bdi>{arDate(n.verifiedAt)}</bdi></p>
    </div>
  )
}
