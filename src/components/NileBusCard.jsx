import { NILE_BUS } from '../data/nileBus'
import { dmy } from '../utils/dateFormat.js'

export default function NileBusCard() {
  const n = NILE_BUS
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm dark:bg-night-2 space-y-3" data-testid="nile-bus">
      <h3 className="font-bold text-sm text-nile dark:text-white">{n.mode}</h3>
      <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">{n.note}</p>
      <p className="text-[11px] leading-5 text-slate-600 dark:text-slate-300">المراسي: {n.landings.map(l => l.name + (l.detail ? ' (' + l.detail + ')' : '')).join(' · ')}</p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {n.routes.map(r => (
          <div key={r.id} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-1 dark:border-night-line dark:bg-night">
            <p className="font-extrabold text-nile dark:text-white">{r.from} ← {r.to}</p>
            <p className="text-[11px] leading-5">الانطلاق: {r.departs}</p>
            {r.returns && <p className="text-[11px] leading-5">العودة: {r.returns}</p>}
            <p className="text-[11px] leading-5">المدة: {r.duration}</p>
            <div className="flex flex-wrap gap-x-3 text-[10px]">{r.sources.map((u, i) => <a key={i} href={u} target="_blank" rel="noreferrer" className="font-bold text-brand underline">مصدر {i + 1}</a>)}</div>
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-5 text-amber-800 dark:text-amber-200">{n.caveats}</p>
      <p className="text-[10px] text-slate-500">آخر مراجعة <bdi>{dmy(n.verifiedAt)}</bdi></p>
    </div>
  )
}
