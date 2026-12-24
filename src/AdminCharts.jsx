import { arDateTime as arDate } from './utils/dateFormat'
function SvgLineChart({title,data=[],labels=[],stroke='#4F8D71',fill='rgba(79,141,113,0.14)'}){
  const w=300,h=104,padX=18,padY=18
  const max=Math.max(1,...data)
  const stepX=data.length>1?(w-padX*2)/(data.length-1):0
  const pts=data.map((v,i)=>{
    const x=padX+i*stepX
    const y=h-padY-((v/max)*(h-padY*2))
    return{x:Math.round(x),y:Math.round(y),v,lbl:labels[i]||''}
  })
  const poly=pts.map(p=>`${p.x},${p.y}`).join(' ')
  const area=pts.length?`${pts[0].x},${h-padY} ${poly} ${pts[pts.length-1].x},${h-padY}`:''

  return <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="text-xs font-bold text-nile dark:text-line">{title}</p>
      <span className="rounded-full bg-mint-wash px-2 py-0.5 text-xs font-bold text-brand dark:bg-brand/20 dark:text-mint">{data.reduce((a,b)=>a+b,0)}</span>
    </div>
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28 overflow-visible" role="img" aria-label={title}>
      {[0.25,0.5,0.75,1].map(r=>{
        const gy=Math.round(h-padY-r*(h-padY*2))
        return <line key={r} x1={padX} y1={gy} x2={w-padX} y2={gy} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3"/>
      })}
      {area&&<polygon points={area} fill={fill}/>}
      {poly&&<polyline fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={poly}/>}
      {pts.map((p,i)=><g key={i}>
        <circle cx={p.x} cy={p.y} r="3.5" fill={stroke} stroke="#ffffff" strokeWidth="1.5"/>
        <text x={p.x} y={p.y-7} textAnchor="middle" fontSize="9" fontWeight="700" fill="currentColor" opacity="0.8">{p.v}</text>
        <text x={p.x} y={h-3} textAnchor="middle" fontSize="8.5" fill="currentColor" opacity="0.55">{p.lbl}</text>
      </g>)}
    </svg>
  </div>
}

