export default function AdminCharts({ users = [], tickets = [], events = [], redemptions = [] }) {
  // 1. Last 7 days user signups
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000)
    return d.toISOString().slice(0, 10)
  })
  const dailyUsers = days.map(day =>
    users.filter(u => String(u.firstSeen || '').slice(0, 10) === day).length
  )
  const maxU = Math.max(1, ...dailyUsers)

  // 2. Ticket status counts
  const openT = tickets.filter(t => t.status === 'open').length
  const ansT = tickets.filter(t => t.status === 'answered').length
  const clsT = tickets.filter(t => t.status === 'closed').length
  const maxT = Math.max(1, openT, ansT, clsT)

  // 3. Top sections from events
  const secCounts = {}
  events.forEach(e => {
    if (e?.p && e.p !== 'install') secCounts[e.p] = (secCounts[e.p] || 0) + 1
  })
  const topSecs = Object.entries(secCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxS = Math.max(1, ...topSecs.map(x => x[1]))

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
        <p className="mb-3 text-xs font-bold">نمو المستخدمين (آخر 7 أيام)</p>
        <div className="flex h-24 items-end gap-1.5">
          {dailyUsers.map((val, i) => (
            <div key={days[i]} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t-md bg-[#168B78]" style={{ height: `${Math.max(8, Math.round((val / maxU) * 72))}px` }} title={`${days[i]}: ${val}`} />
              <span className="text-[9px] text-slate-500" dir="ltr">{days[i].slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
        <p className="mb-3 text-xs font-bold">حالة التذاكر وتفعيلات Pro ({redemptions.length})</p>
        <div className="space-y-2 text-xs">
          {[['مفتوحة', openT, 'bg-gold'], ['تم الرد', ansT, 'bg-[#168B78]'], ['مقفولة', clsT, 'bg-slate-400']].map(([l, v, cls]) => (
            <div key={l} className="space-y-1">
              <div className="flex justify-between"><span>{l}</span><span className="font-bold">{v}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-softgray dark:bg-[#0B2529]">
                <div className={`h-full ${cls}`} style={{ width: `${Math.round((v / maxT) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {!!topSecs.length && (
        <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238] sm:col-span-2">
          <p className="mb-2.5 text-xs font-bold">أكثر الأقسام استخداماً</p>
          <div className="space-y-1.5 text-xs">
            {topSecs.map(([name, val]) => (
              <div key={name} className="flex items-center gap-2">
                <span className="w-24 truncate font-semibold">{name}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-softgray dark:bg-[#0B2529]">
                  <div className="h-full bg-[#123F46] dark:bg-[#168B78]" style={{ width: `${Math.round((val / maxS) * 100)}%` }} />
                </div>
                <span className="w-8 text-left font-bold" dir="ltr">{val}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