export default function AdminCharts({ users = [], tickets = [], events = [], redemptions = [], lang = 'ar', state, onRetry }) {
  const isEn = lang === 'en'
  // Empty arrays are also what a failed or unfinished read looks like. When the caller names a
  // state, say it plainly with a retry instead of drawing flat zero charts as if they were read.
  if (state === 'loading' || state === 'error') {
    return <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <p role={state === 'loading' ? 'status' : 'alert'} className="text-sm text-slate-500 dark:text-slate-400">
        {state === 'loading' ? (isEn ? 'Loading charts…' : 'جاري تحميل الرسوم…') : (isEn ? 'Charts could not be loaded. The zeros are not real readings.' : 'الرسوم ما اتحمّلتش. الأصفار دي مش قراءات حقيقية.')}
      </p>
      {onRetry && <button type="button" onClick={onRetry} disabled={state === 'loading'}
        className="mt-2 inline-flex min-h-11 items-center rounded-lg border border-line px-3 py-1 text-xs font-bold text-brand disabled:opacity-70 disabled:cursor-not-allowed sm:min-h-9 dark:border-night-line dark:text-mint">
        {state === 'loading' ? (isEn ? 'Loading…' : 'بيتحمّل…') : (isEn ? 'Try again' : 'حاول تاني')}</button>}
    </div>
  }
  // The day keys are Cairo days. toISOString() is UTC, so anything between midnight and 2am was counted on the day
  // before - a session at 12:30am landed on yesterday's bar (independent review).
  const cairoDay = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms))
  const days = Array.from({ length: 7 }, (_, i) => cairoDay(Date.now() - (6 - i) * 86400000))
  // The axis printed 12-09: a machine date read month-first. The dashboard has one date shape and it is words.
  const labels = days.map(d => arDate(d, { lang, time: false, year: false }))
  const dailyUsers = days.map(day => users.filter(u => {
    const ms = Date.parse(String(u.firstSeen || ''))
    return ms ? cairoDay(ms) === day : false
  }).length)

  const dailyEvents = days.map(day => events.filter(e => {
    const ms = e?.ts?.toMillis ? e.ts.toMillis() : (e?.ts?.seconds ? e.ts.seconds * 1000 : 0)
    return ms ? cairoDay(ms) === day : false
  }).length)

  const openT = tickets.filter(t => t.status === 'open').length
  const ansT = tickets.filter(t => t.status === 'answered').length
  const clsT = tickets.filter(t => t.status === 'closed').length
  const maxT = Math.max(1, openT, ansT, clsT)

  const secCounts = {}
  events.forEach(e => {
    if (e?.p && e.p !== 'install') secCounts[e.p] = (secCounts[e.p] || 0) + 1
  })
  const topSecs = Object.entries(secCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxS = Math.max(1, ...topSecs.map(x => x[1]))

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SvgLineChart title={isEn ? 'User Growth (Last 7 Days)' : 'نمو المستخدمين (آخر 7 أيام)'} data={dailyUsers} labels={labels} stroke="#4F8D71" fill="rgba(79,141,113,0.16)" />
      <SvgLineChart title={isEn ? 'Daily App Activity (Last 7 Days)' : 'النشاط اليومي (آخر 7 أيام)'} data={dailyEvents} labels={labels} stroke="#6083B2" fill="rgba(96,131,178,0.16)" />

      <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
        <p className="mb-1 text-xs font-bold text-nile dark:text-line">{isEn ? `Ticket status (${openT + ansT + clsT})` : `حالة التذاكر (${openT + ansT + clsT})`}</p>
        {/* Where the number comes from: the support counters and the attention badge on the overview are two different
            sources, and reading them as one number is what made them look wrong (24 Dec 2026). */}
        <p className="mb-1 text-xs text-slate-500">{isEn ? 'From the loaded tickets only, not the whole support history.' : 'من التذاكر المحمّلة بس، مش كل تاريخ الدعم.'}</p>
        {/* The bars below are ticket states. Pro activations are a different number, so they get their own line instead
            of a title that promised bars nobody could see. */}
        <p className="mb-3 text-xs text-slate-500">{isEn ? `Pro activations: ${redemptions.length}` : `تفعيلات Pro: ${redemptions.length}`}</p>
        <div className="space-y-2 text-xs">
          {[[isEn ? 'Open' : 'مفتوحة', openT, 'bg-gold'], [isEn ? 'Answered' : 'تم الرد', ansT, 'bg-brand'], [isEn ? 'Closed' : 'مقفولة', clsT, 'bg-slate-400']].map(([l, v, cls]) => (
            <div key={l} className="space-y-1">
              <div className="flex justify-between"><span>{l}</span><span className="font-bold">{v}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-softgray dark:bg-night">
                <div className={`h-full ${cls}`} style={{ width: `${Math.round((v / maxT) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
        <p className="mb-2.5 text-xs font-bold text-nile dark:text-line">{isEn ? 'Top Used Sections' : 'أكثر الأقسام استخداماً'}</p>
        {topSecs.length ? (
          <div className="space-y-1.5 text-xs">
            {topSecs.map(([name, val]) => (
              <div key={name} className="flex items-center gap-2">
                <span className="w-24 truncate font-semibold">{name}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-softgray dark:bg-night">
                  <div className="h-full bg-nile dark:bg-brand" style={{ width: `${Math.round((val / maxS) * 100)}%` }} />
                </div>
                <span className="w-8 text-end font-bold" dir="ltr">{val}</span>
              </div>
            ))}
          </div>
        ) : <p className="text-xs text-slate-500 dark:text-slate-400">{isEn ? 'No section events recorded yet.' : 'لا توجد أحداث مسجلة بعد.'}</p>}
      </div>
    </div>
  )
}
